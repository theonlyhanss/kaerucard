import type { LyricsQuery, LyricsResult } from "../types";
import { ProviderOptions } from "./http";
/**
 * Musixmatch (API key required). Tries synced subtitles first (`matcher.subtitle.get`, which
 * needs a plan that includes subtitles), then plain lyrics (`matcher.lyrics.get`).
 */
export declare function fetchMusixmatch(q: LyricsQuery, opts: ProviderOptions & {
    apiKey: string;
    baseUrl?: string;
}): Promise<LyricsResult | null>;
