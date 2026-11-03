import type { LyricsQuery, LyricsResult } from "../types";
import type { ProviderOptions } from "./http";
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
/**
 * Looks lyrics up across providers and returns the first synced result (or instrumental flag).
 * If only plain lyrics are found, keeps looking for a synced version and falls back to plain.
 * A provider that errors is skipped.
 */
export declare function getLyrics(input: LyricsQuery, opts?: GetLyricsOptions): Promise<LyricsResult | null>;
