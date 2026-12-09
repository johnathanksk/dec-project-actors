// Company career-site job feed: open jobs from public Greenhouse, Lever, Ashby and Recruitee job boards.
import { Actor, log } from 'apify';
import { cleanSnippet, openSeenState, politeJson, toIso } from './common.js';

type Provider = 'greenhouse' | 'lever' | 'ashby' | 'recruitee';

interface Input {
    companies: string[];
    titleKeywords?: string[];
    locationKeywords?: string[];
    includeDescriptionSnippet?: boolean;
    maxItems?: number;
    onlyNewSinceLastRun?: boolean;
}

interface Job {
    provider: Provider;
    company: string;
    companyName: string | null;
    jobId: string;
    title: string;
    department: string | null;
    team: string | null;
    location: string | null;
    workplaceType: string | null;
    employmentType: string | null;
    postedAt: string | null;
    updatedAt: string | null;
    jobUrl: string | null;
    applyUrl: string | null;
    descriptionSnippet: string | null;
    scrapedAt: string;
}

const SLUG = /^[A-Za-z0-9._-]{1,100}$/;

/** Accepts "provider:slug" or a career-page URL. Returns null if not recognised. */
export function parseCompany(raw: string): { provider: Provider; slug: string } | null {
    const s = raw.trim();
    const pair = s.match(/^(greenhouse|lever|ashby|recruitee)\s*:\s*(.+)$/i);
    if (pair) {
        const slug = pair[2].trim();
        return SLUG.test(slug) ? { provider: pair[1].toLowerCase() as Provider, slug } : null;
    }
    let u: URL;
    try {
        u = new URL(s.startsWith('http') ? s : `https://${s}`);
    } catch {
        return null;
    }
    const first = u.pathname.split('/').filter(Boolean)[0];
    const host = u.hostname.toLowerCase();
    if (/(^|\.)greenhouse\.io$/.test(host)) {
        const forParam = u.searchParams.get('for');
        const slug = forParam ?? first;
        return slug && SLUG.test(slug) ? { provider: 'greenhouse', slug } : null;
    }
    if (host === 'jobs.lever.co' || host === 'jobs.eu.lever.co') return first && SLUG.test(first) ? { provider: 'lever', slug: first } : null;
    if (host === 'jobs.ashbyhq.com') return first && SLUG.test(first) ? { provider: 'ashby', slug: first } : null;
    const rec = host.match(/^([a-z0-9-]+)\.recruitee\.com$/);
    if (rec) return { provider: 'recruitee', slug: rec[1] };
    return null;
}

type R = Record<string, any>;
const now = () => new Date().toISOString();
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

