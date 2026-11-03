"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanTitle = cleanTitle;
exports.cleanArtist = cleanArtist;
exports.cleanTrackQuery = cleanTrackQuery;
/**
 * Strips common YouTube/streaming noise so lyric APIs match the right song, e.g.
 *   "Blinding Lights (Official Video)" -> "Blinding Lights"
 *   "Song - Official Music Video"      -> "Song"
 * "(feat. X)" in titles is kept on purpose.
 */
function cleanTitle(text) {
    return text
        .replace(/\s*[[(（][^\]）)]*(?:official|lyrics?|video|audio|mv|visualizer|4k|hd|color\s*coded|prod\.|music\s*video)[^\]）)]*[\]）)]/gi, "")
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
function cleanArtist(text, firstOnly = false) {
    let out = text
        .replace(/\s*-\s*Topic$/i, "")
        .replace(/VEVO$/i, "")
        .replace(/\s+(?:feat\.?|ft\.?|featuring)\s+.+$/i, "");
    if (firstOnly)
        out = out.replace(/\s*(?:,|&|\sx\s|\sand\s|\swith\s)\s*.+$/i, "");
    return out.trim();
}
function cleanTrackQuery(q, opts = {}) {
    return { ...q, track: cleanTitle(q.track) || q.track, artist: cleanArtist(q.artist, opts.firstArtistOnly) || q.artist };
}
