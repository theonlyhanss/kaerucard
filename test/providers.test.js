const test = require("node:test");
const assert = require("node:assert");
const { fetchLrclib, fetchMusixmatch, getLyrics } = require("../dist");

const res = (status, body) => ({ ok: status < 400, status, json: async () => body });
const q = { track: "Song", artist: "Artist", album: "Album", duration: 200 };

test("lrclib: exact match with synced lyrics", async () => {
    const calls = [];
    const fetch = async (url) => { calls.push(url); return res(200, { syncedLyrics: "[00:01.00]hi\n[00:05.00]there", plainLyrics: "hi\nthere" }); };
    const r = await fetchLrclib(q, { fetch });
    assert.strictEqual(r.synced, true);
    assert.deepStrictEqual(r.lyrics.map((l) => l.text), ["hi", "there"]);
    assert.match(calls[0], /lrclib\.net\/api\/get\?.*track_name=Song.*duration=200/);
});

test("lrclib: instrumental flag", async () => {
    const r = await fetchLrclib(q, { fetch: async () => res(200, { instrumental: true, syncedLyrics: null, plainLyrics: null }) });
    assert.strictEqual(r.instrumental, true);
    assert.deepStrictEqual(r.lyrics, []);
});

test("lrclib: 404 falls back to search, prefers synced and closest duration", async () => {
    const fetch = async (url) => {
        if (url.includes("/api/get")) return res(404, { message: "nope" });
        return res(200, [
            { trackName: "Song", artistName: "Artist", duration: 260, syncedLyrics: "[00:01.00]wrong length", plainLyrics: "x" },
            { trackName: "Song", artistName: "Artist", duration: 203, syncedLyrics: null, plainLyrics: "plain only" },
            { trackName: "Other Thing", artistName: "Artist", duration: 200, syncedLyrics: "[00:03.00]wrong song", plainLyrics: "z" },
            { trackName: "Song (Remastered)", artistName: "Artist", duration: 201, syncedLyrics: "[00:02.00]right one", plainLyrics: "right one" },
        ]);
    };
    const r = await fetchLrclib(q, { fetch });
    assert.strictEqual(r.lyrics[0].text, "right one");
});

test("lrclib: miss everywhere returns null; server error throws", async () => {
    assert.strictEqual(await fetchLrclib(q, { fetch: async (u) => (u.includes("/get") ? res(404, {}) : res(200, [])) }), null);
    await assert.rejects(fetchLrclib(q, { fetch: async () => res(500, {}) }), /500/);
});

test("musixmatch: synced subtitle, then plain fallback with notice stripped", async () => {
    const ok = (body) => res(200, { message: { header: { status_code: 200 }, body } });
    const synced = await fetchMusixmatch(q, { apiKey: "k", fetch: async () => ok({ subtitle: { subtitle_body: "[00:03.00]la la" } }) });
    assert.strictEqual(synced.synced, true);

    const fetch = async (url) =>
        url.includes("subtitle")
            ? res(200, { message: { header: { status_code: 404 }, body: [] } })
            : ok({ lyrics: { lyrics_body: "line one\nline two\n\n******* This Lyrics is NOT for Commercial use *******\n(1409617000000)" } });
    const plain = await fetchMusixmatch(q, { apiKey: "k", fetch });
    assert.strictEqual(plain.synced, false);
    assert.deepStrictEqual(plain.lyrics, ["line one", "line two"]);
    await assert.rejects(fetchMusixmatch(q, { apiKey: "" }), /apiKey/);
});

test("getLyrics: skips plain-only result for a synced one, caches, survives provider errors", async () => {
    let n = 0;
    const fetch = async (url) => {
        n++;
        if (url.includes("lrclib")) return res(200, { plainLyrics: "plain a\nplain b" });
        return res(200, { message: { header: { status_code: 200 }, body: { subtitle: { subtitle_body: "[00:01.00]synced" } } } });
    };
    const opts = { fetch, musixmatchKey: "k" };
    const a = await getLyrics({ track: "T1", artist: "A1" }, opts);
    assert.strictEqual(a.source, "musixmatch");
    const before = n;
    await getLyrics({ track: "T1", artist: "A1" }, opts);
    assert.strictEqual(n, before); // served from cache

    const b = await getLyrics({ track: "T2", artist: "A2" }, { fetch: async (u) => { if (u.includes("lrclib")) throw new Error("down"); return res(404, {}); }, cacheTtlMs: 0 });
    assert.strictEqual(b, null);
});

test("getLyrics: cleans YouTube noise before searching and supports a custom cache", async () => {
    const urls = [];
    const store = new Map();
    const cache = { get: async (k) => store.get(k), set: async (k, v) => { store.set(k, v); } };
    const fetch = async (url) => { urls.push(url); return res(200, { syncedLyrics: "[00:01.00]ok" }); };
    const a = await getLyrics({ track: "Neon Rain (Official Video)", artist: "Someone - Topic" }, { fetch, cache });
    assert.strictEqual(a.synced, true);
    assert.ok(urls[0].includes("track_name=Neon+Rain&"), urls[0]);
    assert.ok(urls[0].includes("artist_name=Someone"), urls[0]);
    assert.ok(!urls[0].includes("Topic"));
    await getLyrics({ track: "Neon Rain (Official Video)", artist: "Someone - Topic" }, { fetch, cache });
    assert.strictEqual(urls.length, 1);
    assert.strictEqual(store.size, 1);
});

test("musixmatch desktop: token flow, mxm subtitles keep empty breaks, instrumental flag", async () => {
    const { fetchMusixmatchDesktop } = require("../dist");
    const ok = (body) => res(200, { message: { header: { status_code: 200 }, body } });
    const seen = [];
    const fetch = async (url) => {
        seen.push(url.split("?")[0].split("/").pop());
        if (url.includes("token.get")) return ok({ user_token: "tok123" });
        if (url.includes("track.search")) return ok({ track_list: [{ track: { track_id: 42, track_name: "Song", artist_name: "Artist", instrumental: 0 } }] });
        if (url.includes("track.subtitle.get")) {
            assert.ok(url.includes("usertoken=tok123") && url.includes("subtitle_format=mxm"));
            return ok({ subtitle: { subtitle_body: JSON.stringify([{ text: "", time: { total: 1.5 } }, { text: "hello", time: { total: 8.25 } }]) } });
        }
        return ok({ lyrics: { lyrics_body: "plain" } });
    };
    const r = await fetchMusixmatchDesktop(q, { fetch });
    assert.strictEqual(r.synced, true);
    assert.deepStrictEqual(r.lyrics, [{ time: 1500, text: "" }, { time: 8250, text: "hello" }]);
    assert.ok(seen.includes("token.get"));

    const inst = await fetchMusixmatchDesktop({ track: "Instr", artist: "Artist" }, {
        fetch: async (url) => url.includes("track.search")
            ? ok({ track_list: [{ track: { track_id: 7, track_name: "Instr", artist_name: "Artist", instrumental: 1 } }] })
            : ok({ user_token: "tok123" }),
    });
    assert.strictEqual(inst.instrumental, true);
});
