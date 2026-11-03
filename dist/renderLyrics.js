"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderLyrics = renderLyrics;
const canvas_1 = require("@napi-rs/canvas");
const constants_1 = require("./constants");
const color_1 = require("./color");
const draw_1 = require("./draw");
const fonts_1 = require("./fonts");
const rgba = ([r, g, b], a) => `rgba(${r}, ${g}, ${b}, ${a})`;
const clamp01 = (n) => Math.max(0, Math.min(1, n));
const SIZES = { current: 60, other: 52 };
function paintFor(d) {
    if (d === 0)
        return { color: "#ffffff", alpha: 1, blur: 0 };
    const a = Math.abs(d);
    // Upcoming lines (d > 0): show 2 lines clearly; preceding lines stay subtle.
    if (d === 1)
        return { color: "#ffffff", alpha: 0.75, blur: 1.5 };
    if (d === 2)
        return { color: "#ffffff", alpha: 0.50, blur: 3.0 };
    return { color: "#ffffff", alpha: Math.max(0.14, 0.35 - 0.07 * (a - 3)), blur: Math.min(9, 4.5 + 1.5 * a) };
}
function drawBackground(ctx, accent) {
    const { width: W, height: H } = constants_1.LYRICS;
    const [h, s] = (0, color_1.rgbToHsl)(accent);
    const sat = Math.min(0.85, Math.max(0.3, s));
    const base = ctx.createLinearGradient(0, 0, W * 0.3, H);
    base.addColorStop(0, rgba((0, color_1.hslToRgb)(h, sat, 0.24), 1));
    base.addColorStop(1, rgba((0, color_1.hslToRgb)(h + 18, sat * 0.7, 0.07), 1));
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    const glow = (x, y, r, hue, light, alpha) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba((0, color_1.hslToRgb)(hue, sat, light), alpha));
        g.addColorStop(1, rgba((0, color_1.hslToRgb)(hue, sat, light), 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
    };
    glow(W * 0.12, H * 0.06, W * 0.75, h, 0.45, 0.38);
    glow(W * 0.92, H * 0.95, W * 0.65, h + 30, 0.35, 0.26);
}
function drawHeader(ctx, image, title, subtitle) {
    const { pad, width: W, header: H } = constants_1.LYRICS;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, H.top, H.thumb, H.thumb, H.radius);
    ctx.clip();
    if (image)
        (0, draw_1.drawCover)(ctx, image, pad, H.top, H.thumb, H.thumb);
    else {
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(pad, H.top, H.thumb, H.thumb);
    }
    ctx.restore();
    const cy = H.top + H.thumb / 2;
    const dotsX = W - pad - H.button;
    const closeX = dotsX - H.button * 2 - 24;
    const tx = pad + H.thumb + H.gap;
    const maxW = Math.max(0, closeX - H.button - H.textEndGap - tx);
    const titleFit = (0, draw_1.fitLine)(ctx, title, maxW, fonts_1.FONT.bold, H.titleSize, H.titleMin);
    const subFit = (0, draw_1.fitLine)(ctx, subtitle, maxW, fonts_1.FONT.title, H.subSize, H.subMin);
    const blockH = titleFit.size + H.textGap + subFit.size;
    const textTop = H.top + Math.max(0, (H.thumb - blockH) / 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(tx, H.top, maxW, H.thumb);
    ctx.clip();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#ffffff";
    ctx.font = `${titleFit.size}px "${fonts_1.FONT.bold}"`;
    ctx.fillText(titleFit.text, tx, textTop, maxW);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `${subFit.size}px "${fonts_1.FONT.title}"`;
    ctx.fillText(subFit.text, tx, textTop + titleFit.size + H.textGap, maxW);
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    for (const x of [closeX, dotsX]) {
        ctx.beginPath();
        ctx.arc(x, cy, H.button, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = H.button * 0.18;
    ctx.lineCap = "round";
    const k = H.button * 0.35;
    ctx.beginPath();
    ctx.moveTo(closeX - k, cy - k);
    ctx.lineTo(closeX + k, cy + k);
    ctx.moveTo(closeX + k, cy - k);
    ctx.lineTo(closeX - k, cy + k);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    for (const dx of [-0.44, 0, 0.44]) {
        ctx.beginPath();
        ctx.arc(dotsX + dx * H.button, cy, H.button * 0.13, 0, Math.PI * 2);
        ctx.fill();
    }
}
/** The "• • •" indicator. With progress, the dots light up one by one. */
function drawDots(lc, top, boxH, size, paint, progress) {
    const r = size * 0.22;
    const step = r * 3.3;
    const cy = top + boxH / 2;
    lc.fillStyle = paint.color;
    for (let j = 0; j < 3; j++) {
        const fill = progress === undefined ? 1 : clamp01(progress * 3 - j);
        lc.globalAlpha = progress === undefined ? paint.alpha : paint.alpha * (0.3 + 0.7 * fill);
        lc.beginPath();
        lc.arc(constants_1.LYRICS.pad + constants_1.LYRICS.body.sideInset + r + j * step, cy, r * (0.85 + 0.15 * fill), 0, Math.PI * 2);
        lc.fill();
    }
}
function drawLyrics(ctx, items, active, scale) {
    const { pad, width: W, body: B } = constants_1.LYRICS;
    const h = B.bottom - B.top;
    const layer = (0, canvas_1.createCanvas)(Math.round(W * scale), Math.round(h * scale));
    const lc = layer.getContext("2d");
    lc.scale(scale, scale);
    const maxW = W - (pad + B.sideInset) * 2;
    const x = pad + B.sideInset;
    const measure = (i) => {
        const size = i === active ? SIZES.current : SIZES.other;
        lc.font = `${size}px "${fonts_1.FONT.bold}"`;
        const item = items[i];
        const rows = item.kind === "line" ? (0, draw_1.wrapText)(lc, item.text, maxW) : [];
        const lh = size * B.lineHeight;
        return { i, item, rows, size, lh, height: item.kind === "line" ? rows.length * lh : lh };
    };
    const draw = (b, top) => {
        const paint = paintFor(b.i - active);
        lc.filter = paint.blur ? `blur(${paint.blur * scale}px)` : "none";
        if (b.item.kind === "dots") {
            drawDots(lc, top, b.height, b.size, paint, b.i === active ? b.item.progress : undefined);
            return;
        }
        lc.font = `${b.size}px "${fonts_1.FONT.bold}"`;
        lc.fillStyle = paint.color;
        lc.globalAlpha = paint.alpha;
        b.rows.forEach((row, r) => lc.fillText(row, x, top + r * b.lh + b.lh / 2, maxW));
    };
    lc.textAlign = "left";
    lc.textBaseline = "middle";
    const cur = measure(active);
    const curTop = h * B.anchor - cur.height / 2;
    let top = curTop;
    for (let i = active - 1; i >= Math.max(0, active - B.maxVisible); i--) {
        const b = measure(i);
        top -= B.gap + b.height;
        draw(b, top);
        if (top + b.height < 0)
            break;
    }
    let bottom = curTop + cur.height;
    for (let i = active + 1; i <= Math.min(items.length - 1, active + B.maxVisible); i++) {
        const b = measure(i);
        const t = bottom + B.gap;
        draw(b, t);
        bottom = t + b.height;
        if (t > h)
            break;
    }
    draw(cur, curTop);
    // Fade the top and bottom edges of the lyric area.
    lc.globalAlpha = 1;
    lc.filter = "none";
    lc.globalCompositeOperation = "destination-in";
    const mask = lc.createLinearGradient(0, 0, 0, h);
    mask.addColorStop(0, "rgba(0,0,0,0)");
    mask.addColorStop(B.fade, "rgba(0,0,0,1)");
    mask.addColorStop(1 - B.fade, "rgba(0,0,0,1)");
    mask.addColorStop(1, "rgba(0,0,0,0)");
    lc.fillStyle = mask;
    lc.fillRect(0, 0, W, h);
    ctx.drawImage(layer, 0, B.top, W, h);
}
function drawFooter(ctx, botName) {
    const { width: W, height: H, pad, footer: F } = constants_1.LYRICS;
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = `${F.size}px "${fonts_1.FONT.time}"`;
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText((0, draw_1.fitText)(ctx, `Generated by ${botName}`, W - pad * 2), W - pad, H - F.bottom, W - pad * 2);
}
async function renderLyrics(input) {
    const canvas = (0, canvas_1.createCanvas)(Math.round(constants_1.LYRICS.width * input.scale), Math.round(constants_1.LYRICS.height * input.scale));
    const ctx = canvas.getContext("2d");
    ctx.scale(input.scale, input.scale);
    ctx.fillStyle = constants_1.FALLBACK_BACKGROUND;
    ctx.fillRect(0, 0, constants_1.LYRICS.width, constants_1.LYRICS.height);
    drawBackground(ctx, input.accent);
    drawHeader(ctx, input.image, input.title, input.subtitle);
    drawLyrics(ctx, input.items, input.active, input.scale);
    if (input.botName)
        drawFooter(ctx, input.botName);
    return canvas.encode("png"); // off the main thread, doesn't block the event loop
}
