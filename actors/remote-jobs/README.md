# Remote Jobs Scraper

Pull fresh remote jobs from Remote OK, Jobicy and We Work Remotely into one deduplicated feed. Filter by role, region and age, and get only new jobs each run. $1 per 1,000 jobs.

Three remote job boards, one clean list, duplicates already gone. Runs in under a minute. A test run with the example input costs about 5 cents.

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

## Use cases

- **Build a daily remote jobs newsletter.** Schedule it with *Only new jobs since last run* and send only the fresh ones.
- **Find remote developer jobs open to candidates in Europe.** Search `developer`, location keyword `Europe`.
- **Get remote marketing jobs posted this week.** Set *Posted within (days)* to 7.
- **Export remote jobs with salaries to a spreadsheet.** `salaryText` is filled whenever the board publishes a salary.
- **See which companies are hiring remotely right now**, and for which roles.
- **Post new remote jobs to a team channel** through an Apify integration, with the source link kept.

## Run it from your code

Call the Actor through the Apify API and get the jobs back in the same request:

```bash
curl -X POST "https://api.apify.com/v2/acts/orcaline~remote-jobs/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "searchTerms": ["engineer", "marketing"],
    "postedWithinDays": 7,
    "maxItems": 100
  }'
```

JavaScript (`npm install apify-client`):

```javascript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: 'YOUR_APIFY_TOKEN' });

const input = {
    searchTerms: ['engineer', 'marketing'],
    postedWithinDays: 7,
    maxItems: 100,
};

const run = await client.actor('orcaline/remote-jobs').call(input);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
items.forEach((job) => console.log(job.title, job.companyName, job.sourceUrl));
```

Python (`pip install apify-client`):

```python
from apify_client import ApifyClient

client = ApifyClient("YOUR_APIFY_TOKEN")

run = client.actor("orcaline/remote-jobs").call(run_input={
    "searchTerms": ["engineer", "marketing"],
    "postedWithinDays": 7,
    "maxItems": 100,
})

for job in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(job["title"], job["companyName"], job["sourceUrl"])
```

It also works with Apify schedules, webhooks and [integrations](https://docs.apify.com/platform/integrations) such as Make, Zapier and n8n, and AI agents can call it through Apify's MCP server.

## FAQ

**How fresh is the data, and how often should I run it?**
Each run reads the boards live. They refresh about hourly, so hourly or daily schedules make sense. Jobicy asks for at most one sync an hour, so if your account read it less than 60 minutes ago, the run skips Jobicy and uses the other two boards.

**How does "Only new jobs since last run" work?**
The Actor remembers the jobs it already returned for the same search terms and sources, in a store in your own Apify account. The next run skips them. Change the terms or sources and it starts fresh.

**Can I publish these jobs on my own site?**
Keep `source` and `sourceUrl` with every job. The boards ask anyone who shows their listings to credit them and link back, and those two fields do exactly that.

**Do I need proxies or a login? What if a board is down?**
No proxies, no login, no API keys. The Actor uses the boards' official public APIs and feeds. If one board fails or refuses access, it is logged and skipped, never worked around, and you still get jobs from the others.

**What does a daily schedule cost?**
US$0.002 per run plus US$0.001 per job returned. A daily run that returns 80 new jobs is about US$0.08, so roughly US$2.50 a month.

**Is this public data? What about personal data?**
Yes, these are public listings the boards publish for job seekers. No personal data is returned: no recruiter or poster names, emails or phone numbers, and the description snippet has emails and phone numbers stripped out. Company logos are not returned either.

## Input

| Field | What to enter |
|---|---|
| Search terms (required) | One per line, for example `engineer`, `marketing`. Use `*` for all jobs |
| Sources | Optional. Any of `remoteok`, `jobicy`, `weworkremotely`. Default: all |
| Location keywords | Optional. For example `Anywhere`, `Worldwide`, `Europe`, `USA` |
| Exclude keywords | Optional. Drops jobs whose title or tags contain a word, for example `senior`, `intern`, `manager` |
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
