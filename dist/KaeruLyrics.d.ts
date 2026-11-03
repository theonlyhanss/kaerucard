import type { KaeruLyricsOptions, LyricLine } from "./types";
export declare class KaeruLyrics {
    private name;
    private author;
    private album;
    private thumbnail;
    private lyrics;
    private position;
    private index;
    private color;
    private botName;
    private instrumental;
    private scale;
    constructor(options?: KaeruLyricsOptions);
    setName(name: string): this;
    setAuthor(author: string): this;
    setAlbum(album: string): this;
    setThumbnail(thumbnail: string | Buffer): this;
    setLyrics(lyrics: LyricLine[]): this;
    setPosition(positionMs: number): this;
    setIndex(index: number): this;
    setColor(color: string): this;
    setBotName(botName: string): this;
    setInstrumental(instrumental: boolean): this;
    setScale(scale: number): this;
    /** Renders the lyrics card (1200x900 PNG at scale 1). Does not mutate the instance. */
    build(): Promise<Buffer>;
}
