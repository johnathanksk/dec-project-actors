// Store search ranks for each Actor's buyer phrases and exact title (public Store API, no token).
// Usage: node scripts/ranks.mjs <outFile>
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const out = process.argv[2] ?? `ranks/${new Date().toISOString().slice(0, 10)}.json`;
const USER = 'orcaline';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const result = { date: new Date().toISOString().slice(0, 10), actors: {} };

for (const name of readdirSync('actors')) {
    const storePath = join('actors', name, 'store.json');
    if (!existsSync(storePath)) continue;
    const store = JSON.parse(readFileSync(storePath, 'utf8'));
    const phrases = [...(store.buyerPhrases ?? []), store.title];
    const ranks = {};
    const leaders = {};
    for (const p of phrases) {
        const res = await fetch(`https://api.apify.com/v2/store?limit=100&search=${encodeURIComponent(p)}`);
        const items = res.ok ? (await res.json()).data.items : [];
        const i = items.findIndex((x) => x.username === USER && x.name === name);
        ranks[p] = i < 0 ? null : i + 1;
        leaders[p] = items.slice(0, 5).map((x) => ({ id: `${x.username}/${x.name}`, title: x.title, users30: x.stats?.totalUsers30Days ?? null, rating: x.stats?.actorReviewRating ?? null, reviews: x.stats?.actorReviewCount ?? 0, description: (x.description ?? '').slice(0, 200) }));
        await sleep(500);
    }
    result.actors[name] = { ranks, leaders };
    const shown = Object.values(ranks).filter((r) => r !== null);
    console.log(`${name}: in top 100 for ${shown.length}/${phrases.length} phrases${shown.length ? `, best #${Math.min(...shown)}` : ''}`);
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 1) + '\n');
