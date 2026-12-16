// Bulk URL status and redirect chain checker: status, every redirect hop, final URL, timing and problem flags per URL.
import { Actor, log } from 'apify';
import { isPrivateHost, normalizeUrl, requestOnce, robotsVerdict, withHostSlot, type RequestResult } from './common.js';

type Method = 'auto' | 'HEAD' | 'GET';

interface Input {
    urls: unknown[];
    method?: Method;
    timeoutSecs?: number;
    maxConcurrency?: number;
    maxItems?: number;
}

interface Hop { url: string; statusCode: number; location: string | null }

interface UrlResult {
    inputUrl: string;
    finalUrl: string | null;
    statusCode: number | null;
    finalStatusCode: number | null;
    ok: boolean;
    hops: Hop[];
    hopCount: number;
    responseTimeMs: number | null;
    contentType: string | null;
    flags: string[];
    error: string | null;
    robotsBlocked: boolean;
    checkedAt: string;
}

const MAX_REDIRECTS = 10;
const SLOW_MS = 3000;
const NOT_BROKEN_ERRORS = new Set(['invalid-url', 'private-address-not-allowed']);

const isRedirect = (s: number) => s >= 300 && s < 400 && s !== 304;

/** Follows the redirect chain for one URL by hand, hop by hop, obeying robots.txt and the per-host limits. */
export async function checkUrl(inputUrl: string, startUrl: string, method: Method, timeoutMs: number): Promise<UrlResult> {
    const hops: Hop[] = [];
    const flags = new Set<string>();
    const visited = new Set<string>([startUrl]);
    let current = startUrl;
    let verb: 'HEAD' | 'GET' = method === 'GET' ? 'GET' : 'HEAD';
    let totalMs = 0;
    let requested = false;
    let finalStatusCode: number | null = null;
    let contentType: string | null = null;
    let error: string | null = null;
    let robotsBlocked = false;
    let finalUrl: string | null = startUrl;

    for (;;) {
        if (isPrivateHost(new URL(current).hostname)) {
            error = 'private-address-not-allowed';
            break;
        }
        const robots = await robotsVerdict(current, timeoutMs);
        if (!robots.allowed) {
            if (robots.reason === 'robots') robotsBlocked = true;
            else {
                error = robots.error;
                if (robots.timedOut) flags.add('timeout');
            }
            if (!hops.length) finalUrl = robotsBlocked ? null : startUrl;
            break;
        }

        let res: RequestResult = await withHostSlot(current, () => requestOnce(current, verb, timeoutMs));
        totalMs += res.ms;
        // Auto mode: fall back to GET when HEAD is rejected or fails for a reason other than a timeout.
        if (method === 'auto' && verb === 'HEAD' && (res.status === 405 || res.status === 501 || (res.error && !res.timedOut))) {
            verb = 'GET';
            res = await withHostSlot(current, () => requestOnce(current, verb, timeoutMs));
            totalMs += res.ms;
        }
        requested = true;
        if (res.error || res.status === null) {
            error = res.error ?? 'network-error';
            if (res.timedOut) flags.add('timeout');
            break;
        }

        let location: string | null = null;
        if (isRedirect(res.status) && res.location) {
            try {
                location = new URL(res.location, current).href;
            } catch {
                location = null;
            }
        }
        hops.push({ url: current, statusCode: res.status, location });
        finalStatusCode = res.status;
        contentType = res.contentType;

        if (!isRedirect(res.status)) break;
        if (res.status === 302 || res.status === 307) flags.add('temporary-redirect');
        if (!location) {
            error = res.location ? 'invalid-redirect-location' : 'redirect-without-location';
            break;
        }
        const from = new URL(current).protocol;
        const to = new URL(location).protocol;
        if (from === 'http:' && to === 'https:') flags.add('http-to-https');
        if (from === 'https:' && to === 'http:') flags.add('https-to-http');
        if (to !== 'http:' && to !== 'https:') {
            error = 'redirect-to-unsupported-scheme';
            break;
        }
        const next = location.replace(/#.*$/, '');
        if (visited.has(next)) {
            flags.add('redirect-loop');
            error = 'redirect-loop';
            break;
        }
        if (hops.length > MAX_REDIRECTS) {
            error = 'too-many-redirects';
            break;
        }
        visited.add(next);
        current = next;
        finalUrl = next;
        // The next hop has not been requested yet; reset until it is.
        finalStatusCode = null;
        contentType = null;
    }

    const hopCount = hops.filter((h) => isRedirect(h.statusCode) && h.location).length;
    if (hopCount > 1) flags.add('redirect-chain');
    if (robotsBlocked) flags.add('robots-blocked');
    // Flag chains that leave the starting site (a www or subdomain-free match counts as the same site).
    const siteOf = (u: string) => new URL(u).hostname.replace(/^www\./, '');
    if (hops.length > 1 && siteOf(hops[hops.length - 1].url) !== siteOf(startUrl)) flags.add('cross-domain-redirect');
    if ((finalStatusCode !== null && finalStatusCode >= 400) || (error && !NOT_BROKEN_ERRORS.has(error))) flags.add('broken');
    if (requested && totalMs > SLOW_MS) flags.add('slow');
    // After a loop or too many redirects the chain ends on the last 3xx actually received.
    if ((error === 'redirect-loop' || error === 'too-many-redirects') && hops.length) {
        const last = hops[hops.length - 1];
        finalUrl = last.url;
        finalStatusCode = last.statusCode;
    }
    const ok = !error && !robotsBlocked && finalStatusCode !== null && finalStatusCode >= 200 && finalStatusCode < 300;
    const order = ['broken', 'timeout', 'redirect-loop', 'redirect-chain', 'cross-domain-redirect', 'temporary-redirect', 'http-to-https', 'https-to-http', 'slow', 'robots-blocked'];

    return {
        inputUrl,
        finalUrl,
        statusCode: hops[0]?.statusCode ?? null,
        finalStatusCode,
        ok,
        hops,
        hopCount,
        responseTimeMs: requested ? totalMs : null,
        contentType,
        flags: order.filter((f) => flags.has(f)),
        error,
        robotsBlocked,
        checkedAt: new Date().toISOString(),
    };
}

function invalidRecord(inputUrl: string, error: string): UrlResult {
    return {
        inputUrl, finalUrl: null, statusCode: null, finalStatusCode: null, ok: false, hops: [], hopCount: 0, responseTimeMs: null,
        contentType: null, flags: [], error, robotsBlocked: false, checkedAt: new Date().toISOString(),
    };
}

/** Orders URLs round-robin by host so parallel workers spread over many sites instead of queueing on one. */
function interleaveByHost(items: { input: string; url: string }[]) {
    const groups = new Map<string, typeof items>();
    for (const it of items) {
        const h = new URL(it.url).hostname;
        if (!groups.has(h)) groups.set(h, []);
        groups.get(h)!.push(it);
    }
    const lists = [...groups.values()];
    const out: typeof items = [];
    for (let i = 0; out.length < items.length; i++) for (const l of lists) if (i < l.length) out.push(l[i]);
    return out;
}

await Actor.init();
try {
    const input = (await Actor.getInput<Input>()) ?? ({} as Input);
    const rawList = (Array.isArray(input.urls) ? input.urls : [])
        .map((u) => (typeof u === 'string' ? u : typeof (u as { url?: unknown })?.url === 'string' ? (u as { url: string }).url : ''))
        .map((u) => u.trim())
        .filter(Boolean);
    if (!rawList.length) throw new Error('Input "urls" is empty. Add at least one URL such as https://example.com.');
    const method: Method = input.method === 'HEAD' || input.method === 'GET' ? input.method : 'auto';
    const timeoutMs = Math.max(1, Math.min(input.timeoutSecs ?? 15, 60)) * 1000;
    const concurrency = Math.max(1, Math.min(input.maxConcurrency ?? 10, 50));
    const maxItems = Math.max(1, Math.min(input.maxItems ?? 10_000, 100_000));

    // Deduplicate on the normalised URL. Invalid entries get a free record and are not requested.
    const seen = new Set<string>();
    const invalid: string[] = [];
    const valid: { input: string; url: string }[] = [];
    for (const raw of rawList) {
        const url = normalizeUrl(raw);
        if (!url) {
            if (!seen.has('invalid:' + raw)) invalid.push(raw);
            seen.add('invalid:' + raw);
            continue;
        }
        if (seen.has(url)) continue;
        seen.add(url);
        valid.push({ input: raw, url });
    }
    const dupes = rawList.length - invalid.length - valid.length;
    const queue = interleaveByHost(valid.slice(0, maxItems));
    log.info(`${rawList.length} URLs in input: ${valid.length} valid and unique, ${invalid.length} invalid, ${dupes} duplicates. Checking ${queue.length}.`);
    if (valid.length > maxItems) log.info(`Maximum URLs is ${maxItems}; the remaining ${valid.length - maxItems} are not checked.`);

    for (const raw of invalid.slice(0, maxItems)) await Actor.pushData(invalidRecord(raw, 'invalid-url'));

    let next = 0;
    let charged = 0;
    let stop = false;
    const flagCounts: Record<string, number> = {};
    const worker = async () => {
        while (!stop && next < queue.length) {
            const item = queue[next++];
            const result = await checkUrl(item.input, item.url, method, timeoutMs);
            if (stop || charged >= maxItems) return;
            const n = ++charged;
            for (const f of result.flags) flagCounts[f] = (flagCounts[f] ?? 0) + 1;
            const res = await Actor.pushData(result, 'url-checked');
            if (n % 100 === 0) log.info(`Checked ${n} of ${queue.length} URLs`);
            if (n >= maxItems || res?.eventChargeLimitReached) {
                if (res?.eventChargeLimitReached) log.info('Your maximum charge for this run was reached. Stopping.');
                stop = true;
            }
        }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));

    const summary = Object.entries(flagCounts).map(([k, v]) => `${k}: ${v}`).join(', ') || 'none';
    log.info(`Done. ${charged} URLs checked${invalid.length ? `, ${invalid.length} invalid URLs reported free of charge` : ''}. Flags: ${summary}.`);
    await Actor.exit();
} catch (e) {
    await Actor.fail((e as Error).message);
}
