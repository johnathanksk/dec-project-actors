// Shared helpers: per-host rate limiting, robots.txt checks, single HTTP requests, address checks.
export const USER_AGENT = 'DecProjectActors/1.0 (+https://github.com/johnathanksk/dec-project-actors)';

/** At most this many requests in flight to one host. */
const MAX_IN_FLIGHT_PER_HOST = 2;
/** At least this long between request starts to one host (raised by robots.txt crawl-delay, up to 10 s). */
const MIN_GAP_MS = 1000;
/** GET bodies are read up to this many bytes, then the connection is dropped. Bodies are never stored. */
const MAX_BODY_BYTES = 64 * 1024;
const MAX_ROBOTS_BYTES = 512 * 1024;

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Gate { inFlight: number; nextStart: number; waiters: (() => void)[] }
const gates = new Map<string, Gate>();
const crawlDelay = new Map<string, number>();

/** Waits until the host has a free slot and the minimum gap since the last request start has passed. */
async function acquire(host: string): Promise<void> {
    let g = gates.get(host);
    if (!g) gates.set(host, (g = { inFlight: 0, nextStart: 0, waiters: [] }));
    while (g.inFlight >= MAX_IN_FLIGHT_PER_HOST) await new Promise<void>((r) => g.waiters.push(r));
    g.inFlight++;
    const gap = Math.max(MIN_GAP_MS, crawlDelay.get(host) ?? 0);
    const start = Math.max(Date.now(), g.nextStart);
    g.nextStart = start + gap;
    const wait = start - Date.now();
    if (wait > 0) await sleep(wait);
}

function release(host: string) {
    const g = gates.get(host);
    if (!g) return;
    g.inFlight--;
    g.waiters.shift()?.();
}

/** Runs fn while holding a rate-limit slot for the URL's host. */
export async function withHostSlot<T>(url: string, fn: () => Promise<T>): Promise<T> {
    const host = new URL(url).hostname;
    await acquire(host);
    try {
        return await fn();
    } finally {
        release(host);
    }
}

export interface RequestResult {
    status: number | null;
    location: string | null;
    contentType: string | null;
    ms: number;
    error: string | null;
    timedOut: boolean;
}

/** Turns a fetch failure into a short error string. */
function describeError(e: unknown): { error: string; timedOut: boolean } {
    const err = e as { name?: string; message?: string; cause?: { code?: string; name?: string } };
    const code = err.cause?.code ?? err.cause?.name ?? '';
    if (err.name === 'TimeoutError' || err.name === 'AbortError' || /TIMEOUT/i.test(code)) return { error: 'timeout', timedOut: true };
    return { error: `network-error: ${code || err.message || 'unknown'}`, timedOut: false };
}

/** Reads at most maxBytes of a body and then drops the connection. Returns the bytes as text. */
async function readCapped(res: Response, maxBytes: number): Promise<string> {
    if (!res.body) return '';
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
        while (total < maxBytes) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            total += value.byteLength;
        }
    } catch {
        // A body read error after the headers arrived does not change the status we report.
    } finally {
        reader.cancel().catch(() => undefined);
    }
    return Buffer.concat(chunks).subarray(0, maxBytes).toString('utf8');
}

/**
 * One request with no automatic redirects. Only the status, Location and Content-Type are kept.
 * The caller must hold a host slot. Time is measured until the response headers arrive.
 */
export async function requestOnce(url: string, method: 'HEAD' | 'GET', timeoutMs: number): Promise<RequestResult> {
    const t0 = Date.now();
    try {
        const res = await fetch(url, {
            method,
            redirect: 'manual',
            headers: { 'user-agent': USER_AGENT, accept: '*/*' },
            signal: AbortSignal.timeout(timeoutMs),
        });
        const ms = Date.now() - t0;
        const location = res.headers.get('location');
        const contentType = res.headers.get('content-type');
        if (method === 'GET' && res.status >= 200 && res.status < 300) await readCapped(res, MAX_BODY_BYTES);
        else res.body?.cancel().catch(() => undefined);
        return { status: res.status, location, contentType, ms, error: null, timedOut: false };
    } catch (e) {
        return { status: null, location: null, contentType: null, ms: Date.now() - t0, ...describeError(e) };
    }
}

// ---------- robots.txt ----------

interface Rules { disallow: string[]; allow: string[] }
export type RobotsVerdict = { allowed: true } | { allowed: false; reason: 'robots' } | { allowed: false; reason: 'error'; error: string; timedOut: boolean };

const robotsCache = new Map<string, Promise<{ rules: Rules | null; error?: string; timedOut?: boolean }>>();

