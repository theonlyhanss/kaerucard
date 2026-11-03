const test = require("node:test");
const assert = require("node:assert");
const { createCanvas } = require("@napi-rs/canvas");
const { KaeruCard } = require("../dist");

// Offline fixture: no network needed.
function fixture() {
    const c = createCanvas(400, 400);
    const x = c.getContext("2d");
    x.fillStyle = "#3a86ff";
    x.fillRect(0, 0, 400, 400);
    return c.toBuffer("image/png");
}

const base = { name: "Song", author: "Artist", thumbnail: fixture(), progress: 40, startTime: "1:00", endTime: "2:30" };

test("renders a 3264x765 PNG", async () => {
    const buf = await new KaeruCard(base).build();
    assert.strictEqual(buf.subarray(1, 4).toString(), "PNG");
    assert.strictEqual(buf.readUInt32BE(16), 3264);
    assert.strictEqual(buf.readUInt32BE(20), 765);
});

test("works without a thumbnail or with a broken one", async () => {
    assert.ok((await new KaeruCard({ ...base, thumbnail: undefined }).build()).length > 0);
    assert.ok((await new KaeruCard({ ...base, thumbnail: "/nope/missing.png" }).build()).length > 0);
});

test("build() is repeatable and does not mutate the instance", async () => {
    const card = new KaeruCard({ ...base, name: "A very very long song title" });
    const [a, b] = [await card.build(), await card.build()];
    assert.ok(a.equals(b));
});

test("explicit color and brightness change the output", async () => {
    const auto = await new KaeruCard(base).build();
    const red = await new KaeruCard({ ...base, color: "ff0000" }).build();
    const bright = await new KaeruCard({ ...base, color: "ff0000", brightness: 40 }).build();
    assert.ok(!auto.equals(red));
    assert.ok(!red.equals(bright));
});

test("out-of-range progress is clamped", async () => {
    const hi = await new KaeruCard({ ...base, progress: 999 }).build();
    const full = await new KaeruCard({ ...base, progress: 100 }).build();
    assert.ok(hi.equals(full));
});

test("validates required fields and theme", async () => {
    await assert.rejects(new KaeruCard({ author: "x" }).build(), /name/);
    await assert.rejects(new KaeruCard({ name: "x" }).build(), /author/);
    await assert.rejects(new KaeruCard({ ...base, theme: "nope" }).build(), /theme/);
});
