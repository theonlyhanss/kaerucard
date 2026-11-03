"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchMusixmatch = fetchMusixmatch;
const lrc_1 = require("../lrc");
const http_1 = require("./http");
const BASE = "https://api.musixmatch.com/ws/1.1";
function body(res) {
    const m = res.body?.message;
    return m?.header?.status_code === 200 ? m.body : null;
}
/** Removes the "not for commercial use" notice and tracking-pixel line Musixmatch appends. */
function cleanPlain(text) {
    return text
        .split(/\r?\n/)
        .filter((l) => !/^\*{3,}/.test(l.trim()) && !/^\(\d{6,}\)$/.test(l.trim()))
        .join("\n");
}
/**
 * Musixmatch (API key required). Tries synced subtitles first (`matcher.subtitle.get`, which
 * needs a plan that includes subtitles), then plain lyrics (`matcher.lyrics.get`).
 */
async function fetchMusixmatch(q, opts) {
    if (!opts.apiKey)
        throw new Error("Musixmatch apiKey is required");
    const base = opts.baseUrl ?? BASE;
    const common = { apikey: opts.apiKey, q_track: q.track, q_artist: q.artist, format: "json" };
    const sub = new URLSearchParams({ ...common, subtitle_format: "lrc" });
    if (q.duration) {
        sub.set("f_subtitle_length", String(Math.round(q.duration)));
        sub.set("f_subtitle_length_max_deviation", "5");
    }
    const synced = body(await (0, http_1.getJson)(`${base}/matcher.subtitle.get?${sub}`, opts))?.subtitle?.subtitle_body;
    if (typeof synced === "string" && synced.trim()) {
        const lyrics = (0, lrc_1.parseLrc)(synced);
        if (lyrics.some((l) => l.text))
            return { lyrics, synced: true, instrumental: false, source: "musixmatch" };
    }
    const lyr = body(await (0, http_1.getJson)(`${base}/matcher.lyrics.get?${new URLSearchParams(common)}`, opts))?.lyrics;
    if (lyr && !lyr.restricted && typeof lyr.lyrics_body === "string") {
        const lines = (0, lrc_1.parsePlain)(cleanPlain(lyr.lyrics_body));
        if (lines.length)
            return { lyrics: lines, synced: false, instrumental: false, source: "musixmatch" };
    }
    return null;
}
