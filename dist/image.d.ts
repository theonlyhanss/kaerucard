import { Image } from "@napi-rs/canvas";
/** Loads the thumbnail exactly once. Returns null when missing or unreadable. */
export declare function loadThumbnail(source?: string | Buffer | null): Promise<Image | null>;
