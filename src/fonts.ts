import path from "node:path";
import { GlobalFonts } from "@napi-rs/canvas";

const FONT_DIR = path.join(__dirname, "..", "assets", "fonts");

export const FONT = {
    title: "KaeruCard Medium",
    author: "KaeruCard Light",
    time: "KaeruCard Regular",
    bold: "KaeruCard Bold",
} as const;

const FILES: Record<string, string> = {
    [FONT.title]: "PlusJakartaSans-Medium.ttf",
    [FONT.author]: "PlusJakartaSans-Light.ttf",
    [FONT.time]: "PlusJakartaSans-Regular.ttf",
    [FONT.bold]: "PlusJakartaSans-Bold.ttf",
};

let registered = false;

/** Registers bundled fonts once, on first use (not at import time). */
export function ensureFonts(): void {
    if (registered) return;
    for (const [family, file] of Object.entries(FILES)) {
        if (!GlobalFonts.registerFromPath(path.join(FONT_DIR, file), family)) {
            throw new Error(`KaeruCard: failed to load font ${file}`);
        }
    }
    registered = true;
}
