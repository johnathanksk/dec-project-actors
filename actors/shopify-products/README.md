# Shopify Store Product Catalogue and Price Tracker

Get every product from public Shopify stores with prices, sale status, stock status and variant counts, one record per product. Track competitors' new products and price changes. Costs US$1.00 per 1,000 products.

## What it does

You give it a list of Shopify store addresses. It reads each store's public product catalogue and returns one clean record per product: title, brand, product type, tags, lowest and highest price, compare-at price, whether it is on sale, whether it is in stock, and how many variants are available.

- Use it for **competitor price monitoring**, **new product alerts**, **catalogue research** and **market datasets**.
- Turn on **Only new products since last run** and schedule it daily to get just the new launches.
- Turn on **Include variant details** for per-variant SKU, price and availability.
- No login, no proxies, no browser. Typical runs finish in seconds.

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
