# Compliance: shopify-products

Checked 9 Dec 2026, before code was written.

## Source

Each store's public storefront catalogue at `https://<store>/products.json?limit=250&page=N`. Shopify serves this endpoint on every storefront unless the merchant hides it. It needs no login or key.

| Check | Finding |
|---|---|
| robots.txt | Sampled 12 stores: none disallow `/products.json` for user-agent `*`. The Actor also checks robots.txt for every store at run time and skips disallowed URLs. |
| Access | 7 of 12 sampled stores served the catalogue to a plain client with an honest user agent. The others answered 403, 404, 429 or timed out. Those stores are skipped and logged. |
| Bot challenges | `src/common.ts` treats a `cf-mitigated` header, or a 429 with an HTML body, as a refusal and never retries it. A 403 is never retried. No proxies, no browser, no fingerprint changes. |
| Rate | At least 1 second between requests to the same store, at most 250 products per request. |

## Hard-rule checks

- **No personal data:** the output holds product facts only. Customer data is not in this endpoint. `vendor` is the brand field set by the store. Description HTML (`body_html`) and images are never output. A scan of 1,000 records found 0 email addresses.
- **Facts only:** no descriptions, no photos, no reviews.
- **No financial-market data:** retail product prices only.
- **Temasek portfolio:** Johnathan confirmed on 9 Dec 2026 that Temasek has no objection. Users choose the stores.
- **Crowded category:** Apify lists "online stores and marketplaces" as crowded. Taken as reserve #10 after Instahyre, Ad Transparency, Workday and trending searches failed the rules (see `research/NICHES.md`).

## Tests (9 Dec 2026, local, Node 24)

| Test | Result |
|---|---|
| Prefilled input (colourpop.com, deathwishcoffee.com) | 1,000 products in 8.9 s, non-empty, well under 5 minutes |
| 1,000-result cost test (6 stores, 300 per store, variants on) | 1,000 products in 9.5 s; dataset 2.2 MB; 1,000 unique IDs; 0 emails |
| onlyNewSinceLastRun on one full store | 146, then 0 on the second run |
| Refused and non-Shopify stores (gymshark 403, bluebottlecoffee 403, example.com 404) plus an invalid address | Skipped with warnings, no retries, run succeeded |

**Cost estimate per 1,000 results on Apify:** about 25 s at 256 MB including start-up, which is 0.0018 compute units (about US$0.001), plus under US$0.01 for dataset writes and about 5 MB of transfer. **Total under US$0.02.** Price US$1.00 per 1,000 is over 50 times cost.

## First platform run (9 Dec 2026, Apify, 256 MB, health check on prefilled input)

992 products in 130 s, platform usage US$0.0048, so about US$0.005 per 1,000 products including start-up. Price US$1.00 per 1,000 is about 200 times cost.

## Filters and discount field (30 Dec 2026)

Added `onlyOnSale`, `onlyInStock` (both default off) and a `discountPercent` output field. They only filter or derive from data already fetched, so no extra requests. Typecheck passes. A live run from the cloud session was not possible: every store's `products.json` was skipped by the robots.txt check there, which the Actor treats as a refusal. The first Apify health run after merge is the live test; check its dataset for `discountPercent`.
