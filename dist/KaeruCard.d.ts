import type { KaeruCardOptions, Theme } from "./types";
export declare class KaeruCard {
    private name;
    private author;
    private color;
    private theme;
    private brightness;
    private thumbnail;
    private progress;
    private startTime;
    private endTime;
    constructor(options?: KaeruCardOptions);
    setName(name: string): this;
    setAuthor(author: string): this;
    setColor(color: string): this;
    setTheme(theme: Theme): this;
    setBrightness(brightness: number): this;
    setThumbnail(thumbnail: string | Buffer): this;
    setProgress(progress: number): this;
    setStartTime(startTime: string): this;
    setEndTime(endTime: string): this;
    /** Renders the card. Does not mutate the instance, so it can be called repeatedly. */
    build(): Promise<Buffer>;
}
