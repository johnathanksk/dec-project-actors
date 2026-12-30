# Shopify Product & Price Scraper

Get every product, price, sale and stock status from any public Shopify store. Variant SKUs on request, plus an only-new mode for competitor launch alerts. $1 per 1,000 products.

Give it a Shopify store. Get its whole catalogue back: prices, sales, stock and variants, one tidy row per product. A test run with the example input costs about 5 cents.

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

## Use cases

- **Monitor a competitor's Shopify prices daily.** Schedule it and compare `minPrice`, `onSale` and `inStock` between runs.
- **Get alerts when a Shopify store launches new products.** Turn on *Only new products since last run*.
- **Export a Shopify store's full product catalogue to CSV or Excel.** One row per product, ready for a spreadsheet.
- **Find which products are on sale or out of stock** across a group of stores.
- **Collect SKUs and variant prices** with *Include variant details* on.
- **Build a product dataset for a whole niche** of Shopify stores in one run.

## Run it from your code

Call the Actor through the Apify API and get the products back in the same request:

```bash
curl -X POST "https://api.apify.com/v2/acts/orcaline~shopify-products/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "stores": ["colourpop.com", "www.deathwishcoffee.com"],
    "maxProductsPerStore": 100,
    "maxItems": 200
  }'
```

JavaScript (`npm install apify-client`):

```javascript
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: 'YOUR_APIFY_TOKEN' });

const input = {
    stores: ['colourpop.com', 'www.deathwishcoffee.com'],
    maxProductsPerStore: 100,
    maxItems: 200,
};

const run = await client.actor('orcaline/shopify-products').call(input);
const { items } = await client.dataset(run.defaultDatasetId).listItems();
items.forEach((p) => console.log(p.store, p.title, p.minPrice, p.onSale));
```

Python (`pip install apify-client`):

```python
from apify_client import ApifyClient

client = ApifyClient("YOUR_APIFY_TOKEN")

run = client.actor("orcaline/shopify-products").call(run_input={
    "stores": ["colourpop.com", "www.deathwishcoffee.com"],
    "maxProductsPerStore": 100,
    "maxItems": 200,
})

for p in client.dataset(run["defaultDatasetId"]).iterate_items():
    print(p["store"], p["title"], p["minPrice"], p["onSale"])
```

It also works with Apify schedules, webhooks and [integrations](https://docs.apify.com/platform/integrations) such as Make, Zapier and n8n, and AI agents can call it through Apify's MCP server.

## FAQ

**Will it work with any Shopify store?**
It works with stores that publish their public catalogue, which many do. If a store hides it or refuses automated access, that store is skipped and named in the log. The Actor never tries to get around a refusal. The quickest way to know is a small test run.

**Does "Only new products since last run" catch price changes?**
No. It remembers product IDs, so it returns products the store has added since your last run with the same store list. To track prices, leave it off and compare runs.

**What currency are the prices in?**
The store's own currency. The public catalogue does not say which one, so check the store if it sells in several.

**Do I need proxies, a login or a Shopify API key?**
No. The Actor reads the store's public catalogue with no login, no key and no proxies. It respects each store's robots.txt and waits at least 1 second between requests.

**What does a daily price check cost?**
US$0.002 per run plus US$0.001 per product returned. A daily check of a 500-product store is about US$0.50 a run, so roughly US$15 a month. With only-new mode on you pay only for new products, often just the US$0.002 run start.

**Is this public data? What about personal data?**
Yes, it is the same catalogue any shopper sees on the store. The output holds product facts only: no customer data, no descriptions, no images. `vendor` is the brand name the store sets.

## Input

| Field | What to enter |
|---|---|
| Store addresses (required) | One per line, for example `colourpop.com` or `https://www.allbirds.com` |
| Maximum products per store | Default 1,000 |
| Include variant details | Off by default |
| Maximum products in total | Default 1,000 |
| Only new products since last run | Off by default |
| Only products on sale | Off by default. Keeps products whose compare-at price is above the price. |
| Only products in stock | Off by default. Keeps products with at least one available variant. |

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
  "discountPercent": 20,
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
