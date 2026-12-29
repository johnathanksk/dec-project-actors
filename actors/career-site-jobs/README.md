# Career Site Jobs Scraper

Greenhouse, Lever, Ashby and Recruitee jobs scraper: track open jobs at the companies you pick, straight from their career sites. Title and location filters, only-new mode for daily alerts. $1 per 1,000 jobs.

Point it at a few companies. Get every open job back as clean, structured data. That's the whole trick. A test run with the example input costs about 5 cents.

## Why people use it

- **Track who's hiring.** Competitors, target accounts, the startup everyone's talking about.
- **Daily job alerts.** Schedule it with *Only new jobs since last run* and get just the fresh postings.
- **Feed a job board or dashboard** without writing four different integrations.

## What's nice about it

- Works with **Greenhouse, Lever, Ashby and Recruitee** in one run. Paste a careers URL or `lever:palantir`, either works.
- Filter by **title** and **location** keywords.
- Uses each board's official public API. No browser, no proxies, so a typical run finishes in under a minute.
- Short description snippet included, with emails and phone numbers stripped out.

**US$1.00 per 1,000 jobs.** With only-new mode on, watching 20 companies every morning costs about a dollar a month.

## Use cases

- **Get all open jobs from a Greenhouse board.** Add `greenhouse:<slug>` and leave the filters empty.
- **Track who a competitor is hiring.** Filter by `engineer` or `sales` and see new roles every morning.
- **Get daily alerts for new remote jobs at target companies.** Location keyword `Remote` plus *Only new jobs since last run*.
- **Export Lever or Ashby job postings to a spreadsheet.** Download the dataset as CSV, Excel or JSON.
- **Spot hiring signals for sales prospecting.** An account that opens five sales roles is worth a call.
- **Power a niche job board** from dozens of company career pages in one run.

## Run it from your code

Call the Actor through the Apify API and get the jobs back in the same request:

```bash
curl -X POST "https://api.apify.com/v2/acts/orcaline~career-site-jobs/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "companies": ["greenhouse:airbnb", "lever:palantir", "ashby:ramp"],
    "titleKeywords": ["engineer"],
    "maxItems": 100
  }'
```

JavaScript (`npm install apify-client`):

```javascript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: 'YOUR_APIFY_TOKEN' });

const input = {
    companies: ['greenhouse:airbnb', 'lever:palantir', 'ashby:ramp'],
    titleKeywords: ['engineer'],
    maxItems: 100,
};

const run = await client.actor('orcaline/career-site-jobs').call(input);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
items.forEach((job) => console.log(job.company, job.title, job.jobUrl));
```

Python (`pip install apify-client`):

```python
from apify_client import ApifyClient

client = ApifyClient("YOUR_APIFY_TOKEN")

run = client.actor("orcaline/career-site-jobs").call(run_input={
    "companies": ["greenhouse:airbnb", "lever:palantir", "ashby:ramp"],
    "titleKeywords": ["engineer"],
    "maxItems": 100,
})

for job in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(job["company"], job["title"], job["jobUrl"])
```

It also works with Apify schedules, webhooks and [integrations](https://docs.apify.com/platform/integrations) such as Make, Zapier and n8n, and AI agents can call it through Apify's MCP server.

## FAQ

**How do I find a company's slug?**
Open the company's careers page and look at the address: `boards.greenhouse.io/stripe` means `greenhouse:stripe`. Or skip the detective work and paste the whole careers URL.

**How fresh is the data?**
As fresh as the board itself. Every run reads the board's public API live, nothing is cached. `postedAt` shows when the job went up, where the board publishes it.

**How does "Only new jobs since last run" work?**
The Actor remembers the jobs it already returned for the same company list, in a store in your own Apify account. The next run skips them. Change the company list and it starts fresh.

**Do I need proxies, a login or an API key from the job board?**
No. The Actor uses each board's official public API with no key and no proxies. You only need your Apify token to call it from code.

**What happens if a board refuses access or a slug is wrong?**
That company is logged as a warning and skipped, and the run carries on with the others. A refusal is never retried or worked around, and each site's robots.txt is respected.

**What does a daily schedule cost?**
US$0.002 per run plus US$0.001 per job returned. A daily run that returns 30 new jobs is about US$0.03, so roughly US$1 a month.

**Is this public data? What about personal data?**
Yes, these are public job postings that companies publish to attract applicants. No personal data is returned: recruiter names, emails and phone numbers are never read, and the description snippet has emails and phone numbers stripped out.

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
