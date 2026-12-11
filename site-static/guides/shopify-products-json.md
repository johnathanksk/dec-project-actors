---
title: "How to get every product and price from a Shopify store (products.json)"
description: "Most Shopify stores publish their catalogue at /products.json. How to page through it, what fields you get, and how to track prices and new launches."
---

# How to get every product and price from a Shopify store

Most Shopify stores serve their public catalogue as JSON at `/products.json`. It is the same data shoppers see, in a clean format.

## The request

```bash
curl "https://colourpop.com/products.json?limit=250&page=1"
```

Up to 250 products per page. Keep increasing `page` until a page comes back with fewer than 250.

## What you get

Each product has `title`, `handle`, `vendor`, `product_type`, `tags`, `created_at`, `updated_at` and a `variants` array. Each variant has `price`, `compare_at_price`, `sku` and `available`.

Useful things to derive:

- **On sale:** `compare_at_price` greater than `price`.
- **In stock:** any variant with `available: true`.
- **New launches:** product IDs you have not seen before.

## The gotchas

- Some stores hide the endpoint or refuse automated requests. Respect that and move on.
- Prices are in the store's currency, which the endpoint does not state.
- Respect robots.txt and wait a second between requests.

## The no-code option

The [Shopify Product & Price Scraper](https://apify.com/orcaline/shopify-products) pages through any public store, returns one tidy record per product with `minPrice`, `onSale` and `inStock`, optional variant SKUs, and an only-new mode for launch alerts. US$1 per 1,000 products. I built it.
