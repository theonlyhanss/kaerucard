const fs = require("fs");
const path = require("path");
const { KaeruLyrics } = require("../dist");

// Use lyrics you are licensed to display (e.g. from your lyrics provider).
const lyrics = [
    { time: 0, text: "First line" },
    { time: 6000, text: "Second line" },
    { time: 12000, text: "Third line" },
];

(async () => {
    const buf = await new KaeruLyrics({
        name: "Song Title",
        author: "Artist",
        album: "Album Name",
        thumbnail: process.argv[2] || "https://example.com/cover.jpg",
        lyrics,
        position: 7000,        // ms -> picks "Second line"
        botName: "KaeruBot",
    }).build();

    const outDir = path.join(__dirname, "output");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "lyrics.png"), buf);
    console.log("Saved", path.join(outDir, "lyrics.png"));
})().catch((e) => { console.error(e); process.exit(1); });
