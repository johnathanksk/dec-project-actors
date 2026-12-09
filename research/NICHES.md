# Niche census, 9 Dec 2026

Source: public Store API, top 30,000 Actors by popularity, fetched 9 Dec 2026 (`research/store-snapshot-2026-12-09.json`, scripts in `scripts/`). "Users" means `totalUsers30Days`. Prices are the FREE-tier price of the primary event, per 1,000 results.

## Headline

Only 11 jobs passed all five tests, and 6 of those fall into categories Apify now calls crowded. Just 5 jobs pass every test and also sit outside the crowded list. Four of those five are job-listing feeds, so the top 5 is concentrated in one category. That is a real risk, and it is written down here rather than hidden by padding the list.

## 1. Re-check of the 9 Dec findings

| Measure | Brief said | Re-measured |
|---|---|---|
| Young Actors (85%+ of users in last 90 days) | 1,614 | 1,617 |
| Young reaching 10+ monthly users | 16% | 16.5% |
| Young reaching 30+ | 5% | 5.4% |
| Young reaching 100+ | 2% | 1.8% |
| Best categories for newcomers (share reaching 10 users) | 20 to 36% | Keywords 35.7%, competitors 27.5%, trends 27.2%, SEO 26.6%, news 26.6%, transcripts 21.6%, AI tools 20.6% |
| Worst categories | 4 to 13% | Events 12.7%, travel 8.2%, real estate 7.7%, local business 5.7%, automotive 4.2% |
| Job platforms (relevant below) | n/a | 18.0% (194 young Actors) |

The findings hold. Peatix, call-for-papers, MySkillsFuture and product recalls were not re-opened. MySkillsFuture's robots.txt also disallows everything.

## 2. Apify search change, 19 Nov 2026

Source: blog.apify.com/apify-store-search-update. In oversupplied categories, search now favours Actors with real usage. Low-usage Actors may not appear in search at all, even for their exact name. Categories are now assigned automatically from the README and output schema. The named crowded areas are social media, Google data, online stores and marketplaces, apps and code (App Store, GitHub), business data, and news, finance and monitoring. Job listings and developer utilities are not named. Apify's advice is to pick a specific job and to bring your own users through direct links.

Effect on this census: a job that would be tagged into a crowded area is ranked below every uncrowded job, even when its demand is higher.

## 3. Jobs that failed (so you can see what was ruled out)

| Job | Failed test | Evidence |
|---|---|---|
| Google autocomplete keyword ideas | Clean / feasibility | suggestqueries.google.com served Google's "Sorry" block page to a single polite request. Getting past it would need bypass. |
| Google Trends interest over time | Feasibility | `/trends/api/explore` returned 429 on the first request. Incumbents use proxies. |
| Google News | Clean | news.google.com robots.txt disallows everything except home, topics and stories. RSS is not allowed. |
| Bing and DuckDuckGo search or suggest | Clean | robots.txt disallows `/search` and `/*?` |
| Amazon autocomplete | Clean | completion.amazon.com robots.txt: `Disallow: /` |
| Apple data through the iTunes Search API | Clean | itunes.apple.com robots.txt disallows `/search*` and `/*/lookup?` |
| Naukri jobs | Clean | Demand is huge (2,996 users for the leader), but the site's terms forbid automated access and it is bot-protected |
| Hiring Cafe jobs | Room | Leader rated 5.0 on 14 reviews, priced at the median |
| Domain WHOIS / RDAP | Newcomer proof | No young Actor has 10 or more users |
| Tech stack detection | Newcomer proof | 9 young Actors, none with 10 or more users |
| Sitemap extraction | Demand | Top 5 total 123 users |
| RSS feed reader | Newcomer proof | No young Actor has 10 or more users |
| YC company directory | Newcomer proof | No young Actor has 10 or more users |
| MyCareersFuture / JobStreet SG | Newcomer proof | No young Actor has 10 or more users |
| Website screenshots | Feasibility | Needs a browser, not HTTP |
| Website to Markdown for LLMs | Clean | Output is the page's full copyrighted text. Demand is huge (apify/web-fetch has 42,891 users). |
| Academic papers (arXiv, OpenAlex) | Clean / demand | Author names are personal data. Clean sources reach 107 users in the top 5. |
| YouTube transcripts | Clean | YouTube terms forbid scraping |
| Backlinks, Semrush, Ahrefs metrics | Clean | Data sits behind logins and paywalls |
| Wayback, Stack Exchange, Steam, weather, GDELT, clinical trials, patents, grants, WordPress, Hugging Face | Demand | Top 5 total under 150 users |

