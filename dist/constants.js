"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LYRICS = exports.FALLBACK_COLOR = exports.FALLBACK_BACKGROUND = exports.MAX_TEXT_LENGTH = exports.LAYOUT = exports.CARD = void 0;
exports.CARD = { width: 3264, height: 765 };
exports.LAYOUT = {
    cover: { x: 90, y: 60, size: 650, radius: 100 },
    text: { x: 900, titleY: 350, titleSize: 150, authorY: 520, authorSize: 110 },
    progress: { y: 640, height: 36, spacing: 50, timeSize: 84, startX: 900, endX: 3100 },
    icon: { size: 120, top: 70, right: 3174 },
    background: { blurScale: 4, blurPx: 8, bleed: 24, dim: 0.7 },
};
exports.MAX_TEXT_LENGTH = 15;
exports.FALLBACK_BACKGROUND = "#2b2d31";
exports.FALLBACK_COLOR = "#dcdcdc";
/**
 * KaeruLyrics canvas is 4:3. Discord caps large embed images at roughly 400x300 on desktop,
 * so 4:3 fills that box exactly, and mobile just scales it down to the embed width.
 */
exports.LYRICS = {
    width: 1200,
    height: 900,
    pad: 56,
    header: {
        thumb: 168, radius: 34, top: 44, gap: 32, button: 40, textEndGap: 88,
        titleSize: 52, titleMin: 28, subSize: 38, subMin: 22, textGap: 8,
    },
    body: { top: 244, bottom: 830, anchor: 0.30, lineHeight: 1.2, gap: 40, fade: 0.1, maxVisible: 6, sideInset: 48 },
    footer: { size: 28, bottom: 36 },
    timing: { introMinMs: 3000, interludeMinMs: 6000, msPerChar: 100, minLineMs: 2500, maxLineMs: 8000 },
};
