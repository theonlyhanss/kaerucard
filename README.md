# KaeruCard

Beautiful music card generator for Discord bots — featuring auto color detection, dynamic blur backgrounds, and a live lyrics card with Apple Music-style layout.

![KaeruCard Preview](example/output/card.png)

---

## Table of Contents

- [Requirements](#requirements)
- [Installation](#installation)
- [KaeruCard — Music Now Playing Card](#kaerucard--music-now-playing-card)
  - [Quick Start](#quick-start)
  - [Constructor Options](#constructor-options)
  - [Method Chaining](#method-chaining)
  - [All Methods](#all-methods)
- [KaeruLyrics — Live Lyrics Card](#kaerulyrics--live-lyrics-card)
  - [Quick Start](#quick-start-1)
  - [Constructor Options](#constructor-options-1)
  - [Method Chaining](#method-chaining-1)
  - [All Methods](#all-methods-1)
  - [Timed vs Plain Lyrics](#timed-vs-plain-lyrics)
  - [The • • • Indicator](#the----indicator)
  - [Performance: getFrameKey](#performance-getframekey)
  - [Scale (smaller PNG)](#scale-smaller-png)
- [Lyric Providers](#lyric-providers)
  - [getLyrics](#getlyrics)
  - [LRCLIB](#lrclib)
  - [Musixmatch](#musixmatch)
  - [Custom Cache](#custom-cache)
  - [Parse LRC Yourself](#parse-lrc-yourself)
- [Discord Integration](#discord-integration)
  - [KaeruCard in Discord](#kaerucard-in-discord)
  - [KaeruLyrics in Discord](#kaerulyrics-in-discord)
- [Use as Local Dependency in a Bot](#use-as-local-dependency-in-a-bot)
- [Development](#development)
- [License](#license)

---

## Requirements

- **Node.js** `>= 18`
- The package depends on [`@napi-rs/canvas`](https://github.com/Brooooooklyn/canvas) which ships pre-built native binaries for Windows, macOS, and Linux. No extra system libraries needed on most platforms.

---

## Installation

```bash
npm install kaerucard
```

---

## KaeruCard — Music Now Playing Card

Generates a **3264 × 765 PNG** card showing the currently playing song, with album art, progress bar, and timestamps.

![KaeruCard example](example/output/card.png)

### Quick Start

```javascript
const { KaeruCard } = require('kaerucard');
const fs = require('fs');

const buffer = await new KaeruCard({
    name: 'Blinding Lights',
    author: 'The Weeknd',
    thumbnail: 'https://example.com/cover.jpg', // URL, local path, or Buffer
    progress: 45,
    startTime: '1:23',
    endTime: '3:20',
}).build();

fs.writeFileSync('card.png', buffer);
```

### Constructor Options

| Option | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | — | **Required** at build time. Song title. |
| `author` | `string` | — | **Required** at build time. Artist name. |
| `thumbnail` | `string \| Buffer` | `null` | Album art — URL, local path, or raw Buffer. Falls back to a neutral background if missing or broken. |
| `progress` | `number` | `0` | Playback progress in percent (0–100). Values outside this range are clamped. |
| `startTime` | `string` | `"0:00"` | Elapsed time label, format `"m:ss"`. |
| `endTime` | `string` | `"0:00"` | Total duration label, format `"m:ss"`. |
| `color` | `string` | `"auto"` | Hex color (with or without `#`) for the accent. `"auto"` extracts the dominant color from the thumbnail. |
| `brightness` | `number` | `0` | Added to each RGB channel of the final color (–255 to 255). |
| `theme` | `"dynamic"` | `"dynamic"` | Currently only `"dynamic"` is supported. |

### Method Chaining

Every setter returns `this`, so you can chain them:

```javascript
const buffer = await new KaeruCard()
    .setName('Watermelon Sugar')
    .setAuthor('Harry Styles')
    .setThumbnail('https://example.com/art.jpg')
    .setProgress(60)
    .setStartTime('1:45')
    .setEndTime('2:54')
    .build();
```

### All Methods

| Method | Description |
|---|---|
| `setName(name)` | Song title |
| `setAuthor(author)` | Artist name |
| `setThumbnail(thumbnail)` | URL, local path, or Buffer |
| `setProgress(progress)` | 0–100 percent |
| `setStartTime(time)` | Elapsed time `"m:ss"` |
| `setEndTime(time)` | Total duration `"m:ss"` |
| `setColor(color)` | Hex color override |
| `setBrightness(brightness)` | RGB offset –255 to 255 |
| `setTheme(theme)` | Theme (only `"dynamic"`) |
| `build()` | Renders and returns `Promise<Buffer>` |

> `build()` does not mutate the instance — you can call it multiple times and get the same result.

---

## KaeruLyrics — Live Lyrics Card

Generates a **1200 × 900 PNG** (4:3) card in Apple Music style: header with cover art, title, and album; the active lyric line in full white; **2 upcoming lines** visible below (alpha-faded and softly blurred); previous lines above the active line; and a gradient background built from the most vivid color of the thumbnail.

![KaeruLyrics example](example/output/lyrics.png)

> **Why 4:3?** Discord caps large embed images at roughly 400 × 300 on desktop, so 4:3 fills that box exactly. Mobile just scales it down to the embed width. The cover thumbnail is ~14% of the card width so it stays recognizable at Discord's display size.

### Quick Start

```javascript
const { KaeruLyrics } = require('kaerucard');
const fs = require('fs');

const lyrics = [
    { time: 0,     text: "I said, ooh, I'm blinded by the lights" },
    { time: 5000,  text: "No, I can't sleep until I feel your touch" },
    { time: 10000, text: "I said, ooh, I'm drowning in the night" },
    { time: 15000, text: "Oh, when I'm like this, you're the one I trust" },
];

const buffer = await new KaeruLyrics({
    name: 'Blinding Lights',
    author: 'The Weeknd',
    album: 'After Hours',
    thumbnail: 'https://example.com/cover.jpg',
    lyrics,
    position: 5000, // ms — picks the active timed line
    botName: 'KaeruBot',
}).build();

fs.writeFileSync('lyrics.png', buffer);
```

### Constructor Options

| Option | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | — | **Required** at build time. Song title. |
| `author` | `string` | — | **Required** at build time. Artist name. Shown under the title when `album` is not set. |
| `album` | `string` | `null` | Album name, shown under the title instead of `author`. |
| `thumbnail` | `string \| Buffer` | `null` | Cover art — URL, local path, or raw Buffer. |
| `lyrics` | `LyricLine[]` | `[]` | Array of plain strings or timed objects `{ time: number (ms), text: string }`. |
| `position` | `number` | `null` | Current playback position in ms. Selects the active timed line. |
| `index` | `number` | `null` | Zero-based index of the active line. Overrides `position`. |
| `color` | `string` | `"auto"` | Hex color for the background accent. `"auto"` picks the most vivid color from the thumbnail. |
| `botName` | `string` | `null` | Adds `"Generated by <botName>"` watermark at the bottom. Omit to hide it. |
| `instrumental` | `boolean` | `false` | Shows the `• • •` indicator instead of lyrics (no vocals track). |
| `scale` | `number` | `1` | Output pixel ratio (0.25–2). `0.5` → 600 × 450, `2` → 2400 × 1800. Lower = smaller PNG, faster Discord upload. |

### Method Chaining

```javascript
const buffer = await new KaeruLyrics()
    .setName('Blinding Lights')
    .setAuthor('The Weeknd')
    .setAlbum('After Hours')
    .setThumbnail('https://example.com/cover.jpg')
    .setLyrics(lyrics)
    .setPosition(5000)
    .setBotName('KaeruBot')
    .build();
```

### All Methods

| Method | Description |
|---|---|
| `setName(name)` | Song title |
| `setAuthor(author)` | Artist name |
| `setAlbum(album)` | Album name (replaces author under title) |
| `setThumbnail(thumbnail)` | URL, local path, or Buffer |
| `setLyrics(lyrics)` | Array of plain strings or `{ time, text }` |
| `setPosition(positionMs)` | Current playback position in ms |
| `setIndex(index)` | Force active line by zero-based index (overrides position) |
| `setColor(color)` | Hex accent color override |
| `setBotName(botName)` | Watermark text |
| `setInstrumental(instrumental)` | Show `• • •` indicator |
| `setScale(scale)` | Output pixel ratio (0.25–2) |
| `build()` | Renders and returns `Promise<Buffer>` |

> `build()` is stateless — the instance is not mutated and can be reused.

### Timed vs Plain Lyrics

**Timed lyrics** (`{ time: number, text: string }`) let KaeruLyrics automatically pick the active line based on `position`:

```javascript
// Active line is whichever entry has the greatest time <= position.
const lyrics = [
    { time: 0,     text: 'Line one' },
    { time: 5000,  text: 'Line two' },
    { time: 10000, text: 'Line three' },
];

new KaeruLyrics({ ..., lyrics, position: 7500 }).build();
// → "Line two" is active (5000 <= 7500 < 10000)
```

**Plain string lyrics** ignore `position` and always start at line 0. Use `index` to move the active line:

```javascript
const lyrics = ['Line one', 'Line two', 'Line three'];
new KaeruLyrics({ ..., lyrics, index: 1 }).build(); // → "Line two" is active
```

**Active line display:**

| Relative position | Alpha | Blur |
|---|---|---|
| Active (d = 0) | 1.0 | none |
| ±1 line | 0.75 | 1.5 px |
| ±2 lines | 0.50 | 3.0 px |
| ±3+ lines | fades further | increases |

The card always shows **2 upcoming lines** clearly below the active line.

### The • • • Indicator

The animated `• • •` dots appear automatically for:

- **Instrumental tracks** — set `instrumental: true`
- **No lyrics provided** — empty `lyrics` array
- **Intro before the first line** — when the gap before the first timed line is ≥ 3 seconds
- **Empty timed line** — `{ time: ..., text: '' }` (common in LRC files for instrumental breaks)
- **Long gap between lines** — gap ≥ 6 seconds between two sung lines inserts an interlude indicator

When `position` is inside a gap, the dots fill left to right proportionally.

### Performance: getFrameKey

For live Discord bots, you don't need to re-render every second. Use `getFrameKey` to detect when the card would actually look different:

```javascript
const { getFrameKey } = require('kaerucard');

let lastKey = '';
setInterval(async () => {
    const key = getFrameKey(lyrics, { position: player.position });
    if (key === lastKey) return; // card unchanged, skip
    lastKey = key;

    const buffer = await new KaeruLyrics({ ..., position: player.position }).build();
    // edit the Discord message
}, 1000);
```

`getFrameKey` changes only when the active line changes or the `• • •` progress moves to a new dot — typically a few times per minute.

### Scale (smaller PNG)

Lower `scale` = smaller file size = faster Discord upload:

```javascript
// Half-size: 600x450 px — good for mobile bots
new KaeruLyrics({ ..., scale: 0.5 }).build();

// Default: 1200x900 px
new KaeruLyrics({ ..., scale: 1 }).build();
```

---

## Lyric Providers

KaeruCard ships built-in providers to fetch synced (timestamped) lyrics automatically.

### getLyrics

```javascript
const { getLyrics } = require('kaerucard');

const result = await getLyrics(
    {
        track: 'Blinding Lights',
        artist: 'The Weeknd',
        album: 'After Hours',    // optional, improves matching
        duration: 200,           // track length in seconds, improves sync matching
    },
    {
        musixmatchDesktop: true, // keyless unofficial provider (see notes below)
        // musixmatchKey: 'YOUR_KEY', // official Musixmatch API key
    }
);

if (result) {
    const buffer = await new KaeruLyrics({
        name: 'Blinding Lights',
        author: 'The Weeknd',
        thumbnail: 'https://example.com/cover.jpg',
        lyrics: result.lyrics,
        instrumental: result.instrumental,
        position: player.position + 350, // +350ms compensates Discord edit latency
    }).build();
}
```

`getLyrics` returns `LyricsResult | null`:

```typescript
{
    lyrics: LyricLine[];    // array of { time, text } or plain strings
    synced: boolean;        // true when timestamps are present
    instrumental: boolean;
    source: 'lrclib' | 'musixmatch';
}
```

`getLyrics` also **cleans YouTube noise** from track/artist names before searching (`cleanTitle` / `cleanArtist`). Disable with `{ clean: false }`.

### LRCLIB

Free, no API key required. Tried first by default.

```javascript
const { fetchLrclib } = require('kaerucard');

const result = await fetchLrclib({ track: 'Blinding Lights', artist: 'The Weeknd', duration: 200 });
```

- Tries `/api/get` (exact match) first, then `/api/search` (fuzzy)
- Prefers synced lyrics; falls back to plain if synced is unavailable
- Rejects results whose title doesn't match the query
- Prefers the result whose duration is closest to the provided `duration`

### Musixmatch

Two modes available:

**Official API** (requires an API key):

```javascript
const { fetchMusixmatch } = require('kaerucard');

const result = await fetchMusixmatch(
    { track: 'Blinding Lights', artist: 'The Weeknd' },
    { musixmatchKey: 'YOUR_API_KEY' }
);
```

Tries `matcher.subtitle.get` (synced), falls back to `matcher.lyrics.get` (plain). Synced subtitles may require a commercial plan.

**Desktop/keyless** (unofficial, no API key):

```javascript
const { fetchMusixmatchDesktop } = require('kaerucard');

const result = await fetchMusixmatchDesktop({ track: 'Blinding Lights', artist: 'The Weeknd' });
```

> ⚠️ This uses the Musixmatch desktop app's token endpoint. It is **not** a documented API and can break or be rate-limited at any time. Empty subtitle entries are preserved and shown as `• • •`. May conflict with Musixmatch's Terms of Service.

### Custom Cache

By default `getLyrics` caches results in memory (6h for hits, 10 min for misses). Pass a `cache` adapter to use Redis or any other store:

```javascript
const result = await getLyrics(query, {
    cache: {
        get: async (key) => {
            const val = await redis.get(key);
            return val === null ? undefined : JSON.parse(val);
        },
        set: async (key, value, ttlMs) => {
            await redis.set(key, JSON.stringify(value), 'PX', ttlMs);
        },
    },
});
```

### Parse LRC Yourself

If you already have an LRC string, parse it directly:

```javascript
const { parseLrc } = require('kaerucard');

const lines = parseLrc('[00:10.00]First line\n[00:15.50]Second line');
// → [{ time: 10000, text: 'First line' }, { time: 15500, text: 'Second line' }]
```

> Only display lyrics you are licensed to show.

---

## Discord Integration

### KaeruCard in Discord

```javascript
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const { KaeruCard } = require('kaerucard');

const buffer = await new KaeruCard({
    name: 'Blinding Lights',
    author: 'The Weeknd',
    thumbnail: track.thumbnailUrl,
    progress: (player.position / track.duration) * 100,
    startTime: formatTime(player.position),
    endTime: formatTime(track.duration),
}).build();

const file = new AttachmentBuilder(buffer, { name: `card-${Date.now()}.png` });
const embed = new EmbedBuilder()
    .setColor(0x2b2d31)
    .setImage(`attachment://${file.name}`);

await interaction.reply({ embeds: [embed], files: [file] });
```

### KaeruLyrics in Discord

```javascript
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const { KaeruLyrics, getLyrics, getFrameKey } = require('kaerucard');

// Fetch lyrics once when the track starts
const lyricsResult = await getLyrics(
    { track: track.title, artist: track.author, duration: track.duration / 1000 },
    { musixmatchDesktop: true }
);

// Update the card on every position tick
let lastKey = '';
const interval = setInterval(async () => {
    const key = getFrameKey(lyricsResult?.lyrics ?? [], { position: player.position });
    if (key === lastKey) return;
    lastKey = key;

    const buffer = await new KaeruLyrics({
        name: track.title,
        author: track.author,
        thumbnail: track.thumbnailUrl,
        lyrics: lyricsResult?.lyrics ?? [],
        instrumental: lyricsResult?.instrumental ?? false,
        position: player.position + 350, // compensate Discord edit latency
        botName: 'YourBot',
    }).build();

    const file = new AttachmentBuilder(buffer, { name: `lyrics-${Date.now()}.png` });
    const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setImage(`attachment://${file.name}`);

    await message.edit({ embeds: [embed], files: [file], attachments: [] });
}, 1000);

// Stop when the track ends
player.on('finish', () => clearInterval(interval));
```

A complete discord.js v14 example with `/nowplaying` and `/lyrics` commands is in [`example/bot-basic.js`](example/bot-basic.js).

---

## Use as Local Dependency in a Bot

If you're working on KaeruCard locally alongside your bot:

```bash
# 1. Build the library
cd kaerucard
npm install
npm run build

# 2. Link it into your bot (choose one)

# Option A — local folder reference (no packing needed)
cd ../your-bot && npm install ../kaerucard

# Option B — pack as a .tgz first
cd kaerucard && npm pack
cd ../your-bot && npm install ../kaerucard/kaerucard-1.3.0.tgz

# Option C — install directly from GitHub (runs "prepare" automatically)
npm install github:YOUR_USERNAME/kaerucard
```

---

## Development

```bash
# Install dependencies
npm install

# Build TypeScript → dist/
npm run build

# Run all tests (offline, no network needed)
npm test

# Run the card example
npm run example
```

All 35 tests run offline — no API keys or network access required.

---

## License

MIT — see [LICENSE](LICENSE)

## Author

hanmetaforce

---

*Made with ❤️ for Discord bots*
