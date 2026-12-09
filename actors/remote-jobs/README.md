# Remote Job Aggregator: current remote jobs from several job boards in one clean list

Get current remote job listings from Remote OK, Jobicy and We Work Remotely as one deduplicated list: title, company, where candidates may be based, tags, salary when published, posted date and a link back to the original listing. One record per job. Costs US$1.00 per 1,000 jobs.

## What it does

You give it a few search terms. It reads each job board's official public API or RSS feed, keeps the jobs that match, removes the same job posted on more than one board, and returns one record per job. Use it to feed a remote jobs newsletter or alert, study remote hiring by role or region, or track which companies hire remotely.

- Reads **Remote OK** (public API), **Jobicy** (public Jobs API) and **We Work Remotely** (public RSS feeds).
- Matches **search terms** against the job title and tags. Use `*` for every job.
- Filter by **candidate location** (for example `Anywhere`, `Europe`, `USA`) and by **age** in days.
- **Deduplicates across boards** by company name plus job title.
- Turn on **Only new jobs since last run** and schedule it to get just the new postings.
- No login, no proxies, no browser. A run takes about 10 to 30 seconds.

## Input

| Field | What to enter |
|---|---|
| Search terms (required) | One per line, for example `engineer`, `marketing`. Use `*` for all jobs |
| Sources | Optional. Any of `remoteok`, `jobicy`, `weworkremotely`. Default: all |
| Location keywords | Optional. For example `Anywhere`, `Worldwide`, `Europe`, `USA` |
| Posted within (days) | Default 30 |
| Include a short description snippet | On by default. First 300 characters, emails and phone numbers removed |
| Maximum jobs | Default 500, up to 10,000 |
| Only new jobs since last run | Off by default |

Example input:

```json
{
  "searchTerms": ["engineer", "marketing"],
  "locationKeywords": ["Anywhere", "Europe"],
  "postedWithinDays": 7,
  "onlyNewSinceLastRun": true
}
```

## Output

One record per job:

```json
{
  "source": "Jobicy",
  "sourceUrl": "https://jobicy.com/jobs/168222-senior-backend-software-engineer-3",
  "jobId": "168222",
  "title": "Senior Backend Software Engineer",
  "companyName": "Fin",
  "location": "USA",
  "tags": ["Software Engineering"],
  "employmentType": "Full-Time",
  "salaryText": "USD 125,000 - 250,000 per year",
  "postedAt": "2026-12-09T12:07:36.000Z",
  "jobUrl": "https://jobicy.com/jobs/168222-senior-backend-software-engineer-3",
  "descriptionSnippet": "About Fin Fin is a next-generation payments platform built for high-value, global, and instant transactions...",
  "scrapedAt": "2026-12-09T15:25:52.227Z"
}
```

- `source` and `sourceUrl` name the job board and link to the listing there. The boards ask that anyone showing their jobs credits them and links back, so please keep these fields when you publish the data.
- `location` is where candidates may be based, as the board states it, for example `USA Only` or `Anywhere in the World`.
- `salaryText` is filled only when the board publishes a structured salary. Otherwise it is `null`.
- When the same job appears on more than one board, you get it once, from the first board read.

## Pricing

Pay per result: **US$1.00 per 1,000 jobs** (US$0.001 per job), plus US$0.002 per run start. A daily run that returns 80 new jobs costs about US$0.08. You can set a maximum charge per run in Apify, and the Actor stops when it is reached.

## Limits

- Three boards only. Each covers its own current listings: Remote OK about 100, Jobicy the last 7 days, We Work Remotely its current RSS feeds. A full run with `*` returned about 3,900 unique jobs in testing.
- Running more often than once an hour gives no new data, because the boards refresh hourly. Please schedule hourly or less often.
- Only a 300-character snippet of the description, not the full text. Open `sourceUrl` for the full listing.
- Recruiter names, emails, phone numbers and company logos are never returned.
- Deduplication uses company name plus title, so two genuinely different openings with the same title at the same company are returned once.
- The Actor respects each site's robots.txt and waits at least 1 second between requests to the same site.
