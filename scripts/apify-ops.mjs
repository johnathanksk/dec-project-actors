// Operations against the Apify API for GitHub Actions: stats, health, publish.
// Reads APIFY_TOKEN from the environment. Never prints it.
// Usage: node scripts/apify-ops.mjs stats|health|publish [actorName ...]
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const TOKEN = process.env.APIFY_TOKEN;
if (!TOKEN) {
    console.error('APIFY_TOKEN is not set.');
    process.exit(1);
}
const API = 'https://api.apify.com/v2';

async function api(path, { method = 'GET', body, allow404 = false } = {}) {
    const res = await fetch(API + path, {
        method,
        headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (allow404 && res.status === 404) return null;
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${path} -> HTTP ${res.status}: ${text.slice(0, 300)}`);
    return text ? JSON.parse(text).data ?? JSON.parse(text) : null;
}

function localActors(filter) {
    const dirs = readdirSync('actors', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    return dirs.filter((d) => existsSync(join('actors', d, '.actor', 'actor.json')) && (!filter.length || filter.includes(d)));
}

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

async function me() {
    return api('/users/me');
}

async function stats(names) {
    const user = await me();
    const day = new Date().toISOString().slice(0, 10);
    const since = Date.now() - 24 * 3600 * 1000;
    const out = { date: day, fetchedAt: new Date().toISOString(), actors: {} };
    for (const name of names) {
        const act = await api(`/acts/${user.username}~${name}`, { allow404: true });
        if (!act) {
            out.actors[name] = { deployed: false };
            continue;
        }
        const runs = (await api(`/acts/${act.id}/runs?desc=true&limit=200`))?.items ?? [];
        const last24 = runs.filter((r) => new Date(r.startedAt).getTime() >= since);
        const byStatus = {};
        for (const r of last24) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
        out.actors[name] = {
            deployed: true,
            isPublic: act.isPublic,
            totalUsers: act.stats?.totalUsers ?? null,
            users7Days: act.stats?.totalUsers7Days ?? null,
            users30Days: act.stats?.totalUsers30Days ?? null,
            users90Days: act.stats?.totalUsers90Days ?? null,
            totalRuns: act.stats?.totalRuns ?? null,
            runsLast24h: last24.length,
            runsLast24hByStatus: byStatus,
            ownRunsNote: 'Runs listed are runs visible to the owner account, including health checks.',
            reviewRating: act.stats?.actorReviewRating ?? null,
            reviewCount: act.stats?.actorReviewCount ?? null,
        };
    }
    // Account usage this month (platform cost). Earnings are not exposed by this endpoint.
    try {
        const usage = await api('/users/me/usage/monthly');
        out.accountUsageUsd = usage?.totalUsageCreditsUsdAfterVolumeDiscount ?? usage?.totalUsageCreditsUsd ?? null;
    } catch (e) {
        out.accountUsageUsd = null;
        out.accountUsageError = e.message.replace(TOKEN, '***');
    }
    out.earningsNote = 'Developer earnings are not available from this API call. Read them in Apify Console > Development > Insights, or add them when an endpoint is confirmed.';
    mkdirSync('stats', { recursive: true });
    writeFileSync(join('stats', `${day}.json`), JSON.stringify(out, null, 2) + '\n');
    console.log(`Wrote stats/${day}.json for ${names.length} Actors.`);
}

async function health(names) {
    const user = await me();
    const failures = [];
    for (const name of names) {
        const act = await api(`/acts/${user.username}~${name}`, { allow404: true });
        if (!act) {
            console.log(`${name}: not deployed yet, skipped.`);
            continue;
        }
        const schema = readJson(join('actors', name, '.actor', 'input_schema.json'));
        const input = {};
        for (const [k, v] of Object.entries(schema.properties ?? {})) if (v.prefill !== undefined) input[k] = v.prefill;
        const started = Date.now();
        let problem = null;
        let items = 0;
        let runId = null;
        try {
            // The API waits at most 60 s per call, so keep polling until the run ends or 6 minutes pass.
            let run = await api(`/acts/${act.id}/runs?waitForFinish=60&memory=256`, { method: 'POST', body: input });
            runId = run.id;
            while (['READY', 'RUNNING'].includes(run.status) && Date.now() - started < 360_000) {
                run = await api(`/actor-runs/${run.id}?waitForFinish=60`);
            }
            const secs = Math.round((Date.now() - started) / 1000);
            if (run.status !== 'SUCCEEDED') problem = `Run ended with status ${run.status} after ${secs} s. Run ID ${run.id}.`;
            else {
                // The dataset's itemCount lags a few seconds behind short runs, so read items directly.
                const listRes = await fetch(`${API}/datasets/${run.defaultDatasetId}/items?limit=1&clean=true`, { headers: { authorization: `Bearer ${TOKEN}` } });
                const total = Number(listRes.headers.get('x-apify-pagination-total'));
                const first = listRes.ok ? await listRes.json() : [];
                items = Number.isFinite(total) && total > 0 ? total : Array.isArray(first) ? first.length : 0;
                const usd = run.usageTotalUsd ?? null;
                console.log(`${name}: ${items} items in ${secs} s, platform usage US$${usd ?? '?'}`);
                if (!items) problem = `Run succeeded but returned 0 items. Run ID ${run.id}.`;
                else if (secs > 300) problem = `Run took ${secs} s, over the 5 minute limit. Run ID ${run.id}.`;
            }
        } catch (e) {
            problem = e.message.replace(TOKEN, '***');
        }
        if (problem && runId) {
            // Attach the end of the run log so the failure can be diagnosed from the GitHub issue.
            try {
                const res = await fetch(`${API}/actor-runs/${runId}/log`, { headers: { authorization: `Bearer ${TOKEN}` } });
                const tail = (await res.text()).split('\n').slice(-30).join('\n').replaceAll(TOKEN, '***');
                problem += `\n\nLast log lines:\n\`\`\`\n${tail}\n\`\`\``;
            } catch {
                /* log is optional */
            }
        }
        console.log(`${name}: ${problem ? 'FAIL ' + problem : `OK, ${items} items`}`);
        if (problem) failures.push({ name, problem });
    }
    writeFileSync('health-failures.json', JSON.stringify(failures));
}

