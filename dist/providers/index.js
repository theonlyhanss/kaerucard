"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchMusixmatchDesktop = exports.fetchMusixmatch = exports.fromLrclib = exports.fetchLrclib = void 0;
exports.getLyrics = getLyrics;
const clean_1 = require("../clean");
const lrclib_1 = require("./lrclib");
const musixmatch_1 = require("./musixmatch");
const musixmatch_desktop_1 = require("./musixmatch-desktop");
var lrclib_2 = require("./lrclib");
Object.defineProperty(exports, "fetchLrclib", { enumerable: true, get: function () { return lrclib_2.fetchLrclib; } });
Object.defineProperty(exports, "fromLrclib", { enumerable: true, get: function () { return lrclib_2.fromLrclib; } });
var musixmatch_2 = require("./musixmatch");
Object.defineProperty(exports, "fetchMusixmatch", { enumerable: true, get: function () { return musixmatch_2.fetchMusixmatch; } });
var musixmatch_desktop_2 = require("./musixmatch-desktop");
Object.defineProperty(exports, "fetchMusixmatchDesktop", { enumerable: true, get: function () { return musixmatch_desktop_2.fetchMusixmatchDesktop; } });
const memory = new Map();
const MAX_CACHE = 500;
const MISS_TTL = 10 * 60 * 1000;
const memoryCache = {
    get(key) {
        const hit = memory.get(key);
        return hit && Date.now() - hit.at < hit.ttl ? hit.value : undefined;
    },
    set(key, value, ttl) {
        if (memory.size >= MAX_CACHE)
            memory.delete(memory.keys().next().value);
        memory.set(key, { at: Date.now(), ttl, value });
    },
};
/**
 * Looks lyrics up across providers and returns the first synced result (or instrumental flag).
 * If only plain lyrics are found, keeps looking for a synced version and falls back to plain.
 * A provider that errors is skipped.
 */
async function getLyrics(input, opts = {}) {
    const q = opts.clean === false ? input : (0, clean_1.cleanTrackQuery)(input, { firstArtistOnly: opts.firstArtistOnly });
    const ttl = opts.cacheTtlMs ?? 6 * 60 * 60 * 1000;
    const store = opts.cache ?? memoryCache;
    const key = "kaerucard:lyrics:" + [q.artist, q.track, q.album ?? "", Math.round(q.duration ?? 0)].join("|").toLowerCase();
    if (ttl > 0) {
        const hit = await store.get(key);
        if (hit !== undefined)
            return hit;
    }
    let fallback = null;
    let result = null;
    for (const name of opts.providers ?? ["lrclib", "musixmatch"]) {
        try {
            let r = null;
            if (name === "lrclib")
                r = await (0, lrclib_1.fetchLrclib)(q, opts);
            else if (opts.musixmatchKey)
                r = await (0, musixmatch_1.fetchMusixmatch)(q, { ...opts, apiKey: opts.musixmatchKey });
            else if (opts.musixmatchDesktop)
                r = await (0, musixmatch_desktop_1.fetchMusixmatchDesktop)(q, opts);
            if (!r)
                continue;
            if (r.synced || r.instrumental) {
                result = r;
                break;
            }
            fallback ??= r;
        }
        catch {
            /* try the next provider */
        }
    }
    result ??= fallback;
    if (ttl > 0)
        await store.set(key, result, result ? ttl : Math.min(ttl, MISS_TTL));
    return result;
}
