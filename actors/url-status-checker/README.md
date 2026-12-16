# Bulk URL Status & Redirect Checker

Check thousands of URLs for status codes, full redirect chains, loops and broken links, with plain problem flags you can filter. Built for SEO migrations and link audits. $0.60 per 1,000 URLs.

Paste a list of URLs. Get back the status code, every redirect hop and a short list of what's wrong. Nothing more, nothing less. A test run costs under a cent.

## Why people use it

- **Site migrations.** Confirm every old URL lands where it should, in one hop.
- **Broken link audits** before a launch, not after a customer finds them.
- **Backlink and sitemap checks** on a schedule.

## What's nice about it

- **The full redirect chain**, hop by hop, not just start and finish.
- **Flags you can filter on:** `broken`, `redirect-chain`, `cross-domain-redirect`, `redirect-loop`, `http-to-https`, `https-to-http`, `temporary-redirect`, `slow`, `robots-blocked`, `timeout`.
- HEAD first, GET only when a server insists. Light on your sites, quick for you.
- Duplicates removed. Invalid URLs come back free of charge.

**US$0.60 per 1,000 URLs.**

## Use cases

- **Find broken links after a site migration.** Paste the old URLs and filter on `broken`.
- **Check that old URLs 301 redirect to the right new pages**, in one hop and not a chain.
- **Bulk check HTTP status codes for every URL in your sitemap.** Paste the list, get a table back.
- **Find redirect chains and loops** that slow pages down and waste crawl budget.
- **Catch temporary 302 redirects and HTTPS downgrades** before an SEO audit does.
- **Monitor key landing pages on a schedule** and hear about a 404 before your customers do.

## Run it from your code

Call the Actor through the Apify API and get the results back in the same request:

```bash
curl -X POST "https://api.apify.com/v2/acts/orcaline~url-status-checker/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "urls": [
      "https://apify.com",
      "http://apify.com",
      "https://apify.com/this-page-does-not-exist"
    ],
    "method": "auto",
    "timeoutSecs": 15
  }'
```

The sync endpoint waits up to 5 minutes. For long lists, use the clients below, which wait until the run is done.

JavaScript (`npm install apify-client`):

```javascript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: 'YOUR_APIFY_TOKEN' });

const input = {
    urls: [
        'https://apify.com',
        'http://apify.com',
        'https://apify.com/this-page-does-not-exist',
    ],
    method: 'auto',
    timeoutSecs: 15,
};

const run = await client.actor('orcaline/url-status-checker').call(input);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
items.forEach((r) => console.log(r.inputUrl, r.finalStatusCode, r.flags));
```

Python (`pip install apify-client`):

```python
from apify_client import ApifyClient

client = ApifyClient("YOUR_APIFY_TOKEN")

run = client.actor("orcaline/url-status-checker").call(run_input={
    "urls": [
        "https://apify.com",
        "http://apify.com",
        "https://apify.com/this-page-does-not-exist",
    ],
    "method": "auto",
    "timeoutSecs": 15,
})

for r in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(r["inputUrl"], r["finalStatusCode"], r["flags"])
```

It also works with Apify schedules, webhooks and [integrations](https://docs.apify.com/platform/integrations) such as Make, Zapier and n8n, and AI agents can call it through Apify's MCP server.

## FAQ

**Does it crawl my site to find links?**
No. It checks exactly the URLs you give it, plus the redirect targets they send it to. Nothing else is discovered or requested. To check a whole site, paste the URLs from your sitemap.

**Why is a URL marked `robots-blocked`, and can I turn that off?**
The site's robots.txt disallows that URL, so the Actor did not request it. This is always on and cannot be turned off.

**Why do some sites return 403 or 429? Do I need proxies?**
Some sites refuse automated checks or ask callers to slow down. The Actor reports that status as it is, with no proxies, no retries and no attempt to get around it. It also does not log in, so pages behind a login show whatever the site returns to a visitor who is not signed in.

**Do I pay for invalid or duplicate URLs?**
No. Duplicates are removed before checking, and invalid URLs come back with `invalid-url` free of charge.

**What does a scheduled check cost?**
US$0.002 per run plus US$0.0006 per URL. A weekly check of 1,000 URLs is about US$0.60 a run, so roughly US$2.40 a month.

**What data is stored? Is any of it personal?**
Only the URL, status codes, redirect targets, content type, timing and flags. Page content, cookies and other headers are never stored, so no personal data ends up in the output. Private and local network addresses are not checked.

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
| `cross-domain-redirect` | The chain ends on a different site than it started on (a leading `www.` is ignored) |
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

## Feedback

If it saves you time, a quick rating on the Store page helps a lot. If something is off, open an issue on the Issues tab and I will take a look quickly.
