import { Image } from "@napi-rs/canvas";
import type { DisplayItem } from "./lyricsModel";
import type { RGB } from "./types";
export interface LyricsRenderInput {
    image: Image | null;
    title: string;
    subtitle: string;
    items: DisplayItem[];
    active: number;
    accent: RGB;
    botName?: string;
    scale: number;
}
export declare function renderLyrics(input: LyricsRenderInput): Promise<Buffer>;
