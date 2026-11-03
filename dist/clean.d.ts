import type { LyricsQuery } from "./types";
/**
 * Strips common YouTube/streaming noise so lyric APIs match the right song, e.g.
 *   "Blinding Lights (Official Video)" -> "Blinding Lights"
 *   "Song - Official Music Video"      -> "Song"
 * "(feat. X)" in titles is kept on purpose.
 */
export declare function cleanTitle(text: string): string;
/**
 * Removes "- Topic", "VEVO" and trailing "feat./ft." credits. With `firstOnly`, also keeps just the first
 * credited artist (cuts at ", ", " & ", " x ", " and ", " with "), which raises hit-rate for
 * multi-artist YouTube uploads but would also shorten names like "Tyler, The Creator".
 */
export declare function cleanArtist(text: string, firstOnly?: boolean): string;
export declare function cleanTrackQuery(q: LyricsQuery, opts?: {
    firstArtistOnly?: boolean;
}): LyricsQuery;
