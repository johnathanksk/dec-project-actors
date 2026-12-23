// Remote job aggregator: current remote jobs from the public Remote OK API, Jobicy API and We Work Remotely RSS, deduplicated.
import { Actor, log } from 'apify';
import { cleanSnippet, openSeenState, politeJson, politeText, toIso } from './common.js';

type Source = 'remoteok' | 'jobicy' | 'weworkremotely';
const ALL_SOURCES: Source[] = ['remoteok', 'jobicy', 'weworkremotely'];

interface Input {
    searchTerms: string[];
    sources?: Source[];
    locationKeywords?: string[];
    excludeKeywords?: string[];
    postedWithinDays?: number;
    includeDescriptionSnippet?: boolean;
    maxItems?: number;
    onlyNewSinceLastRun?: boolean;
}

interface Job {
    source: string;
    sourceUrl: string;
    jobId: string;
    title: string;
    companyName: string | null;
    location: string | null;
    tags: string[];
    employmentType: string | null;
    salaryText: string | null;
    postedAt: string | null;
    jobUrl: string | null;
    descriptionSnippet: string | null;
    scrapedAt: string;
}

type R = Record<string, any>;
const now = () => new Date().toISOString();
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
/** Plain text from a field that may hold HTML entities or tags (no length cut that matters for titles). */
const text = (v: unknown) => cleanSnippet(typeof v === 'string' ? v : null, 1000);
const expired = (v: unknown) => {
    const iso = toIso(v);
    return iso !== null && iso < now();
};

function salary(min: unknown, max: unknown, currency: string | null, period: string | null): string | null {
    const lo = Number(min) || 0;
    const hi = Number(max) || 0;
    if (!lo && !hi) return null;
    const fmt = (n: number) => n.toLocaleString('en-US');
    const range = lo && hi && lo !== hi ? `${fmt(lo)} - ${fmt(hi)}` : fmt(lo || hi);
    return [currency, range, period ? `per ${period.replace(/ly$/, '').replace(/^dai$/, 'day')}` : null].filter(Boolean).join(' ');
}

/** Remote OK: one request returns the current list. Element 0 is the legal notice and is skipped. */
async function* remoteOk(withText: boolean): AsyncGenerator<Job[]> {
    const data = await politeJson<R[]>('https://remoteok.com/api');
    const t = now();
    const rows = (Array.isArray(data) ? data.slice(1) : []).filter((j: R) => j && j.id && j.position);
    yield rows.map((j: R): Job => {
        const page = str(j.url) ?? `https://remoteok.com/remote-jobs/${j.id}`;
        return {
            source: 'Remote OK', sourceUrl: page, jobId: String(j.id), title: text(j.position) ?? '', companyName: text(j.company),
            location: text(j.location), tags: Array.isArray(j.tags) ? j.tags.map(String) : [], employmentType: null,
            salaryText: salary(j.salary_min, j.salary_max, 'USD', 'yearly'), postedAt: toIso(j.date) ?? (j.epoch ? toIso(j.epoch * 1000) : null),
            jobUrl: str(j.apply_url) ?? page, descriptionSnippet: withText ? cleanSnippet(j.description) : null, scrapedAt: t,
        };
    });
}

