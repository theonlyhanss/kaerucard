import { parseLrc, parsePlain } from "../lrc";
import type { LyricsQuery, LyricsResult } from "../types";
import { getJson, ProviderOptions } from "./http";

const BASE = "https://api.musixmatch.com/ws/1.1";

function body(res: { body: any }): any {
    const m = res.body?.message;
    return m?.header?.status_code === 200 ? m.body : null;
}

/** Removes the "not for commercial use" notice and tracking-pixel line Musixmatch appends. */
function cleanPlain(text: string): string {
    return text
        .split(/\r?\n/)
        .filter((l) => !/^\*{3,}/.test(l.trim()) && !/^\(\d{6,}\)$/.test(l.trim()))
        .join("\n");
}

/**
 * Musixmatch (API key required). Tries synced subtitles first (`matcher.subtitle.get`, which
 * needs a plan that includes subtitles), then plain lyrics (`matcher.lyrics.get`).
 */
export async function fetchMusixmatch(
    q: LyricsQuery,
    opts: ProviderOptions & { apiKey: string; baseUrl?: string },
): Promise<LyricsResult | null> {
    if (!opts.apiKey) throw new Error("Musixmatch apiKey is required");
    const base = opts.baseUrl ?? BASE;
    const common = { apikey: opts.apiKey, q_track: q.track, q_artist: q.artist, format: "json" };

    const sub = new URLSearchParams({ ...common, subtitle_format: "lrc" });
    if (q.duration) {
        sub.set("f_subtitle_length", String(Math.round(q.duration)));
        sub.set("f_subtitle_length_max_deviation", "5");
    }
    const synced = body(await getJson(`${base}/matcher.subtitle.get?${sub}`, opts))?.subtitle?.subtitle_body;
    if (typeof synced === "string" && synced.trim()) {
        const lyrics = parseLrc(synced);
        if (lyrics.some((l) => l.text)) return { lyrics, synced: true, instrumental: false, source: "musixmatch" };
    }

    const lyr = body(await getJson(`${base}/matcher.lyrics.get?${new URLSearchParams(common)}`, opts))?.lyrics;
    if (lyr && !lyr.restricted && typeof lyr.lyrics_body === "string") {
        const lines = parsePlain(cleanPlain(lyr.lyrics_body));
        if (lines.length) return { lyrics: lines, synced: false, instrumental: false, source: "musixmatch" };
    }
    return null;
}
