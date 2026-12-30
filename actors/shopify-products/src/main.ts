// Shopify store product catalogue: products, prices and stock status from a store's public products.json.
import { Actor, log } from 'apify';
import { openSeenState, politeJson, toIso } from './common.js';

interface Input {
    stores: string[];
    maxProductsPerStore?: number;
    maxItems?: number;
    onlyNewSinceLastRun?: boolean;
    includeVariants?: boolean;
    onlyOnSale?: boolean;
    onlyInStock?: boolean;
}

type R = Record<string, any>;

/** Accepts "store.com", "https://store.com/anything" or "store.myshopify.com". Returns the host or null. */
export function parseStore(raw: string): string | null {
    const s = raw.trim();
    if (!s) return null;
    try {
        const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
        if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return null;
        return u.hostname.toLowerCase();
    } catch {
        return null;
    }
}

const num = (v: unknown) => {
    const n = typeof v === 'number' ? v : Number.parseFloat(String(v ?? ''));
    return Number.isFinite(n) ? n : null;
};

function toRecord(store: string, p: R, includeVariants: boolean) {
    const variants: R[] = Array.isArray(p.variants) ? p.variants : [];
    const prices = variants.map((v) => num(v.price)).filter((n): n is number => n !== null);
    const compare = variants.map((v) => num(v.compare_at_price)).filter((n): n is number => n !== null && n > 0);
    const available = variants.filter((v) => v.available === true).length;
    const minPrice = prices.length ? Math.min(...prices) : null;
    const minCompare = compare.length ? Math.min(...compare) : null;
    return {
        store,
        productId: String(p.id),
        title: typeof p.title === 'string' ? p.title.trim() : '',
        handle: p.handle ?? null,
        productUrl: p.handle ? `https://${store}/products/${p.handle}` : null,
        vendor: typeof p.vendor === 'string' && p.vendor.trim() ? p.vendor.trim() : null,
        productType: typeof p.product_type === 'string' && p.product_type.trim() ? p.product_type.trim() : null,
        tags: Array.isArray(p.tags) ? p.tags : typeof p.tags === 'string' && p.tags ? p.tags.split(',').map((t: string) => t.trim()) : [],
        minPrice,
        maxPrice: prices.length ? Math.max(...prices) : null,
        compareAtMinPrice: minCompare,
        onSale: minPrice !== null && minCompare !== null && minCompare > minPrice,
        discountPercent: minPrice !== null && minCompare !== null && minCompare > minPrice ? Math.round((1 - minPrice / minCompare) * 1000) / 10 : null,
        variantCount: variants.length,
        availableVariantCount: available,
        inStock: available > 0,
        optionNames: Array.isArray(p.options) ? p.options.map((o: R) => o.name).filter(Boolean) : [],
        variants: includeVariants
            ? variants.map((v) => ({ variantId: String(v.id), title: v.title ?? null, sku: v.sku || null, price: num(v.price), compareAtPrice: num(v.compare_at_price), available: v.available === true }))
            : undefined,
        createdAt: toIso(p.created_at),
        publishedAt: toIso(p.published_at),
        updatedAt: toIso(p.updated_at),
        currencyNote: 'Prices are in the store\'s own currency, which products.json does not state.',
        scrapedAt: new Date().toISOString(),
    };
}

await Actor.init();
try {
    const input = (await Actor.getInput<Input>()) ?? ({} as Input);
    const rawStores = (input.stores ?? []).filter((s) => typeof s === 'string' && s.trim());
    if (!rawStores.length) throw new Error('Input "stores" is empty. Add at least one store domain such as "colourpop.com".');
    const stores = [...new Set(rawStores.map(parseStore).filter((s): s is string => !!s))];
    for (const r of rawStores) if (!parseStore(r)) log.warning(`Not a valid store address, skipped: "${r}"`);
    const perStore = Math.max(1, Math.min(input.maxProductsPerStore ?? 1000, 25_000));
    const maxItems = Math.max(1, Math.min(input.maxItems ?? 1000, 100_000));
    const includeVariants = input.includeVariants === true;
    const onlyOnSale = input.onlyOnSale === true;
    const onlyInStock = input.onlyInStock === true;
    const seen = input.onlyNewSinceLastRun ? await openSeenState('shopify-products-state', [...stores].sort()) : null;

    let pushed = 0;
    outer: for (const store of stores) {
        let storeCount = 0;
        for (let page = 1; page <= 100; page++) {
            const data = await politeJson<R>(`https://${store}/products.json?limit=250&page=${page}`);
            if (!data) {
                if (page === 1) log.warning(`${store}: no public catalogue (not a Shopify store, catalogue hidden, or access refused). Skipped.`);
                break;
            }
            const products: R[] = Array.isArray(data.products) ? data.products : [];
            if (!products.length) break;
            for (const p of products) {
                const key = `${store}:${p.id}`;
                if (seen?.has(key)) continue;
                const record = toRecord(store, p, includeVariants);
                if ((onlyOnSale && !record.onSale) || (onlyInStock && !record.inStock)) continue;
                const res = await Actor.pushData(record, 'product');
                seen?.add(key);
                pushed++;
                storeCount++;
                if (pushed >= maxItems || res?.eventChargeLimitReached) {
                    if (res?.eventChargeLimitReached) log.info('Your maximum charge for this run was reached. Stopping.');
                    break outer;
                }
                if (storeCount >= perStore) break;
            }
            if (storeCount >= perStore || products.length < 250) break;
        }
        log.info(`${store}: ${storeCount} products saved`);
    }
    await seen?.save();
    log.info(`Done. ${pushed} products saved.`);
    if (!pushed) log.warning('No products were returned. Check the store addresses; some stores do not publish their catalogue.');
    await Actor.exit();
} catch (e) {
    await Actor.fail((e as Error).message);
}
