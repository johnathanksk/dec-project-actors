---
title: "How to get every job from a Greenhouse, Lever or Ashby job board (API guide)"
description: "Greenhouse, Lever and Ashby all publish free public job-board APIs. Here is the exact request for each, what comes back, and how to track new jobs daily."
---

# How to get every job from a Greenhouse, Lever or Ashby job board

Most tech companies post jobs through an applicant tracking system (ATS). Three of the biggest, Greenhouse, Lever and Ashby, publish a free public API for every company's job board. No key, no login, no HTML scraping.

## Step 1: find the company's board slug

Open the company's careers page and look at the address:

| Careers page address | ATS | Slug |
|---|---|---|
| `boards.greenhouse.io/stripe` or `job-boards.greenhouse.io/stripe` | Greenhouse | `stripe` |
| `jobs.lever.co/palantir` | Lever | `palantir` |
| `jobs.ashbyhq.com/openai` | Ashby | `openai` |

## Step 2: call the public API

**Greenhouse**

```bash
curl "https://boards-api.greenhouse.io/v1/boards/stripe/jobs"
```

Returns `{ "jobs": [...] }` with `title`, `location.name`, `absolute_url`, `updated_at` and `first_published`. Add `?content=true` for departments and the description.

**Lever**

```bash
curl "https://api.lever.co/v0/postings/palantir?mode=json"
```

Returns an array of postings with `text` (the title), `categories.team`, `categories.location`, `workplaceType`, `hostedUrl` and `createdAt`.

**Ashby**

```bash
curl "https://api.ashbyhq.com/posting-api/job-board/openai"
```

Returns `{ "jobs": [...] }` with `title`, `department`, `team`, `location`, `isRemote`, `jobUrl` and `publishedAt`.

## Step 3: be a good citizen

- Respect each host's robots.txt (Lever asks for a 1-second crawl delay).
- One request per company per run is plenty: each call returns the whole board.
- Do not collect recruiter names or contact details.

## Step 4: track only new jobs

The APIs always return the full board, so to get alerts you need to remember which job IDs you have seen and compare on each run.

## The no-code option

If you would rather not maintain four different formats and the "seen jobs" state, the [Career Site Jobs Scraper](https://apify.com/orcaline/career-site-jobs) does all of this: Greenhouse, Lever, Ashby and Recruitee in one run, one clean record format, title and location filters, and an only-new mode for daily alerts. About US$1 per 1,000 jobs. I built it, and the [source is open](https://github.com/johnathanksk/dec-project-actors).

Want to see the data first? The [company hiring pages](../companies/) show open roles at 33 tech companies, updated every Monday.
