"use client";

import { ApiError } from "./errors";

let refreshing: Promise<boolean> | null = null;

/**
 * Whether the visitor has a session. The auth cookies are httpOnly; the API
 * also sets a readable `tm_s=1` hint so the browser can skip calls that would
 * only answer 401 for anonymous visitors. Never used for authorisation.
 */
export function hasSession(): boolean {
  return typeof document !== "undefined" && /(?:^|;\s*)tm_s=1/.test(document.cookie);
}

/** One refresh at a time, shared by concurrent 401s. */
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}

/**
 * Browser call to the API through the same-origin /api rewrite. Cookies travel
 * automatically; an expired access token is refreshed once transparently.
 */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const doFetch = () =>
    fetch(`/api${path}`, {
      credentials: "same-origin",
      ...rest,
      headers: {
        Accept: "application/json",
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...rest.headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });

  let res = await doFetch();
  if (res.status === 401 && !path.startsWith("/auth/")) {
    if (await refreshSession()) res = await doFetch();
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw ApiError.from(res.status, body);
  return body as T;
}
