/**
 * Parses LRC text (LRCLIB `syncedLyrics`, Musixmatch `subtitle_body`).
 * Supports multiple timestamps per line, `[offset:]`, and enhanced word tags.
 * Lines with a timestamp but no text are kept: they mark instrumental breaks.
 */
export declare function parseLrc(input: string): {
    time: number;
    text: string;
}[];
/** Plain (unsynced) lyrics: one string per non-empty line. */
export declare function parsePlain(input: string): string[];
