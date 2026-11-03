import type { LyricsQuery } from "./types";

/**
 * Strips common YouTube/streaming noise so lyric APIs match the right song, e.g.
 *   "Blinding Lights (Official Video)" -> "Blinding Lights"
 *   "Song - Official Music Video"      -> "Song"
 * "(feat. X)" in titles is kept on purpose.
 */
export function cleanTitle(text: string): string {
    return text
        .replace(
            /\s*[[(（][^\]）)]*(?:official|lyrics?|video|audio|mv|visualizer|4k|hd|color\s*coded|prod\.|music\s*video)[^\]）)]*[\]）)]/gi,
            "",
        )
        .replace(/\s*-\s*(?:official\s*)?(?:music\s*)?(?:video|lyric|audio)$/i, "")
        .replace(/\s*-\s*Topic$/i, "")
        .replace(/VEVO$/i, "")
        .replace(/\s{2,}/g, " ")
        .trim();
}

/**
 * Removes "- Topic", "VEVO" and trailing "feat./ft." credits. With `firstOnly`, also keeps just the first
 * credited artist (cuts at ", ", " & ", " x ", " and ", " with "), which raises hit-rate for
 * multi-artist YouTube uploads but would also shorten names like "Tyler, The Creator".
 */
export function cleanArtist(text: string, firstOnly = false): string {
    let out = text
        .replace(/\s*-\s*Topic$/i, "")
        .replace(/VEVO$/i, "")
        .replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.+$/i, "");
    if (firstOnly) out = out.replace(/\s*(?:,|&|\sx\s|\sand\s|\swith\s)\s*.+$/i, "");
    return out.trim();
}

export function cleanTrackQuery(q: LyricsQuery, opts: { firstArtistOnly?: boolean } = {}): LyricsQuery {
    return { ...q, track: cleanTitle(q.track) || q.track, artist: cleanArtist(q.artist, opts.firstArtistOnly) || q.artist };
}
