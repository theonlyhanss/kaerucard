import { createCanvas, Image, SKRSContext2D } from "@napi-rs/canvas";
import { CARD, FALLBACK_BACKGROUND, LAYOUT } from "./constants";
import { drawCover, fitText } from "./draw";
import { FONT } from "./fonts";

export interface RenderInput {
    image: Image | null;
    title: string;
    author: string;
    startTime: string;
    endTime: string;
    progress: number; // 0..1
    color: string; // #rrggbb
}

function drawBackground(ctx: SKRSContext2D, image: Image | null): void {
    const { blurScale, blurPx, bleed, dim } = LAYOUT.background;
    if (!image) {
        ctx.fillStyle = FALLBACK_BACKGROUND;
        ctx.fillRect(0, 0, CARD.width, CARD.height);
        return;
    }
    // Blur at 1/4 resolution then upscale: visually equivalent, far cheaper than blurring 3264x765.
    const w = Math.round(CARD.width / blurScale);
    const h = Math.round(CARD.height / blurScale);
    const small = createCanvas(w, h);
    const sctx = small.getContext("2d");
    sctx.filter = `blur(${blurPx}px)`;
    // Bleed past the edges so the blur doesn't fade to transparent at the border.
    drawCover(sctx, image, -bleed, -bleed, w + bleed * 2, h + bleed * 2);

    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small, 0, 0, CARD.width, CARD.height);
    ctx.fillStyle = `rgba(0, 0, 0, ${dim})`;
    ctx.fillRect(0, 0, CARD.width, CARD.height);
}

function drawCoverArt(ctx: SKRSContext2D, image: Image | null): void {
    const { x, y, size, radius } = LAYOUT.cover;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.clip();
    if (image) {
        drawCover(ctx, image, x, y, size, size);
    } else {
        ctx.fillStyle = "#3a3c42";
        ctx.fillRect(x, y, size, size);
    }
    ctx.restore();
}

/** AirPlay-style icon: three open arcs over a triangle, drawn in a 100x100 box. */
function drawAirplayIcon(ctx: SKRSContext2D, color: string): void {
    const { size, top, right } = LAYOUT.icon;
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

export function renderCard(input: RenderInput): Buffer {
    const canvas = createCanvas(CARD.width, CARD.height);
    const ctx = canvas.getContext("2d");
    const { text, progress: bar } = LAYOUT;

    drawBackground(ctx, input.image);
    drawCoverArt(ctx, input.image);
    drawAirplayIcon(ctx, input.color);

    const maxTextW = LAYOUT.icon.right - LAYOUT.icon.size - text.x - 48;

    ctx.fillStyle = input.color;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = `${text.titleSize}px "${FONT.title}"`;
    ctx.fillText(fitText(ctx, input.title.toUpperCase(), maxTextW), text.x, text.titleY, maxTextW);
    ctx.font = `${text.authorSize}px "${FONT.author}"`;
    ctx.fillText(fitText(ctx, input.author.toUpperCase(), maxTextW), text.x, text.authorY, maxTextW);

    ctx.font = `${bar.timeSize}px "${FONT.time}"`;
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
