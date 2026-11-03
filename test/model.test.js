const test = require("node:test");
const assert = require("node:assert");
const { buildDisplay } = require("../dist/lyricsModel");

const L = [
    { time: 8000, text: "first line here" },
    { time: 13000, text: "second" },
    { time: 14000, text: "" },
    { time: 22000, text: "after the break" },
    { time: 26000, text: "short" },
    { time: 50000, text: "far away line" },
];
const kinds = (d) => d.items.map((i) => i.kind);

test("instrumental or empty lyrics -> only dots", () => {
    assert.deepStrictEqual(buildDisplay(L, { instrumental: true }).items, [{ kind: "dots" }]);
    assert.deepStrictEqual(buildDisplay([], {}).items, [{ kind: "dots" }]);
});

test("intro dots before the first line with progress", () => {
    const d = buildDisplay(L, { position: 4000 });
    assert.strictEqual(d.active, 0);
    assert.strictEqual(d.items[0].kind, "dots");
    assert.strictEqual(d.items[0].progress, 0.5);
});

test("short intro goes straight to the first line", () => {
    const d = buildDisplay([{ time: 1000, text: "x" }, { time: 4000, text: "y" }], { position: 200 });
    assert.strictEqual(d.items[d.active].text, "x");
});

test("explicit empty line is an active dots item with progress", () => {
    const d = buildDisplay(L, { position: 18000 });
    assert.strictEqual(d.items[d.active].kind, "dots");
    assert.strictEqual(d.items[d.active].progress, 0.5);
});

test("long gap after a sung line inserts interlude dots", () => {
    const d = buildDisplay(L, { position: 38000 });
    assert.strictEqual(d.items[d.active].kind, "dots");
    assert.strictEqual(d.items[d.active - 1].text, "short");
    assert.strictEqual(d.items[d.active + 1].text, "far away line");
    const during = buildDisplay(L, { position: 27000 });
    assert.strictEqual(during.items[during.active].text, "short");
});

test("index targets an entry directly and clamps", () => {
    assert.strictEqual(buildDisplay(L, { index: 3 }).items[buildDisplay(L, { index: 3 }).active].text, "after the break");
    const last = buildDisplay(L, { index: 999 });
    assert.strictEqual(last.items[last.active].text, "far away line");
});

test("plain string lyrics ignore position", () => {
    const d = buildDisplay(["a", "b", "c"], { position: 99999 });
    assert.strictEqual(d.active, 0);
    assert.deepStrictEqual(kinds(d), ["line", "line", "line"]);
});

test("music-note-only lines (♪ ♫) become dots, not text", () => {
    const L = [
        { time: 0,     text: "first line" },
        { time: 5000,  text: "♪" },
        { time: 9000,  text: "♪♪♪" },
        { time: 13000, text: "second line" },
    ];
    const d = buildDisplay(L, { position: 6000 });
    // position 6000 -> active is the ♪ at 5000, which should be a dots item
    assert.strictEqual(d.items[d.active].kind, "dots");
    // ♪ and ♪♪♪ collapse into one dots item; next item is the second line
    assert.strictEqual(d.items[d.active + 1].kind, "line");
    assert.strictEqual(d.items[d.active + 1].text, "second line");

    // Mixed text with ♪ stays as text (not stripped)
    const mixed = buildDisplay([{ time: 0, text: "la la ♪" }], {});
    assert.strictEqual(mixed.items[0].kind, "line");
    assert.strictEqual(mixed.items[0].text, "la la ♪");
});
