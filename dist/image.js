"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadThumbnail = loadThumbnail;
const canvas_1 = require("@napi-rs/canvas");
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36";
/** Loads the thumbnail exactly once. Returns null when missing or unreadable. */
async function loadThumbnail(source) {
    if (!source)
        return null;
    try {
        return await (0, canvas_1.loadImage)(source, { requestOptions: { headers: { "User-Agent": USER_AGENT } } });
    }
    catch {
        return null;
    }
}
