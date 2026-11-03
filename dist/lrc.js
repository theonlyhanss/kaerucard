"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseLrc = parseLrc;
exports.parsePlain = parsePlain;
const TIME_TAG = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const WORD_TAG = /<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/g;
const OFFSET_TAG = /^\[offset:\s*([+-]?\d+)\s*\]$/i;
/**
 * Parses LRC text (LRCLIB `syncedLyrics`, Musixmatch `subtitle_body`).
 * Supports multiple timestamps per line, `[offset:]`, and enhanced word tags.
 * Lines with a timestamp but no text are kept: they mark instrumental breaks.
 */
function parseLrc(input) {
    const out = [];
    let offset = 0;
    for (const raw of input.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line)
            continue;
        const off = OFFSET_TAG.exec(line);
        if (off) {
            offset = parseInt(off[1], 10);
            continue;
        }
        const times = [];
        TIME_TAG.lastIndex = 0;
        let m;
        while ((m = TIME_TAG.exec(line)) !== null) {
            const frac = m[3] ? Math.round(Number("0." + m[3]) * 1000) : 0;
            times.push((parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) * 1000 + frac);
        }
        if (!times.length)
            continue; // metadata tag like [ar:...]
        const text = line.replace(TIME_TAG, "").replace(WORD_TAG, "").replace(/\s+/g, " ").trim();
        for (const t of times)
            out.push({ time: Math.max(0, t - offset), text });
    }
    return out.sort((a, b) => a.time - b.time);
}
/** Plain (unsynced) lyrics: one string per non-empty line. */
function parsePlain(input) {
    return input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
}
