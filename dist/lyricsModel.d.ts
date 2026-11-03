import type { LyricLine } from "./types";
export type DisplayItem = {
    kind: "line";
    text: string;
}
/** progress 0..1 fills the three dots; undefined = all lit. */
 | {
    kind: "dots";
    progress?: number;
};
export interface Display {
    items: DisplayItem[];
    active: number;
}
/**
 * Turns raw lyrics + playback state into what gets drawn.
 * "• • •" appears for: instrumental tracks, empty timed lines, the intro before the first line,
 * and long gaps between lines (interludes).
 */
export declare function buildDisplay(lyrics: LyricLine[], opts?: {
    position?: number | null;
    index?: number | null;
    instrumental?: boolean;
}): Display;
/**
 * Cheap string that changes only when the rendered card would change (active line, or the dots filling up).
 * Compare it between ticks and re-render only when it differs, so you edit the message as rarely as possible.
 */
export declare function getFrameKey(lyrics: LyricLine[], opts?: {
    position?: number | null;
    index?: number | null;
    instrumental?: boolean;
}): string;
