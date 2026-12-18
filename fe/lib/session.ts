import "server-only";
import { redirect } from "next/navigation";
import { apiAsUserOrNull } from "@/lib/api/server";
import type { SessionUser } from "@/lib/api/types";

/** The signed-in user, or null. Reads cookies: render inside <Suspense>. */
export function getSessionUser(): Promise<SessionUser | null> {
  return apiAsUserOrNull<SessionUser>("/auth/me");
}

export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/dang-nhap?next=${encodeURIComponent(next)}`);
  return user;
}

export const isAdmin = (u: SessionUser) => u.role === "ADMIN" || u.role === "SUPER_ADMIN";
export const isStaff = (u: SessionUser) => u.role !== "CUSTOMER";
