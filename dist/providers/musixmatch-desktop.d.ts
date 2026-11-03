import type { LyricsQuery, LyricsResult } from "../types";
import { ProviderOptions } from "./http";
export interface MusixmatchDesktopOptions extends ProviderOptions {
    /** How long a fetched token is reused. Default 50s. */
    tokenTtlMs?: number;
    baseUrl?: string;
}
export declare function fetchMusixmatchDesktop(q: LyricsQuery, opts?: MusixmatchDesktopOptions): Promise<LyricsResult | null>;
