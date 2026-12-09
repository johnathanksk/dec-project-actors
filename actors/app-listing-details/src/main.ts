// App listing details: public listing facts for Google Play and Apple App Store apps, one record per app.
import { Actor, log } from 'apify';
import { cleanSnippet, politeText, toIso, type FetchOutcome } from './common.js';

type Store = 'google-play' | 'app-store';

interface Input {
    apps: string[];
    country?: string;
    language?: string;
    maxItems?: number;
}

interface AppRecord {
    input: string;
    store: Store | null;
    appId: string | null;
    name: string | null;
    developerName: string | null;
    developerIsOrganisation: boolean;
    category: string | null;
    ratingAverage: number | null;
    ratingCount: number | null;
    installs: string | null;
    priceText: string | null;
    isFree: boolean | null;
    hasInAppPurchases: boolean | null;
    containsAds: boolean | null;
    contentRating: string | null;
    version: string | null;
    updatedAt: string | null;
    releasedAt: string | null;
    sizeText: string | null;
    minOsText: string | null;
    summary: string | null;
    appUrl: string | null;
    country: string;
    language: string;
    scrapedAt: string;
    error: string | null;
}

/** slug is the App Store URL name part when the input URL had one; using it saves a redirect hop. */
interface Target { store: Store; appId: string; country: string | null; slug?: string }

const PLAY_ID = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/;

/** Accepts a Play package name, a Play URL, an Apple id (id324684580 or 324684580) or an Apple URL. Returns null if not recognised. */
export function parseApp(raw: string): Target | null {
    const s = raw.trim();
    if (PLAY_ID.test(s)) return { store: 'google-play', appId: s, country: null };
    const idOnly = s.match(/^(?:id)?(\d{5,12})$/i);
    if (idOnly) return { store: 'app-store', appId: idOnly[1], country: null };
    let u: URL;
    try {
        u = new URL(s.startsWith('http') ? s : `https://${s}`);
    } catch {
        return null;
    }
    const host = u.hostname.toLowerCase();
    if (host === 'play.google.com') {
        const id = u.searchParams.get('id');
        return id && PLAY_ID.test(id) ? { store: 'google-play', appId: id, country: null } : null;
    }
    if (host === 'apps.apple.com' || host === 'itunes.apple.com') {
        const m = u.pathname.match(/\/id(\d{5,12})(?:\/|$)/);
        if (!m) return null;
        const cc = u.pathname.split('/').filter(Boolean)[0];
        const slug = u.pathname.match(/\/app\/([a-z0-9-]{1,200})\/id\d+/i)?.[1];
        return { store: 'app-store', appId: m[1], country: cc && /^[a-z]{2}$/i.test(cc) ? cc.toLowerCase() : null, slug };
    }
    return null;
}

type R = Record<string, any>;
const now = () => new Date().toISOString();
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown) => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
    return Number.isFinite(n) ? n : null;
};
const at = (o: unknown, path: (string | number)[]): any => path.reduce<any>((a, k) => (a == null ? undefined : a[k]), o);
const round2 = (n: number | null) => (n === null ? null : Math.round(n * 100) / 100);

