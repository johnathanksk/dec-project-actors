# Compliance: url-status-checker

Checked 9 Dec 2026.

## Sources

There is no fixed source. The Actor only requests URLs the user supplies, plus the redirect targets those URLs send it to, plus each origin's `/robots.txt`.

| Request | Why | Limits |
|---|---|---|
| `<origin>/robots.txt` | Checked once per origin (scheme + host) before any other request to it | Same per-host limits as below; body read up to 512 KB |
| User URL, HEAD | Status, Location and Content-Type only | No body |
| User URL, GET (fallback on 405/501 or a failed HEAD, or when the user picks GET) | Same | Reads at most the first 64 KB, then drops the connection; the body is discarded |
| Redirect targets | To report every hop | Up to 10 redirects; each target gets its own robots.txt check |

## Hard-rule checks

- **Only user-supplied URLs:** nothing is discovered or crawled. Redirects are followed only as far as the chain goes (max 10, loops detected).
- **robots.txt (user-agent `*`) always obeyed, cannot be turned off:** a disallowed URL is never requested and is reported with `statusCode: null`, `robotsBlocked: true`. A disallowed redirect target stops the chain the same way. A 5xx robots.txt is treated as "disallow all", as major search engines do; a 4xx robots.txt means no rules. If robots.txt cannot be reached at all, the URL is not requested and the network error is reported. Crawl-delay is honoured (up to 10 s).
- **Polite rate:** at most 1 new request per second per host and at most 2 in flight per host (robots.txt requests included). Work is interleaved across hosts so the global concurrency (default 10) spreads over many sites.
- **No proxies, no retries, no bypass, no CAPTCHA handling:** a 403 or 429 is recorded as found. Requests use the same identifying user agent as the other Actors in this repo.
- **No personal data:** bodies, cookies and all headers except `content-type` and `location` are never stored. Output is URL, status, timing and flags.
- **Private networks:** loopback, private, link-local and `.local`/`.internal` hosts are refused on the platform (error `private-address-not-allowed`). For local testing only, `ALLOW_PRIVATE_HOSTS=1` lifts this when not running on Apify.
- **Billing:** `url-checked` is charged once per checked URL via `Actor.pushData(item, 'url-checked')`. Invalid input URLs get a record pushed without an event (free). Runs stop at `maxItems` or when the user's charge limit is reached.

## Tests (9 Dec 2026, local, Node 24, Windows)

`npm install` succeeded; `npx tsc --noEmit` passed with no errors; `npm run build` succeeded.

| Test | Result |
|---|---|
| (1) Prefilled input (apify.com, http://github.com, example.com 404 page) | 3 records in 6.3 s. `https://example.com/this-page-does-not-exist`: 404, flags `["broken"]`. `http://github.com`: 301 to `https://github.com/` then 200, flags `["http-to-https"]`, `ok: true`. apify.com: 200, no flags |
| (2) 1,000-URL cost test: 210 well-known public sites, 5 paths each (`/` over http, `/about`, `/contact`, `/privacy`, a made-up 404 path), so no host is more than 0.5% of the list | 1,000 records. Compiled (`node dist/main.js`): 194 s wall, peak RSS 171 MB. Under tsx: 196 s, 184 MB. Dataset 2.8 MB. Results: 444 ok, 495 broken (294 x 404, 147 x 403), 321 redirect-chain, 188 http-to-https, 169 temporary-redirect, 8 https-to-http, 62 robots-blocked, 27 timeout, 14 slow. 141 of 160 made-up 404 paths flagged broken (the rest are soft 404s, robots-blocked or timeouts); 182 of 210 http roots flagged http-to-https |
| (3) robots.txt: local test server with `Disallow: /private` | `/private/secret` reported `robotsBlocked: true`, status `null`; a 307 to `/private/x` stopped at the hop with `robots-blocked`. The server request log showed only `GET /robots.txt` and HEADs for the allowed paths; `/private/*` was never requested. Public case: `https://www.google.com/search?q=test` reported robots-blocked without being requested |
| (4) Redirect loop and long chains | Local `/loop-a` 302 to `/loop-b` 301 back to `/loop-a`: error `redirect-loop`, flags `broken, redirect-loop, redirect-chain, temporary-redirect`. `https://httpbin.org/redirect/4`: 4 hops to 200, `redirect-chain`. `https://httpbin.org/redirect/12`: stopped after 10 redirects with `too-many-redirects`. In the 1,000 test, `https://nfl.com/contact` showed a 6-hop chain with an https-to-http downgrade ending in 403 |
| Other edge cases | HEAD 405 then GET fallback: 200 (body of 200 KB read only to 64 KB). Hanging server with 5 s timeout: `timeout`, no GET retry. Unknown host: `network-error: ENOTFOUND`, broken. `not a url` and `ftp://...`: free `invalid-url` records. `apify.com`, `https://apify.com` and `https://apify.com/` deduplicated to one. `maxItems: 2` stopped at 2. Empty `urls`: run fails with a clear message |

**Cost estimate per 1,000 URLs on Apify (256 MB):** about 195 s of run time plus about 10 s start-up, so about 205 s x 0.25 GB = 0.014 compute units, about US$0.006. Dataset writes for 1,000 small records under US$0.005. Transfer is small because most requests are HEAD: robots.txt files for about 420 origins plus headers and a few capped GET bodies, estimated under 15 MB, about US$0.003. **Total about US$0.015, under US$0.02 per 1,000 URLs.** Price US$0.60 per 1,000 plus US$0.002 per start is over 30 times cost. Run time grows when a list is concentrated on a few hosts (1 request per second per host), which raises compute cost per URL; a list of 1,000 URLs on a single host takes about 17 minutes (about US$0.03 compute), still well under the price. The cost will be re-measured from the first platform run and recorded here.

## First platform run (9 Dec 2026, Apify, 256 MB, health check on prefilled input)

3 URLs in 5 s, platform usage US$0.0001. Too small a sample to measure per-1,000 cost; the local 1,000-URL estimate of about US$0.015 stands until a larger run is measured.

## Update 16 Dec 2026: cross-domain-redirect flag

Added the `cross-domain-redirect` flag (chain ends on a different site than it started on, leading `www.` ignored). It is computed from hops already fetched, so no extra requests, no new data and no cost change. Local test with a test server: `http://localhost:8123/a` 301 to `http://127.0.0.1:8123/b` got the flag; the direct 200 URL got no flags. `npx tsc --noEmit` passed. Needs `deploy.yml` after merge to go live.
