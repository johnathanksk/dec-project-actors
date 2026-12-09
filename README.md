# Dec Project Actors

Small, focused data tools (Actors) for the Apify platform, billed per result. Each one does one job, uses only public pages or official public APIs, respects robots.txt, and returns no personal data. The full source of every Actor is in this repository.

| Actor | What it does | Price | Run it |
|---|---|---|---|
| [Company Career Site Job Feed](actors/career-site-jobs) | Open jobs from Greenhouse, Lever, Ashby and Recruitee career sites | US$1.00 per 1,000 jobs | [Run on Apify](https://apify.com/orcaline/career-site-jobs) |
| [Remote Job Aggregator](actors/remote-jobs) | Remote jobs from official public job feeds, deduplicated | US$1.00 per 1,000 jobs | [Run on Apify](https://apify.com/orcaline/remote-jobs) |
| [Bulk URL Status and Redirect Chain Checker](actors/url-status-checker) | Status codes, redirect hops and problem flags for a list of URLs | US$0.60 per 1,000 URLs | [Run on Apify](https://apify.com/orcaline/url-status-checker) |
| [Shopify Store Product Catalogue and Price Tracker](actors/shopify-products) | Products, prices, sale and stock status from public Shopify stores | US$1.00 per 1,000 products | [Run on Apify](https://apify.com/orcaline/shopify-products) |
| [App Details from Google Play and the App Store](actors/app-listing-details) | Ratings, installs, versions and other listing facts for apps | US$0.70 per 1,000 apps | [Run on Apify](https://apify.com/orcaline/app-listing-details) |

## Free weekly data

[Open hiring data](https://johnathanksk.github.io/dec-project-actors/): a remote hiring snapshot and a startup hiring tracker, rebuilt every Monday from public job boards with these tools.

## Repository layout

- `actors/<name>/`: one folder per Actor (TypeScript, Apify SDK), with its README, COMPLIANCE.md (data-source checks and test results) and store.json (pricing and visibility).
- `.github/workflows/`: deploy, publish, daily stats and daily health checks.
- `research/`: market research behind the choice of Actors.
- `RUNBOOK.md`: how the project is operated.
- `CREATED_BY_CLAUDE.md`: everything created by Claude, the AI assistant that builds and maintains these tools with the owner's approval.

## Disclosure

These tools are built and run by the repository owner with help from Claude.
