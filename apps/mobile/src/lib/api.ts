import { authClient } from "./auth-client";
import { apiUrl } from "./config";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Give up on a request after this long, so an unreachable server can't hang a screen. */
const TIMEOUT_MS = 10_000;

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown };

export async function api<T>(path: string, { method = "GET", body }: Options = {}): Promise<T> {
  const cookie = await authClient.getCookie();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  const res = await fetch(`${apiUrl}/api${path}`, {
    method,
    headers: { "content-type": "application/json", cookie },
    credentials: "omit",
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: abort.signal,
  }).finally(() => clearTimeout(timer));
  const json = (await res.json().catch(() => null)) as { data?: T; message?: string } | null;
  if (!res.ok) throw new ApiError(res.status, json?.message ?? res.statusText);
  return json?.data as T;
}

/** A message fit to show the user: the server's own, or a connection hint. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Couldn't reach Aagaman. Check your connection and try again.";
}
