---
title: "How to get Google Play and App Store app details in bulk"
description: "Ratings, rating counts, installs, price, version and last update for a list of apps on both stores: the options and a hosted tool."
---

# How to get Google Play and App Store app details in bulk

You have a list of apps and want a table: rating, number of ratings, installs, price, version, last update. Neither store offers a simple public API for this.

## Your options

1. **Copy by hand.** Fine for five apps, painful for fifty.
2. **Official developer consoles.** Only show your own apps.
3. **Read the public app pages.** Each app has a public page on Google Play (`play.google.com/store/apps/details?id=<package>`) and the App Store (`apps.apple.com/<country>/app/id<number>`). The facts are in the page. Respect each site's robots.txt, go slowly, and never collect reviews or personal data.

## Find the IDs

- **Google Play:** the `id=` part of the link, for example `com.spotify.music`.
- **App Store:** the number after `id` in the link, for example `id324684580`.

## The no-code option

The [App Store & Google Play Scraper](https://apify.com/orcaline/app-listing-details) takes a mixed list of package names, Apple IDs or links and returns one clean row per app from both stores: name, category, rating, rating count, installs, price, in-app purchases, ads, content rating, version, last update and size. You can choose the store country. US$0.70 per 1,000 apps. I built it.
