# App Details from Google Play and the App Store: ratings, installs, price, version

App Details from Google Play and the App Store: give it a list of app IDs or store links and get one clean record per app with name, category, rating, rating count, installs, price, in-app purchases, ads, content rating, version, last update date and size. Costs US$0.70 per 1,000 apps.

## What it does

You give it a list of apps. It opens each app's public store page on Google Play or the Apple App Store and returns the listing facts as one structured record. Use it to track competitors' ratings and release cadence, enrich an app list for market research, check prices across countries, or feed a dashboard.

- Works with **Google Play** and the **Apple App Store** in one run.
- Accepts **package names, Apple ids or store links**, mixed in one list. Duplicates are removed.
- Pick the **country** and **language** of the store.
- Facts only: no reviews, no screenshots, no icons, no full description.
- No login, no proxies, no browser.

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