const DECODE: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodeEntities = (s: string | null) => (s === null ? null : s.replace(/&(#\d+|[a-z]+);/gi, (m, e: string) => (e.startsWith('#') ? String.fromCharCode(Number(e.slice(1))) : DECODE[e.toLowerCase()] ?? m)));

// Organisation test for developer names. Short legal suffixes are matched case-sensitively so ordinary words do not trigger them.
const ORG_SUFFIX = /(^|[\s,(-])(Inc|INC|LLC|L\.L\.C|Ltd|LTD|Ltda|LTDA|Lda|LDA|Co|CO|Corp|CORP|Pte|PTE|Pty|PTY|S\.A|SA|SAS|S\.A\.S|SARL|SpA|S\.p\.A|SRL|S\.r\.l|S\.L|SL|AB|AS|ASA|ApS|Oy|OY|OÜ|BV|B\.V|NV|N\.V|AG|SE|PLC|Plc|GmbH|GMBH|gGmbH|UG|KG|Kft|Zrt|s\.r\.o|LLP|LP|K\.K|KK|GK|PBC)(\.|,|\)|\s|$)/;
const ORG_WORD = /\b(limited|corporation|incorporated|company|studios?|games|gaming|technologies|technology|labs?|software|apps|media|group|entertainment|interactive|foundation|university|bank|holdings)\b/i;
/** Long dashes in store text become a plain hyphen so summaries stay plain ASCII punctuation. */
const tidy = (s: string | null) => (s === null ? null : s.replace(/\s*[\u2013\u2014]\s*/g, ' - '));
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

/** Returns the developer name only when it looks like an organisation; otherwise null, so a private person's name is never output. */
export function developerFields(dev: string | null, appName: string | null): { developerName: string | null; developerIsOrganisation: boolean } {
    const d = str(dev);
    if (!d) return { developerName: null, developerIsOrganisation: false };
    let isOrg = ORG_SUFFIX.test(d) || ORG_WORD.test(d);
    if (!isOrg && appName) {
        // Well-known brand equal to the app's brand: the developer name equals the part of the app name before a separator,
        // or a one-word developer name equals the app name's first word (Spotify, Duolingo, WhatsApp).
        const brand = norm(appName.split(/\s[-|:\u2013]\s|[:|(]/)[0]);
        const dn = norm(d);
        const firstWord = norm(appName.trim().split(/\s+/)[0] ?? '');
        isOrg = dn.length >= 3 && (dn === brand || (!/\s/.test(d) && dn === firstWord));
    }
    return isOrg ? { developerName: d, developerIsOrganisation: true } : { developerName: null, developerIsOrganisation: false };
}

function emptyRecord(input: string, t: Target | null, country: string, language: string, error: string | null): AppRecord {
    return {
        input, store: t?.store ?? null, appId: t?.appId ?? null, name: null, developerName: null, developerIsOrganisation: false,
        category: null, ratingAverage: null, ratingCount: null, installs: null, priceText: null, isFree: null,
        hasInAppPurchases: null, containsAds: null, contentRating: null, version: null, updatedAt: null, releasedAt: null,
        sizeText: null, minOsText: null, summary: null, appUrl: null, country, language, scrapedAt: now(), error,
    };
}

function ldJsonBlocks(html: string): R[] {
    const out: R[] = [];
    for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
        try {
            const j = JSON.parse(m[1]);
            for (const x of Array.isArray(j) ? j : [j]) if (x && typeof x === 'object') out.push(x);
        } catch { /* ignore malformed block */ }
    }
    return out;
}

const dateOnly = (v: unknown) => {
    const s = str(v);
    if (!s) return null;
    const d = new Date(/\d{4}$/.test(s) ? `${s} 12:00 UTC` : s);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
};

function formatPrice(amount: number | null, currency: string | null): string | null {
    if (amount === null) return null;
    if (amount === 0) return 'Free';
    try {
        return currency ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount) : String(amount);
    } catch {
        return `${amount} ${currency ?? ''}`.trim();
    }
}

// ---------- Google Play ----------

/** All AF_initDataCallback payloads embedded in a Play page. */
function playDataBlocks(html: string): unknown[] {
    const out: unknown[] = [];
    const re = /AF_initDataCallback\(\{key:\s*'ds:\d+'[\s\S]*?data:([\s\S]*?), sideChannel:\s*\{\}\}\);<\/script>/g;
    for (const m of html.matchAll(re)) {
        try { out.push(JSON.parse(m[1])); } catch { /* ignore one bad block */ }
    }
    return out;
}

export function parsePlay(html: string, rec: AppRecord): boolean {
    // The details block is the one whose [1][2][0][0] is the app title. Located by shape, not by its ds key, which can change.
    const d = playDataBlocks(html).map((b) => at(b, [1, 2])).find((x) => Array.isArray(x) && x.length > 50 && typeof at(x, [0, 0]) === 'string');
    const ld = ldJsonBlocks(html).find((x) => x['@type'] === 'SoftwareApplication') ?? {};
    const name = str(at(d, [0, 0])) ?? str(ld.name);
    if (!name) return false;
    rec.name = name;
    // Only the display name is read. The developer email, phone, address and privacy-policy fields are never touched.
    Object.assign(rec, developerFields(str(at(d, [68, 0])) ?? str(ld.author?.name), name));
    rec.category = str(at(d, [79, 0, 0, 0])) ?? str(ld.applicationCategory);
    rec.ratingAverage = round2(num(at(d, [51, 0, 1])) ?? num(ld.aggregateRating?.ratingValue));
    rec.ratingCount = num(at(d, [51, 2, 1])) ?? num(ld.aggregateRating?.ratingCount);
    rec.installs = str(at(d, [13, 0]));
    const priceNode = at(d, [57, 0, 0, 0, 0, 1, 0]);
    const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers;
    const micros = num(at(priceNode, [0]));
    const price = micros !== null ? micros / 1e6 : num(offer?.price);
    const currency = str(at(priceNode, [1])) ?? str(offer?.priceCurrency);
    rec.isFree = price === null ? null : price === 0;
    rec.priceText = price === 0 ? 'Free' : str(at(priceNode, [2])) ?? formatPrice(price, currency);
    if (d) {
        rec.hasInAppPurchases = Boolean(str(at(d, [19, 0])));
        rec.containsAds = at(d, [48]) != null;
    }
    rec.contentRating = str(at(d, [9, 0])) ?? str(ld.contentRating);
    const hasVersionNode = Array.isArray(at(d, [140]));
    rec.version = str(at(d, [140, 0, 0, 0])) ?? (hasVersionNode ? 'Varies with device' : null);
    const minOs = str(at(d, [140, 1, 1, 0, 0, 1]));
    rec.minOsText = minOs ? `Android ${minOs} and up` : hasVersionNode ? 'Varies with device' : null;
    const upd = num(at(d, [145, 0, 1, 0]));
    rec.updatedAt = upd !== null ? toIso(upd * 1000) : null;
    rec.releasedAt = dateOnly(at(d, [10, 0]));
    rec.sizeText = null; // Google Play no longer shows a download size on the listing page.
    rec.summary = tidy(cleanSnippet(decodeEntities(str(at(d, [73, 0, 1])) ?? str(at(d, [72, 0, 1])) ?? str(ld.description)), 197));
    return true;
}

// ---------- Apple App Store ----------

function findPage(o: unknown, depth = 0): R | null {
    if (!o || typeof o !== 'object' || depth > 6) return null;
    if ((o as R).$kind === 'ShelfBasedProductPage' || (o as R).shelfMapping) return o as R;
    for (const v of Object.values(o as R)) {
        const f = findPage(v, depth + 1);
        if (f) return f;
    }
    return null;
}

export function parseApple(html: string, rec: AppRecord): boolean {
    const ld = ldJsonBlocks(html).find((x) => x['@type'] === 'SoftwareApplication') ?? {};
    let page: R = {};
    const ssd = html.match(/<script[^>]*id="serialized-server-data"[^>]*>([\s\S]*?)<\/script>/);
    if (ssd) {
        try { page = findPage(JSON.parse(ssd[1])) ?? {}; } catch { /* fall back to ld+json only */ }
    }
    const name = str(page.title) ?? str(ld.name);
    if (!name) return false;
    rec.name = name;
    const info: R[] = at(page, ['shelfMapping', 'information', 'items']) ?? [];
    const anns = info.filter((i) => i?.$kind === 'Annotation');
    const ann = (title: string) => anns.find((i) => i.title === title);
    const annText = (title: string) => str(ann(title)?.summary);
    // Annotation titles are localised, so each one also has a language-independent fallback based on its content or position.
    const ageIdx = page.ageRatingAction?.shelfId === 'information' ? num(page.ageRatingAction?.index) : null;
    const ageAnn = ann('Age Rating') ?? (ageIdx !== null ? info[ageIdx] : undefined) ?? anns.find((i) => (i.items ?? []).some((x: R) => x?.$kind === 'textEncapsulation'));
    const sizeAnn = ann('Size') ?? anns.find((i) => /^\d[\d.,\s\u00a0]*\s?(bytes?|[KMGT]B|[KMGT]o|[KMGT]iB)$/i.test(String(i.summary ?? '').trim()));
    const compatAnn = ann('Compatibility') ?? anns.find((i) => /\b(iOS|iPadOS|macOS|watchOS|visionOS|tvOS)\b/.test(String(i.summary ?? '')));

    // Display name only. Seller address, phone, email and privacy-policy contacts are never read.
    Object.assign(rec, developerFields(str(page.developerAction?.title) ?? str(ld.author?.name) ?? annText('Seller'), name));
    rec.category = (annText('Category') ?? str(Array.isArray(ld.genre) ? ld.genre[0] : ld.genre))?.replace(/\u00ad/g, '') ?? null;
    const ratings = at(page, ['shelfMapping', 'productRatings', 'items', 0]) ?? {};
    rec.ratingAverage = round2(num(ld.aggregateRating?.ratingValue) ?? num(ratings.ratingAverage));
    rec.ratingCount = num(ld.aggregateRating?.reviewCount) ?? num(ld.aggregateRating?.ratingCount) ?? num(ratings.totalNumberOfRatings);
    rec.installs = null; // The App Store does not publish install counts.
    const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers;
    const price = num(offer?.price);
    const odp: R = page.titleOfferDisplayProperties ?? {};
    rec.isFree = typeof odp.isFree === 'boolean' ? odp.isFree : price === null ? null : price === 0;
    const buttonText = str(odp.titles?.standard);
    rec.priceText = rec.isFree ? 'Free' : buttonText && /\d/.test(buttonText) ? buttonText : formatPrice(price, str(offer?.priceCurrency));
    rec.hasInAppPurchases = typeof odp.hasInAppPurchases === 'boolean' ? odp.hasInAppPurchases || Boolean(ann('In-App Purchases')) : ann('In-App Purchases') ? true : null;
    // Ads: the age-rating details list "Advertising" under "Contains" when the app shows ads.
    const ageDetails = (ageAnn?.items ?? []).map((i: R) => str(i?.linkableText?.styledText?.rawText) ?? '').join('\n');
    // This text is only understood in English; in other languages the flag is left null rather than guessed.
    const englishDetails = /This app is rated|\*\*(Contains|Infrequent|Frequent|In-App Controls)\*\*/.test(ageDetails);
    rec.containsAds = englishDetails ? /\*\*Contains\*\*[\s\S]*\bAdvertising\b/.test(ageDetails) : null;
    rec.contentRating = str(ageAnn?.summary) ?? null;
    const latest = at(page, ['shelfMapping', 'mostRecentVersion', 'items', 0]) ?? {};
    rec.version = str(String(latest.primarySubtitle ?? '').replace(/^\D*(?=\d)/, '')) ?? null;
    rec.updatedAt = toIso(str(latest.secondarySubtitle)?.replace(/\s*\(.*\)$/, ''));
    rec.releasedAt = null; // The App Store page does not show the original release date.
    rec.sizeText = str(sizeAnn?.summary);
    rec.minOsText = str(compatAnn?.summary) ?? str(ld.operatingSystem);
    rec.summary = tidy(cleanSnippet(str(ld.description) ?? str(page.lockup?.subtitle), 197));
    if (str(page.canonicalURL)) rec.appUrl = page.canonicalURL;
    return true;
}

// ---------- Run ----------

const ERROR_TEXT: Record<Exclude<FetchOutcome, 'ok'>, string> = {
    'robots-disallowed': 'Skipped: robots.txt does not allow this page.',
    'not-found': 'App not found in this store and country.',
    blocked: 'The store refused the request or showed a bot check. Not retried and not bypassed.',
    'rate-limited': 'The store asked us to slow down (HTTP 429) and retries ran out. Try again later.',
    failed: 'The page could not be loaded after retries.',
};

await Actor.init();
try {
    const input = (await Actor.getInput<Input>()) ?? ({} as Input);
    const rawApps = (input.apps ?? []).filter((a) => typeof a === 'string' && a.trim());
    if (!rawApps.length) throw new Error('Input "apps" is empty. Add at least one item such as "com.spotify.music" or "id324684580".');
    const country = (str(input.country) ?? 'us').toLowerCase();
    const language = str(input.language) ?? 'en';
    if (!/^[a-z]{2}$/.test(country)) throw new Error(`Input "country" must be a two-letter code such as "us", got "${input.country}".`);
    if (!/^[A-Za-z]{2,3}([-_][A-Za-z0-9]{2,4})?$/.test(language)) throw new Error(`Input "language" must be a code such as "en" or "pt-BR", got "${input.language}".`);
    const maxItems = Math.max(1, Math.min(input.maxItems ?? 1000, 20_000));

    // Parse and dedupe. Invalid inputs become free error records.
    const queues: Record<Store, { raw: string; t: Target }[]> = { 'google-play': [], 'app-store': [] };
    const keys = new Set<string>();
    const invalid: string[] = [];
    for (const raw of rawApps) {
        const t = parseApp(raw);
        if (!t) { invalid.push(raw.trim()); continue; }
        const key = `${t.store}:${t.appId}:${t.country ?? country}`;
        if (keys.has(key)) continue;
        keys.add(key);
        queues[t.store].push({ raw: raw.trim(), t });
    }
    for (const raw of [...new Set(invalid)]) {
        log.warning(`Not recognised, skipped: "${raw}". Use a Play package name (com.spotify.music), an Apple id (id324684580) or a store URL.`);
        await Actor.pushData(emptyRecord(raw, null, country, language, 'Invalid input: not a Google Play package name, Apple App Store id or store URL.'));
    }
    log.info(`${queues['google-play'].length} Google Play and ${queues['app-store'].length} App Store apps to fetch, ${invalid.length} invalid inputs.`);

    let charged = 0;
    let stop = false;
    const stats = { ok: 0, errors: {} as Record<string, number>, bytes: { 'google-play': 0, 'app-store': 0 }, pages: { 'google-play': 0, 'app-store': 0 } };
    const started = Date.now();

    // One worker per store, so each host still gets at most one request per second.
    const worker = async (store: Store) => {
        for (const { raw, t } of queues[store]) {
            if (stop) return;
            const cc = t.country ?? country;
            const rec = emptyRecord(raw, t, cc, language, null);
            const url = store === 'google-play'
                ? `https://play.google.com/store/apps/details?id=${encodeURIComponent(t.appId)}&hl=${encodeURIComponent(language)}&gl=${encodeURIComponent(cc)}`
                : `https://apps.apple.com/${cc}/app/${t.slug ? `${t.slug}/` : ''}id${t.appId}${language.toLowerCase() === 'en' ? '' : `?l=${encodeURIComponent(language)}`}`;
            rec.appUrl = store === 'google-play' ? `https://play.google.com/store/apps/details?id=${encodeURIComponent(t.appId)}` : `https://apps.apple.com/${cc}/app/id${t.appId}`;
            const res = await politeText(url);
            stats.bytes[store] += res.bytes;
            stats.pages[store]++;
            let okParse = false;
            if (res.outcome === 'ok' && res.body) {
                try {
                    okParse = store === 'google-play' ? parsePlay(res.body, rec) : parseApple(res.body, rec);
                } catch (e) {
                    log.warning(`Parse error for ${url}: ${(e as Error).message}`);
                }
            }
            if (!okParse) {
                const code = res.outcome === 'ok' ? 'parse-failed' : res.outcome;
                rec.error = res.outcome === 'ok' ? 'The page loaded but the listing could not be read. The store layout may have changed.' : ERROR_TEXT[res.outcome];
                stats.errors[code] = (stats.errors[code] ?? 0) + 1;
                log.warning(`${store} ${t.appId}: ${code}`);
                await Actor.pushData(rec);
                continue;
            }
            // Reserve the slot before the await so the two workers can never charge past maxItems together.
            if (stop || charged >= maxItems) return;
            charged++;
            stats.ok++;
            const charge = await Actor.pushData(rec, 'app-details');
            if (charged >= maxItems || charge?.eventChargeLimitReached) {
                if (charge?.eventChargeLimitReached) log.info('Your maximum charge for this run was reached. Stopping.');
                stop = true;
            }
        }
    };
    await Promise.all([worker('google-play'), worker('app-store')]);

    const seconds = Math.round((Date.now() - started) / 100) / 10;
    await Actor.setValue('RUN_STATS', { ...stats, invalid: invalid.length, charged, seconds });
    log.info(`Done in ${seconds} s. ${charged} apps saved, ${Object.values(stats.errors).reduce((a, b) => a + b, 0) + invalid.length} error records.`);
    const blockedOnly = stats.ok === 0 && ((stats.errors.blocked ?? 0) + (stats.errors['rate-limited'] ?? 0) + (stats.errors.failed ?? 0)) > 0
        && !stats.errors['not-found'] && !stats.errors['parse-failed'];
    if (blockedOnly) throw new Error('No app could be fetched: the stores refused, rate-limited or did not answer every request. Nothing was charged. Try again later.');
    await Actor.exit();
} catch (e) {
    await Actor.fail((e as Error).message);
}