/** Jobicy: unified Jobs API, 100 per page, cursor paging. Covers the last 7 days. Logos are never read. */
async function* jobicy(withText: boolean): AsyncGenerator<Job[]> {
    let cursor: string | null = null;
    for (let page = 0; page < 30; page++) {
        const url: string = 'https://jobicy.com/api/jobs?count=100' + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
        const data: R | null = await politeJson<R>(url);
        if (!data || !Array.isArray(data.jobs)) return;
        const t = now();
        yield data.jobs.filter((j: R) => !expired(j.expiryDate)).map((j: R): Job => ({
            source: 'Jobicy', sourceUrl: str(j.url) ?? 'https://jobicy.com', jobId: String(j.id), title: text(j.jobTitle) ?? '', companyName: text(j.companyName),
            location: text(j.jobGeo), tags: Array.isArray(j.jobIndustry) ? j.jobIndustry.map((x: unknown) => text(x)).filter(Boolean) as string[] : [],
            employmentType: Array.isArray(j.jobType) ? j.jobType.join(', ') || null : str(j.jobType),
            salaryText: salary(j.salaryMin, j.salaryMax, str(j.salaryCurrency), str(j.salaryPeriod)), postedAt: toIso(j.pubDate),
            jobUrl: str(j.url), descriptionSnippet: withText ? cleanSnippet(j.jobDescription ?? j.jobExcerpt) : null, scrapedAt: t,
        }));
        cursor = data.hasMore ? str(data.nextCursor) : null;
        if (!cursor) return;
    }
}

const WWR_FEEDS = ['remote-jobs.rss', ...['back-end-programming', 'front-end-programming', 'full-stack-programming', 'devops-sysadmin', 'design', 'product',
    'customer-support', 'sales-and-marketing', 'management-and-finance'].map((c) => `categories/remote-${c}-jobs.rss`), 'categories/all-other-remote-jobs.rss'];

/** We Work Remotely: public RSS feeds (main feed plus category feeds). Item titles are "Company: Job title". */
async function* weWorkRemotely(withText: boolean): AsyncGenerator<Job[]> {
    for (const feed of WWR_FEEDS) {
        const xml = await politeText(`https://weworkremotely.com/${feed}`);
        if (!xml) continue;
        const t = now();
        const jobs: Job[] = [];
        for (const item of xml.match(/<item>[\s\S]*?<\/item>/g) ?? []) {
            const tag = (name: string) => item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? null;
            if (expired(tag('expires_at'))) continue;
            const guid = str(tag('guid'));
            if (!guid) continue;
            const full = text(tag('title')) ?? '';
            const cut = full.indexOf(': ');
            jobs.push({
                source: 'We Work Remotely', sourceUrl: guid, jobId: guid.split('/').pop() ?? guid,
                title: cut > 0 ? full.slice(cut + 2) : full, companyName: cut > 0 ? full.slice(0, cut) : null,
                location: text(tag('region')) ?? text(tag('country')),
                tags: [text(tag('category')), ...(text(tag('skills'))?.split(',') ?? [])].map((s) => s?.trim()).filter(Boolean) as string[],
                employmentType: text(tag('type')), salaryText: null, postedAt: toIso(tag('pubDate')), jobUrl: guid,
                descriptionSnippet: withText ? cleanSnippet(tag('description')) : null, scrapedAt: t,
            });
        }
        yield jobs;
    }
}

const FETCHERS: Record<Source, (withText: boolean) => AsyncGenerator<Job[]>> = { remoteok: remoteOk, jobicy, weworkremotely: weWorkRemotely };

const norm = (s: string | null) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();
/** Replace long and medium dashes from source text with a plain hyphen so output style is consistent. */
const plain = (s: string | null) => (s === null ? null : s.replace(/\s*[\u2013\u2014]\s*/g, ' - '));
const tidy = (j: Job): Job => ({
    ...j, title: plain(j.title) ?? '', companyName: plain(j.companyName), location: plain(j.location),
    tags: j.tags.map((t) => plain(t) ?? ''), descriptionSnippet: plain(j.descriptionSnippet),
});
const matchesAny =(texts: (string | null)[], words: string[]) => !words.length || words.some((w) => texts.some((x) => (x ?? '').toLowerCase().includes(w.toLowerCase())));

