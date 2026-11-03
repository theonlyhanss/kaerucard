"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_USER_AGENT = void 0;
exports.getJson = getJson;
exports.DEFAULT_USER_AGENT = "kaerucard (Discord lyrics card library)";
async function getJson(url, opts) {
    const f = opts.fetch ?? globalThis.fetch;
    if (!f)
        throw new Error("KaeruCard: fetch is not available (Node 18+ required)");
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 6000);
    try {
        const res = await f(url, {
            headers: { "User-Agent": opts.userAgent ?? exports.DEFAULT_USER_AGENT, Accept: "application/json" },
            signal: ctl.signal,
        });
        let body = null;
        try {
            body = await res.json();
        }
        catch { /* non-JSON body */ }
        return { status: res.status, body };
    }
    finally {
        clearTimeout(timer);
    }
}
