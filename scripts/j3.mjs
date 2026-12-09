import { writeFileSync } from 'node:fs';
writeFileSync('scripts/jobs3.json', JSON.stringify([
 ['Trending searches (daily, by country)', String.raw`trending (now|searches)|daily trends|trending topics`],
 ['Google Play app details', String.raw`google play|play store`],
 ['GitHub trending', String.raw`github trending`],
 ['Product price/availability monitor', String.raw`price (monitor|tracker|watch)|price change|stock (monitor|checker)|availability`],
 ['URL metadata / Open Graph', String.raw`metadata|open ?graph|link preview|meta (data|extract)`],
 ['Company enrichment from domain', String.raw`company enrich|domain to company|website enrich|company (data|info) from (domain|website)|firmographic`],
 ['Pricing page / SaaS pricing tracker', String.raw`pricing page|saas pricing|competitor pric`],
 ['Hiring signals / job count by company', String.raw`hiring signal|jobs? (count|by company)|who.?s hiring|hiring`],
 ['YouTube / Amazon / multi autocomplete', String.raw`autocomplete|suggestions? scraper|keyword suggest`],
 ['Google Ads Transparency', String.raw`ads transparency|google ads`],
 ['Remote jobs', String.raw`remote ?ok|remotive|we ?work ?remotely|remote jobs?|himalayas|arbeitnow|jobicy`],
]));
