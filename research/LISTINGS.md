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
