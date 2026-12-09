// Pull the public Apify Store listing (no token) and save a slim dated snapshot.
// Usage: node scripts/census.mjs [maxActors]
import { writeFileSync } from 'node:fs';

const MAX = Number(process.argv[2] || 30000);
const PAGE = 1000;
const date = new Date().toISOString().slice(0, 10);

function primaryPrice(p) {
  if (!p) return { model: null, priceUsd: null };
  if (p.pricingModel === 'PAY_PER_EVENT') {
    const ev = p.pricingPerEvent?.actorChargeEvents || {};
    const prim = Object.values(ev).find((e) => e.isPrimaryEvent) || Object.values(ev).find((e) => !e.isOneTimeEvent);
    const t = prim?.eventTieredPricingUsd;
    const v = t ? (t.FREE ?? t.BRONZE ?? Object.values(t)[0])?.tieredEventPriceUsd : prim?.eventPriceUsd;
    return { model: 'PPE', priceUsd: v ?? null, event: prim?.eventTitle ?? null };
  }
  if (p.pricingModel === 'PRICE_PER_DATASET_ITEM') {
    const t = p.tieredPricing;
    const per = t ? (t.FREE ?? t.BRONZE ?? Object.values(t)[0])?.tieredPricePerUnitUsd : p.pricePerUnitUsd;
    return { model: 'PPR', priceUsd: per ?? null };
  }
  if (p.pricingModel === 'FLAT_PRICE_PER_MONTH') return { model: 'RENTAL', priceUsd: null, monthlyUsd: p.pricePerUnitUsd ?? null };
  return { model: p.pricingModel, priceUsd: null };
}

const out = [];
for (let offset = 0; offset < MAX; offset += PAGE) {
  const url = `https://api.apify.com/v2/store?limit=${PAGE}&offset=${offset}&sortBy=popularity`;
  let json;
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await fetch(url);
    if (r.ok) { json = await r.json(); break; }
    await new Promise((res) => setTimeout(res, 2000 * (attempt + 1)));
  }
  if (!json) throw new Error(`failed at offset ${offset}`);
  const items = json.data.items;
  for (const it of items) { // emails in descriptions are removed (no personal data)
    const s = it.stats || {};
    out.push({
      id: it.id,
      slug: `${it.username}/${it.name}`,
      title: it.title,
      description: (it.description || '').replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email removed]').slice(0, 300),
      categories: it.categories || [],
      totalUsers: s.totalUsers ?? 0,
      users7: s.totalUsers7Days ?? 0,
      users30: s.totalUsers30Days ?? 0,
      users90: s.totalUsers90Days ?? 0,
      rating: s.actorReviewRating ?? null,
      reviews: s.actorReviewCount ?? 0,
      ...primaryPrice(it.currentPricingInfo),
    });
  }
  process.stderr.write(`offset ${offset}: ${items.length}\n`);
  if (items.length < PAGE) break;
  await new Promise((res) => setTimeout(res, 500)); // polite pacing
}
const file = `research/store-snapshot-${date}.json`;
writeFileSync(file, JSON.stringify({ fetchedAt: new Date().toISOString(), source: 'https://api.apify.com/v2/store sortBy=popularity', count: out.length, items: out }));
console.log(`${out.length} actors -> ${file}`);
