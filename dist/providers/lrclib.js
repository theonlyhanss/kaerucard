"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fromLrclib = fromLrclib;
exports.fetchLrclib = fetchLrclib;
const lrc_1 = require("../lrc");
const http_1 = require("./http");
const BASE = "https://lrclib.net/api";
/** Converts one LRCLIB record into a LyricsResult (synced preferred, plain as fallback). */
function fromLrclib(item) {
    if (!item)
        return null;
    if (item.instrumental)
        return { lyrics: [], synced: false, instrumental: true, source: "lrclib" };
    if (typeof item.syncedLyrics === "string" && item.syncedLyrics.trim()) {
        const lyrics = (0, lrc_1.parseLrc)(item.syncedLyrics);
        if (lyrics.some((l) => l.text))
            return { lyrics, synced: true, instrumental: false, source: "lrclib" };
    }
    if (typeof item.plainLyrics === "string" && item.plainLyrics.trim()) {
        return { lyrics: (0, lrc_1.parsePlain)(item.plainLyrics), synced: false, instrumental: false, source: "lrclib" };
    }
    return null;
}
/** LRCLIB (free, no API key): exact match via /api/get, then fuzzy /api/search. */
async function fetchLrclib(q, opts = {}) {
    const base = opts.baseUrl ?? BASE;
    const exact = new URLSearchParams({ track_name: q.track, artist_name: q.artist });
    if (q.album)
        exact.set("album_name", q.album);
    if (q.duration)
        exact.set("duration", String(Math.round(q.duration)));
    const got = await (0, http_1.getJson)(`${base}/get?${exact}`, opts);
    if (got.status === 200) {
        const r = fromLrclib(got.body);
        if (r)
            return r;
    }
    else if (got.status !== 404 && got.status !== 400) {
        throw new Error(`LRCLIB responded with ${got.status}`);
    }
    // Fuzzy search (title + artist in one query tolerates messy metadata better than strict fields).
    const search = new URLSearchParams({ q: `${q.track} ${q.artist}` });
    const found = await (0, http_1.getJson)(`${base}/search?${search}`, opts);
    if (found.status === 404)
        return null;
    if (found.status !== 200 || !Array.isArray(found.body))
        throw new Error(`LRCLIB search responded with ${found.status}`);
    const norm = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
    const nTitle = norm(q.track);
    const nArtist = norm(q.artist);
    // Rank: name match, then synced over plain, then closest duration. Mismatched titles are rejected,
    // and synced lyrics must be within 8s of the known duration (otherwise timing would be off).
    let best = null;
    for (const item of found.body) {
        if (!fromLrclib(item))
            continue;
        const titleOk = norm(String(item.trackName ?? "")).includes(nTitle.slice(0, 4));
        if (!titleOk)
            continue;
        const artistOk = norm(String(item.artistName ?? "")).includes(nArtist.slice(0, 4));
        const synced = typeof item.syncedLyrics === "string" && item.syncedLyrics.trim().length > 0;
        const diff = q.duration && typeof item.duration === "number" ? Math.abs(item.duration - q.duration) : 0;
        if (synced && diff > 8)
            continue;
        const score = (artistOk ? 0 : 500) + (synced ? 0 : 1000) + diff;
        if (!best || score < best.score)
            best = { score, item };
    }
    return best ? fromLrclib(best.item) : null;
}
