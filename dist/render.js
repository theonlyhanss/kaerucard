"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCard = renderCard;
const canvas_1 = require("@napi-rs/canvas");
const constants_1 = require("./constants");
const draw_1 = require("./draw");
const fonts_1 = require("./fonts");
function drawBackground(ctx, image) {
    const { blurScale, blurPx, bleed, dim } = constants_1.LAYOUT.background;
    if (!image) {
        ctx.fillStyle = constants_1.FALLBACK_BACKGROUND;
        ctx.fillRect(0, 0, constants_1.CARD.width, constants_1.CARD.height);
        return;
    }
    // Blur at 1/4 resolution then upscale: visually equivalent, far cheaper than blurring 3264x765.
    const w = Math.round(constants_1.CARD.width / blurScale);
    const h = Math.round(constants_1.CARD.height / blurScale);
    const small = (0, canvas_1.createCanvas)(w, h);
    const sctx = small.getContext("2d");
    sctx.filter = `blur(${blurPx}px)`;
    // Bleed past the edges so the blur doesn't fade to transparent at the border.
    (0, draw_1.drawCover)(sctx, image, -bleed, -bleed, w + bleed * 2, h + bleed * 2);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small, 0, 0, constants_1.CARD.width, constants_1.CARD.height);
    ctx.fillStyle = `rgba(0, 0, 0, ${dim})`;
    ctx.fillRect(0, 0, constants_1.CARD.width, constants_1.CARD.height);
}
function drawCoverArt(ctx, image) {
    const { x, y, size, radius } = constants_1.LAYOUT.cover;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.clip();
    if (image) {
        (0, draw_1.drawCover)(ctx, image, x, y, size, size);
    }
    else {
        ctx.fillStyle = "#3a3c42";
        ctx.fillRect(x, y, size, size);
    }
    ctx.restore();
}
/** AirPlay-style icon: three open arcs over a triangle, drawn in a 100x100 box. */
function drawAirplayIcon(ctx, color) {
    const { size, top, right } = constants_1.LAYOUT.icon;
    const u = size / 100;
    ctx.save();
    ctx.translate(right - size, top);
    ctx.scale(u, u);
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Arcs open toward the bottom (gap of +-50deg around 90deg).
    const start = (140 * Math.PI) / 180;
    const end = (400 * Math.PI) / 180;
    for (const r of [44, 30, 16]) {
        ctx.beginPath();
        ctx.arc(50, 46, r, start, end);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(50, 54);
    ctx.lineTo(68, 90);
    ctx.lineTo(32, 90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}
function renderCard(input) {
    const canvas = (0, canvas_1.createCanvas)(constants_1.CARD.width, constants_1.CARD.height);
    const ctx = canvas.getContext("2d");
    const { text, progress: bar } = constants_1.LAYOUT;
    drawBackground(ctx, input.image);
    drawCoverArt(ctx, input.image);
    drawAirplayIcon(ctx, input.color);
    const maxTextW = constants_1.LAYOUT.icon.right - constants_1.LAYOUT.icon.size - text.x - 48;
    ctx.fillStyle = input.color;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = `${text.titleSize}px "${fonts_1.FONT.title}"`;
    ctx.fillText((0, draw_1.fitText)(ctx, input.title.toUpperCase(), maxTextW), text.x, text.titleY, maxTextW);
    ctx.font = `${text.authorSize}px "${fonts_1.FONT.author}"`;
    ctx.fillText((0, draw_1.fitText)(ctx, input.author.toUpperCase(), maxTextW), text.x, text.authorY, maxTextW);
    ctx.font = `${bar.timeSize}px "${fonts_1.FONT.time}"`;
    ctx.textBaseline = "middle";
    const midY = bar.y + bar.height / 2;
    const startW = ctx.measureText(input.startTime).width;
    const endW = ctx.measureText(input.endTime).width;
    const barX = bar.startX + startW + bar.spacing;
    const barW = bar.endX - endW - barX - bar.spacing;
    ctx.fillText(input.startTime, bar.startX, midY);
    ctx.fillStyle = `${input.color}40`;
    ctx.beginPath();
    ctx.roundRect(barX, bar.y, barW, bar.height, bar.height / 2);
    ctx.fill();
    if (input.progress > 0) {
        ctx.fillStyle = input.color;
        ctx.beginPath();
        ctx.roundRect(barX, bar.y, Math.max(bar.height, barW * input.progress), bar.height, bar.height / 2);
        ctx.fill();
    }
    ctx.textAlign = "right";
    ctx.fillText(input.endTime, bar.endX, midY);
    return canvas.toBuffer("image/png");
}
