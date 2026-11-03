import { Image } from "@napi-rs/canvas";
import type { RGB } from "./types";
export declare function rgbToHex([r, g, b]: RGB): string;
export declare function adjustBrightness([r, g, b]: RGB, amount: number): RGB;
/** Parses "ff0000", "#ff0000" or "f00". Returns null when invalid. */
export declare function parseHex(input: string): RGB | null;
/**
 * Picks the brightest frequent color (luminance 100..250) from an already-loaded image,
 * falling back to a looser range and finally to light gray.
 */
export declare function getDominantColor(image: Image): RGB;
export declare function rgbToHsl([r, g, b]: RGB): [number, number, number];
export declare function hslToRgb(h: number, s: number, l: number): RGB;
/**
 * Most eye-catching color of an image: favors saturated, reasonably bright colors that cover
 * a meaningful share of the image. Falls back to the average color for near-monochrome art.
 */
export declare function getVibrantColor(image: Image): RGB;
