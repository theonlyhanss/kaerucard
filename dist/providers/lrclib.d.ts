import type { LyricsQuery, LyricsResult } from "../types";
import { ProviderOptions } from "./http";
/** Converts one LRCLIB record into a LyricsResult (synced preferred, plain as fallback). */
export declare function fromLrclib(item: any): LyricsResult | null;
/** LRCLIB (free, no API key): exact match via /api/get, then fuzzy /api/search. */
export declare function fetchLrclib(q: LyricsQuery, opts?: ProviderOptions & {
    baseUrl?: string;
}): Promise<LyricsResult | null>;
