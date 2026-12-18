import "server-only";
import { cookies } from "next/headers";
import { ApiError } from "./errors";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

/**
 * Server-side call to the API for *public* data. Safe inside "use cache"
 * functions: it reads no request data.
 */
export async function apiPublic<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers: { Accept: "application/json", ...init?.headers } });
  return parse<T>(res);
}

/**
 * Server-side call on behalf of the visitor: forwards their auth cookies.
 * Reads cookies(), so callers must render inside <Suspense>.
 */
export async function apiAsUser<T>(path: string, init?: RequestInit): Promise<T> {
  const jar = await cookies();
  const cookie = jar
    .getAll()
    .filter((c) => c.name.startsWith("tm_"))
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
  const res = await fetch(`${API_URL}/api${path}`, {
    ...init,
    cache: "no-store",
    headers: { Accept: "application/json", ...(cookie ? { Cookie: cookie } : {}), ...init?.headers },
  });
  return parse<T>(res);
}

/** Like apiAsUser, but returns null instead of throwing on 401/404. */
export async function apiAsUserOrNull<T>(path: string): Promise<T | null> {
  try {
    return await apiAsUser<T>(path);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 404 || e.status === 403)) return null;
    throw e;
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw ApiError.from(res.status, body);
  return body as T;
}
