export type FetchLike = (url: string, init?: {
    headers?: Record<string, string>;
    signal?: unknown;
}) => Promise<{
    ok: boolean;
    status: number;
    json(): Promise<any>;
}>;
export interface ProviderOptions {
    /** Custom fetch (defaults to global fetch, Node 18+). Handy for tests and proxies. */
    fetch?: FetchLike;
    timeoutMs?: number;
    userAgent?: string;
}
export declare const DEFAULT_USER_AGENT = "kaerucard (Discord lyrics card library)";
export declare function getJson(url: string, opts: ProviderOptions): Promise<{
    status: number;
    body: any;
}>;
