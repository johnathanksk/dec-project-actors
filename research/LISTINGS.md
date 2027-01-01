# What top listings do, and how we enter (10 Dec 2026)

Source: public Store API, top 40 results for 2 to 6 buyer searches per niche, sorted by monthly users, fetched 10 Dec 2026. Leaders' full records read for ats-jobs-scraper (pumpkinapi), bulk-url-status-checker and google-play-scraper (automation-lab).

## Findings

1. **Titles are short.** Category leaders use 3 to 5 words: "ATS Jobs Scraper" (201 users, a newcomer), "Career Site Jobs API" (374), "Bulk URL Status Checker" (92), "Shopify Products Scraper" (185, 5.0 from 8 reviews), "Google Play Scraper" (179), "App Store Scraper" (89, 5.0 from 10). Long titles (8 to 10 words, benefit after a dash or a price in the title) are mostly mid-table newcomers.
2. **The title uses the word buyers type:** "Scraper" or "API". None of our five titles had either.
3. **A separate SEO title and SEO description carry the long keywords.** For example: title "ATS Jobs Scraper", SEO title "Workday, Greenhouse, Lever & Ashby Jobs Scraper". SEO descriptions run about 150 characters and end with formats (JSON, CSV, API).
4. **The first description line is the pitch:** verb, scope with a number, filters, output. For example "Search open jobs across 15,000+ Greenhouse, Lever, Ashby and Workday ATS job boards by keyword, location, pay or date..."
5. **Price as a hook:** several newcomers put the price in the description or title ("$0.4/1K jobs |"). The App Store leader offers the first 50 results free.
6. **Reviews are rare:** most listings under 300 users have 0 to 3 reviews. A handful of genuine reviews is a real edge.
7. **Store search hides us for now.** On 10 Dec, none of our five Actors appeared in the top 100 for any of their 25 buyer phrases, and four did not appear even for their exact title. This matches Apify's 19 Nov 2026 change: new, low-usage Actors in crowded categories are held back until real usage appears. **The first users must come from outside Store search.**

## What we changed (10 Dec 2026)

| Actor | Old title | New title | Angle |
|---|---|---|---|
| career-site-jobs | Company Career Site Job Feed (Greenhouse, Lever, Ashby) | Career Site Jobs Scraper | A watchlist of companies you choose with only-new alerts, at half the cheapest leader's price |
| remote-jobs | Remote Job Aggregator (Remote OK, Jobicy, We Work Remotely) | Remote Jobs Scraper | Three boards, deduplicated, only-new |
| url-status-checker | Bulk URL Status and Redirect Chain Checker | Bulk URL Status & Redirect Checker | Full hop-by-hop chains and filterable flags |
| shopify-products | Shopify Store Product Catalogue and Price Tracker | Shopify Product & Price Scraper | Price and launch tracking, not a raw dump |
| app-listing-details | App Store and Google Play App Details | App Store & Google Play Scraper | Both stores in one run |

Each Actor also got an SEO title (60 characters or fewer) and an SEO description (160 or fewer) in `store.json`, applied by `publish.yml`, and a first description line in the leaders' pattern with the price in it.

Considered and rejected: "first N results free per run". Our core use is small daily only-new runs, so that would make most real usage free. Instead, each README says what is true: a test run costs under a cent.

## Friday rank comparison, 17 Dec vs 24 Dec 2026

Source: `ranks/2026-12-17.json` and `ranks/2026-12-24.json` on the `data` branch.

- **Visibility:** still none of 25 buyer phrases in the top 100 for any Actor. Only url-status-checker shows for its exact title: rank 84, now 74.
- **Leaders:** the top 5 lists barely changed. Monthly users moved by a few to a few dozen. Biggest swings: App Store Scraper (wulfcare) +89 to 428, Shopify Store Leads -55, Indeed Cheerio -33. No new leader with a fresh title pattern.
- **Pattern:** the one listing that climbs for us is the one whose slug and title match a phrase buyers type ("bulk url status"). Our other four slugs (career-site-jobs, remote-jobs, shopify-products, app-listing-details) match few typed phrases.
- **Idea for the next Tuesday copy experiment (29 Dec):** career-site-jobs. Leaders for "greenhouse jobs" and "ashby jobs" put the ATS name in the first words of the first line. Move "Greenhouse, Lever, Ashby" to the start of the first description line and the SEO description, keep the title. Log it here, compare ranks on 12 Jan.
- **No change made today.** The last copy change was 10 Dec, so one is allowed; it waits for Tuesday per the rotation.

## Copy experiment, 29 Dec 2026

career-site-jobs: moved "Greenhouse, Lever, Ashby and Recruitee" to the start of the first description line (actor.json, README first line) and of the SEO description (store.json). Title and price unchanged. Compare ranks and users on 12 Jan 2027.

## Friday rank comparison, 24 Dec vs 31 Dec 2026

Source: `ranks/2026-12-24.json` and `ranks/2026-12-31.json` on the `data` branch.

- **Visibility:** still none of 25 buyer phrases in the top 100 for any Actor. url-status-checker is the only one showing for its exact title: rank 68, up from 74 (84 on 10 Dec). Slow, steady climb.
- **Leaders:** no leader changed title or price wording. Users30 swings: wulfcare App Store Scraper 428 to 569 and sourabhbgp Apple App Store Scraper 44 to 153 (app-listing-details niche); jobo.world ATS Jobs API 466 to 575 (career-site-jobs niche); memo23 remote-jobs-aggregator 204 to 153 (remote-jobs niche). Shopify leaders are flat.
- **Pattern:** the niches with a fast riser (app stores, ATS jobs) are growing, so demand exists. Remote jobs is flat to falling, so it is the weakest niche for us.
- **Idea for the Tuesday 5 Jan copy experiment:** remote-jobs. Leader titles and first lines name the boards. Lead the first description line and SEO description with "Remote OK, Jobicy, We Work Remotely" and keep the title. Last copy change on remote-jobs was 10 Dec, so one is allowed. Compare ranks on 19 Jan.
- **Next check:** 12 Jan, career-site-jobs ranks against the 28 Dec baseline.
- No Actor code or copy changed today.
