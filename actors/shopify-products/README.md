# Shopify Store Product Catalogue and Price Tracker

Give it a Shopify store. Get its whole catalogue back: prices, sales, stock and variants, one tidy row per product.

## Why people use it

- **Competitor price monitoring.** See who's discounting and by how much.
- **New launch alerts.** Schedule it with *Only new products since last run*.
- **Market research datasets** across a whole niche of stores.

## What's nice about it

- Reads the store's public catalogue directly. No browser, so it's quick: about 1,000 products in two minutes.
- Clean fields: lowest and highest price, compare-at price, `onSale`, `inStock`, variant counts.
- Optional per-variant detail with SKU, price and availability.
- Stores that keep their catalogue private are skipped politely and named in the log.

**US$1.00 per 1,000 products.**

## Input

| Field | What to enter |
|---|---|
| Store addresses (required) | One per line, for example `colourpop.com` or `https://www.allbirds.com` |
| Maximum products per store | Default 1,000 |
| Include variant details | Off by default |
| Maximum products in total | Default 1,000 |
| Only new products since last run | Off by default |

Example input:

```json
{
  "stores": ["colourpop.com", "www.allbirds.com"],
  "maxProductsPerStore": 500,
  "onlyNewSinceLastRun": true
}
```

## Output

One record per product:

```json
{
  "store": "www.deathwishcoffee.com",
  "productId": "1234567890",
  "title": "Example Dark Roast",
  "handle": "example-dark-roast",
  "productUrl": "https://www.deathwishcoffee.com/products/example-dark-roast",
  "vendor": "Death Wish Coffee",
  "productType": "Coffee",
  "tags": ["dark roast", "whole bean"],
  "minPrice": 19.99,
  "maxPrice": 54.99,
  "compareAtMinPrice": 24.99,
  "onSale": true,
  "variantCount": 4,
  "availableVariantCount": 3,
  "inStock": true,
  "optionNames": ["Size", "Grind"],
  "createdAt": "2025-03-01T10:00:00.000Z",
  "publishedAt": "2025-03-01T10:00:00.000Z",
  "updatedAt": "2026-12-08T09:12:00.000Z",
  "currencyNote": "Prices are in the store's own currency, which products.json does not state.",
  "scrapedAt": "2026-12-09T16:00:00.000Z"
}
```

## Pricing

Pay per result: **US$1.00 per 1,000 products** (US$0.001 per product), plus US$0.002 per run start. Checking 5 competitor stores daily for new products usually costs a few cents a month. You can set a maximum charge per run in Apify, and the Actor stops when it is reached.

## Limits

- Works only with Shopify stores that publish their catalogue. Some stores hide it or refuse automated access. Those stores are skipped and named in the log. The Actor never tries to get around a refusal.
- Prices are in the store's own currency. The catalogue does not say which currency that is.
- Product descriptions and images are not included. Open `productUrl` for them.
- The Actor respects each store's robots.txt and waits at least 1 second between requests to the same store.
- A store returns at most 250 products per request, so very large catalogues take a few seconds per thousand products.

## Feedback

If it saves you time, a quick rating on the Store page helps a lot. If something is off, open an issue on the Issues tab and I will take a look quickly.