/** Parse the rules for user-agent "*" from a robots.txt body. */
function parseRobots(body: string): Rules & { delayMs: number } {
    const disallow: string[] = [];
    const allow: string[] = [];
    let delayMs = 0;
    let active = false;
    let sawRule = false;
    for (const raw of body.split(/\r?\n/)) {
        const line = raw.replace(/#.*/, '').trim();
        const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
        if (!m) continue;
        const key = m[1].toLowerCase();
        const val = m[2].trim();
        if (key === 'user-agent') {
            if (sawRule) { active = false; sawRule = false; }
            if (val === '*') active = true;
            continue;
        }
        sawRule = true;
        if (!active) continue;
        if (key === 'disallow' && val) disallow.push(val);
        if (key === 'allow' && val) allow.push(val);
        if (key === 'crawl-delay') delayMs = Math.min(Number(val) * 1000 || 0, 10_000);
    }
    return { disallow, allow, delayMs };
}

function ruleMatches(rule: string, path: string): number {
    // Supports "*" wildcards and "$" anchors. Returns match length or -1.
    const anchored = rule.endsWith('$');
    const body = anchored ? rule.slice(0, -1) : rule;
    const re = new RegExp('^' + body.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : ''));
    return re.test(path) ? rule.length : -1;
}

/** Fetches robots.txt for an origin once, through the same per-host rate limit as every other request. */
function loadRobots(origin: string, timeoutMs: number) {
    let p = robotsCache.get(origin);
    if (!p) {
        p = withHostSlot(origin, async () => {
            try {
                const res = await fetch(`${origin}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) });
                // 5xx: treat the whole host as disallowed, as major search engines do.
                if (res.status >= 500) {
                    res.body?.cancel().catch(() => undefined);
                    return { rules: { disallow: ['/'], allow: [] } };
                }
                // 4xx (including 401/403/404): no rules apply.
                if (res.status >= 400) {
                    res.body?.cancel().catch(() => undefined);
                    return { rules: { disallow: [], allow: [] } };
                }
                const parsed = parseRobots(await readCapped(res, MAX_ROBOTS_BYTES));
                if (parsed.delayMs) crawlDelay.set(new URL(origin).hostname, parsed.delayMs);
                return { rules: parsed };
            } catch (e) {
                // The host could not be reached at all, so the URL itself is not requested.
                return { rules: null, ...describeError(e) };
            }
        });
        robotsCache.set(origin, p);
    }
    return p;
}

/** Checks robots.txt (user-agent "*") for the URL. Never requests the URL itself. */
export async function robotsVerdict(url: string, timeoutMs: number): Promise<RobotsVerdict> {
    const u = new URL(url);
    const r = await loadRobots(u.origin, timeoutMs);
    if (!r.rules) return { allowed: false, reason: 'error', error: r.error ?? 'network-error', timedOut: !!r.timedOut };
    const path = u.pathname + u.search;
    const d = Math.max(-1, ...r.rules.disallow.map((x) => ruleMatches(x, path)));
    const a = Math.max(-1, ...r.rules.allow.map((x) => ruleMatches(x, path)));
    return d < 0 || a >= d ? { allowed: true } : { allowed: false, reason: 'robots' };
}

// ---------- address checks ----------

/**
 * True for hosts that point at private, loopback or link-local networks (by name or literal IP).
 * These are never requested on the Apify platform. For local testing only, ALLOW_PRIVATE_HOSTS=1 lifts this
 * when the Actor is not running on Apify.
 */
export function isPrivateHost(hostname: string): boolean {
    if (process.env.ALLOW_PRIVATE_HOSTS === '1' && !process.env.APIFY_IS_AT_HOME) return false;
    const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
    const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (v4) {
        const [a, b] = [Number(v4[1]), Number(v4[2])];
        return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
            || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
    }
    if (h.includes(':')) return h === '::' || h === '::1' || /^f[cd]/.test(h) || /^fe[89ab]/.test(h) || h.startsWith('::ffff:');
    return false;
}

/** Parses user input into an absolute http(s) URL. A missing scheme means https. Returns null if invalid. */
export function normalizeUrl(raw: string): string | null {
    const s = raw.trim();
    if (!s || /\s/.test(s)) return null;
    // "example.com:8080/x" has no scheme; "ftp://x" and "mailto:x" do (and are rejected below).
    const withScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(s) ? s : `https://${s}`;
    let u: URL;
    try {
        u = new URL(withScheme);
    } catch {
        return null;
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname || u.username || u.password) return null;
    u.hash = '';
    return u.href;
}
