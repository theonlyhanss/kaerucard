"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FONT = void 0;
exports.ensureFonts = ensureFonts;
const node_path_1 = __importDefault(require("node:path"));
const canvas_1 = require("@napi-rs/canvas");
const FONT_DIR = node_path_1.default.join(__dirname, "..", "assets", "fonts");
exports.FONT = {
    title: "KaeruCard Medium",
    author: "KaeruCard Light",
    time: "KaeruCard Regular",
    bold: "KaeruCard Bold",
};
const FILES = {
    [exports.FONT.title]: "PlusJakartaSans-Medium.ttf",
    [exports.FONT.author]: "PlusJakartaSans-Light.ttf",
    [exports.FONT.time]: "PlusJakartaSans-Regular.ttf",
    [exports.FONT.bold]: "PlusJakartaSans-Bold.ttf",
};
let registered = false;
/** Registers bundled fonts once, on first use (not at import time). */
function ensureFonts() {
    if (registered)
        return;
    for (const [family, file] of Object.entries(FILES)) {
        if (!canvas_1.GlobalFonts.registerFromPath(node_path_1.default.join(FONT_DIR, file), family)) {
            throw new Error(`KaeruCard: failed to load font ${file}`);
        }
    }
    registered = true;
}
