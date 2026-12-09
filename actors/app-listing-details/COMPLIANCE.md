# Compliance: app-listing-details

Checked 9 Dec 2026, before code was written, with the Actor's own user agent (`DecProjectActors/1.0`).

## Sources

| Source | Endpoint | robots.txt (user-agent *) | Terms / access | Decision |
|---|---|---|---|---|
| Google Play | `play.google.com/store/apps/details?id=<package>&hl=<lang>&gl=<country>` | `/store/apps/details` is not disallowed. Relevant lines: `Disallow: /apps` (prefix rule, does not match `/store/apps/details`), `Disallow: /store/apps/datasafety*`, `Disallow: /store/search`, `Disallow: /store/getreviews`, `Disallow: /store/xhr`, `Disallow: /_`. No crawl delay | Public listing page, no login. Data read from the page's embedded `AF_initDataCallback` JSON and its `ld+json` SoftwareApplication block | Use, 1 request per second |
| Apple App Store | `apps.apple.com/<country>/app/[<slug>/]id<number>` | App pages are allowed. Full rules: `Disallow: /WebObjects/*`, `Disallow: /api/*`, `Disallow: /includes/*`, `Disallow: /v1/*`, `Disallow: */search?*`. No crawl delay | Public listing page, no login. Data read from the page's `ld+json` SoftwareApplication block and its `serialized-server-data` JSON | Use, 1 request per second |
| `itunes.apple.com` lookup and search | n/a | Disallowed | n/a | **Not used** |
| `amp-api-edge.apps.apple.com` (the JSON API the App Store page calls) | n/a | Not a public documented API; `/v1/*` is disallowed on apps.apple.com | n/a | **Not used** |
| Google Play data safety, reviews, search | n/a | Disallowed (`/store/apps/datasafety*`, `/store/getreviews`, `/store/search`) | n/a | **Not used** |

The Actor re-checks robots.txt at run time for every URL it fetches, redirect targets included (`src/common.ts`, `robotsAllowed` and `politeText`). A 5xx or unreachable robots.txt means the host is skipped, and the app gets an error record.

Both stores parse reliably, so both ship. If either store changes its page layout, the parser falls back to the `ld+json` block (name, category, rating, price, content rating); if the name cannot be read at all, the app gets a free `parse-failed` error record.

## Hard-rule checks

- **No logins, paywalls, CAPTCHAs or bypass:** only public listing pages. No proxies, no browser, no rotating user agents, no cookies. The user agent names the project. A 403, a CAPTCHA or "unusual traffic" page, or a redirect to Google's `/sorry/` page is logged, gives an error record, and is never retried. A 429 is retried at most twice with growing waits (at least 5 s and 10 s, or the server's Retry-After), then the app gets an error record. If every request in a run is refused or rate-limited, the run fails and nothing is charged.
- **Polite rate:** at least 1 second between requests to the same host, including the robots.txt fetch and each redirect hop (redirects are followed by hand so each hop waits its turn). Retries on 5xx back off 2 s, then 4 s. One worker per store, so each host sees at most one request per second.
- **No personal data:** the parser never reads the developer email, phone, physical address, website or privacy-policy fields (the Play developer contact block at data index 69, the App Store privacy shelves and the Seller details). The developer display name is output only when it looks like an organisation: it contains a company marker (Inc, LLC, Ltd, Limited, GmbH, Corp, Corporation, Co., Pte, S.A., SAS, AB, Oy, BV, AG, PLC, Studio(s), Games, Technologies, Labs, Software, Apps, Media, Group, and similar legal suffixes such as SpA, Pty, KK), or it equals the app name's brand (the part of the app name before a separator, or a one-word developer name equal to the app name's first word). Otherwise `developerName` is null and `developerIsOrganisation` is false. In the 100-app test this hid individual developers (for example the Tasker developer) and also some companies without a marker (for example "Supercell", "King", "Mozilla"), which is the intended cautious trade-off. The 200-character summary has emails and phone numbers stripped.
- **Facts only:** no reviews, no review text, no screenshots, no icons, no image URLs, no full description.
- **No financial-market data:** app listings only.

## Tests (9 Dec 2026, local, Node 24, `npx tsx src/main.ts`)

