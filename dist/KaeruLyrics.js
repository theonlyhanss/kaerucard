"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KaeruLyrics = void 0;
const color_1 = require("./color");
const fonts_1 = require("./fonts");
const image_1 = require("./image");
const lyricsModel_1 = require("./lyricsModel");
const renderLyrics_1 = require("./renderLyrics");
class KaeruLyrics {
    name;
    author;
    album;
    thumbnail;
    lyrics;
    position;
    index;
    color;
    botName;
    instrumental;
    scale;
    constructor(options = {}) {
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
    setName(name) { this.name = name; return this; }
    setAuthor(author) { this.author = author; return this; }
    setAlbum(album) { this.album = album; return this; }
    setThumbnail(thumbnail) { this.thumbnail = thumbnail; return this; }
    setLyrics(lyrics) { this.lyrics = lyrics; return this; }
    setPosition(positionMs) { this.position = positionMs; return this; }
    setIndex(index) { this.index = index; return this; }
    setColor(color) { this.color = color; return this; }
    setBotName(botName) { this.botName = botName; return this; }
    setInstrumental(instrumental) { this.instrumental = instrumental; return this; }
    setScale(scale) { this.scale = scale; return this; }
    /** Renders the lyrics card (1200x900 PNG at scale 1). Does not mutate the instance. */
    async build() {
        if (!this.name)
            throw new Error("Missing name parameter");
        if (!this.author)
            throw new Error("Missing author parameter");
        (0, fonts_1.ensureFonts)();
        const image = await (0, image_1.loadThumbnail)(this.thumbnail);
        const { items, active } = (0, lyricsModel_1.buildDisplay)(this.lyrics, {
            position: this.position,
            index: this.index,
            instrumental: this.instrumental,
        });
        const manual = this.color && this.color !== "auto" ? (0, color_1.parseHex)(this.color) : null;
        const accent = manual ?? (image ? (0, color_1.getVibrantColor)(image) : [90, 100, 140]);
        return (0, renderLyrics_1.renderLyrics)({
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
exports.KaeruLyrics = KaeruLyrics;
