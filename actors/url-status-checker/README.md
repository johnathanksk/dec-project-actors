# Bulk URL Status and Redirect Chain Checker

Check a list of URLs in bulk and get, for each one, the HTTP status code, every redirect hop, the final URL, response time, content type and clear problem flags. One record per URL. Costs US$0.60 per 1,000 URLs.

## What it does

You paste a list of URLs. For each URL the Actor follows the redirects itself, one hop at a time, and records every step. Use it to find broken links before a site launch, audit redirects after a migration, check backlinks or sitemap URLs, or monitor a set of pages on a schedule.

- **Full redirect chain:** every hop with its URL, status code and redirect target, not just the start and the end.
- **Problem flags** you can filter on straight away: `broken`, `redirect-chain`, `redirect-loop`, `http-to-https`, `https-to-http`, `temporary-redirect`, `slow`, `robots-blocked`, `timeout`.
- **Fast and light:** sends a HEAD request first and only falls back to GET when a server rejects HEAD. No browser.
- Duplicate URLs are removed. Invalid URLs are reported back free of charge.

## Input

| Field | What to enter |
|---|---|
| URLs (required) | One per line, for example `https://example.com/page`. A URL without `http://` or `https://` is checked as `https://` |
| Request method | `auto` (default): HEAD first, GET if the server rejects HEAD. Or force `HEAD` or `GET` |
| Timeout per request (seconds) | Default 15 |
| Parallel requests | Default 10. Spreads work across different sites |
| Maximum URLs | Default 10,000, up to 100,000 |

Example input:

```json
{
  "urls": [
    "https://apify.com",
    "http://github.com",
    "https://example.com/this-page-does-not-exist"
  ],
  "method": "auto",
  "timeoutSecs": 15
}
```

## Output

One record per input URL. This is `http://github.com`, which redirects once to HTTPS:

```json
{
  "inputUrl": "http://github.com",
  "finalUrl": "https://github.com/",
  "statusCode": 301,
  "finalStatusCode": 200,
  "ok": true,
  "hops": [
    { "url": "http://github.com/", "statusCode": 301, "location": "https://github.com/" },
    { "url": "https://github.com/", "statusCode": 200, "location": null }
  ],
  "hopCount": 1,
  "responseTimeMs": 52,
  "contentType": "text/html; charset=utf-8",
  "flags": ["http-to-https"],
  "error": null,
  "robotsBlocked": false,
  "checkedAt": "2026-12-09T15:24:26.833Z"
}
```

| Field | Meaning |
|---|---|
| `statusCode` | Status of the first response, for the URL you entered |
| `finalStatusCode` | Status of the last response in the chain |
| `ok` | `true` when the chain ends in a 2xx response with no error |
| `hops` | Every response in order. `location` is the absolute redirect target, or `null` |
| `hopCount` | Number of redirects |
| `responseTimeMs` | Time to response headers, added up over all hops |
| `error` | For example `invalid-url`, `timeout`, `redirect-loop`, `too-many-redirects`, `network-error: ENOTFOUND` |

### Flags

| Flag | When it is set |
|---|---|
| `broken` | Final status is 4xx or 5xx, or the request failed (network error, timeout, loop, too many redirects) |
| `redirect-chain` | More than one redirect before the final page |
| `redirect-loop` | A redirect points back to a URL already visited in the chain |
| `http-to-https` | A hop moves from HTTP to HTTPS |
| `https-to-http` | A hop moves from HTTPS down to HTTP |
| `temporary-redirect` | A 302 or 307 redirect is used (often should be a 301 or 308) |
| `slow` | Total response time over 3 seconds |
| `robots-blocked` | The site's robots.txt disallows the URL, so it was not requested |
| `timeout` | A request took longer than the timeout |

## Pricing

Pay per result: **US$0.60 per 1,000 URLs checked** (US$0.0006 per URL), plus US$0.002 per run start. Checking 5,000 URLs costs about US$3.00. Invalid URLs are reported free of charge. You can set a maximum charge per run in Apify, and the Actor stops when it is reached.

## Limits

- Up to 10 redirects are followed per URL. A longer chain is reported with the error `too-many-redirects`.
- The Actor respects each site's robots.txt (user-agent `*`). A disallowed URL is not requested and is reported with `robotsBlocked: true` and status `null`. This cannot be turned off.
- Each single site gets at most 1 new request per second and at most 2 at once, so many URLs on the same site take longer. Lists spread over many sites run fastest.
- No proxies and no retries. A 403 or 429 from a site is reported as it is.
- Page content, cookies and headers are never stored. Only the content type and redirect targets are kept. GET requests read at most the first 64 KB of a page.
- Only public `http://` and `https://` URLs. Private and local network addresses are not checked.
- Some servers answer HEAD differently from GET. If you see unexpected results, run again with the method set to `GET`.
