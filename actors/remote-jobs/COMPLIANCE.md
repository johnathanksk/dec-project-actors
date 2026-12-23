# Compliance: remote-jobs

Checked 9 Dec 2026, before code was written.

## Sources

| Source | Endpoint | robots.txt (user-agent *) | Terms / access | Decision |
|---|---|---|---|---|
| Remote OK | `remoteok.com/api` | `Allow: /`. Content-Signal `search=yes, ai-train=no, use=reference` (no AI use here) | Public API, no key. The API's first element and the site legal page require a link back to the listing on Remote OK and naming Remote OK as the source; the logo must not be used | **Use**, 1 request per run. Element 0 (legal notice) skipped. Every record carries `source` and `sourceUrl` (the Remote OK listing URL). Logos never read |
| Jobicy | `jobicy.com/api/jobs` (the documented unified endpoint; `/api/v2/remote-jobs` is now marked legacy) | `/api/` not disallowed. `/feed$` is disallowed and is not used | Public API, no key. Terms ask for clear credit with a direct link, apply links kept pointing to Jobicy, expired jobs removed; redistribution allowed with credit; sync passes no more than once an hour | **Use**, 100 per page, cursor paging (max 30 pages, about 17 in practice). Jobs past `expiryDate` dropped. `jobUrl` is the Jobicy page. README asks users to schedule hourly or less often |
| We Work Remotely | `weworkremotely.com/remote-jobs.rss` and 10 `/categories/*.rss` feeds linked from the home page | `Allow: /`; only admin and account paths disallowed | Public RSS, no key. Terms and conditions page has no clause on scraping, crawling or RSS reuse. Feed `ttl` is 60 minutes | **Use**, 11 requests per run. Items past `expires_at` dropped. `sourceUrl` is the listing GUID. Logo `media:content` and `img` tags never output |
| Remotive | `remotive.com/api/remote-jobs` | `Disallow: /api/*` | Published API asks for attribution and low call frequency, but robots.txt disallows the path | **Dropped** (robots.txt) |
| Himalayas | `himalayas.app/jobs/api` | Allowed (only search and `page=` paths disallowed) | API terms (himalayas.app/terms, API users clause (c)) say jobs may be shown only on your own sites and must not be passed to third parties such as other job boards or aggregators. Selling the data to Apify users would break this | **Dropped** (terms) |
| Arbeitnow | `arbeitnow.com/api/job-board-api` | Allowed | API page says it is free, but asks commercial users to get in touch and agree a monthly fee. A paid Actor is commercial use | **Dropped** (terms; could be added after an agreement with Arbeitnow) |

The Actor also re-checks robots.txt for every host at run time (`src/common.ts`, `robotsAllowed`, used by both `politeJson` and the new `politeText`). A 5xx or unreachable robots.txt means the host is skipped. If a source fails, the run logs a warning and carries on with the others.

## Hard-rule checks

- **No logins, paywalls, CAPTCHAs or bypass:** all endpoints are unauthenticated public APIs or RSS feeds. No proxies. A 403 is logged and not retried.
- **Polite rate:** at least 1 second between requests to the same host (more if the crawl delay says so), 2 retries with backoff on 429 or 5xx. A full run makes about 29 requests in total (1 Remote OK, up to 17 Jobicy, 11 We Work Remotely, plus 3 robots.txt).
- **Attribution:** every record has `source` (board name) and `sourceUrl` (link to the listing on that board). README asks users to keep them when publishing.
- **No personal data:** no recruiter, poster or contact fields are read. Description snippets have emails and phone numbers stripped. Output scans found 0 email addresses across 1,000 and 3,876 records. Company names are kept, as the rules allow.
- **No images:** company logo fields (`company_logo`, `logo`, `companyLogo`, `media:content`) are never read; HTML in snippets is stripped. Scan found 0 image URLs in output.
- **Facts only:** descriptions are cut to 300 characters.
- **No financial-market data:** job listings only.

## Tests (9 Dec 2026, local, Node 24)

| Test | Result |
|---|---|
| `npm install`, `npx tsc --noEmit` | Pass, no type errors |
| Prefilled input (`engineer`, `marketing`, defaults) | 500 jobs (Remote OK 39, Jobicy 152, We Work Remotely 309) in 10.5 s, 47 cross-source duplicates removed, non-empty, well under 5 minutes |
| 1,000-result cost test (`*`, maxItems 1000) | 1,000 jobs (Remote OK 100, Jobicy 396, We Work Remotely 504) in 10.9 s; dataset 0.88 MB of JSON; 62 duplicates removed |
| Full run (`*`, maxItems 10000) | 3,876 unique jobs in 31.7 s, 285 duplicates removed, 794 with salary |
| Filters (one source, location `Anywhere`, 7 days, no snippet, maxItems 20) | 20 jobs, all matching |
| Empty `searchTerms` | Run fails with a clear message via `Actor.fail` |
| onlyNewSinceLastRun, run 1 then run 2 (`designer`) | 57 jobs, then 0 new jobs, as expected |
| Email scan (1,000 and 3,876 records) | 0 email addresses |

**Cost estimate per 1,000 results on Apify:** about 30 s at 256 MB including start-up, which is 0.0021 compute units (about US$0.001), plus under US$0.01 for dataset writes and transfer. **Total under US$0.02.** Price US$1.00 per 1,000 is over 50 times cost, well above the 2x floor. The cost will be re-measured from the first platform run and recorded here.

## Jobicy hourly limit (added 9 Dec 2026)

Jobicy's terms ask that syncs start at most once an hour. The Actor now enforces this in code: it stores the time of the last Jobicy read in the named key-value store `remote-jobs-state` (key `jobicy-last-sync`) and skips Jobicy if it was read less than 60 minutes earlier by the same account. Verified locally: a second run straight after the first logged the skip and returned 500 jobs from Remote OK and We Work Remotely.

## First platform run (9 Dec 2026, Apify, 256 MB, health check on prefilled input)

455 jobs in 54 s, platform usage US$0.0033, so about US$0.007 per 1,000 jobs including start-up. Price US$1.00 per 1,000 is about 140 times cost.

## excludeKeywords filter (added 23 Dec 2026)

New optional input `excludeKeywords`: drops jobs whose title or tags contain any listed word (case-insensitive substring). Default empty, so existing runs behave as before. Pricing and sources are unchanged. Checks: `npx tsc --noEmit` passes and the input schema parses. A live run was not possible from the cloud session (job board hosts are not reachable here), so the first Apify health run after deploy is the functional test.
