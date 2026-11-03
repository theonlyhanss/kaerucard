import { getVibrantColor, parseHex } from "./color";
import { ensureFonts } from "./fonts";
import { loadThumbnail } from "./image";
import { buildDisplay } from "./lyricsModel";
import { renderLyrics } from "./renderLyrics";
import type { KaeruLyricsOptions, LyricLine, RGB } from "./types";

export class KaeruLyrics {
    private name: string | null;
    private author: string | null;
    private album: string | null;
    private thumbnail: string | Buffer | null;
    private lyrics: LyricLine[];
    private position: number | null;
    private index: number | null;
    private color: string;
    private botName: string | null;
    private instrumental: boolean;
    private scale: number;

    constructor(options: KaeruLyricsOptions = {}) {
        this.name = options.name ?? null;
        this.author = options.author ?? null;
        this.album = options.album ?? null;
        this.thumbnail = options.thumbnail ?? null;
        this.lyrics = options.lyrics ?? [];
        this.position = options.position ?? null;
        this.index = options.index ?? null;
        this.color = options.color ?? "auto";
        this.botName = options.botName ?? null;
        this.instrumental = options.instrumental ?? false;
        this.scale = options.scale ?? 1;
    }

    setName(name: string): this { this.name = name; return this; }
    setAuthor(author: string): this { this.author = author; return this; }
    setAlbum(album: string): this { this.album = album; return this; }
    setThumbnail(thumbnail: string | Buffer): this { this.thumbnail = thumbnail; return this; }
    setLyrics(lyrics: LyricLine[]): this { this.lyrics = lyrics; return this; }
    setPosition(positionMs: number): this { this.position = positionMs; return this; }
    setIndex(index: number): this { this.index = index; return this; }
    setColor(color: string): this { this.color = color; return this; }
    setBotName(botName: string): this { this.botName = botName; return this; }
    setInstrumental(instrumental: boolean): this { this.instrumental = instrumental; return this; }
    setScale(scale: number): this { this.scale = scale; return this; }

    /** Renders the lyrics card (1200x900 PNG at scale 1). Does not mutate the instance. */
    async build(): Promise<Buffer> {
        if (!this.name) throw new Error("Missing name parameter");
        if (!this.author) throw new Error("Missing author parameter");

        ensureFonts();
        const image = await loadThumbnail(this.thumbnail);

        const { items, active } = buildDisplay(this.lyrics, {
            position: this.position,
            index: this.index,
            instrumental: this.instrumental,
        });

        const manual = this.color && this.color !== "auto" ? parseHex(this.color) : null;
        const accent: RGB = manual ?? (image ? getVibrantColor(image) : [90, 100, 140]);

        return renderLyrics({
            image,
            title: this.name,
            subtitle: this.album || this.author,
            items,
            active,
            accent,
            botName: this.botName ?? undefined,
            scale: Number.isFinite(this.scale) ? Math.max(0.25, Math.min(2, this.scale)) : 1,
        });
    }
}
