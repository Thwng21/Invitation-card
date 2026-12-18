"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { api } from "@/lib/api/client";
import { useDesignFonts } from "@/components/design/FontLoader";
import { collectFonts, fontStack } from "@/lib/design/resolve";
import { getLenis } from "@/components/ui/SmoothScroll";
import { canRender3D } from "@/components/three/paper";
import type { Ambient } from "@/components/three/ambient/AmbientWorld";
import { Cover, isDark, legibleOn } from "./Cover";
import { eventDate, SceneView, type SceneContext, type Theme } from "./Scenes";
import type { ExperienceMode, InvitationData } from "./types";

const AmbientWorld = dynamic(() => import("@/components/three/ambient/AmbientWorld").then((m) => m.AmbientWorld), { ssr: false });

const FALLBACK_AMBIENT: Ambient = { motif: "minimal", flower: "none", flowerColor: "#f4efe2", flowerAccent: "#e8c65a", stemColor: "#6e8a3a", palette: [], particles: "sparkles", particleColors: ["#c9b79c"], density: 0.3, sky: ["#faf8f4", "#efebe3"] };

/**
 * The guest-facing invitation: sealed 3D envelope → opening → a long,
 * mobile-first scroll through the story with a live 3D world behind it,
 * RSVP, wishes, map, countdown and calendar.
 */
