"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KaeruCard = void 0;
const constants_1 = require("./constants");
const color_1 = require("./color");
const draw_1 = require("./draw");
const fonts_1 = require("./fonts");
const image_1 = require("./image");
const render_1 = require("./render");
class KaeruCard {
    name;
    author;
    color;
    theme;
    brightness;
    thumbnail;
    progress;
    startTime;
    endTime;
    constructor(options = {}) {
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
    setName(name) { this.name = name; return this; }
    setAuthor(author) { this.author = author; return this; }
    setColor(color) { this.color = color; return this; }
    setTheme(theme) { this.theme = theme || "dynamic"; return this; }
    setBrightness(brightness) { this.brightness = brightness; return this; }
    setThumbnail(thumbnail) { this.thumbnail = thumbnail; return this; }
    setProgress(progress) { this.progress = progress; return this; }
    setStartTime(startTime) { this.startTime = startTime; return this; }
    setEndTime(endTime) { this.endTime = endTime; return this; }
    /** Renders the card. Does not mutate the instance, so it can be called repeatedly. */
    async build() {
        if (!this.name)
            throw new Error("Missing name parameter");
        if (!this.author)
            throw new Error("Missing author parameter");
        if (this.theme !== "dynamic")
            throw new Error('Invalid theme parameter, must be "dynamic"');
        (0, fonts_1.ensureFonts)();
        const image = await (0, image_1.loadThumbnail)(this.thumbnail);
        const manual = this.color && this.color !== "auto" ? (0, color_1.parseHex)(this.color) : null;
        const base = manual ?? (image ? (0, color_1.getDominantColor)(image) : (0, color_1.parseHex)(constants_1.FALLBACK_COLOR));
        const color = (0, color_1.rgbToHex)((0, color_1.adjustBrightness)(base, this.brightness));
        const pct = Number.isFinite(this.progress) ? this.progress : 0;
        return (0, render_1.renderCard)({
            image,
            title: (0, draw_1.truncate)(this.name),
            author: (0, draw_1.truncate)(this.author),
            startTime: this.startTime,
            endTime: this.endTime,
            progress: Math.max(0, Math.min(100, pct)) / 100,
            color,
        });
    }
}
exports.KaeruCard = KaeruCard;
