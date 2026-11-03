import { loadImage, Image } from "@napi-rs/canvas";

const USER_AGENT =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Safari/537.36";

/** Loads the thumbnail exactly once. Returns null when missing or unreadable. */
export async function loadThumbnail(source?: string | Buffer | null): Promise<Image | null> {
    if (!source) return null;
    try {
        return await loadImage(source, { requestOptions: { headers: { "User-Agent": USER_AGENT } } });
    } catch {
        return null;
    }
}
