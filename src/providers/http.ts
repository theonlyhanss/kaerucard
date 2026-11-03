export type FetchLike = (
    url: string,
    init?: { headers?: Record<string, string>; signal?: unknown },
) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

export interface ProviderOptions {
    /** Custom fetch (defaults to global fetch, Node 18+). Handy for tests and proxies. */
    fetch?: FetchLike;
    timeoutMs?: number;
    userAgent?: string;
}

export const DEFAULT_USER_AGENT = "kaerucard (Discord lyrics card library)";

export async function getJson(url: string, opts: ProviderOptions): Promise<{ status: number; body: any }> {
    const f: FetchLike | undefined = opts.fetch ?? (globalThis as any).fetch;
    if (!f) throw new Error("KaeruCard: fetch is not available (Node 18+ required)");
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 6000);
    try {
        const res = await f(url, {
            headers: { "User-Agent": opts.userAgent ?? DEFAULT_USER_AGENT, Accept: "application/json" },
            signal: ctl.signal,
        });
        let body: any = null;
        try { body = await res.json(); } catch { /* non-JSON body */ }
        return { status: res.status, body };
    } finally {
        clearTimeout(timer);
    }
}
