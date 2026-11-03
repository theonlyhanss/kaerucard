const { getLyrics, KaeruLyrics } = require("../dist");

// Set MUSIXMATCH_KEY to also use Musixmatch; LRCLIB works without a key.
(async () => {
    const found = await getLyrics(
        { track: "Song Title", artist: "Artist", album: "Album Name", duration: 200 },
        { musixmatchKey: process.env.MUSIXMATCH_KEY },
    );
    console.log(found ? `${found.source}: ${found.lyrics.length} lines, synced=${found.synced}, instrumental=${found.instrumental}` : "no lyrics found");

    const png = await new KaeruLyrics({
        name: "Song Title", author: "Artist", album: "Album Name",
        lyrics: found?.lyrics ?? [], instrumental: found?.instrumental ?? false,
        position: 15000, botName: "KaeruBot",
    }).build();
    require("fs").writeFileSync("lyrics-from-provider.png", png);
})().catch((e) => { console.error(e); process.exit(1); });
