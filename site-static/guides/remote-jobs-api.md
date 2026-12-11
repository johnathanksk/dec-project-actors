---
title: "How to collect remote job listings from Remote OK, Jobicy and We Work Remotely"
description: "Three remote job boards publish public feeds. The endpoints, their terms, how to deduplicate across them, and a ready-made feed."
---

# How to collect remote job listings from three boards

Remote OK, Jobicy and We Work Remotely each publish a public feed. Together they cover a few thousand new remote jobs a week.

## The feeds

**Remote OK** (JSON API)

```bash
curl "https://remoteok.com/api"
```

The first element is a legal notice; skip it. Their terms ask you to link back to Remote OK and name it as the source.

**Jobicy** (JSON API)

```bash
curl "https://jobicy.com/api/jobs?count=100"
```

Paginated with a cursor. Their terms ask that syncs start at most once an hour, and allow redistribution with credit.

**We Work Remotely** (RSS)

```bash
curl "https://weworkremotely.com/remote-jobs.rss"
```

Plus one RSS feed per category. Each item title is `Company: Job title`.

## Deduplicate across boards

The same job often appears on more than one board. A simple key works well: lowercase the company name and title, strip punctuation, and keep the first one you see.

## Filter for what matters

Most "remote" jobs are not open to anyone, anywhere. In our weekly snapshot only about 7% were truly worldwide, and about half were US-only. Filter on the location or region field before you show jobs to anyone.

## The no-code option

The [Remote Jobs Scraper](https://apify.com/orcaline/remote-jobs) reads all three, removes duplicates, filters by role, region and age, keeps the source link on every record, and can return only new jobs each run. About US$1 per 1,000 jobs. I built it.

See this week's numbers: [Remote hiring snapshot](../remote-hiring/).
