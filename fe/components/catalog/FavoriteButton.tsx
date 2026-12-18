"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

/** Toggles a favourite; sends anonymous visitors to sign in and come back. */
export function FavoriteButton({ templateId, initial, className = "" }: { templateId: string; initial: boolean; className?: string }) {
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();

  const toggle = () =>
    start(async () => {
      const next = !fav;
      setFav(next);
      try {
        await api(`/favorites/${templateId}`, { method: next ? "POST" : "DELETE" });
        router.refresh();
      } catch (e) {
        setFav(!next);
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
      className={`grid size-9 place-items-center rounded-full bg-paper/80 backdrop-blur transition hover:bg-paper ${className}`}
    >
      <svg viewBox="0 0 24 24" className={`size-4 transition-transform duration-300 ${fav ? "scale-110" : ""}`} fill={fav ? "var(--color-oxblood)" : "none"} stroke={fav ? "var(--color-oxblood)" : "currentColor"} strokeWidth={1.5}>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
      </svg>
    </button>
  );
}