async function publish(names) {
    const user = await me();
    const manual = [];
    for (const name of names) {
        const storePath = join('actors', name, 'store.json');
        if (!existsSync(storePath)) continue;
        const store = readJson(storePath);
        const act = await api(`/acts/${user.username}~${name}`, { allow404: true });
        if (!act) {
            manual.push(`${name}: not deployed yet. Merge a change under actors/${name}/ first so deploy.yml builds it.`);
            continue;
        }
        const events = {};
        for (const [key, ev] of Object.entries(store.pricing?.events ?? {})) {
            events[key] = { eventTitle: ev.title, eventDescription: ev.description, eventPriceUsd: ev.priceUsd };
        }
        const actorJson = readJson(join('actors', name, '.actor', 'actor.json'));
        const body = { title: store.title, description: actorJson.description };
        if (store.seoTitle) body.seoTitle = store.seoTitle;
        if (store.seoDescription) body.seoDescription = store.seoDescription;
        // Apify keeps pricing as a history: a change must resend the existing entries and append the new one.
        const existing = act.pricingInfos ?? [];
        const current = existing.at(-1);
        const priceKey = (evs) =>
            JSON.stringify(Object.entries(evs ?? {}).map(([k, v]) => [k, Number(v.eventPriceUsd)]).sort());
        const unchanged = current?.pricingModel === 'PAY_PER_EVENT' && priceKey(current.pricingPerEvent?.actorChargeEvents) === priceKey(events);
        if (Object.keys(events).length && !unchanged) {
            body.pricingInfos = [...existing, { pricingModel: 'PAY_PER_EVENT', pricingPerEvent: { actorChargeEvents: events } }];
            console.log(`${name}: pricing differs from what Apify has, appending a new pricing entry.`);
        } else if (unchanged) {
            console.log(`${name}: pricing already matches store.json, not resent.`);
        }
        if (typeof store.visibility === 'string') body.isPublic = store.visibility === 'public';
        try {
            await api(`/acts/${act.id}`, { method: 'PUT', body });
            console.log(`${name}: applied title, pricing and visibility (${store.visibility}).`);
            // Read the settings back so the log proves what Apify actually stored.
            const check = await api(`/acts/${act.id}`);
            const info = (check.pricingInfos ?? []).at(-1);
            const evs = Object.entries(info?.pricingPerEvent?.actorChargeEvents ?? {}).map(([k, v]) => `${k}=$${v.eventPriceUsd ?? '?'}`);
            console.log(`${name}: stored model ${info?.pricingModel ?? 'none'}; events ${evs.join(', ') || 'none'}; public ${check.isPublic}; store URL https://apify.com/${check.username}/${check.name}; description ${check.description === actorJson.description ? 'matches' : 'DIFFERS'}; seoTitle ${check.seoTitle === store.seoTitle ? 'matches' : 'DIFFERS (' + check.seoTitle + ')'}`);
        } catch (e) {
            const msg = e.message.replace(TOKEN, '***');
            console.log(`${name}: API refused: ${msg}`);
            manual.push(
                `${name}: the API refused the change (${msg}). In Apify Console: Actors > ${name} > Publication. ` +
                    `Set the pricing to pay per event with the events in actors/${name}/store.json, then click "Publish to Store" if visibility is public.`,
            );
        }
    }
    writeFileSync('publish-manual-steps.md', manual.length ? manual.map((m) => `- ${m}`).join('\n') + '\n' : '');
}

const [cmd, ...rest] = process.argv.slice(2);
const names = localActors(rest);
const run = { stats, health, publish }[cmd];
if (!run) {
    console.error('Usage: node scripts/apify-ops.mjs stats|health|publish [actorName ...]');
    process.exit(1);
}
await run(names);
