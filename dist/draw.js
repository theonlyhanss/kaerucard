"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.truncate = truncate;
exports.drawCover = drawCover;
exports.wrapText = wrapText;
exports.fitText = fitText;
exports.fitLine = fitLine;
const constants_1 = require("./constants");
const ELLIPSIS = "\u2026";
/** Truncates by code point (safe for emoji / CJK) and appends "..." when cut. */
function truncate(value, max = constants_1.MAX_TEXT_LENGTH) {
    const chars = Array.from(value);
    return chars.length > max ? `${chars.slice(0, max).join("")}...` : value;
}
/** Draws `img` into the rect like CSS object-fit: cover (centered). */
function drawCover(ctx, img, x, y, w, h) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function widthOf(ctx, text) {
    return ctx.measureText(text).width;
}
/** Splits a single token into chunks that each fit maxW. */
function breakToken(ctx, token, maxW) {
    if (widthOf(ctx, token) <= maxW)
        return [token];
    const chars = Array.from(token);
    const parts = [];
    let chunk = "";
    for (const ch of chars) {
        const test = chunk + ch;
        if (chunk && widthOf(ctx, test) > maxW) {
            parts.push(chunk);
            chunk = ch;
        }
        else {
            chunk = test;
        }
    }
    if (chunk)
        parts.push(chunk);
    return parts.length ? parts : [""];
}
/** Word-wraps text to maxW using the ctx's current font (falls back to per-character for CJK / long words). */
function wrapText(ctx, text, maxW) {
    const clean = text.trim();
    if (!clean)
        return [""];
    const spaced = /\s/.test(clean);
    const tokens = spaced ? clean.split(/\s+/) : Array.from(clean);
    const sep = spaced ? " " : "";
    const rows = [];
    let line = "";
    for (const t of tokens) {
        const test = line ? line + sep + t : t;
        if (line && widthOf(ctx, test) > maxW) {
            rows.push(line);
            line = "";
            const parts = breakToken(ctx, t, maxW);
            rows.push(...parts.slice(0, -1));
            line = parts[parts.length - 1] ?? "";
        }
        else if (!line && widthOf(ctx, test) > maxW) {
            const parts = breakToken(ctx, t, maxW);
            rows.push(...parts.slice(0, -1));
            line = parts[parts.length - 1] ?? "";
        }
        else {
            line = test;
        }
    }
    if (line)
        rows.push(line);
    return rows.length ? rows : [""];
}
/** Shortens text with an ellipsis so it fits maxW. */
function fitText(ctx, text, maxW) {
    if (maxW <= 0)
        return "";
    if (widthOf(ctx, text) <= maxW)
        return text;
    if (widthOf(ctx, ELLIPSIS) > maxW)
        return "";
    const chars = Array.from(text);
    let lo = 0, hi = chars.length;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (widthOf(ctx, chars.slice(0, mid).join("") + ELLIPSIS) <= maxW)
            lo = mid;
        else
            hi = mid - 1;
    }
    return lo === 0 ? ELLIPSIS : chars.slice(0, lo).join("") + ELLIPSIS;
}
/** Shrinks the font toward minSize, then ellipsizes, so one line stays inside maxW. */
function fitLine(ctx, text, maxW, family, maxSize, minSize) {
    const apply = (size) => {
        ctx.font = `${size}px "${family}"`;
    };
    apply(maxSize);
    if (maxW <= 0)
        return { text: "", size: maxSize };
    if (widthOf(ctx, text) <= maxW)
        return { text, size: maxSize };
    let lo = minSize, hi = maxSize, best = minSize;
    while (hi - lo > 0.5) {
        const mid = (lo + hi) / 2;
        apply(mid);
        if (widthOf(ctx, text) <= maxW) {
            best = mid;
            lo = mid;
        }
        else {
            hi = mid;
        }
    }
    const size = Math.round(best);
    apply(size);
    if (widthOf(ctx, text) <= maxW)
        return { text, size };
    apply(minSize);
    return { text: fitText(ctx, text, maxW), size: minSize };
}