async function fetchJobs(provider: Provider, slug: string, withText: boolean): Promise<Job[]> {
    const t = now();
    if (provider === 'greenhouse') {
        const data = await politeJson<R>(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs${withText ? '?content=true' : ''}`);
        return (data?.jobs ?? []).map((j: R): Job => ({
            provider, company: slug, companyName: str(j.company_name), jobId: String(j.id), title: str(j.title) ?? '',
            department: str(j.departments?.[0]?.name), team: null, location: str(j.location?.name), workplaceType: null, employmentType: null,
            postedAt: toIso(j.first_published), updatedAt: toIso(j.updated_at), jobUrl: str(j.absolute_url), applyUrl: str(j.absolute_url),
            descriptionSnippet: withText ? cleanSnippet(j.content) : null, scrapedAt: t,
        }));
    }
    if (provider === 'lever') {
        const data = await politeJson<R[]>(`https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`);
        return (Array.isArray(data) ? data : []).map((j: R): Job => ({
            provider, company: slug, companyName: null, jobId: String(j.id), title: str(j.text) ?? '',
            department: str(j.categories?.department), team: str(j.categories?.team),
            location: str(j.categories?.allLocations?.join(' | ')) ?? str(j.categories?.location), workplaceType: str(j.workplaceType),
            employmentType: str(j.categories?.commitment), postedAt: toIso(j.createdAt), updatedAt: null,
            jobUrl: str(j.hostedUrl), applyUrl: str(j.applyUrl), descriptionSnippet: withText ? cleanSnippet(j.descriptionPlain ?? j.description) : null, scrapedAt: t,
        }));
    }
    if (provider === 'ashby') {
        const data = await politeJson<R>(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`);
        return (data?.jobs ?? []).filter((j: R) => j.isListed !== false).map((j: R): Job => ({
            provider, company: slug, companyName: null, jobId: String(j.id), title: str(j.title) ?? '',
            department: str(j.department), team: str(j.team),
            location: [j.location, ...(j.secondaryLocations ?? []).map((l: R) => l.location)].filter(Boolean).join(' | ') || null,
            workplaceType: str(j.workplaceType) ?? (j.isRemote ? 'Remote' : null), employmentType: str(j.employmentType),
            postedAt: toIso(j.publishedAt), updatedAt: null, jobUrl: str(j.jobUrl), applyUrl: str(j.applyUrl),
            descriptionSnippet: withText ? cleanSnippet(j.descriptionPlain ?? j.descriptionHtml) : null, scrapedAt: t,
        }));
    }
    // Recruitee: recruiter contact fields (for example mailbox_email) are deliberately never read.
    const data = await politeJson<R>(`https://${slug}.recruitee.com/api/offers/`);
    return (data?.offers ?? []).map((j: R): Job => ({
        provider, company: slug, companyName: str(j.company_name), jobId: String(j.id), title: str(j.title) ?? '',
        department: str(j.department), team: null, location: str(j.location) ?? str([j.city, j.country].filter(Boolean).join(', ')),
        workplaceType: j.remote ? 'Remote' : j.hybrid ? 'Hybrid' : j.on_site ? 'On-site' : null, employmentType: str(j.employment_type_code),
        postedAt: toIso(j.published_at), updatedAt: toIso(j.updated_at), jobUrl: str(j.careers_url), applyUrl: str(j.careers_apply_url),
        descriptionSnippet: withText ? cleanSnippet(j.description) : null, scrapedAt: t,
    }));
}

const matchesAny = (text: string | null, words: string[]) => !words.length || words.some((w) => (text ?? '').toLowerCase().includes(w.toLowerCase()));

await Actor.init();
try {
    const input = (await Actor.getInput<Input>()) ?? ({} as Input);
    const companies = (input.companies ?? []).filter((c) => typeof c === 'string' && c.trim());
    if (!companies.length) throw new Error('Input "companies" is empty. Add at least one item such as "greenhouse:airbnb".');
    const titleKw = (input.titleKeywords ?? []).filter(Boolean);
    const locKw = (input.locationKeywords ?? []).filter(Boolean);
    const maxItems = Math.max(1, Math.min(input.maxItems ?? 1000, 100_000));
    const withText = input.includeDescriptionSnippet !== false;
    const seen = input.onlyNewSinceLastRun ? await openSeenState('career-site-jobs-state', companies.map((c) => c.trim().toLowerCase()).sort()) : null;

    let pushed = 0;
    outer: for (const raw of companies) {
        const parsed = parseCompany(raw);
        if (!parsed) {
            log.warning(`Not recognised, skipped: "${raw}". Use "greenhouse:<slug>", "lever:<slug>", "ashby:<slug>", "recruitee:<slug>" or a career-page URL.`);
            continue;
        }
        const jobs = await fetchJobs(parsed.provider, parsed.slug, withText);
        log.info(`${parsed.provider}:${parsed.slug} returned ${jobs.length} open jobs`);
        for (const job of jobs) {
            if (!matchesAny(job.title, titleKw) || !matchesAny(job.location, locKw)) continue;
            const key = `${job.provider}:${job.company}:${job.jobId}`;
            if (seen?.has(key)) continue;
            const res = await Actor.pushData(job, 'job-listing');
            seen?.add(key);
            pushed++;
            if (pushed >= maxItems || res?.eventChargeLimitReached) {
                if (res?.eventChargeLimitReached) log.info('Your maximum charge for this run was reached. Stopping.');
                break outer;
            }
        }
    }
    await seen?.save();
    log.info(`Done. ${pushed} job listings saved.`);
    if (!pushed) log.warning('No jobs matched. Check the company slugs and keyword filters.');
    await Actor.exit();
} catch (e) {
    await Actor.fail((e as Error).message);
}
