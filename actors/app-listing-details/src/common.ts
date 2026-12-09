// Shared helpers: polite fetching, robots.txt checks, text cleaning, run state.
import { Actor, log } from 'apify';
import { createHash } from 'node:crypto';

export const USER_AGENT = 'DecProjectActors/1.0 (+https://github.com/johnathanksk/dec-project-actors)';

const lastHit = new Map<string, number>();
const robotsCache = new Map<string, { disallow: string[]; allow: string[]; delayMs: number } | null>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Parse the rules for user-agent "*" from a robots.txt body. */
function parseRobots(body: string) {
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

/** True if robots.txt for the URL's host allows fetching it. 4xx robots means allowed; network errors or 5xx mean not allowed. */
export async function robotsAllowed(url: string): Promise<boolean> {
    const u = new URL(url);
    if (!robotsCache.has(u.host)) {
        let rules: ReturnType<typeof parseRobots> | null = null;
        lastHit.set(u.host, Date.now());
        try {
            const res = await fetch(`${u.protocol}//${u.host}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) });
            if (res.status >= 500) rules = null;
            else if (res.status >= 400) rules = { disallow: [], allow: [], delayMs: 0 };
            else rules = parseRobots(await res.text());
        } catch {
            rules = null;
        }
        robotsCache.set(u.host, rules);
    }
    const rules = robotsCache.get(u.host);
    if (!rules) return false;
    const path = u.pathname + u.search;
    const d = Math.max(-1, ...rules.disallow.map((r) => ruleMatches(r, path)));
    const a = Math.max(-1, ...rules.allow.map((r) => ruleMatches(r, path)));
    return d < 0 || a >= d;
}

/** Polite GET of JSON: checks robots.txt, waits at least 1 s (or the crawl delay) between hits to one host, retries twice on 429/5xx. */
export async function politeJson<T = unknown>(url: string): Promise<T | null> {
    if (!(await robotsAllowed(url))) {
        log.warning(`Skipped by robots.txt: ${url}`);
        return null;
    }
    const host = new URL(url).host;
    const gap = Math.max(1000, robotsCache.get(host)?.delayMs ?? 0);
    for (let attempt = 0; attempt < 3; attempt++) {
        const wait = (lastHit.get(host) ?? 0) + gap - Date.now();
        if (wait > 0) await sleep(wait);
        lastHit.set(host, Date.now());
        try {
            const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'application/json' }, signal: AbortSignal.timeout(60_000) });
            if (res.ok) return (await res.json()) as T;
            if (res.status === 404) {
                log.warning(`Not found: ${url}`);
                return null;
            }
            if (res.status === 403) {
                log.warning(`Access refused, not retrying: ${url}`);
                return null;
            }
            log.warning(`HTTP ${res.status} for ${url}, attempt ${attempt + 1}`);
        } catch (e) {
            log.warning(`Request failed for ${url}: ${(e as Error).message}`);
        }
        await sleep(2000 * (attempt + 1));
    }
    return null;
}

export type FetchOutcome = 'ok' | 'robots-disallowed' | 'not-found' | 'blocked' | 'rate-limited' | 'failed';

export interface TextResult {
    outcome: FetchOutcome;
    status: number;
    body: string | null;
    /** Decoded body bytes received, summed over redirects and retries. */
    bytes: number;
    finalUrl: string;
}

/** Text that marks a bot challenge or CAPTCHA page. Such pages are reported, never solved or bypassed. */
const CHALLENGE = /captcha|unusual traffic|are you a robot|verify (that )?you are (a )?human|automated queries/i;

/**
 * Polite GET of an HTML page. Same rules as politeJson: robots.txt checked for every URL (redirect targets too),
 * at least 1 s (or the crawl delay) between hits to one host, up to 2 retries with backoff on 429/5xx,
 * no retry on 403 or on a challenge page. Redirects are followed by hand so each hop also waits its turn.
 */
export async function politeText(url: string, accept = 'text/html'): Promise<TextResult> {
    let current = url;
    let bytes = 0;
    for (let hop = 0; hop < 4; hop++) {
        if (!(await robotsAllowed(current))) {
            log.warning(`Skipped by robots.txt: ${current}`);
            return { outcome: 'robots-disallowed', status: 0, body: null, bytes, finalUrl: current };
        }
        const host = new URL(current).host;
        const gap = Math.max(1000, robotsCache.get(host)?.delayMs ?? 0);
        let redirectTo: string | null = null;
        let last: TextResult = { outcome: 'failed', status: 0, body: null, bytes, finalUrl: current };
        for (let attempt = 0; attempt < 3; attempt++) {
            const wait = (lastHit.get(host) ?? 0) + gap - Date.now();
            if (wait > 0) await sleep(wait);
            lastHit.set(host, Date.now());
            let backoff = 2000 * (attempt + 1);
            try {
                const res = await fetch(current, {
                    headers: { 'user-agent': USER_AGENT, accept },
                    redirect: 'manual',
                    signal: AbortSignal.timeout(60_000),
                });
                if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
                    await res.body?.cancel();
                    redirectTo = new URL(res.headers.get('location')!, current).toString();
                    break;
                }
                const body = await res.text();
                bytes += Buffer.byteLength(body);
                if (res.ok && !CHALLENGE.test(body.slice(0, 5000)) && !/\/sorry\//.test(current)) {
                    return { outcome: 'ok', status: res.status, body, bytes, finalUrl: current };
                }
                if (res.status === 404 || res.status === 410) {
                    return { outcome: 'not-found', status: res.status, body: null, bytes, finalUrl: current };
                }
                if (res.status === 403 || CHALLENGE.test(body.slice(0, 5000))) {
                    log.warning(`Access refused or challenge page (HTTP ${res.status}), not retrying: ${current}`);
                    return { outcome: 'blocked', status: res.status, body: null, bytes, finalUrl: current };
                }
                if (res.status === 429) {
                    const ra = Number(res.headers.get('retry-after'));
                    backoff = Math.min(Math.max(Number.isFinite(ra) ? ra * 1000 : 0, 5000 * (attempt + 1)), 60_000);
                    last = { outcome: 'rate-limited', status: 429, body: null, bytes, finalUrl: current };
                } else {
                    last = { outcome: 'failed', status: res.status, body: null, bytes, finalUrl: current };
                }
                log.warning(`HTTP ${res.status} for ${current}, attempt ${attempt + 1}`);
            } catch (e) {
                log.warning(`Request failed for ${current}: ${(e as Error).message}`);
                last = { outcome: 'failed', status: 0, body: null, bytes, finalUrl: current };
            }
            if (attempt < 2) await sleep(backoff);
        }
        if (!redirectTo) return last;
        if (/\/sorry\//.test(redirectTo)) {
            log.warning(`Redirected to a challenge page, not following: ${redirectTo}`);
            return { outcome: 'blocked', status: 302, body: null, bytes, finalUrl: redirectTo };
        }
        current = redirectTo;
    }
    return { outcome: 'failed', status: 0, body: null, bytes, finalUrl: current };
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Strip HTML, emails and phone numbers, then cut to maxLen characters on a word boundary. */
export function cleanSnippet(text: string | null | undefined, maxLen = 300): string | null {
    if (!text) return null;
    const decode = (s: string) => s.replace(/&(#\d+|[a-z]+);/gi, (_, e: string) => (e.startsWith('#') ? String.fromCharCode(Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? ' '));
    // Decode first because some boards send escaped HTML, then strip tags, then decode what remains.
    let t = decode(decode(text).replace(/<[^>]*>/g, ' '))
        .replace(/<[^>]*>/g, ' ')
        .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '')
        .replace(/\+?\d[\d\s().-]{7,}\d/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (t.length > maxLen) t = t.slice(0, maxLen).replace(/\s+\S*$/, '') + '...';
    return t || null;
}

export function toIso(v: unknown): string | null {
    if (v === null || v === undefined || v === '') return null;
    const d = typeof v === 'number' ? new Date(v) : new Date(String(v));
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Named key-value store holding IDs already returned, for onlyNewSinceLastRun. */
export async function openSeenState(storeName: string, inputKey: unknown) {
    const store = await Actor.openKeyValueStore(storeName);
    const key = 'seen-' + createHash('sha256').update(JSON.stringify(inputKey)).digest('hex').slice(0, 16);
    const seen = new Set<string>((await store.getValue<string[]>(key)) ?? []);
    return {
        has: (id: string) => seen.has(id),
        add: (id: string) => seen.add(id),
        save: async () => store.setValue(key, [...seen].slice(-200_000)),
    };
}
