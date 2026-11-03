import { FALLBACK_COLOR } from "./constants";
import { adjustBrightness, getDominantColor, parseHex, rgbToHex } from "./color";
import { truncate } from "./draw";
import { ensureFonts } from "./fonts";
import { loadThumbnail } from "./image";
import { renderCard } from "./render";
import type { KaeruCardOptions, RGB, Theme } from "./types";

export class KaeruCard {
    private name: string | null;
    private author: string | null;
    private color: string;
    private theme: Theme;
    private brightness: number;
    private thumbnail: string | Buffer | null;
    private progress: number;
    private startTime: string;
    private endTime: string;

    constructor(options: KaeruCardOptions = {}) {
        this.name = options.name ?? null;
        this.author = options.author ?? null;
        this.color = options.color ?? "auto";
        this.theme = options.theme ?? "dynamic";
        this.brightness = options.brightness ?? 0;
        this.thumbnail = options.thumbnail ?? null;
        this.progress = options.progress ?? 0;
        this.startTime = options.startTime ?? "0:00";
        this.endTime = options.endTime ?? "0:00";
    }

    setName(name: string): this { this.name = name; return this; }
    setAuthor(author: string): this { this.author = author; return this; }
    setColor(color: string): this { this.color = color; return this; }
    setTheme(theme: Theme): this { this.theme = theme || "dynamic"; return this; }
    setBrightness(brightness: number): this { this.brightness = brightness; return this; }
    setThumbnail(thumbnail: string | Buffer): this { this.thumbnail = thumbnail; return this; }
    setProgress(progress: number): this { this.progress = progress; return this; }
    setStartTime(startTime: string): this { this.startTime = startTime; return this; }
    setEndTime(endTime: string): this { this.endTime = endTime; return this; }

    /** Renders the card. Does not mutate the instance, so it can be called repeatedly. */
    async build(): Promise<Buffer> {
        if (!this.name) throw new Error("Missing name parameter");
        if (!this.author) throw new Error("Missing author parameter");
        if (this.theme !== "dynamic") throw new Error('Invalid theme parameter, must be "dynamic"');

        ensureFonts();
        const image = await loadThumbnail(this.thumbnail);

        const manual = this.color && this.color !== "auto" ? parseHex(this.color) : null;
        const base: RGB =
            manual ?? (image ? getDominantColor(image) : (parseHex(FALLBACK_COLOR) as RGB));
        const color = rgbToHex(adjustBrightness(base, this.brightness));

        const pct = Number.isFinite(this.progress) ? this.progress : 0;

        return renderCard({
            image,
            title: truncate(this.name),
            author: truncate(this.author),
            startTime: this.startTime,
            endTime: this.endTime,
            progress: Math.max(0, Math.min(100, pct)) / 100,
            color,
        });
    }
}
