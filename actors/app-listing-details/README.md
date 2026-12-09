# App Store & Google Play Scraper

Get ratings, installs, price, version and last update for any Google Play or App Store app, both stores in one run. Paste IDs or links. $0.70 per 1,000 apps.

Paste app IDs or store links from either store. Get the listing facts back in one clean table. A test run costs under a cent.

## Why people use it

- **Track competitors:** ratings, rating counts, release cadence.
- **Enrich an app list** for market research or a pitch deck.
- **Compare prices across countries** by switching the store country.

## What's nice about it

- **Google Play and the App Store in the same run.** Mix package names, Apple ids and links freely.
- Name, category, rating, rating count, installs, price, in-app purchases, ads, content rating, version, last update and size.
- Pick the store **country** and **language**.
- Facts only, no reviews or images, so the output stays small and easy to use.

**US$0.70 per 1,000 apps.**

## Use cases

- **Export Google Play app ratings to a spreadsheet.** Rating, rating count and installs for a whole list of apps.
- **Track competitor app ratings and update cadence** with a weekly schedule.
- **Compare app prices across countries** by running the same list with a different `country`.
- **Look up App Store app details by ID in bulk.** Paste Apple ids or links, get one clean row each.
- **Check install ranges for a list of Android apps** before a market sizing exercise.
- **Enrich a list of app IDs** with name, category, price, in-app purchases and ads.

## Run it from your code

Call the Actor through the Apify API and get the apps back in the same request:

```bash
curl -X POST "https://api.apify.com/v2/acts/orcaline~app-listing-details/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "apps": ["com.spotify.music", "id324684580"],
    "country": "us",
    "language": "en"
  }'
```

The sync endpoint waits up to 5 minutes, which covers a couple of hundred apps. For longer lists, use the clients below, which wait until the run is done.

JavaScript (`npm install apify-client`):

```javascript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: 'YOUR_APIFY_TOKEN' });

const input = {
    apps: ['com.spotify.music', 'id324684580'],
    country: 'us',
    language: 'en',
};

const run = await client.actor('orcaline/app-listing-details').call(input);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
items.forEach((app) => console.log(app.store, app.name, app.ratingAverage, app.ratingCount));
```

Python (`pip install apify-client`):

```python
from apify_client import ApifyClient

client = ApifyClient("YOUR_APIFY_TOKEN")

run = client.actor("orcaline/app-listing-details").call(run_input={
    "apps": ["com.spotify.music", "id324684580"],
    "country": "us",
    "language": "en",
})

for app in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(app["store"], app["name"], app["ratingAverage"], app["ratingCount"])
```

