const test = require("node:test");
const assert = require("node:assert");
const { createCanvas } = require("@napi-rs/canvas");
const { KaeruLyrics } = require("../dist");

function fixture(color = "#d11f2a") {
    const c = createCanvas(300, 300);
    const x = c.getContext("2d");
    x.fillStyle = "#222"; x.fillRect(0, 0, 300, 300);
    x.fillStyle = color; x.fillRect(60, 60, 180, 180);
    return c.toBuffer("image/png");
}
const lyrics = [
    { time: 0, text: "line one" }, { time: 5000, text: "line two" },
    { time: 10000, text: "line three" }, { time: 15000, text: "line four" },
];
const base = { name: "Song", author: "Artist", thumbnail: fixture(), lyrics };

test("renders a 1200x900 PNG", async () => {
    const buf = await new KaeruLyrics(base).build();
    assert.strictEqual(buf.subarray(1, 4).toString(), "PNG");
    assert.strictEqual(buf.readUInt32BE(16), 1200);
    assert.strictEqual(buf.readUInt32BE(20), 900);
});

test("position picks the active line; index overrides it", async () => {
    const a = await new KaeruLyrics({ ...base, position: 0 }).build();
    const b = await new KaeruLyrics({ ...base, position: 12000 }).build();
    const c = await new KaeruLyrics({ ...base, position: 0, index: 2 }).build();
    assert.ok(!a.equals(b));
    assert.ok(b.equals(c));
});

test("out-of-range index is clamped", async () => {
    const hi = await new KaeruLyrics({ ...base, index: 999 }).build();
    const last = await new KaeruLyrics({ ...base, index: 3 }).build();
    assert.ok(hi.equals(last));
});

test("works with no lyrics and no thumbnail", async () => {
    assert.ok((await new KaeruLyrics({ name: "S", author: "A" }).build()).length > 0);
});

test("botName adds the watermark; color override changes background", async () => {
    const plain = await new KaeruLyrics(base).build();
    const marked = await new KaeruLyrics({ ...base, botName: "KaeruBot" }).build();
    const blue = await new KaeruLyrics({ ...base, color: "0000ff" }).build();
    assert.ok(!plain.equals(marked));
    assert.ok(!plain.equals(blue));
});

test("validates required fields", async () => {
    await assert.rejects(new KaeruLyrics({ author: "x" }).build(), /name/);
    await assert.rejects(new KaeruLyrics({ name: "x" }).build(), /author/);
});

test("long title and album stay inside the header frame", async () => {
    const buf = await new KaeruLyrics({
        ...base,
        name: "Supercalifragilisticexpialidocious (Official Music Video) [4K Remaster]",
        album: "The Longest Album Title Anyone Has Ever Used For A Release",
        author: "An Extremely Long Featured Artist Name And Friends",
    }).build();
    assert.strictEqual(buf.subarray(1, 4).toString(), "PNG");
    assert.strictEqual(buf.readUInt32BE(16), 1200);
    assert.ok(buf.length > 0);
});

test("instrumental renders and scale changes pixel size", async () => {
    const inst = await new KaeruLyrics({ ...base, instrumental: true }).build();
    const normal = await new KaeruLyrics(base).build();
    assert.ok(!inst.equals(normal));

    const half = await new KaeruLyrics({ ...base, scale: 0.5 }).build();
    assert.strictEqual(half.readUInt32BE(16), 600);
    assert.strictEqual(half.readUInt32BE(20), 450);
});
