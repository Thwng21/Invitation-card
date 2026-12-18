import { NextResponse, type NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

/** Areas that need a signed-in user. Role checks happen in the API and the admin layout. */
const PROTECTED = ["/tai-khoan", "/thiet-ke", "/cau-chuyen", "/su-kien", "/thanh-toan", "/admin"];

/**
 * Keeps sessions alive across page navigations: when the short-lived access
 * cookie has expired but a refresh cookie exists, rotate it via the API before
 * rendering, so server components see a valid session. Then gate protected
 * areas.
 */
export async function proxy(request: NextRequest) {
  const at = request.cookies.get("tm_at")?.value;
  const rt = request.cookies.get("tm_rt")?.value;
  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

  if (!at && rt) {
    const refreshed = await refresh(rt);
    if (refreshed) {
      // Let this request's render see the new cookies…
      const headers = new Headers(request.headers);
      const jar = new Map(request.cookies.getAll().map((c) => [c.name, c.value]));
      for (const [k, v] of refreshed.values) jar.set(k, v);
      headers.set("cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
      const res = NextResponse.next({ request: { headers } });
      // …and store them in the browser.
      for (const c of refreshed.raw) res.headers.append("set-cookie", c);
      return res;
    }
    if (isProtected) return toLogin(request, true);
    const res = NextResponse.next();
    res.cookies.delete("tm_rt");
    return res;
  }

  if (isProtected && !at) return toLogin(request, false);
  return NextResponse.next();
}

async function refresh(rt: string): Promise<{ raw: string[]; values: [string, string][] } | null> {
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, { method: "POST", headers: { cookie: `tm_rt=${rt}` }, cache: "no-store" });
    if (!res.ok) return null;
    const raw = res.headers.getSetCookie();
    const values = raw.map((c) => c.split(";")[0]).map((kv) => [kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1)] as [string, string]);
    return { raw, values };
  } catch {
    return null;
  }
}

function toLogin(request: NextRequest, clearRefresh: boolean) {
  const url = request.nextUrl.clone();
  url.pathname = "/dang-nhap";
  url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
  const res = NextResponse.redirect(url);
  if (clearRefresh) res.cookies.delete("tm_rt");
  return res;
}

export const config = {
  matcher: ["/((?!api|uploads|_next/static|_next/image|favicon.ico|i/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)"],
};