## 4. Ranked table of 12 jobs

Tests: D = demand (top 5 combined users 150 or more), R = room, N = newcomer proof, F = feasibility, C = clean. Crowded = falls into a category Apify named. Costs assume about US$0.40 per compute unit at 256 MB (1 CU = 4 hours at 256 MB) plus data transfer. Every cost will be measured with a 1,000-result test before pricing.

| # | Job | Incumbents (users, rating/reviews, price per 1k) | Top-5 users | Room | Young proof | Niche median | Our price | Est. cost per 1k | Crowded | Compliance notes |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Company career-site job feed (Greenhouse, Lever, Ashby, Workable, Recruitee, SmartRecruiters) | fantastic-jobs/career-site-job-listing-api (1,675, 4.11/14, $12.00); jobo.world/ats-jobs-api (375, 4.58/3, $4.00); factpipe/ats-jobs-feed (257, none, $5.00); fantastic-jobs/career-site-job-listing-feed (242, 4.99/9, $2.50); yugenox/ats-jobs-search (222, none, $2.00) | 2,771 | Leader rated 4.11 and priced at 6x the median | pumpkinapi/ats-jobs-scraper (201); cleanrowdata/fresh-jobs-index (63); zinin/teamtailor-jobs-feed (18) | $2.00 | $1.00 | $0.02 | No | Official public job-board APIs. Greenhouse robots.txt blocks only `/embed/`. Lever allows all (crawl-delay 1). Output company, title, location, team, dates and URL. Description cut to 300 characters with emails and phone numbers removed. |
| 2 | Workday career-site job feed | factpipe/ats-jobs-feed (257, none, $5.00); fantastic-jobs/workday-jobs-api (189, 5.0/1, $2.00); glitchbound/workday-jobs-scraper (125, none, $2.00); johnvc/workday-careers-api (77, 5.0/1, $0.10); miladamirzadeh/workday-job-scraper-fast-edition (76, 4.88/4, $1.00) | 724 | Leader has 0 reviews and charges 2.5x the median | cleanrowdata/fresh-jobs-index (63) | $2.00 | $1.00 | $0.03 | No | Public JSON endpoint behind each tenant's public career page. myworkdayjobs.com serves no robots rules. Rules are checked per tenant at run time. Same field limits as #1. |
| 3 | Remote job aggregator from official feeds (Remotive, Remote OK, Himalayas, We Work Remotely RSS, Arbeitnow, Jobicy) | hirebase/remote-jobs (232, none, $5.00); memo23/remote-jobs-aggregator (224, 5.0/2, $1.99); inlifeprojects/himalayas-jobs-scraper (194, none, $1.00); benthepythondev/remote-jobs-aggregator (185, 5.0/1, $4.50); charliemorrisondev/remote-jobs-aggregator (112, none, $2.00) | 947 | Leader has 0 reviews and charges 2.5x the median | charliemorrisondev (112); aspen-technology-labs-inc/remote-jobs-api (103); glasswing/remote-jobs-scraper (53) | $2.00 | $1.00 | $0.01 | No | Every source publishes an API or feed. Remote OK and Remotive require a link back to the source, so it goes in every record. Remotive asks for a low call rate, so results are cached and Remotive is called at most 4 times a day. Jobicy robots.txt blocks `/feed$`, so its API is used instead. |
| 4 | Bulk URL status and redirect-chain checker | automation-lab/bulk-url-status-checker (92, none, $0.08); khadinakbar/broken-link-checker (37, none, $1.00); pvalyou/website-liveness-check (29, none, $1.00); jtpalms/url-status-checker (20, none, $1.50); logiover/bulk-url-status-checker (17, none, $2.50) | 195 | No incumbent has a review | jtpalms/url-status-checker (20) | $1.20 | $0.60 | $0.02 | Unclear: could be tagged "monitoring" | User-supplied URLs only, with HEAD falling back to GET. Robots.txt honoured per host. Collects no content, so it holds no personal data. Risk: the leader charges $0.08, so we compete on redirect-chain detail, not price. |
| 5 | Instahyre job listings (India tech jobs) | getascraper/instahyre-jobs-scraper (445, none, $1.05); s_actors/instahyre-jobs-scraper (57) | 502 | Leader has 0 reviews | s_actors/instahyre-jobs-scraper (57) | $1.05 | $0.50 | $0.03 | No | Robots.txt allows all and the public job API answered 200. **Conditional:** the terms page could not be read by a script, so it must be read by hand before any build. Drops recruiter names. |
| 6 | Competitor ad tracker (Google Ads Transparency Center) | scrapesage (1,599, 5.0/1, $2.00); silva95gustavo/google-ads-scraper (1,573, 4.97/20, $1.90); solidcode (565, 1.93/4, $1.50); memo23 cheerio (181, 5.0/6, $0.95); automation-lab (174, 5.0/2, $1.30) | 4,092 | Leader has 1 review, and #3 is rated 1.93 | domestic_buffalograss (106); clearpath (33); pumpkinapi (24) | $1.50 | $0.75 | $0.10 (unproven) | Yes (Google data) | No robots.txt (404). Page loads without login. **Conditional:** the HTTP-only RPC route needs a test, and some verified advertisers are individuals, so those records must be dropped. Ad images and ad text are left out. |
| 7 | App listing details for Google Play and the App Store (no reviews) | automation-lab/google-play-scraper (349, 5.0/3, $0.70); solidcode/google-play-apps-scraper (187, none, $0.60); curious_coder/google-play-scraper (178, 4.65/12, $0.30); automation-lab/apple-app-store-scraper (293, 5.0/1, $3.45) | 1,007 | Leaders have 1 to 3 reviews | yck69/app-store-scraper (66); ninhothedev/google-play-search-scraper (11) | $0.70 to $2.00 | $0.60 | $0.30 (Play pages are about 1.3 MB) | Yes (apps) | play.google.com allows `/store/apps/details`. apps.apple.com allows app pages but not `/api/`. Drops developer names when the developer is an individual. |
| 8 | GitHub repository search and stats | yck69/github-scraper (68, none, $2.50); automation-lab/github-trending-scraper (52, none, $1.00); dami_studio/github-scraper (45, 5.0/2, $0.90); fetch_cat (28, none, $0.23); automation-lab/github-scraper (24, 5.0/1, $0.70) | 217 | No reviews | yck69 (68); zinin/github-releases-scraper (18); zinin/github-pull-requests-scraper (15) | $2.20 | $1.10 | $0.02 | Yes (code) | Official REST API without a token. The unauthenticated limit is 60 calls an hour per IP, and Apify IPs are shared, so failure risk is high. Owner logins of personal accounts count as personal data and would be dropped. |
| 9 | Daily trending searches by country (Google Trends RSS) | automationnation/google-trends-scraper (407, none, $1.00); data_xplorer/google-trends-trending-now (215, 5.0/2, $1.00) | 686 | Leader has 0 reviews | automationnation (407, general Trends tool) | $2.00 | $1.00 | $0.01 | Yes (Google data) | `/trending/rss` is an official feed and is not blocked by robots.txt. It answered 200. About 20 items per country per day, so revenue per run is tiny. |
| 10 | Shopify store product catalogue (products.json) | autofacts/shopify (192, 4.19/7, $1.00); yck69/shopify-store-scraper (64, none, $2.00); apivault_labs/shopify-store-analyzer (59, 5.0/2, $13.00) | 452 | Leader rated 4.19 | yck69/shopify-store-scraper (64) | $2.00 | $1.00 | $0.02 | Yes (online stores) | Robots.txt is checked per store. Stores that answer 403 or show a bot challenge are skipped, never bypassed (a sample store returned 403). Product descriptions and images are left out. Each store needs a Temasek portfolio check. |
| 11 | Hacker News stories tracker | gentle_cloud/hacker-news-scraper (81, none, $0.20); ryanclinton/hackernews-search (32, none, $5.00); zinin/hacker-news-jobs-scraper (17); logiover (16); epctex (7, 5.0/7) | 153 | Leader has 0 reviews | zinin/hacker-news-jobs-scraper (17) | $3.50 | $1.75 | $0.02 | Yes (news) | Official Firebase API. Robots.txt allows `*.json`. Usernames and comment text are left out. Demand only just clears the 150 bar. |
| 12 | German Federal Employment Agency job search (near miss) | blackfalcondata/arbeitsagentur-jobs-feed (111, 5.0/2, $0.79); benthepythondev (60); crawloop (34); lexis-solutions (29, 5.0/18) | 434 | Leader has 2 reviews | **None young. Fails this test.** | $1.10 | $0.55 | $0.02 | No | Public job-search API. arbeitsagentur.de robots.txt allows all. Kept only as a reserve. |

