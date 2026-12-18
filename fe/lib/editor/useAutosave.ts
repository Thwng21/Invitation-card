"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import type { Work } from "./model";

export type SaveState = { status: "saved" | "dirty" | "saving" | "error" | "conflict"; message?: string; savedAt?: Date };

/**
 * Debounced autosave with optimistic concurrency. Saves are serialised (one
 * request in flight) and always send the latest state; a 409 freezes saving
 * until the user reloads, so a stale tab can never overwrite newer work.
 */
export function useAutosave(designId: string, initialRevision: number, work: Work, title: string) {
  const revision = useRef(initialRevision);
  const latest = useRef({ work, title });
  const saved = useRef({ work, title });
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, setState] = useState<SaveState>({ status: "saved" });
  const blocked = useRef(false);

  latest.current = { work, title };

  const flush = useCallback(async (checkpoint?: string): Promise<boolean> => {
    if (blocked.current) return false;
    if (inflight.current) await inflight.current;
    const { work: w, title: t } = latest.current;
    const s = saved.current;
    if (!checkpoint && w === s.work && t === s.title) return true;
    setState({ status: "saving" });
    let ok = true;
    inflight.current = (async () => {
      try {
        const body: Record<string, unknown> = { revision: revision.current };
        if (w.card !== s.work.card) body.document = w.card;
        if (w.story !== s.work.story) body.story = w.story;
        if (w.experience !== s.work.experience) body.experience = w.experience;
        if (t !== s.title) body.title = t;
        if (checkpoint) body.checkpoint = checkpoint;
        const res = await api<{ revision: number; updatedAt: string }>(`/designs/${designId}`, { method: "PATCH", json: body });
        revision.current = res.revision;
        saved.current = { work: w, title: t };
        setState(latest.current.work === w && latest.current.title === t ? { status: "saved", savedAt: new Date() } : { status: "dirty" });
      } catch (e) {
        ok = false;
        if (e instanceof ApiError && e.status === 409) {
          blocked.current = true;
          setState({ status: "conflict", message: errorMessage(e) });
        } else setState({ status: "error", message: errorMessage(e) });
      } finally {
        inflight.current = null;
      }
    })();
    await inflight.current;
    return ok;
  }, [designId]);

  useEffect(() => {
    if (work === saved.current.work && title === saved.current.title) return;
    if (!blocked.current) setState((s) => (s.status === "saving" ? s : { status: "dirty" }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 1200);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [work, title, flush]);

  // Warn before leaving with unsaved work.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (latest.current.work !== saved.current.work || latest.current.title !== saved.current.title) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  return { state, flush, revision };
}
