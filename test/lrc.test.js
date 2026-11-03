const test = require("node:test");
const assert = require("node:assert");
const { parseLrc } = require("../dist");

test("parses timestamps, fractions, multiple tags per line and sorts", () => {
    const r = parseLrc("[ar:Someone]\n[00:12.5]b\n[01:02.34][00:01]a\n[00:20:07]c");
    assert.deepStrictEqual(r, [
        { time: 1000, text: "a" },
        { time: 12500, text: "b" },
        { time: 20070, text: "c" },
        { time: 62340, text: "a" },
    ]);
});

test("keeps empty timed lines (instrumental markers) and strips word tags", () => {
    const r = parseLrc("[00:05.00]\n[00:09.00]<00:09.10>hello <00:09.50>world");
    assert.deepStrictEqual(r, [{ time: 5000, text: "" }, { time: 9000, text: "hello world" }]);
});

test("applies [offset:] (positive = earlier)", () => {
    assert.strictEqual(parseLrc("[offset:500]\n[00:10.00]x")[0].time, 9500);
});
