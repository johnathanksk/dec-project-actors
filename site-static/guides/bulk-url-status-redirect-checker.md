---
title: "How to check status codes and redirect chains for a list of URLs in bulk"
description: "Check thousands of URLs for 404s, redirect chains, loops and HTTPS downgrades: a short script, the gotchas, and a hosted checker."
---

# How to check status codes and redirect chains in bulk

After a site migration, the questions are always the same: which old URLs 404, which redirect more than once, and do any loop?

## The quick way with curl

```bash
curl -s -o /dev/null -w "%{http_code} %{num_redirects} %{url_effective}\n" -L "http://example.com/old-page"
```

`-L` follows redirects, `num_redirects` counts the hops and `url_effective` is where you land. For a list:

```bash
while read url; do
  curl -s -o /dev/null -w "%{http_code} %{num_redirects} $url -> %{url_effective}\n" -L --max-redirs 10 "$url"
  sleep 1
done < urls.txt
```

## The gotchas

- **You only see the final hop.** To audit a migration you want every hop and every status code. Use `--max-redirs 0` in a loop, reading each `Location` header.
- **Some servers reject HEAD.** Fall back to GET, but stop reading the body early.
- **302 versus 301.** Temporary redirects pass less SEO value; flag them.
- **HTTPS downgrades** (https to http) are a security smell.
- **Be polite:** one request per second per host, and respect robots.txt.

## The no-code option

The [Bulk URL Status & Redirect Checker](https://apify.com/orcaline/url-status-checker) records every hop and flags `broken`, `redirect-chain`, `redirect-loop`, `temporary-redirect`, `http-to-https`, `https-to-http`, `slow` and `timeout`, so you can filter straight to the problems. US$0.60 per 1,000 URLs. I built it.
