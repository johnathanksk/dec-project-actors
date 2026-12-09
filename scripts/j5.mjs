import { writeFileSync } from 'node:fs';
writeFileSync('scripts/jobs5.json', JSON.stringify([
 ['Workday career sites', String.raw`workday`],
 ['Visa sponsor / H1B employers', String.raw`h-?1b|visa sponsor|sponsor licen|\blca\b`],
 ['MyCareersFuture / SG jobs', String.raw`mycareersfuture|jobstreet|singapore jobs`],
 ['SSL / DNS / uptime checker', String.raw`ssl (expir|check)|certificate (expir|check)|dns (lookup|records|checker)|uptime`],
 ['Salary data', String.raw`salary|salaries|levels\.fyi`],
 ['EU / Europe job boards', String.raw`stepstone|arbeitsagentur|bundesagentur|welcome to the jungle|jobindex|pole emploi|france travail|infojobs`],
 ['Hacker News who is hiring', String.raw`who.?is.?hiring`],
 ['Startup jobs (Wellfound, YC jobs)', String.raw`wellfound|angel\.?list|yc jobs|work at a startup|startup jobs`],
]));
