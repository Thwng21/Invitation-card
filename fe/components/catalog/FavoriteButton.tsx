"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore, useTransition } from "react";
import { api, hasSession } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

/**
 * Favourites live in one client store, loaded once per page view. Catalog
 * pages are cached and shared by everyone, so the visitor's own hearts are
 * filled in here rather than in the server-rendered HTML.
 */
let ids = new Set<string>();
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load() {
  loading ??= (hasSession() ? api<string[]>("/favorites/ids") : Promise.resolve([] as string[]))
    .then((list) => {
      ids = new Set(list);
      emit();
    })
    .catch(() => undefined);
  return loading;
}

function subscribe(l: () => void) {
  listeners.add(l);
  void load();
  return () => listeners.delete(l);
}

export function useIsFavorite(templateId: string, initial: boolean) {
  return useSyncExternalStore(subscribe, () => ids.has(templateId) || (initial && !loading), () => initial);
}

function setFavorite(templateId: string, on: boolean) {
  ids = new Set(ids);
  if (on) ids.add(templateId);
  else ids.delete(templateId);
  emit();
}

/** Toggles a favourite; sends anonymous visitors to sign in and come back. */
export function FavoriteButton({ templateId, initial = false, className = "", withLabel = false }: { templateId: string; initial?: boolean; className?: string; withLabel?: boolean }) {
  const fav = useIsFavorite(templateId, initial);
  const [pending, start] = useTransition();
  const router = useRouter();

  const toggle = () =>
    start(async () => {
      const next = !fav;
      setFavorite(templateId, next);
      try {
        await api(`/favorites/${templateId}`, { method: next ? "POST" : "DELETE" });
      } catch (e) {
        setFavorite(templateId, !next);
        if (e instanceof ApiError && e.status === 401) {
          router.push(`/dang-nhap?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        }
      }
    });

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={fav}
      aria-label={fav ? "Bỏ khỏi danh sách yêu thích" : "Thêm vào danh sách yêu thích"}
      className={withLabel ? `inline-flex h-11 items-center gap-2 rounded-full border border-ink/80 px-5 text-sm transition hover:bg-ink hover:text-paper ${className}` : `grid size-9 place-items-center rounded-full bg-paper/80 backdrop-blur transition hover:bg-paper ${className}`}
    >
      <svg viewBox="0 0 24 24" className={`size-4 transition-transform duration-300 ${fav ? "scale-110" : ""}`} fill={fav ? "var(--color-oxblood)" : "none"} stroke={fav ? "var(--color-oxblood)" : "currentColor"} strokeWidth={1.5} aria-hidden>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
      {withLabel ? (fav ? "Đã lưu" : "Lưu mẫu") : null}
    </button>
  );
}
