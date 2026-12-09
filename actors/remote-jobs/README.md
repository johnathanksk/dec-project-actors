# Remote Job Aggregator (Remote OK, Jobicy, We Work Remotely)

Three remote job boards, one clean list, duplicates already gone. Runs in under a minute.

## Why people use it

- **Run a remote jobs newsletter or alert** without copy-pasting from three tabs.
- **Study remote hiring** by role, region or salary.
- **Spot which companies hire remotely** and how often.

## What's nice about it

- Reads **Remote OK**, **Jobicy** and **We Work Remotely** through their official public APIs and feeds.
- Match on **search terms** (title and tags), or use `*` for everything.
- Filter by **candidate region** (Anywhere, Europe, USA) and **posting age**.
- **Deduplicated across boards**, so the same job never shows up twice.
- **Only new jobs since last run** makes daily schedules painless.
- Every record links back to the original posting, as the boards ask.

**US$1.00 per 1,000 jobs.**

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

## Feedback

If it saves you time, a quick rating on the Store page helps a lot. If something is off, open an issue on the Issues tab and I will take a look quickly.