## 5. Top 5 (build first)

1. **#1 Career-site job feed.** It has the most demand outside the crowded list, a weak leader (4.11 rating at 6x the median price) and a young Actor at 201 users.
2. **#3 Remote job aggregator.** Three young Actors already have 50 to 112 users, and every source is an official feed.
3. **#2 Workday job feed.** This is a narrow job with demand of 724, and it shares code with #1, which keeps 20 Dec achievable.
4. **#4 URL status and redirect checker.** It sits in a different category from the job feeds, so the bets are not all correlated. It costs almost nothing to run and is clean.
5. **#5 Instahyre jobs.** Its place depends on a manual read of the terms. If the terms forbid automated access, #6 (Ad Transparency) takes this place once its feasibility test passes.

Risk, stated plainly: four of the five are job feeds (18% newcomer success in that category). If job feeds as a group get no traction, the 10 Jan gate swap should bring in #6 and #7.

## 6. Reserves (7)

#6 Ad Transparency, #7 app listings, #9 trending searches, #10 Shopify catalogue, #8 GitHub, #11 Hacker News, #12 Arbeitsagentur (near miss).

## 7. Open checks before Step 2

- **Temasek portfolio:** temasek.com.sg returned 403 to automated fetches, so Claude could not read the published list. On 9 Dec 2026 Johnathan confirmed in chat that he had checked with Temasek and they have no objection to this project. **Status: cleared by Johnathan.**
- **Instahyre terms:** every terms URL (`/terms/`, `/terms-of-use/`, `/terms-and-conditions/`) returned 403 to automated readers on 9 Dec 2026, so the terms cannot be confirmed. **Status: dropped from the top 5.** #6 (Ad Transparency) takes the slot if its feasibility test passes; otherwise #7 (app listings).
- **Ad Transparency:** on 9 Dec 2026 the only HTTP route found is Google's undocumented internal RPC behind the public page, which is not an official public API. **Status: fails the hard data rule, dropped.** Slot 5 goes to #7 (app listing details from public Google Play and App Store pages).
- **Pricing:** every price above is a proposal and can be reset after the 1,000-result cost test. No price goes below 2 times the measured cost.