export function Experience({ data, mode }: { data: InvitationData; mode: ExperienceMode }) {
  const { document: doc, assets } = data.snapshot;
  const story = data.snapshot.story;
  const ambient = data.experience?.ambient ?? FALLBACK_AMBIENT;
  const [opened, setOpened] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const [messages, setMessages] = useState(data.messages);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => setWebgl(canRender3D()), []);

  const salutation = data.guest?.salutation ?? null;
  const vars = useMemo(() => ({ guest: salutation ?? "Quý khách" }), [salutation]);
  const values = useMemo(() => {
    const v: Record<string, string> = {};
    for (const f of story?.fields ?? []) if (f.defaultValue) v[f.key] = f.defaultValue;
    for (const f of doc.fields) if (f.defaultValue) v[f.key] = f.defaultValue;
    return v;
  }, [doc, story]);

  const tokens = story?.tokens ?? doc.tokens;
  useDesignFonts(collectFonts(tokens));
  const dark = isDark(ambient.sky[0]);
  const c = tokens.colors;
  const sky = ambient.sky[0];
  const text = legibleOn(dark ? "#f8f3ea" : (c.ink ?? "#1d1a16"), sky, 4.5);
  const theme: Theme = {
    text,
    soft: `${text}cc`,
    accent: legibleOn(c.accent ?? "#b08d57", sky, 2.6),
    card: dark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.72)",
    display: tokens.fonts.display?.family ?? "Cormorant Garamond",
    script: tokens.fonts.script?.family ?? tokens.fonts.display?.family ?? "Cormorant Garamond",
    body: tokens.fonts.body?.family ?? "Be Vietnam Pro",
    dark,
  };

  // Lock scrolling while the envelope is closed.
  useEffect(() => {
    const lenis = getLenis();
    if (!opened) {
      document.documentElement.style.overflow = "hidden";
      lenis?.stop();
      window.scrollTo(0, 0);
    } else {
      document.documentElement.style.overflow = "";
      lenis?.start();
    }
    return () => {
      document.documentElement.style.overflow = "";
      getLenis()?.start();
    };
  }, [opened]);

  useReveals(content, opened);
  const progress = useViewTracking(mode, opened);

  const onRsvp = useCallback((r: { status: string; message?: string; name: string }) => {
    if (r.message && r.status !== "DECLINED") setMessages((m) => [{ id: `local-${Date.now()}`, respondentName: r.name, message: r.message!, updatedAt: new Date().toISOString() }, ...m.filter((x) => x.respondentName !== r.name)]);
  }, []);

  const ctx: SceneContext | null = story ? { doc, story, assets, vars, values, theme, data, mode, venues: data.venues, onRsvp } : null;
  const ev = eventDate(values.event_at ?? data.eventStartsAt);
  const hasRsvp = Boolean(story?.scenes.some((s) => s.type === "rsvp")) && data.rsvp.enabled;

  return (
    <div className="relative min-h-[100svh]" style={{ background: `linear-gradient(180deg, ${ambient.sky[0]}, ${ambient.sky[1]})`, color: theme.text, fontFamily: fontStack(theme.body) }}>
      {webgl ? <AmbientWorld ambient={ambient} /> : null}

      {!opened ? (
        <Cover doc={doc} experience={data.experience} assets={assets} vars={vars} salutation={salutation} title={data.title} onOpened={() => setOpened(true)} />
      ) : null}

      <main ref={content} className={`relative z-10 mx-auto max-w-[480px] transition-opacity duration-700 ${opened ? "opacity-100" : "opacity-0"}`}>
        {ctx ? (
          story!.scenes.map((s, i) => <SceneView key={s.id} scene={s} index={i} ctx={ctx} />)
        ) : (
          <CardOnly data={data} vars={vars} />
        )}

        {data.allowGuestMessages && messages.length ? (
          <section id="loi-chuc" aria-label="Lời chúc" className="px-7 py-20">
            <h3 data-reveal="rise" className="mb-8 text-center text-3xl" style={{ fontFamily: fontStack(theme.display) }}>Lời chúc</h3>
            <ul className="space-y-4">
              {messages.slice(0, 30).map((m) => (
                <li key={m.id} data-reveal="rise" className="rounded-2xl p-5 shadow-[0_18px_40px_-28px_rgb(0_0_0/0.4)] backdrop-blur" style={{ background: theme.card }}>
                  <p className="leading-relaxed" style={{ color: theme.soft }}>“{m.message}”</p>
                  <p className="mt-2 text-sm" style={{ color: theme.accent }}>— {m.respondentName}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <footer className="px-7 pb-28 pt-10 text-center text-xs opacity-60">
          <p>Thiệp mời trực tuyến · {data.hostName}</p>
        </footer>
      </main>

      {opened ? <ActionBar data={data} theme={theme} hasRsvp={hasRsvp} ev={ev?.date ?? null} values={values} progress={progress} /> : null}
    </div>
  );
}

/** Invitations without a story page: the printed card, larger, plus RSVP. */
function CardOnly({ data, vars }: { data: InvitationData; vars: Record<string, string> }) {
  const DesignCanvas = useMemo(() => dynamic(() => import("@/components/design/DesignCanvas").then((m) => m.DesignCanvas)), []);
  return (
    <div className="space-y-8 px-6 py-16">
      {data.snapshot.document.pages.map((p, i) => (
        <div key={p.id} data-reveal="rise" className="shadow-2xl">
          <DesignCanvas doc={data.snapshot.document} pageIndex={i} assets={data.snapshot.assets} vars={vars} showPlaceholders={false} />
        </div>
      ))}
    </div>
  );
}

/** Floating actions: RSVP, wishes, calendar, directions. */
function ActionBar({ data, theme, hasRsvp, ev, values, progress }: { data: InvitationData; theme: Theme; hasRsvp: boolean; ev: Date | null; values: Record<string, string>; progress: number }) {
  const venue = data.venues[0];
  const btn = "grid size-12 place-items-center rounded-full shadow-[0_12px_30px_-10px_rgb(0_0_0/0.45)] backdrop-blur transition hover:scale-105";
  const ics = () => {
    if (!ev) return;
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = data.eventEndsAt ? new Date(data.eventEndsAt) : new Date(ev.getTime() + 3 * 3600_000);
    const esc = (s: string) => s.replace(/[,;\\]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ThiepMoi//VI", "BEGIN:VEVENT", `UID:${data.slug}@thiepmoi`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(ev)}`, `DTEND:${fmt(end)}`, `SUMMARY:${esc(data.title)}`, venue ? `LOCATION:${esc(`${venue.name}, ${venue.address}`)}` : "", `URL:${location.href}`, "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(data.title)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    a.download = `${data.slug}.ics`;
    a.click();
  };
  void values;
  return (
    <nav aria-label="Thao tác nhanh" className="fixed bottom-5 right-4 z-30 flex flex-col gap-3">
      <div aria-hidden className="absolute -left-3 bottom-0 top-0 w-0.5 overflow-hidden rounded-full bg-black/10">
        <div className="w-full rounded-full" style={{ height: `${Math.round(progress * 100)}%`, background: theme.accent }} />
      </div>
      {hasRsvp ? (
        <a href="#rsvp" className={btn} style={{ background: theme.accent, color: "#fff" }} aria-label="Xác nhận tham dự" title="Xác nhận tham dự">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.5 3 5 6.4 5c2 0 3.5 1.1 4.3 2.4h2.6C14.1 6.1 15.6 5 17.6 5 21 5 23.1 8.5 21.6 11.8 19.5 16.4 12 21 12 21z" /></svg>
        </a>
      ) : null}
      {ev ? (
        <button type="button" onClick={ics} className={btn} style={{ background: theme.card, color: theme.text }} aria-label="Thêm vào lịch" title="Thêm vào lịch">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></svg>
        </button>
      ) : null}
      {venue ? (
        <a href={venue.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}`} target="_blank" rel="noopener noreferrer" className={btn} style={{ background: theme.card, color: theme.text }} aria-label="Chỉ đường" title="Chỉ đường">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 1113 0c0 5.3-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></svg>
        </a>
      ) : null}
    </nav>
  );
}

/** Scroll-triggered entrances for every [data-reveal] element, plus depth parallax. */
function useReveals(root: React.RefObject<HTMLDivElement | null>, active: boolean) {
  useLayoutEffect(() => {
    if (!active || !root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      root.current!.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        const kind = el.dataset.reveal;
        if (kind === "none" || reduce) return;
        const from: gsap.TweenVars =
          kind === "rise" ? { y: 60, opacity: 0 } : kind === "mask-wipe" ? { clipPath: "inset(0 100% 0 0)" } : kind === "clip-circle" ? { clipPath: "circle(0% at 50% 50%)" } : kind === "blur-in" ? { filter: "blur(14px)", opacity: 0, scale: 1.05 } : { opacity: 0, y: 24 };
        if (kind === "stagger-letters" || kind === "stagger-words") {
          const words = kind === "stagger-words";
          const text = el.textContent ?? "";
          el.setAttribute("aria-label", text);
          el.innerHTML = "";
          const parts = words ? text.split(/(\s+)/) : [...text];
          for (const p of parts) {
            const s = document.createElement("span");
            s.textContent = p;
            s.setAttribute("aria-hidden", "true");
            s.style.display = "inline-block";
            if (/^\s+$/.test(p)) s.style.whiteSpace = "pre";
            el.appendChild(s);
          }
          gsap.from(el.children, { yPercent: 110, opacity: 0, rotateX: -60, duration: 1.1, ease: "expo.out", stagger: words ? 0.08 : 0.035, scrollTrigger: { trigger: el, start: "top 88%" } });
          return;
        }
        gsap.from(el, { ...from, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
        const depth = Number(el.dataset.depth ?? 0);
        if (depth) gsap.to(el, { yPercent: -depth * 18, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });
    }, root);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [active, root]);
}

function sessionKey() {
  try {
    const k = localStorage.getItem("tm_vk");
    if (k) return k;
    const n = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-"[b % 64]).join("");
    localStorage.setItem("tm_vk", n);
    return n;
  } catch {
    return Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
  }
}

/** Reports the view, how far the guest scrolled and for how long (live links only). */
function useViewTracking(mode: ExperienceMode, opened: boolean) {
  const [progress, setProgress] = useState(0);
  const state = useRef({ viewId: null as string | null, key: "", maxScene: -1, start: 0 });
  useEffect(() => {
    if (mode.kind !== "live") return;
    const s = state.current;
    s.key = sessionKey();
    s.start = Date.now();
    const device = /iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop";
    api<{ viewId: string }>(`/public/invitations/${mode.slug}/views`, { method: "POST", json: { guest: mode.guestToken, sessionKey: s.key, device, referrer: document.referrer || undefined } })
      .then((r) => (s.viewId = r.viewId))
      .catch(() => {});
    const send = () => {
      if (!s.viewId) return;
      const body = JSON.stringify({ sessionKey: s.key, maxSceneIndex: s.maxScene >= 0 ? s.maxScene : undefined, durationMs: Date.now() - s.start });
      navigator.sendBeacon?.(`/api/public/invitations/views/${s.viewId}/progress`, new Blob([body], { type: "application/json" })) ||
        fetch(`/api/public/invitations/views/${s.viewId}/progress`, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
    };
    const id = setInterval(send, 15000);
    const onHide = () => document.visibilityState === "hidden" && send();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      send();
    };
  }, [mode]);

  useEffect(() => {
    if (!opened) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) state.current.maxScene = Math.max(state.current.maxScene, Number((e.target as HTMLElement).dataset.scene));
      },
      { threshold: 0.35 },
    );
    document.querySelectorAll("[data-scene]").forEach((el) => io.observe(el));
    const onScroll = () => setProgress(Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)));
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [opened]);
  return progress;
}
