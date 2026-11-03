import type { Image, SKRSContext2D } from "@napi-rs/canvas";
/** Truncates by code point (safe for emoji / CJK) and appends "..." when cut. */
export declare function truncate(value: string, max?: number): string;
/** Draws `img` into the rect like CSS object-fit: cover (centered). */
export declare function drawCover(ctx: SKRSContext2D, img: Image, x: number, y: number, w: number, h: number): void;
/** Word-wraps text to maxW using the ctx's current font (falls back to per-character for CJK / long words). */
export declare function wrapText(ctx: SKRSContext2D, text: string, maxW: number): string[];
/** Shortens text with an ellipsis so it fits maxW. */
export declare function fitText(ctx: SKRSContext2D, text: string, maxW: number): string;
/** Shrinks the font toward minSize, then ellipsizes, so one line stays inside maxW. */
export declare function fitLine(ctx: SKRSContext2D, text: string, maxW: number, family: string, maxSize: number, minSize: number): {
    text: string;
    size: number;
};