## 8. Build-time changes (9 Dec 2026)

Checks made while building changed the top 5. Each change follows the hard rules, not preference.

| Job | Result | Evidence |
|---|---|---|
| #2 Workday job feed | **Dropped** | Cloudflare served a JavaScript bot challenge (`cf-mitigated: challenge`) to a plain Node client on 5 of 6 tenants tested, while curl got through, so reliable access would need fingerprint changes or challenge solving. Workday's site terms also ban scraping tools, and it is unclear whether myworkdayjobs.com is covered. |
| #5 Instahyre | **Dropped** | Terms pages return 403 to automated readers, so the terms cannot be confirmed |
| #6 Ad Transparency | **Dropped** | The only HTTP route is Google's undocumented internal RPC, not an official public API |
| #9 Trending searches (Google Trends RSS) | **Dropped** | The feed itself is allowed, but many trending terms and the attached headlines are names of individuals, which the personal-data rule forbids |
| #7 App listing details | **Promoted** | Public Google Play and App Store pages allowed by robots.txt. No reviews, no images, developer names only for organisations. |
| #10 Shopify product catalogue | **Promoted** | 7 of 12 sampled stores serve `products.json` to an honest client. Stores that refuse are skipped, never retried. |

**Final 5 built:** #1 career-site job feed, #3 remote job aggregator, #4 URL status and redirect checker, #7 app listing details, #10 Shopify product catalogue.

**Honest effect on the odds:** two of the five (#7 and #10) sit in categories Apify calls crowded, so Store search will show them less until they earn usage. The jobs exposure fell from four Actors to two.