| Test | Result |
|---|---|
| `npm install`, `npx tsc --noEmit` | Pass, no type errors |
| 1. Prefilled input (Spotify on Play, Spotify App Store URL) | 2 records, both complete, 1.2 s of fetching, 4.8 s wall time including start-up. Well under 5 minutes |
| 2. 100-app sample (50 Play package names, 50 bare Apple ids, interleaved) | 96 records and 4 not-found error records in 99 s. 1 HTTP 429 from the App Store in an earlier run of the same list, recovered on retry; 0 in the final run |
| 3. Personal-data scan of the 100-app output | 0 email addresses, 0 phone numbers. Longest summary 199 characters |
| 4. Invalid and not-found inputs, with `ACTOR_TEST_PAY_PER_EVENT` and the local charging log | 3 invalid inputs (`not an app`, `https://example.com/foo`, `id12`) and 2 not-found apps (`com.nonexistent.zzzq123`, `id999999999999`) gave 5 error records and 0 charges. 3 copies of WhatsApp (package, Play URL with `hl=de`, repeat) were deduped to 1. `maxItems: 3` stopped at exactly 3 charged events |
| Charge limit | With `ACTOR_MAX_TOTAL_CHARGE_USD=2` (local test price US$1 per event) the run logged "maximum charge reached" and stopped after 2 records |
| Other countries and languages | `country: de, language: de` works on both stores: German names and categories; App Store size, age rating and compatibility found by content, not by English labels. App Store link with `/gb/` used the gb storefront |

**Field fill rates in the 100-app test (successful records only, 48 per store):**

| Field | Google Play | App Store |
|---|---|---|
| name, category, ratingAverage, ratingCount, priceText, isFree, hasInAppPurchases, contentRating, version, updatedAt, minOsText, summary, appUrl | 100% | 100% |
| installs | 100% | 0% (not published) |
| containsAds | 100% | 96% |
| releasedAt | 85% (not shown for some apps) | 0% (not shown) |
| sizeText | 0% (not shown) | 100% |
| developerName (organisation rule) | 77% | 81% |

Paid apps were priced correctly (Minecraft US$6.99 on both stores, Nova Launcher Prime US$29.99, Tasker US$4.49, Procreate Pocket US$5.99). On Play, `version` and `minOsText` are "Varies with device" for apps that show that.

**Bytes downloaded per app (decoded HTML, measured in the run):** Google Play 1.28 MB, App Store 0.87 MB. With gzip, which Node's fetch requests by default, the wire size is much smaller: a curl `--compressed` check on 9 Dec 2026 measured 229 KB for the Spotify Play page (1.39 MB decoded) and 62 KB for the Spotify App Store page (0.83 MB decoded).

**Cost estimate per 1,000 apps on Apify (extrapolated from the 100-app run, not a full 1,000 run):** a full 1,000-app run takes about 17 minutes at 1 request per second per store, so 100 apps were measured and scaled up.

- Time: 100 mixed apps took 99 s, set by the App Store queue (50 bare ids need 100 requests because of the redirect). 1,000 mixed apps: about 1,000 s (17 min). Worst case, 1,000 bare Apple ids: about 2,000 s (33 min).
- Compute at 256 MB (US$0.40 per compute unit assumed, as in research/NICHES.md): 0.07 CU (US$0.03) typical, 0.14 CU (US$0.06) worst case.
- Data transfer (US$0.20 per GB is an **assumption**; Apify's current rate was not checked): typical mixed run with gzip about 0.14 GB (US$0.03); upper bound using decoded sizes, 1,000 Play pages, 1.28 GB (US$0.26).
- Dataset: about 1.1 MB per 1,000 records, under US$0.01.
- **Total: about US$0.06 per 1,000 typical, US$0.32 upper bound.**

**Price:** niche median is about US$1.00 per 1,000. Twice the upper-bound cost is US$0.64, which is above the US$0.60 floor, so the price is rounded to **US$0.70 per 1,000** (US$0.0007 per app) plus US$0.002 per run start. The cost will be re-measured from the first platform run and recorded here.

## First platform run (9 Dec 2026, Apify, 256 MB, health check on prefilled input)

2 apps in 4 s, platform usage US$0.0001. Too small a sample to measure per-1,000 cost; the local estimate of US$0.06 to US$0.32 per 1,000 stands until a larger run is measured.