It also works with Apify schedules, webhooks and [integrations](https://docs.apify.com/platform/integrations) such as Make, Zapier and n8n, and AI agents can call it through Apify's MCP server.

## FAQ

**How do I find an app's ID?**
On Google Play it is the `id=` part of the app's address, such as `com.spotify.music`. On the App Store it is the number after `id`, such as `324684580`. Or just paste the whole address.

**How fresh is the data?**
Each run reads the public store pages live, so you get what the stores show at that moment. `updatedAt` tells you when the app itself was last updated.

**Can I get data for another country or language?**
Yes. Set `country` (for example `gb` or `sg`) and `language` (for example `de` or `pt-BR`). Prices, ratings and availability follow the country you pick.

**Do I need proxies or a login? What if a store blocks a request?**
No proxies, no login, no API keys. If a store refuses a request or shows a bot check, that app gets an error record, which is free, and the block is never worked around. If every request in a run is refused, the run fails and nothing is charged.

**What does a weekly check cost?**
US$0.002 per run plus US$0.0007 per app. Checking 50 competitor apps every week is about US$0.04 a run, so under US$0.20 a month. Error records and invalid inputs are free.

**Is this public data? Why is `developerName` sometimes empty?**
Yes, it is the same listing anyone sees on the store. No personal data is returned: no developer emails, phones, addresses, reviews or images. Developer names are only filled in when they look like an organisation, so an individual developer's name is never published.

## Input

| Field | What to enter |
|---|---|
| Apps (required) | One per line: a Play package name such as `com.spotify.music`, a Play link such as `https://play.google.com/store/apps/details?id=com.spotify.music`, an Apple id such as `id324684580` or `324684580`, or an App Store link such as `https://apps.apple.com/us/app/spotify-music-and-podcasts/id324684580` |
| Country | Two-letter store country. Default `us`. An App Store link that already contains a country (for example `/gb/`) uses that country |
| Language | Default `en`. For example `de`, `fr`, `pt-BR` |
| Maximum apps | Default 1,000, up to 20,000 |

Example input:

```json
{
  "apps": [
    "com.spotify.music",
    "https://apps.apple.com/us/app/spotify-music-and-podcasts/id324684580",
    "com.duolingo",
    "id570060128"
  ],
  "country": "us",
  "language": "en"
}
```

**How to find an app's ID:** on Google Play, the ID is the `id=` part of the app's address, such as `com.spotify.music`. On the App Store, it is the number after `id` at the end of the address, such as `324684580`. You can also paste the whole address.

## Output

One record per app. These two are from a real run on 9 Dec 2026:

```json
{
  "input": "com.spotify.music",
  "store": "google-play",
  "appId": "com.spotify.music",
  "name": "Spotify: Music and Podcasts",
  "developerName": "Spotify AB",
  "developerIsOrganisation": true,
  "category": "Music & Audio",
  "ratingAverage": 4.35,
  "ratingCount": 36749347,
  "installs": "1,000,000,000+",
  "priceText": "Free",
  "isFree": true,
  "hasInAppPurchases": true,
  "containsAds": true,
  "contentRating": "Teen",
  "version": "Varies with device",
  "updatedAt": "2026-12-08T09:31:51.000Z",
  "releasedAt": "2014-05-27",
  "sizeText": null,
  "minOsText": "Varies with device",
  "summary": "Listen to songs, play podcasts, create playlists and discover music you'll love",
  "appUrl": "https://play.google.com/store/apps/details?id=com.spotify.music",
  "country": "us",
  "language": "en",
  "scrapedAt": "2026-12-09T15:27:40.443Z",
  "error": null
}
```

```json
{
  "input": "https://apps.apple.com/us/app/spotify-music-and-podcasts/id324684580",
  "store": "app-store",
  "appId": "324684580",
  "name": "Spotify: Music and Podcasts",
  "developerName": "Spotify",
  "developerIsOrganisation": true,
  "category": "Music",
  "ratingAverage": 4.8,
  "ratingCount": 43589557,
  "installs": null,
  "priceText": "Free",
  "isFree": true,
  "hasInAppPurchases": false,
  "containsAds": true,
  "contentRating": "13+",
  "version": "9.2.6",
  "updatedAt": "2026-12-03T06:57:04.000Z",
  "releasedAt": null,
  "sizeText": "338.2 MB",
  "minOsText": "Requires iOS 16.1 or later.",
  "summary": "With the Spotify app, you can explore an extensive library of music and podcasts for free. Curate the best playlists and stream millions of free songs, albums, and original podcasts on your phone...",
  "appUrl": "https://apps.apple.com/us/app/spotify-music-and-podcasts/id324684580",
  "country": "us",
  "language": "en",
  "scrapedAt": "2026-12-09T15:27:40.474Z",
  "error": null
}
```

Fields a store does not show are `null`. Google Play does not show a download size; the App Store does not show installs or the first release date.

If an app cannot be read, you still get a record for it, with `error` filled in (for example "App not found in this store and country"). **Error records are free.**

## Pricing

Pay per result: **US$0.70 per 1,000 apps** (US$0.0007 per app), plus US$0.002 per run start. Checking 50 competitor apps every week costs about US$0.04 a run. Invalid inputs and apps that are not found are not charged. You can set a maximum charge per run in Apify, and the Actor stops when it is reached.

## Limits

- **Speed:** the Actor waits at least 1 second between requests to each store, as a courtesy to the stores. Google Play and the App Store are fetched side by side, so 1,000 apps take about 17 minutes. An App Store entry given as a bare id needs one extra request (the store redirects to the full address), so 1,000 bare Apple ids take about 33 minutes; paste full App Store links to make it faster.
- **Developer names:** to avoid publishing private people's names, `developerName` is only filled when the developer looks like an organisation: the name contains a company marker such as Inc, LLC, Ltd, Limited, GmbH, Corp, Pte, S.A., AB, Oy, BV, AG, PLC, Studios, Games, Technologies, Labs, Software, Apps, Media or Group, or it equals the app's own brand (for example "Spotify" for "Spotify: Music and Podcasts"). Otherwise `developerName` is `null` and `developerIsOrganisation` is `false`. This also hides some well-known companies whose store name has no marker, such as "Supercell".
- **Never returned:** developer email, phone, address, website contacts or privacy-policy contacts; reviews; screenshots and icons; the full description. `summary` is at most 200 characters with emails and phone numbers removed.
- **Other languages:** names, categories and summaries follow the chosen language. Google Play `releasedAt` is only read in English, and the App Store `containsAds` flag is read from the English age-rating notes, so these may be `null` in other languages.
- **"Varies with device":** for some Play apps the store shows no single version or minimum Android version; the Actor returns the store's own words.
- **Blocks:** if a store refuses a request, shows a bot check or keeps asking us to slow down, that app gets an error record. The Actor never tries to get around a block. If every request in a run is refused, the run fails and nothing is charged.
- Only public store pages are used, and each store's robots.txt is checked before every page.

## Feedback

If it saves you time, a quick rating on the Store page helps a lot. If something is off, open an issue on the Issues tab and I will take a look quickly.
