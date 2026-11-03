const test = require("node:test");
const assert = require("node:assert");
const { cleanTitle, cleanArtist, getFrameKey } = require("../dist");

test("cleanTitle strips video/lyrics noise but keeps feat.", () => {
    assert.strictEqual(cleanTitle("Blinding Lights (Official Video)"), "Blinding Lights");
    assert.strictEqual(cleanTitle("Song [Lyrics]"), "Song");
    assert.strictEqual(cleanTitle("Song - Official Music Video"), "Song");
    assert.strictEqual(cleanTitle("APT. (feat. Someone)"), "APT. (feat. Someone)");
});

test("cleanArtist handles Topic/VEVO/feat; firstOnly is opt-in", () => {
    assert.strictEqual(cleanArtist("Artist - Topic"), "Artist");
    assert.strictEqual(cleanArtist("ArtistVEVO"), "Artist");
    assert.strictEqual(cleanArtist("Artist feat. Other"), "Artist");
    assert.strictEqual(cleanArtist("Tyler, The Creator"), "Tyler, The Creator");
    assert.strictEqual(cleanArtist("A & B", true), "A");
});

test("getFrameKey changes only when the picture changes", () => {
    const L = [{ time: 5000, text: "one" }, { time: 10000, text: "two" }, { time: 30000, text: "three" }];
    assert.strictEqual(getFrameKey(L, { position: 10100 }), getFrameKey(L, { position: 11500 }));
    assert.notStrictEqual(getFrameKey(L, { position: 11500 }), getFrameKey(L, { position: 31000 }));
    const a = getFrameKey(L, { position: 15000 }), b = getFrameKey(L, { position: 27000 });
    assert.notStrictEqual(a, b); // dots fill up during the long gap
});
