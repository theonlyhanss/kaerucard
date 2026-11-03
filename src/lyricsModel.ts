import { LYRICS } from "./constants";
import type { LyricLine } from "./types";

export type DisplayItem =
    | { kind: "line"; text: string }
    /** progress 0..1 fills the three dots; undefined = all lit. */
    | { kind: "dots"; progress?: number };

export interface Display {
    items: DisplayItem[];
    active: number;
}

interface Entry { time: number | null; text: string }

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

/** Lines that are only music-note glyphs (♪ ♫ ♬ ♩) are instrumental breaks, not text. */
const MUSIC_ONLY = /^[\s\u2669\u266A\u266B\u266C]*$/;

/**
 * Turns raw lyrics + playback state into what gets drawn.
 * "• • •" appears for: instrumental tracks, empty timed lines, the intro before the first line,
 * and long gaps between lines (interludes).
 */
export function buildDisplay(
    lyrics: LyricLine[],
    opts: { position?: number | null; index?: number | null; instrumental?: boolean } = {},
): Display {
    const T = LYRICS.timing;
    const entries: Entry[] = lyrics.map((l) => {
        const raw = typeof l === "string" ? l.trim() : (l.text ?? "").trim();
        const text = MUSIC_ONLY.test(raw) ? "" : raw;
        return {
            time: typeof l === "string" ? null : (Number.isFinite(l.time) ? l.time : null),
            text,
        };
    });
    if (opts.instrumental || !entries.some((e) => e.text)) return { items: [{ kind: "dots" }], active: 0 };

    // One item per entry; consecutive empty entries collapse into a single dots item.
    const items: DisplayItem[] = [];
    const map: number[] = [];
    entries.forEach((e, i) => {
        if (e.text) items.push({ kind: "line", text: e.text });
        else if (!items.length || items[items.length - 1].kind !== "dots") items.push({ kind: "dots" });
        map[i] = items.length - 1;
    });
    const last = entries.length - 1;

    if (opts.index != null && Number.isFinite(opts.index)) {
        return { items, active: map[Math.max(0, Math.min(last, Math.trunc(opts.index)))] };
    }

    const pos = opts.position;
    if (pos == null || !Number.isFinite(pos) || !entries.some((e) => e.time !== null)) {
        return { items, active: map[0] };
    }

    let k = -1;
    entries.forEach((e, i) => { if (e.time !== null && e.time <= pos) k = i; });

    // Before the first line: intro dots if the wait is long enough.
    if (k < 0) {
        const first = entries.findIndex((e) => e.time !== null);
        const t = entries[first].time as number;
        if (t >= T.introMinMs && items[map[first]].kind === "line") {
            items.unshift({ kind: "dots", progress: clamp01(pos / t) });
            return { items, active: 0 };
        }
        return { items, active: map[first] };
    }

    const cur = entries[k];
    const idx = map[k];
    const next = entries[k + 1];

    // Explicit empty line = instrumental break; fill the dots up to the next line.
    if (!cur.text) {
        const dots = items[idx] as { kind: "dots"; progress?: number };
        if (next && next.time !== null && cur.time !== null && next.time > cur.time) {
            dots.progress = clamp01((pos - cur.time) / (next.time - cur.time));
        }
        return { items, active: idx };
    }

    // Long gap after a sung line = interlude.
    if (cur.time !== null && next && next.time !== null) {
        const sung = Math.min(
            Math.min(T.maxLineMs, Math.max(T.minLineMs, cur.text.length * T.msPerChar)),
            next.time - cur.time,
        );
        const end = cur.time + sung;
        const gap = next.time - end;
        if (gap >= T.interludeMinMs && pos >= end && items[idx + 1]?.kind !== "dots") {
            items.splice(idx + 1, 0, { kind: "dots", progress: clamp01((pos - end) / gap) });
            return { items, active: idx + 1 };
        }
    }
    return { items, active: idx };
}

/**
 * Cheap string that changes only when the rendered card would change (active line, or the dots filling up).
 * Compare it between ticks and re-render only when it differs, so you edit the message as rarely as possible.
 */
export function getFrameKey(
    lyrics: LyricLine[],
    opts: { position?: number | null; index?: number | null; instrumental?: boolean } = {},
): string {
    const d = buildDisplay(lyrics, opts);
    const item = d.items[d.active];
    const step = item.kind === "dots" && item.progress !== undefined ? Math.floor(item.progress * 3) : "";
    return `${d.items.length}:${d.active}:${step}`;
}
