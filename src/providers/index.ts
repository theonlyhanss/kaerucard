import { cleanTrackQuery } from "../clean";
import type { LyricsQuery, LyricsResult } from "../types";
import type { ProviderOptions } from "./http";
import { fetchLrclib } from "./lrclib";
import { fetchMusixmatch } from "./musixmatch";
import { fetchMusixmatchDesktop } from "./musixmatch-desktop";

export { fetchLrclib, fromLrclib } from "./lrclib";
export { fetchMusixmatch } from "./musixmatch";
export { fetchMusixmatchDesktop } from "./musixmatch-desktop";
export type { FetchLike, ProviderOptions } from "./http";

/** Plug in Redis (or anything else). `get` returns undefined when nothing is cached, null for a cached miss. */
export interface LyricsCache {
    get(key: string): Promise<LyricsResult | null | undefined> | LyricsResult | null | undefined;
    set(key: string, value: LyricsResult | null, ttlMs: number): Promise<void> | void;
}

export interface GetLyricsOptions extends ProviderOptions {
    /** Order to try. Default: ["lrclib", "musixmatch"]. */
    providers?: ("lrclib" | "musixmatch")[];
    /** Official Musixmatch API key. */
    musixmatchKey?: string;
    /** Use the unofficial keyless desktop endpoint when no key is set (see fetchMusixmatchDesktop). */
    musixmatchDesktop?: boolean;
    /** Strip "(Official Video)", "- Topic", "VEVO", "feat." noise before searching. Default true. */
    clean?: boolean;
    /** Keep only the first credited artist when cleaning. Default false. */
    firstArtistOnly?: boolean;
    /** Cache lifetime in ms. Default 6 hours; 0 disables caching. Misses are cached for 10 minutes. */
    cacheTtlMs?: number;
    /** Custom cache store. Defaults to a small in-memory cache. */
    cache?: LyricsCache;
}

const memory = new Map<string, { at: number; ttl: number; value: LyricsResult | null }>();
const MAX_CACHE = 500;
const MISS_TTL = 10 * 60 * 1000;
const memoryCache: LyricsCache = {
    get(key) {
        const hit = memory.get(key);
        return hit && Date.now() - hit.at < hit.ttl ? hit.value : undefined;
    },
    set(key, value, ttl) {
        if (memory.size >= MAX_CACHE) memory.delete(memory.keys().next().value as string);
        memory.set(key, { at: Date.now(), ttl, value });
    },
};

/**
 * Looks lyrics up across providers and returns the first synced result (or instrumental flag).
 * If only plain lyrics are found, keeps looking for a synced version and falls back to plain.
 * A provider that errors is skipped.
 */
export async function getLyrics(input: LyricsQuery, opts: GetLyricsOptions = {}): Promise<LyricsResult | null> {
    const q = opts.clean === false ? input : cleanTrackQuery(input, { firstArtistOnly: opts.firstArtistOnly });
    const ttl = opts.cacheTtlMs ?? 6 * 60 * 60 * 1000;
    const store = opts.cache ?? memoryCache;
    const key = "kaerucard:lyrics:" + [q.artist, q.track, q.album ?? "", Math.round(q.duration ?? 0)].join("|").toLowerCase();

    if (ttl > 0) {
        const hit = await store.get(key);
        if (hit !== undefined) return hit;
    }

    let fallback: LyricsResult | null = null;
    let result: LyricsResult | null = null;
    for (const name of opts.providers ?? ["lrclib", "musixmatch"]) {
        try {
            let r: LyricsResult | null = null;
            if (name === "lrclib") r = await fetchLrclib(q, opts);
            else if (opts.musixmatchKey) r = await fetchMusixmatch(q, { ...opts, apiKey: opts.musixmatchKey });
            else if (opts.musixmatchDesktop) r = await fetchMusixmatchDesktop(q, opts);
            if (!r) continue;
            if (r.synced || r.instrumental) { result = r; break; }
            fallback ??= r;
        } catch {
            /* try the next provider */
        }
    }
    result ??= fallback;

    if (ttl > 0) await store.set(key, result, result ? ttl : Math.min(ttl, MISS_TTL));
    return result;
}
