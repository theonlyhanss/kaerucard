import { randomUUID } from "node:crypto";
import { parsePlain } from "../lrc";
import type { LyricLine, LyricsQuery, LyricsResult } from "../types";
import { getJson, ProviderOptions } from "./http";

/**
 * UNOFFICIAL: talks to Musixmatch's desktop-app endpoint with a token fetched from `token.get`, so no API key is
 * needed. This is not a documented public API: it can break or be rate-limited at any time and may not comply with
 * Musixmatch's terms. Prefer the official `fetchMusixmatch` with an API key where you can.
 */
const BASE = "https://apic-desktop.musixmatch.com/ws/1.1";
const APP_ID = "web-desktop-app-v1.0";
const GUID = randomUUID();

let token: { value: string; expiry: number } | null = null;

export interface MusixmatchDesktopOptions extends ProviderOptions {
    /** How long a fetched token is reused. Default 50s. */
    tokenTtlMs?: number;
    baseUrl?: string;
}

async function getToken(opts: MusixmatchDesktopOptions): Promise<string | null> {
    if (token && Date.now() < token.expiry) return token.value;
    const res = await getJson(`${opts.baseUrl ?? BASE}/token.get?app_id=${APP_ID}`, opts);
    const value = res.body?.message?.body?.user_token;
    if (res.status !== 200 || !value || value === "UpgradeRequired") return null;
    token = { value, expiry: Date.now() + (opts.tokenTtlMs ?? 50_000) };
    return value;
}

async function request(endpoint: string, params: Record<string, string>, opts: MusixmatchDesktopOptions): Promise<any | null> {
    const usertoken = await getToken(opts);
    if (!usertoken) return null;
    const qs = new URLSearchParams({ ...params, app_id: APP_ID, usertoken, guid: GUID, format: "json" });
    const res = await getJson(`${opts.baseUrl ?? BASE}/${endpoint}?${qs}`, opts);
    const code = res.body?.message?.header?.status_code;
    if (code === 401 || code === 402) { token = null; return null; } // expired / capped: refetch next time
    return res.status === 200 ? (res.body?.message?.body ?? null) : null;
}

const norm = (t: string): string => t.toLowerCase().replace(/[^a-z0-9]/g, "");

export function fetchMusixmatchDesktop(q: LyricsQuery, opts: MusixmatchDesktopOptions = {}): Promise<LyricsResult | null> {
    return lookup(q, opts);
}

async function lookup(q: LyricsQuery, opts: MusixmatchDesktopOptions): Promise<LyricsResult | null> {
    const search = await request("track.search", {
        q_artist: q.artist, q_track: q.track, page_size: "5", page: "1", s_track_rating: "desc", quorum_factor: "1.0",
    }, opts);
    const list: { track?: any }[] = search?.track_list ?? [];
    if (!list.length) return null;

    const nt = norm(q.track).slice(0, 6);
    const na = norm(q.artist).slice(0, 4);
    const picked =
        list.find((t) => t.track && norm(t.track.track_name ?? "").includes(nt) && norm(t.track.artist_name ?? "").includes(na))?.track ??
        list[0].track;
    const id = picked?.track_id;
    if (!id) return null;
    if (picked.instrumental === 1) return { lyrics: [], synced: false, instrumental: true, source: "musixmatch" };

    const [sub, lyr] = await Promise.all([
        request("track.subtitle.get", { track_id: String(id), subtitle_format: "mxm" }, opts),
        request("track.lyrics.get", { track_id: String(id) }, opts),
    ]);

    // "mxm" subtitles are a JSON array; empty text entries mark instrumental breaks, which we keep (they become "• • •").
    const raw = sub?.subtitle?.subtitle_body;
    if (typeof raw === "string") {
        try {
            const arr = JSON.parse(raw) as { text?: string; time?: { total?: number } }[];
            const lyrics: LyricLine[] = (Array.isArray(arr) ? arr : []).map((e) => ({
                time: Math.round((e.time?.total ?? 0) * 1000),
                text: e.text ?? "",
            }));
            if (lyrics.some((l) => typeof l !== "string" && l.text)) return { lyrics, synced: true, instrumental: false, source: "musixmatch" };
        } catch { /* malformed: fall through to plain */ }
    }

    const body = lyr?.lyrics?.lyrics_body;
    if (typeof body === "string" && body.trim()) {
        const text = body.split(/\r?\n/).filter((l) => !/^\*{3,}/.test(l.trim()) && !/^\(\d{6,}\)$/.test(l.trim())).join("\n");
        const lines = parsePlain(text);
        if (lines.length) return { lyrics: lines, synced: false, instrumental: false, source: "musixmatch" };
    }
    return null;
}
