# Compliance: career-site-jobs

Checked 9 Dec 2026, before code was written.

## Sources

| Source | Endpoint | robots.txt (user-agent *) | Terms / access | Decision |
|---|---|---|---|---|
| Greenhouse | `boards-api.greenhouse.io/v1/boards/<slug>/jobs` | Only `/embed/` disallowed | Public Job Board API, documented by Greenhouse for public use, no key | Use |
| Lever | `api.lever.co/v0/postings/<slug>?mode=json` | `Allow: /`, `Crawl-delay: 1` | Public Postings API, documented by Lever, no key | Use, 1 request per second |
| Ashby | `api.ashbyhq.com/posting-api/job-board/<slug>` | robots.txt returns 401, treated as no rules | Public Job Posting API, documented by Ashby, no key | Use |
| Recruitee | `<slug>.recruitee.com/api/offers/` | Checked per company at run time | Public Careers Site API, no key | Use, but drop contact fields |
| SmartRecruiters | `api.smartrecruiters.com` | `Disallow: /` | n/a | **Excluded** |
| Workable | `apply.workable.com` widget API | Allowed | Endpoint returned 404 | Not supported in v1 |

The Actor also re-checks robots.txt for every host at run time (`src/common.ts`, `robotsAllowed`). A 5xx or unreachable robots.txt means the host is skipped.

## Hard-rule checks

- **No logins, paywalls, CAPTCHAs or bypass:** all endpoints are unauthenticated public APIs. No proxies are used. A 403 is logged and not retried.
- **Polite rate:** at least 1 second between requests to the same host (more if the crawl delay says so), 2 retries with backoff on 429 or 5xx.
- **No personal data:** the Actor never reads Recruitee's `mailbox_email` or other contact fields. Description snippets have emails and phone numbers stripped. A test over 1,000 records found 0 email addresses. Company names are kept, as the rules allow.
- **Facts only:** descriptions are cut to 300 characters. No images.
- **No financial-market data:** job listings only.
- **Temasek portfolio:** Johnathan confirmed on 9 Dec 2026 that Temasek has no objection. Users choose the companies; the Actor fetches job-board APIs, not company websites.

## Tests (9 Dec 2026, local, Node 24)

| Test | Result |
|---|---|
| Prefilled input (airbnb, palantir, ramp) | 681 jobs in 8.1 s, non-empty, well under 5 minutes |
| Recruitee + URL inputs + bad slug + unrecognised input | 43 jobs after title filter; bad inputs logged as warnings, run succeeded |
| onlyNewSinceLastRun, second run | 0 new jobs, as expected |
| 1,000-result cost test (5 companies) | 1,000 jobs in 12.9 s locally; dataset 0.9 MB |

**Cost estimate per 1,000 results on Apify:** about 25 s at 256 MB including start-up, which is 0.0018 compute units (about US$0.001), plus under US$0.01 for dataset writes and transfer. **Total under US$0.02.** Price US$1.00 per 1,000 is over 50 times cost. The cost will be re-measured from the first platform run and recorded here.

## First platform run (9 Dec 2026, Apify, 256 MB, health check on prefilled input)

669 jobs in 42 s, platform usage US$0.0038, so about US$0.006 per 1,000 jobs including start-up. Price US$1.00 per 1,000 is about 170 times cost.
