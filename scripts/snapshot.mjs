// Weekly public data snapshots for the GitHub Pages site.
// Aggregate facts only: no job listings are republished and no personal data is kept.
// Usage: node scripts/snapshot.mjs <siteDir> <historyDir>
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [siteDir = 'site', historyDir = 'history'] = process.argv.slice(2);
const UA = 'DecProjectActors/1.0 (+https://github.com/johnathanksk/dec-project-actors)';
const STORE = 'https://apify.com/orcaline';
const lastHit = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function polite(url, as = 'json') {
    const host = new URL(url).host;
    const wait = (lastHit.get(host) ?? 0) + 1100 - Date.now();
    if (wait > 0) await sleep(wait);
    lastHit.set(host, Date.now());
    try {
        const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(60_000) });
        if (!res.ok) return null;
        return as === 'json' ? await res.json() : await res.text();
    } catch {
        return null;
    }
}

function isoWeek(d = new Date()) {
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = t.getUTCFullYear();
    const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86_400_000 + 1) / 7);
    return `${y}-W${String(w).padStart(2, '0')}`;
}

const week = isoWeek();
const since = Date.now() - 7 * 86_400_000;
const norm = (s) => (s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const count = (arr) => {
    const m = new Map();
    for (const x of arr) if (x) m.set(x, (m.get(x) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim();
const plain = (s) => (s ?? '').replace(/\s*[\u2013\u2014]\s*/g, ' - ').trim();

// ---------- Remote hiring snapshot ----------
async function remoteJobs() {
    const jobs = [];
    const ro = await polite('https://remoteok.com/api');
    for (const j of Array.isArray(ro) ? ro.slice(1) : []) {
        const t = Date.parse(j.date);
        if (!(t >= since)) continue;
        jobs.push({ source: 'Remote OK', company: plain(j.company), title: plain(j.position), tags: j.tags ?? [], region: plain(j.location) || 'Anywhere', salaryMin: Number(j.salary_min) || null, salaryMax: Number(j.salary_max) || null });
    }
    let cursor = null;
    for (let i = 0; i < 20; i++) {
        const data = await polite('https://jobicy.com/api/jobs?count=100' + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''));
        const list = data?.jobs ?? data?.data ?? [];
        if (!list.length) break;
        let older = false;
        for (const j of list) {
            const t = Date.parse(j.pubDate ?? j.publishedAt ?? j.date);
            if (!(t >= since)) { older = true; continue; }
            jobs.push({ source: 'Jobicy', company: plain(j.companyName), title: plain(j.jobTitle), tags: [].concat(j.jobIndustry ?? []).map(String), region: plain(j.jobGeo) || 'Anywhere', salaryMin: Number(j.annualSalaryMin) || null, salaryMax: Number(j.annualSalaryMax) || null });
        }
        cursor = data?.nextCursor ?? data?.cursor ?? data?.meta?.nextCursor ?? null;
        if (!cursor || older) break;
    }
    const rss = await polite('https://weworkremotely.com/remote-jobs.rss', 'text');
    for (const item of (rss ?? '').split('<item>').slice(1)) {
        const get = (tag) => { const m = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`)); return m ? decode(m[1]) : ''; };
        const t = Date.parse(get('pubDate'));
        if (!(t >= since)) continue;
        const full = get('title');
        const at = full.indexOf(':');
        jobs.push({ source: 'We Work Remotely', company: plain(at > 0 ? full.slice(0, at) : ''), title: plain(at > 0 ? full.slice(at + 1) : full), tags: [get('category')].filter(Boolean), region: plain(get('region')) || 'Anywhere', salaryMin: null, salaryMax: null });
    }
    const seen = new Set();
    return jobs.filter((j) => {
        const k = norm(j.company) + '|' + norm(j.title);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
    });
}

function remotePage(jobs) {
    const bySource = count(jobs.map((j) => j.source));
    const tags = count(jobs.flatMap((j) => j.tags.map((t) => norm(t))).filter((t) => t && t.length < 30 && !/^(full time|part time|contract|freelance|internship|temporary|remote)$/.test(t))).slice(0, 15);
    const companies = count(jobs.map((j) => j.company)).slice(0, 15);
    const regions = count(jobs.map((j) => {
        const r = j.region.toLowerCase();
        if (/anywhere|worldwide|global/.test(r)) return 'Anywhere';
        if (/\b(us|usa|united states|america)\b/.test(r)) return 'United States';
        if (/europe|\beu\b|emea|uk|germany|france|spain|netherlands/.test(r)) return 'Europe and UK';
        if (/canada/.test(r)) return 'Canada';
        if (/latam|latin|brazil|mexico/.test(r)) return 'Latin America';
        if (/asia|apac|india|philippines|singapore|australia/.test(r)) return 'Asia Pacific';
        return 'Other or several regions';
    }));
    const salaries = jobs.filter((j) => j.salaryMin && j.salaryMax && j.salaryMax >= j.salaryMin && j.salaryMin >= 10_000 && j.salaryMax <= 1_000_000).map((j) => (j.salaryMin + j.salaryMax) / 2).sort((a, b) => a - b);
    const median = salaries.length ? Math.round(salaries[Math.floor(salaries.length / 2)] / 1000) : null;
    const pct = (n) => `${Math.round((100 * n) / Math.max(1, jobs.length))}%`;
    const table = (rows, head) => `| ${head[0]} | ${head[1]} |\n|---|---|\n` + rows.map(([k, v]) => `| ${k.replace(/\|/g, '/')} | ${v} |`).join('\n');
    return `---
title: "Remote hiring snapshot, ${week}"
description: "${jobs.length} remote jobs posted in the last 7 days across Remote OK, Jobicy and We Work Remotely: top skills, top hiring companies, regions and salaries."
---

# Remote hiring snapshot, ${week}

**${jobs.length} remote jobs** were posted in the 7 days to ${new Date().toISOString().slice(0, 10)}, after removing the same job posted on more than one board.

## Where they came from

${table(bySource, ['Board', 'Jobs'])}

## Most common skills and categories

${table(tags, ['Skill or category', 'Jobs'])}

## Companies posting the most remote jobs

${table(companies, ['Company', 'Jobs'])}

## Where candidates can be based

${table(regions.map(([k, v]) => [k, `${v} (${pct(v)})`]), ['Region', 'Jobs'])}

## Salaries

${salaries.length} jobs (${pct(salaries.length)}) published a salary range.${median ? ` The median midpoint was about **US$${median}k a year**.` : ''}

## Get the raw feed

These numbers come from the same public feeds as the [Remote Jobs Scraper](${STORE}/remote-jobs) on Apify. It returns every job as a clean record, deduplicated, with an only-new mode for daily alerts. US$1.00 per 1,000 jobs.

*Sources: [Remote OK](https://remoteok.com), [Jobicy](https://jobicy.com) and [We Work Remotely](https://weworkremotely.com), credited as their terms ask. Aggregate counts only; no listings are republished.*

[All snapshots](../)
`;
}

// ---------- Startup hiring tracker ----------
const COMPANIES = [
    ['greenhouse', 'airbnb', 'Airbnb'], ['greenhouse', 'stripe', 'Stripe'], ['greenhouse', 'discord', 'Discord'], ['greenhouse', 'figma', 'Figma'],
    ['greenhouse', 'dropbox', 'Dropbox'], ['greenhouse', 'reddit', 'Reddit'], ['greenhouse', 'pinterest', 'Pinterest'], ['greenhouse', 'duolingo', 'Duolingo'],
    ['greenhouse', 'gitlab', 'GitLab'], ['greenhouse', 'databricks', 'Databricks'], ['greenhouse', 'cloudflare', 'Cloudflare'], ['greenhouse', 'twitch', 'Twitch'],
    ['greenhouse', 'lyft', 'Lyft'], ['greenhouse', 'instacart', 'Instacart'], ['greenhouse', 'asana', 'Asana'], ['greenhouse', 'airtable', 'Airtable'],
    ['greenhouse', 'anthropic', 'Anthropic'], ['greenhouse', 'brex', 'Brex'], ['greenhouse', 'gusto', 'Gusto'], ['greenhouse', 'vercel', 'Vercel'],
    ['greenhouse', 'checkr', 'Checkr'], ['greenhouse', 'flexport', 'Flexport'], ['lever', 'palantir', 'Palantir'], ['lever', 'matchgroup', 'Match Group'],
    ['ashby', 'ramp', 'Ramp'], ['ashby', 'openai', 'OpenAI'], ['ashby', 'notion', 'Notion'], ['ashby', 'linear', 'Linear'], ['ashby', 'replit', 'Replit'],
    ['ashby', 'perplexity', 'Perplexity'], ['ashby', 'supabase', 'Supabase'], ['ashby', 'posthog', 'PostHog'], ['ashby', 'clickhouse', 'ClickHouse'],
];

async function openRoles() {
    const out = [];
    const top = (arr, n = 6) => count(arr.map((x) => (x ?? '').trim()).filter(Boolean)).slice(0, n);
    for (const [p, slug, name] of COMPANIES) {
        let jobs = null;
        if (p === 'greenhouse') {
            const d = await polite(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
            jobs = d?.jobs?.map((j) => ({ location: j.location?.name, team: j.departments?.[0]?.name, remote: /remote/i.test(j.location?.name ?? '') })) ?? null;
        }
        if (p === 'lever') {
            const d = await polite(`https://api.lever.co/v0/postings/${slug}?mode=json`);
            jobs = Array.isArray(d) ? d.map((j) => ({ location: j.categories?.location, team: j.categories?.department ?? j.categories?.team, remote: j.workplaceType === 'remote' || /remote/i.test(j.categories?.location ?? '') })) : null;
        }
        if (p === 'ashby') {
            const d = await polite(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
            jobs = d?.jobs?.filter((j) => j.isListed !== false).map((j) => ({ location: j.location, team: j.department, remote: !!j.isRemote || /remote/i.test(j.location ?? '') })) ?? null;
        }
        out.push({
            name, slug, provider: p,
            openRoles: jobs ? jobs.length : null,
            remoteRoles: jobs ? jobs.filter((j) => j.remote).length : null,
            topLocations: jobs ? top(jobs.map((j) => j.location)) : [],
            topTeams: jobs ? top(jobs.map((j) => j.team)) : [],
        });
    }
    return out;
}

function trackerPage(rows, prev) {
    const prevBy = new Map((prev ?? []).map((r) => [r.slug, r.openRoles]));
    const live = rows.filter((r) => r.openRoles !== null).sort((a, b) => b.openRoles - a.openRoles);
    const total = live.reduce((s, r) => s + r.openRoles, 0);
    const delta = (r) => {
        const p = prevBy.get(r.slug);
        if (p === undefined || p === null) return 'new';
        const d = r.openRoles - p;
        return d === 0 ? '0' : d > 0 ? `+${d}` : `${d}`;
    };
    const movers = live.filter((r) => typeof prevBy.get(r.slug) === 'number').map((r) => [r, r.openRoles - prevBy.get(r.slug)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5);
    return `---
title: "Startup hiring tracker, ${week}"
description: "Open roles this week at ${live.length} well-known tech companies, from their public Greenhouse, Lever and Ashby job boards, with week-over-week change."
---

# Startup hiring tracker, ${week}

**${total.toLocaleString('en-US')} open roles** across ${live.length} well-known tech companies, counted from their public job boards on ${new Date().toISOString().slice(0, 10)}.

${movers.length ? `## Biggest moves since last week\n\n${movers.map(([r, d]) => `- **${r.name}**: ${d > 0 ? '+' : ''}${d} roles (now ${r.openRoles})`).join('\n')}\n` : 'Week-over-week change appears from next week.\n'}
## All companies

| Company | Open roles | Change vs last week | Board |
|---|---|---|---|
${live.map((r) => `| [${r.name}](../companies/${r.slug}.html) | ${r.openRoles} | ${delta(r)} | ${r.provider} |`).join('\n')}

## Track any company yourself

Every number here comes from the same public job-board APIs as the [Career Site Jobs Scraper](${STORE}/career-site-jobs) on Apify. Point it at any companies on Greenhouse, Lever, Ashby or Recruitee and get every open job as a clean record, with an only-new mode for daily alerts. US$1.00 per 1,000 jobs.

*Counts only; no job listings are republished.*

[All snapshots](../)
`;
}

// ---------- Run ----------
mkdirSync(join(siteDir, 'remote-hiring'), { recursive: true });
mkdirSync(join(siteDir, 'hiring-tracker'), { recursive: true });
mkdirSync(historyDir, { recursive: true });

const remote = await remoteJobs();
console.log(`remote jobs in last 7 days: ${remote.length}`);
const roles = await openRoles();
console.log(`companies counted: ${roles.filter((r) => r.openRoles !== null).length}/${roles.length}`);

const histFile = join(historyDir, 'open-roles.json');
const history = existsSync(histFile) ? JSON.parse(readFileSync(histFile, 'utf8')) : {};
const prevWeek = Object.keys(history).filter((w) => w < week).sort().at(-1);
history[week] = roles;
writeFileSync(histFile, JSON.stringify(history, null, 1) + '\n');
const remoteHistFile = join(historyDir, 'remote-hiring.json');
const remoteHistory = existsSync(remoteHistFile) ? JSON.parse(readFileSync(remoteHistFile, 'utf8')) : {};
remoteHistory[week] = { jobs: remote.length };
writeFileSync(remoteHistFile, JSON.stringify(remoteHistory, null, 1) + '\n');

const rPage = remotePage(remote);
const tPage = trackerPage(roles, prevWeek ? history[prevWeek] : null);
writeFileSync(join(siteDir, 'remote-hiring', `${week}.md`), rPage);
writeFileSync(join(siteDir, 'hiring-tracker', `${week}.md`), tPage);

const weeks = Object.keys(history).sort().reverse();
writeFileSync(join(siteDir, 'index.md'), `---
title: "Open hiring data, updated weekly"
description: "Free weekly snapshots of remote hiring and startup open roles, built from public job boards."
---

# Open hiring data, updated weekly

Free weekly snapshots built from public job boards. Aggregate counts only, no personal data.

## Latest

- [Remote hiring snapshot, ${week}](remote-hiring/${week}.html): ${remote.length} remote jobs posted this week, top skills, companies, regions and salaries.
- [Startup hiring tracker, ${week}](hiring-tracker/${week}.html): open roles at ${roles.filter((r) => r.openRoles !== null).length} well-known tech companies, week over week.

## Explore

- [Which tech companies are hiring?](companies/): one page per company with locations, teams, remote share and weekly trend.
- [Guides](guides/): how to get public job-board, remote job, Shopify, URL and app store data.

## Archive

${weeks.map((w) => `- ${w}: [remote hiring](remote-hiring/${w}.html), [startup hiring tracker](hiring-tracker/${w}.html)`).join('\n')}

## The tools behind it

Built with small open-source data tools on Apify:

- [Career Site Jobs Scraper](${STORE}/career-site-jobs): every open job from companies on Greenhouse, Lever, Ashby and Recruitee.
- [Remote Jobs Scraper](${STORE}/remote-jobs): remote jobs from three boards, deduplicated.
- [Bulk URL Status & Redirect Checker](${STORE}/url-status-checker)
- [Shopify Product & Price Scraper](${STORE}/shopify-products)
- [App Store & Google Play Scraper](${STORE}/app-listing-details)

Source code: [github.com/johnathanksk/dec-project-actors](https://github.com/johnathanksk/dec-project-actors). Built and run by Johnathan Khoo.
`);
console.log(`wrote site for ${week}`);

// ---------- Search engines: dataset markup, JSON downloads, stable URLs, sitemap ----------
const SITE = 'https://johnathanksk.github.io/dec-project-actors';
mkdirSync(join(siteDir, 'data'), { recursive: true });
const liveRoles = roles.filter((r) => r.openRoles !== null).map(({ name, provider, openRoles }) => ({ company: name, board: provider, openRoles }));
writeFileSync(join(siteDir, 'data', `open-roles-${week}.json`), JSON.stringify({ week, countedOn: new Date().toISOString().slice(0, 10), companies: liveRoles }, null, 1) + '\n');
writeFileSync(join(siteDir, 'data', `remote-hiring-${week}.json`), JSON.stringify({ week, remoteJobsLast7Days: remote.length }, null, 1) + '\n');

// schema.org Dataset markup makes the pages eligible for Google Dataset Search.
const datasetLd = (name, description, path, file) => `<script type="application/ld+json">
${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name,
    description,
    url: `${SITE}/${path}`,
    temporalCoverage: `${new Date(since).toISOString().slice(0, 10)}/${new Date().toISOString().slice(0, 10)}`,
    isAccessibleForFree: true,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    creator: { '@type': 'Person', name: 'Johnathan Khoo' },
    keywords: ['job market', 'hiring', 'open roles', 'remote jobs', 'tech companies'],
    distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${SITE}/data/${file}` }],
}, null, 1)}
</script>
`;
const withLd = (page, ld) => page.replace(/\n---\n\n/, `\n---\n\n${ld}\n`);
const trackerLd = datasetLd(`Open roles at ${liveRoles.length} tech companies, ${week}`, `Weekly count of open roles at ${liveRoles.length} well-known tech companies from their public Greenhouse, Lever and Ashby job boards.`, `hiring-tracker/${week}.html`, `open-roles-${week}.json`);
const remoteLd = datasetLd(`Remote hiring snapshot, ${week}`, `Remote jobs posted in the last 7 days across Remote OK, Jobicy and We Work Remotely, deduplicated, with skills, companies, regions and salary coverage.`, `remote-hiring/${week}.html`, `remote-hiring-${week}.json`);
writeFileSync(join(siteDir, 'hiring-tracker', `${week}.md`), withLd(tPage, trackerLd));
writeFileSync(join(siteDir, 'remote-hiring', `${week}.md`), withLd(rPage, remoteLd));
// Stable "latest" URLs that keep their search ranking week after week.
writeFileSync(join(siteDir, 'hiring-tracker', 'index.md'), withLd(tPage, trackerLd).replace('[All snapshots](../)', `[All snapshots](../) · permanent link to this week: [${week}](${week}.html)`));
writeFileSync(join(siteDir, 'remote-hiring', 'index.md'), withLd(rPage, remoteLd).replace('[All snapshots](../)', `[All snapshots](../) · permanent link to this week: [${week}](${week}.html)`));
writeFileSync(join(siteDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

writeFileSync(join(siteDir, '_config.yml'), `title: Open hiring data
description: Free weekly snapshots of remote hiring and startup open roles, built from public job boards.
theme: jekyll-theme-cayman
url: https://johnathanksk.github.io
baseurl: /dec-project-actors
plugins:
  - jekyll-sitemap
  - jekyll-seo-tag
`);

// IndexNow: a public verification file so search engines accept our "pages changed" pings. Not a secret.
export const INDEXNOW_KEY = '14d01e98da18513d0093b0d1236dc2b5';
writeFileSync(join(siteDir, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
writeFileSync(join(siteDir, 'indexnow-urls.json'), JSON.stringify([
    `${SITE}/`, `${SITE}/hiring-tracker/`, `${SITE}/remote-hiring/`,
    `${SITE}/hiring-tracker/${week}.html`, `${SITE}/remote-hiring/${week}.html`,
]));

// ---------- Per-company pages: "is <company> hiring" answered with real weekly data ----------
mkdirSync(join(siteDir, 'companies'), { recursive: true });
const boardName = { greenhouse: 'Greenhouse', lever: 'Lever', ashby: 'Ashby' };
const companyRows = roles.filter((r) => r.openRoles !== null).sort((a, b) => b.openRoles - a.openRoles);
for (const r of companyRows) {
    const past = Object.keys(history).sort().map((w) => [w, (history[w].find((x) => x.slug === r.slug) ?? {}).openRoles]).filter(([, n]) => typeof n === 'number');
    const prevN = past.length > 1 ? past.at(-2)[1] : null;
    const change = prevN === null ? 'First week tracked; change appears next week.' : r.openRoles === prevN ? 'No change from last week.' : `${r.openRoles > prevN ? 'Up' : 'Down'} ${Math.abs(r.openRoles - prevN)} from last week (${prevN}).`;
    const remotePct = r.openRoles ? Math.round((100 * (r.remoteRoles ?? 0)) / r.openRoles) : 0;
    const t = (rows, head) => rows.length ? `| ${head} | Open roles |\n|---|---|\n` + rows.map(([k, v]) => `| ${k.replace(/\|/g, '/')} | ${v} |`).join('\n') : '_Not published on this board._';
    const ld = datasetLd(`${r.name} open roles, ${week}`, `Weekly count of open roles at ${r.name} from its public ${boardName[r.provider]} job board, with locations, teams and remote share.`, `companies/${r.slug}.html`, `open-roles-${week}.json`);
    writeFileSync(join(siteDir, 'companies', `${r.slug}.md`), `---
title: "Is ${r.name} hiring? ${r.openRoles} open roles this week"
description: "${r.name} has ${r.openRoles} open roles on its ${boardName[r.provider]} job board this week (${week}): top locations, teams and remote share, updated every Monday."
---

${ld}
# Is ${r.name} hiring? ${r.openRoles} open roles this week

**${r.openRoles} open roles** on ${r.name}'s public ${boardName[r.provider]} job board, counted on ${new Date().toISOString().slice(0, 10)}. ${change}

**Remote:** ${r.remoteRoles ?? 0} of ${r.openRoles} roles (${remotePct}%) mention remote work.

## Where the roles are

${t(r.topLocations, 'Location')}

## Which teams are hiring

${t(r.topTeams, 'Team')}

## Week by week

| Week | Open roles |
|---|---|
${past.map(([w, n]) => `| ${w} | ${n} |`).join('\n')}

## Get ${r.name}'s new jobs automatically

The [Career Site Jobs Scraper](${STORE}/career-site-jobs) returns every ${r.name} job as a clean record (title, team, location, link) and can send only the new ones each day. Use \`${r.provider}:${r.slug}\` as the input. About US$1 per 1,000 jobs.

[All companies](./) · [Startup hiring tracker](../hiring-tracker/) · [Remote hiring snapshot](../remote-hiring/)
`);
}
writeFileSync(join(siteDir, 'companies', 'index.md'), `---
title: "Which tech companies are hiring? Open roles at ${companyRows.length} companies"
description: "Open roles this week at ${companyRows.length} well-known tech companies, each with its own page: locations, teams, remote share and weekly trend."
---

# Which tech companies are hiring?

Open roles this week (${week}) at ${companyRows.length} companies, from their public job boards. Click a company for locations, teams, remote share and its weekly trend.

| Company | Open roles | Remote |
|---|---|---|
${companyRows.map((r) => `| [${r.name}](${r.slug}.html) | ${r.openRoles} | ${r.openRoles ? Math.round((100 * (r.remoteRoles ?? 0)) / r.openRoles) : 0}% |`).join('\n')}

[Home](../)
`);
writeFileSync(join(siteDir, 'indexnow-urls.json'), JSON.stringify([
    `${SITE}/`, `${SITE}/hiring-tracker/`, `${SITE}/remote-hiring/`, `${SITE}/companies/`,
    ...companyRows.map((r) => `${SITE}/companies/${r.slug}.html`),
]));
console.log(`wrote ${companyRows.length} company pages`);
