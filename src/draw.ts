import type { Image, SKRSContext2D } from "@napi-rs/canvas";
import { MAX_TEXT_LENGTH } from "./constants";

const ELLIPSIS = "\u2026";

/** Truncates by code point (safe for emoji / CJK) and appends "..." when cut. */
export function truncate(value: string, max = MAX_TEXT_LENGTH): string {
    const chars = Array.from(value);
    return chars.length > max ? `${chars.slice(0, max).join("")}...` : value;
}

/** Draws `img` into the rect like CSS object-fit: cover (centered). */
export function drawCover(ctx: SKRSContext2D, img: Image, x: number, y: number, w: number, h: number): void {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function widthOf(ctx: SKRSContext2D, text: string): number {
    return ctx.measureText(text).width;
}

/** Splits a single token into chunks that each fit maxW. */
function breakToken(ctx: SKRSContext2D, token: string, maxW: number): string[] {
    if (widthOf(ctx, token) <= maxW) return [token];
    const chars = Array.from(token);
    const parts: string[] = [];
    let chunk = "";
    for (const ch of chars) {
        const test = chunk + ch;
        if (chunk && widthOf(ctx, test) > maxW) {
            parts.push(chunk);
            chunk = ch;
        } else {
            chunk = test;
        }
    }
    if (chunk) parts.push(chunk);
    return parts.length ? parts : [""];
}

/** Word-wraps text to maxW using the ctx's current font (falls back to per-character for CJK / long words). */
export function wrapText(ctx: SKRSContext2D, text: string, maxW: number): string[] {
    const clean = text.trim();
    if (!clean) return [""];
    const spaced = /\s/.test(clean);
    const tokens = spaced ? clean.split(/\s+/) : Array.from(clean);
    const sep = spaced ? " " : "";
    const rows: string[] = [];
    let line = "";
    for (const t of tokens) {
        const test = line ? line + sep + t : t;
        if (line && widthOf(ctx, test) > maxW) {
            rows.push(line);
            line = "";
            const parts = breakToken(ctx, t, maxW);
            rows.push(...parts.slice(0, -1));
            line = parts[parts.length - 1] ?? "";
        } else if (!line && widthOf(ctx, test) > maxW) {
            const parts = breakToken(ctx, t, maxW);
            rows.push(...parts.slice(0, -1));
            line = parts[parts.length - 1] ?? "";
        } else {
            line = test;
        }
    }
    if (line) rows.push(line);
    return rows.length ? rows : [""];
}

/** Shortens text with an ellipsis so it fits maxW. */
export function fitText(ctx: SKRSContext2D, text: string, maxW: number): string {
    if (maxW <= 0) return "";
    if (widthOf(ctx, text) <= maxW) return text;
    if (widthOf(ctx, ELLIPSIS) > maxW) return "";
    const chars = Array.from(text);
    let lo = 0, hi = chars.length;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (widthOf(ctx, chars.slice(0, mid).join("") + ELLIPSIS) <= maxW) lo = mid;
        else hi = mid - 1;
    }
    return lo === 0 ? ELLIPSIS : chars.slice(0, lo).join("") + ELLIPSIS;
}

/** Shrinks the font toward minSize, then ellipsizes, so one line stays inside maxW. */
export function fitLine(
    ctx: SKRSContext2D,
    text: string,
    maxW: number,
    family: string,
    maxSize: number,
    minSize: number,
): { text: string; size: number } {
    const apply = (size: number) => {
        ctx.font = `${size}px "${family}"`;
    };
    apply(maxSize);
    if (maxW <= 0) return { text: "", size: maxSize };
    if (widthOf(ctx, text) <= maxW) return { text, size: maxSize };

    let lo = minSize, hi = maxSize, best = minSize;
    while (hi - lo > 0.5) {
        const mid = (lo + hi) / 2;
        apply(mid);
        if (widthOf(ctx, text) <= maxW) {
            best = mid;
            lo = mid;
        } else {
            hi = mid;
        }
    }
    const size = Math.round(best);
    apply(size);
    if (widthOf(ctx, text) <= maxW) return { text, size };
    apply(minSize);
    return { text: fitText(ctx, text, maxW), size: minSize };
}
