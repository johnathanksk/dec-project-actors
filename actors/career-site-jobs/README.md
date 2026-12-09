# Company Career Site Job Feed (Greenhouse, Lever, Ashby)

Point it at a few companies. Get every open job back as clean, structured data. That's the whole trick.

## Why people use it

- **Track who's hiring.** Competitors, target accounts, the startup everyone's talking about.
- **Daily job alerts.** Schedule it with *Only new jobs since last run* and get just the fresh postings.
- **Feed a job board or dashboard** without writing four different integrations.

## What's nice about it

- Works with **Greenhouse, Lever, Ashby and Recruitee** in one run. Paste a careers URL or `lever:palantir`, either works.
- Filter by **title** and **location** keywords.
- Uses each board's official public API. No browser, no proxies, so a typical run finishes in under a minute.
- Short description snippet included, with emails and phone numbers stripped out.

**US$1.00 per 1,000 jobs.** With only-new mode on, watching 20 companies every morning usually costs a few dollars a year.

## Input

| Field | What to enter |
|---|---|
| Companies (required) | One per line: `greenhouse:airbnb`, `lever:palantir`, `ashby:ramp`, `recruitee:bunq`, or the career page URL such as `https://jobs.lever.co/palantir` |
| Title keywords | Optional. For example `engineer`, `sales` |
| Location keywords | Optional. For example `Remote`, `Singapore`, `London` |
| Include a short description snippet | On by default. First 300 characters, emails and phone numbers removed |
| Maximum jobs | Default 1,000 |
| Only new jobs since last run | Off by default |

Example input:

```json
{
  "companies": ["greenhouse:airbnb", "lever:palantir", "ashby:ramp"],
  "titleKeywords": ["engineer"],
  "locationKeywords": ["Remote"],
  "onlyNewSinceLastRun": true
}
```

**How to find a company's slug:** open its careers page. If the address is `boards.greenhouse.io/stripe`, the slug is `stripe`. If it is `jobs.lever.co/palantir`, it is `palantir`. If it is `jobs.ashbyhq.com/ramp`, it is `ramp`. If it is `bunq.recruitee.com`, it is `bunq`.

## Output

One record per job:

```json
{
  "provider": "ashby",
  "company": "ramp",
  "companyName": null,
  "jobId": "34413f8d-26bf-4bbc-8ade-eb309a0e2245",
  "title": "Software Engineer, Security, Cloud",
  "department": "Engineering",
  "team": "Backend",
  "location": "New York, NY (HQ) | Remote (US)",
  "workplaceType": "Hybrid",
  "employmentType": "FullTime",
  "postedAt": "2026-04-07T17:12:35.753Z",
  "updatedAt": null,
  "jobUrl": "https://jobs.ashbyhq.com/ramp/34413f8d-...",
  "applyUrl": "https://jobs.ashbyhq.com/ramp/34413f8d-.../application",
  "descriptionSnippet": "ABOUT RAMP Ramp is building the smart infrastructure for finance teams...",
  "scrapedAt": "2026-12-09T15:40:00.000Z"
}
```

Fields a board does not publish are `null`. For example, Greenhouse does not publish workplace type, and Lever and Ashby do not publish a company display name.

## Pricing

Pay per result: **US$1.00 per 1,000 jobs** (US$0.001 per job), plus US$0.002 per run start. A daily run over 20 companies that returns 30 new jobs costs about US$0.03. You can set a maximum charge per run in Apify, and the Actor stops when it is reached.

## Limits

- Only public job boards on the four platforms above. Workday, SmartRecruiters and other platforms are not supported.
- The full job description is not included, only a 300-character snippet. Open `jobUrl` for the full text.
- Recruiter names, emails and phone numbers are never returned.
- The Actor respects each site's robots.txt and waits at least 1 second between requests to the same site, so very large company lists take a little longer.
- If a slug is wrong, the run logs a warning and carries on with the other companies.

## Feedback

If it saves you time, a quick rating on the Store page helps a lot. If something is off, open an issue on the Issues tab and I will take a look quickly.