await Actor.init();
try {
    const input = (await Actor.getInput<Input>()) ?? ({} as Input);
    const rawTerms = (input.searchTerms ?? []).filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim());
    if (!rawTerms.length) throw new Error('Input "searchTerms" is empty. Add at least one term such as "engineer", or "*" for all remote jobs.');
    const terms = rawTerms.includes('*') ? [] : rawTerms;
    let sources = (input.sources?.length ? input.sources : ALL_SOURCES).filter((s) => ALL_SOURCES.includes(s));
    if (!sources.length) throw new Error(`Input "sources" has no known source. Use any of: ${ALL_SOURCES.join(', ')}.`);
    // Jobicy's terms ask that syncs start at most once an hour, so this account's runs read Jobicy at most hourly.
    if (sources.includes('jobicy')) {
        const throttle = await Actor.openKeyValueStore('remote-jobs-state');
        const last = (await throttle.getValue<number>('jobicy-last-sync')) ?? 0;
        if (Date.now() - last < 3_600_000) {
            log.info(`Jobicy was read ${Math.round((Date.now() - last) / 60_000)} min ago. Its terms allow one sync an hour, so it is skipped this run.`);
            sources = sources.filter((s) => s !== 'jobicy');
        } else {
            await throttle.setValue('jobicy-last-sync', Date.now());
        }
    }
    if (!sources.length) throw new Error('Jobicy was read less than an hour ago and is the only source selected. Try again later or add other sources.');
    const excl = (input.excludeKeywords ?? []).filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().toLowerCase());
    const locKw = (input.locationKeywords ?? []).filter(Boolean);
    const days = Math.max(1, Math.min(input.postedWithinDays ?? 30, 365));
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    const maxItems = Math.max(1, Math.min(input.maxItems ?? 500, 10_000));
    const withText = input.includeDescriptionSnippet !== false;
    const seen = input.onlyNewSinceLastRun ? await openSeenState('remote-jobs-state', { terms: rawTerms.map((s) => s.toLowerCase()).sort(), sources: [...sources].sort() }) : null;

    const runKeys = new Set<string>();
    let pushed = 0;
    let duplicates = 0;
    // Round robin: one page or feed from each source in turn, so every source is represented even when maxItems is small.
    const active = sources.map((source) => ({ source, it: FETCHERS[source](withText), fetched: 0 }));
    outer: while (active.length) {
        for (const s of [...active]) {
            const next = await s.it.next();
            if (next.done) {
                log.info(`${s.source}: read ${s.fetched} listings`);
                if (!s.fetched) log.warning(`${s.source} returned no listings. It may be down or may have changed its feed; the other sources were still used.`);
                active.splice(active.indexOf(s), 1);
                continue;
            }
            const batch = next.value;
            s.fetched += batch.length;
            for (const job of batch) {
                if (!job.title || !matchesAny([job.title, ...job.tags], terms) || !matchesAny([job.location], locKw)) continue;
                if (excl.length && [job.title, ...job.tags].some((x) => excl.some((w) => x.toLowerCase().includes(w)))) continue;
                if (job.postedAt && job.postedAt < since) continue;
                const key = `${norm(job.companyName)}|${norm(job.title)}`;
                if (runKeys.has(key)) { duplicates++; continue; }
                runKeys.add(key);
                if (seen?.has(key)) continue;
                const res = await Actor.pushData(tidy(job), 'job-listing');
                seen?.add(key);
                pushed++;
                if (pushed >= maxItems || res?.eventChargeLimitReached) {
                    if (res?.eventChargeLimitReached) log.info('Your maximum charge for this run was reached. Stopping.');
                    log.info(`Reached the limit. Listings read: ${active.map((a) => `${a.source} ${a.fetched}`).join(', ')}`);
                    break outer;
                }
            }
        }
    }
    await seen?.save();
    log.info(`Done. ${pushed} job listings saved, ${duplicates} cross-source duplicates skipped.`);
    if (!pushed && seen) log.info('No new jobs since the last run with these search terms and sources.');
    else if (!pushed) log.warning('No jobs matched. Try broader search terms, "*" for all, or a larger postedWithinDays.');
    await Actor.exit();
} catch (e) {
    await Actor.fail((e as Error).message);
}
