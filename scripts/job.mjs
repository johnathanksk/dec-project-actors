// Score a "job" = regex over title+description. Prints incumbents and criteria.
import { readFileSync } from 'node:fs';
const { items } = JSON.parse(readFileSync('research/store-snapshot-2026-12-09.json', 'utf8'));
const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const med = a => { const s = a.filter(x => x != null && x > 0).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
for (const [name, re, excl] of jobs) {
  const r = new RegExp(re, 'i'), x = excl ? new RegExp(excl, 'i') : null;
  const m = items.filter(a => r.test(process.env.T ? a.title : a.title + ' ' + a.description) && !(x && x.test(a.title + ' ' + a.description))).sort((a, b) => b.users30 - a.users30);
  const top5 = m.slice(0, 5), demand = top5.reduce((s, a) => s + a.users30, 0);
  const young = m.filter(a => a.totalUsers > 0 && a.users90 / a.totalUsers >= 0.85);
  const youngHit = young.filter(a => a.users30 >= 10);
  const medPrice = med(m.filter(a => a.model === 'PPE' || a.model === 'PPR').map(a => a.priceUsd));
  const L = m[0] || {};
  const room = [];
  if (L.rating != null && L.rating < 4.3) room.push('rating<4.3');
  if ((L.reviews ?? 0) <= 5) room.push('<=5 reviews');
  if (L.priceUsd && medPrice && L.priceUsd >= 2 * medPrice) room.push('price>=2x median');
  if (L.users7 * 30 / 7 < L.users30 * 0.85) room.push('falling(7d run-rate)');
  console.log(`\n### ${name}: n=${m.length} demandTop5=${demand} young=${young.length} youngHit=${youngHit.length} medianPrice/1k=${medPrice ? (medPrice * 1000).toFixed(2) : '-'} room=[${room}]`);
  for (const a of top5) console.log(`  ${a.slug} u30=${a.users30} u7=${a.users7} tot=${a.totalUsers} r=${a.rating ?? '-'}(${a.reviews}) ${a.model} ${a.priceUsd != null ? '$' + (a.priceUsd * 1000).toFixed(2) + '/1k' : a.monthlyUsd != null ? '$' + a.monthlyUsd + '/mo' : ''}`);
  for (const a of youngHit.slice(0, 3)) console.log(`  YOUNG ${a.slug} u30=${a.users30} tot=${a.totalUsers}`);
}
