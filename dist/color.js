"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rgbToHex = rgbToHex;
exports.adjustBrightness = adjustBrightness;
exports.parseHex = parseHex;
exports.getDominantColor = getDominantColor;
exports.rgbToHsl = rgbToHsl;
exports.hslToRgb = hslToRgb;
exports.getVibrantColor = getVibrantColor;
const canvas_1 = require("@napi-rs/canvas");
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
function rgbToHex([r, g, b]) {
    return "#" + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, "0")).join("");
}
function adjustBrightness([r, g, b], amount) {
    return [clamp(r + amount), clamp(g + amount), clamp(b + amount)];
}
/** Parses "ff0000", "#ff0000" or "f00". Returns null when invalid. */
function parseHex(input) {
    let hex = input.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(hex))
        hex = [...hex].map((c) => c + c).join("");
    if (!/^[0-9a-f]{6}$/i.test(hex))
        return null;
    const n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const luminance = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
/**
 * Picks the brightest frequent color (luminance 100..250) from an already-loaded image,
 * falling back to a looser range and finally to light gray.
 */
function getDominantColor(image) {
    const SIZE = 100;
    const ctx = (0, canvas_1.createCanvas)(SIZE, SIZE).getContext("2d");
    ctx.drawImage(image, 0, 0, SIZE, SIZE);
    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
    // 16-level quantization packed into a 12-bit integer key.
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128)
            continue;
        const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    let maxCount = 0;
    for (const c of buckets.values())
        if (c > maxCount)
            maxCount = c;
    const pick = (minCount, minLum) => {
        let best = null;
        let bestLum = 0;
        for (const [key, count] of buckets) {
            if (count < minCount)
                continue;
            const r = ((key >> 8) & 15) << 4;
            const g = ((key >> 4) & 15) << 4;
            const b = (key & 15) << 4;
            const lum = luminance(r, g, b);
            if (lum >= minLum && lum < 250 && lum > bestLum) {
                bestLum = lum;
                best = [r, g, b];
            }
        }
        return best;
    };
    return pick(Math.max(1, Math.floor(maxCount * 0.1)), 100) ?? pick(0, 80) ?? [220, 220, 220];
}
function rgbToHsl([r, g, b]) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0)
        return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h;
    if (max === rn)
        h = ((gn - bn) / d) % 6;
    else if (max === gn)
        h = (bn - rn) / d + 2;
    else
        h = (rn - gn) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
}
function hslToRgb(h, s, l) {
    const hh = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
    const m = l - c / 2;
    const [r, g, b] = hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] :
        hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
    return [clamp((r + m) * 255), clamp((g + m) * 255), clamp((b + m) * 255)];
}
/**
 * Most eye-catching color of an image: favors saturated, reasonably bright colors that cover
 * a meaningful share of the image. Falls back to the average color for near-monochrome art.
 */
function getVibrantColor(image) {
    const SIZE = 64;
    const ctx = (0, canvas_1.createCanvas)(SIZE, SIZE).getContext("2d");
    ctx.drawImage(image, 0, 0, SIZE, SIZE);
    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
    const buckets = new Map();
    let total = 0, sr = 0, sg = 0, sb = 0;
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128)
            continue;
        total++;
        sr += data[i];
        sg += data[i + 1];
        sb += data[i + 2];
        const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    if (total === 0)
        return [90, 100, 140];
    let best = null;
    let bestScore = 0;
    for (const [key, count] of buckets) {
        if (count < total * 0.005)
            continue; // ignore stray pixels
        const r = (((key >> 8) & 15) << 4) + 8;
        const g = (((key >> 4) & 15) << 4) + 8;
        const b = ((key & 15) << 4) + 8;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const v = max / 255;
        const s = max === 0 ? 0 : (max - min) / max;
        if (v < 0.25 || s < 0.25)
            continue;
        const score = s * s * (0.4 + 0.6 * v) * Math.sqrt(count);
        if (score > bestScore) {
            bestScore = score;
            best = [r, g, b];
        }
    }
    return best ?? [clamp(sr / total), clamp(sg / total), clamp(sb / total)];
}
