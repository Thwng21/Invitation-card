"use client";

import { useEffect, useState } from "react";
import type { Scene, SceneBlock, StoryDocument } from "@/lib/domain/story-document.schema";
import type { DesignDocument } from "@/lib/domain/design-document.schema";
import { fontStack, interpolate, resolveColor } from "@/lib/design/resolve";
import { getOrnament, OrnamentSvg } from "@/components/design/ornaments";
import { DesignCanvas } from "@/components/design/DesignCanvas";
import { Album3D, type AlbumItem } from "./Album3D";
import { RsvpForm } from "./RsvpForm";
import type { ExperienceMode, InvitationData, Venue } from "./types";

export type Theme = {
  text: string;
  soft: string;
  accent: string;
  card: string;
  display: string;
  script: string;
  body: string;
  dark: boolean;
};

export type SceneContext = {
  doc: DesignDocument;
  story: StoryDocument;
  assets: Record<string, string>;
  vars: Record<string, string>;
  values: Record<string, string>;
  theme: Theme;
  data: InvitationData;
  mode: ExperienceMode;
  venues: Venue[];
  onRsvp: (r: { status: string; message?: string; name: string }) => void;
};

const TZ = "Asia/Ho_Chi_Minh";

export function eventDate(iso: string | null | undefined) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, ...o }).format(d);
  return { date: d, day: part({ day: "2-digit" }), month: part({ month: "numeric" }), year: part({ year: "numeric" }), weekday: part({ weekday: "long" }), time: part({ hour: "2-digit", minute: "2-digit", hour12: false }) };
}

/** Renders one story scene as a section of the scrolling invitation. */
export function SceneView({ scene, index, ctx }: { scene: Scene; index: number; ctx: SceneContext }) {
  if (scene.type === "envelope") return null; // handled by the cover
  const blocks = scene.blocks.filter((b) => visibleBlock(b, ctx));
  if (!blocks.length && scene.type !== "rsvp") return null;
  const opening = scene.type === "opening";
  return (
    <section data-scene={index} aria-label={scene.name} className={`relative flex flex-col justify-center px-7 ${opening ? "min-h-[100svh] pb-24 pt-16" : "py-20"}`}>
      {opening ? <OpeningPhotos ctx={ctx} /> : null}
      <div className="relative space-y-5">
        {blocks.map((b) => (
          <Block key={b.id} block={b} ctx={ctx} scene={scene} />
        ))}
      </div>
    </section>
  );
}

function visibleBlock(b: SceneBlock, ctx: SceneContext) {
  switch (b.type) {
    case "image":
      return Boolean(b.image.assetId && ctx.assets[b.image.assetId]);
    case "gallery":
      return true; // falls back to the card faces
    case "qr-gift":
      return Boolean(b.image.assetId && ctx.assets[b.image.assetId]) || Boolean(b.accountText);
    case "text":
      return Boolean(textOf(b, ctx).trim());
    case "map":
      return ctx.venues.length > 0;
    default:
      return true;
  }
}

function textOf(b: Extract<SceneBlock, { type: "text" }>, ctx: SceneContext) {
  const raw = b.fieldKey ? (ctx.values[b.fieldKey] ?? b.text) : b.text;
  return interpolate(raw, ctx.vars);
}

function Block({ block: b, ctx, scene }: { block: SceneBlock; ctx: SceneContext; scene: Scene }) {
  const t = ctx.theme;
  const color = (c?: string) => (c ? resolveColor(c, ctx.story.tokens, t.text) : undefined);
  const reveal = b.reveal;
  switch (b.type) {
    case "text": {
      const text = textOf(b, ctx);
      const align = b.align === "left" ? "text-left" : b.align === "right" ? "text-right" : "text-center";
      const family = b.fontToken ? ctx.story.tokens.fonts[b.fontToken]?.family : undefined;
      if (b.variant === "eyebrow") return <p data-reveal={reveal} className={`${align} text-[0.72rem] font-medium uppercase tracking-[0.32em]`} style={{ color: color(b.color) ?? t.accent, fontFamily: fontStack(t.body) }}>{text}</p>;
      if (b.variant === "display")
        return (
          <h2 data-reveal={reveal} data-depth={b.depth} className={`${align} text-[clamp(2.6rem,12vw,4.2rem)] leading-[1.02]`} style={{ color: color(b.color) ?? t.text, fontFamily: fontStack(family ?? t.script) }}>
            {text}
          </h2>
        );
      if (b.variant === "heading") {
        const amp = text.trim() === "&";
        return amp ? (
          <div data-reveal={reveal} className="relative h-10 text-center" aria-hidden>
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[7rem] leading-none opacity-15" style={{ fontFamily: fontStack(t.script), color: t.accent }}>&amp;</span>
            <span className="relative text-3xl" style={{ fontFamily: fontStack(t.script), color: color(b.color) ?? t.accent }}>&amp;</span>
          </div>
        ) : (
          <h3 data-reveal={reveal} className={`${align} text-[clamp(1.7rem,7vw,2.3rem)] leading-tight`} style={{ color: color(b.color) ?? t.text, fontFamily: fontStack(family ?? t.display) }}>{text}</h3>
        );
      }
      if (b.variant === "quote") return <blockquote data-reveal={reveal} className={`${align} text-xl italic leading-relaxed`} style={{ color: t.soft, fontFamily: fontStack(t.display) }}>“{text}”</blockquote>;
      if (b.variant === "signature") return <p data-reveal={reveal} className={`${align} text-3xl`} style={{ color: t.accent, fontFamily: fontStack(t.script) }}>{text}</p>;
      return <p data-reveal={reveal} className={`${align} whitespace-pre-line text-[1.02rem] leading-relaxed`} style={{ color: t.soft, fontFamily: fontStack(t.body) }}>{text}</p>;
    }
    case "image": {
      const src = ctx.assets[b.image.assetId!];
      const shape = { rect: "rounded-lg", arch: "rounded-t-full rounded-b-lg", circle: "rounded-full aspect-square", polaroid: "rotate-[-3deg] bg-white p-2.5 pb-10 shadow-xl", "full-bleed": "-mx-7 rounded-none" }[b.shape];
      return (
        <figure data-reveal={reveal} data-depth={b.depth} className={`mx-auto overflow-hidden ${b.shape === "full-bleed" ? "" : "max-w-[320px]"} ${shape}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={b.image.alt} className={`w-full object-cover ${b.shape === "circle" ? "aspect-square" : "aspect-[4/5]"} ${b.shape === "arch" ? "rounded-t-full" : ""}`} style={{ objectPosition: `${b.image.focalPoint[0] * 100}% ${b.image.focalPoint[1] * 100}%` }} loading="lazy" />
          {b.image.caption ? <figcaption className="mt-2 text-center text-sm" style={{ color: t.soft }}>{b.image.caption}</figcaption> : null}
        </figure>
      );
    }
    case "gallery": {
      const photos: AlbumItem[] = b.images.filter((i) => i.assetId && ctx.assets[i.assetId]).map((i) => ({ src: ctx.assets[i.assetId!], alt: i.alt || "Ảnh kỷ niệm", caption: i.caption }));
      // No photos yet: show the printed card faces as the album.
      const items: AlbumItem[] = photos.length
        ? photos
        : ctx.doc.pages.map((p, i) => ({ alt: p.name, node: <DesignCanvas doc={ctx.doc} pageIndex={i} assets={ctx.assets} vars={ctx.vars} showPlaceholders={false} /> }));
      return (
        <div data-reveal={reveal} className="-mx-7" style={{ color: t.text }}>
          <Album3D items={items} accent={t.accent} />
        </div>
      );
    }
    case "timeline":
      return (
        <ol className="relative space-y-8 border-l pl-6" style={{ borderColor: `${t.accent}55` }}>
          {b.items.map((it) => (
            <li key={it.id} data-reveal="rise" className="relative">
              <span className="absolute -left-[1.95rem] top-1.5 size-3 rounded-full ring-4" style={{ background: t.accent, ["--tw-ring-color" as string]: `${t.accent}33` }} />
              <p className="text-xs uppercase tracking-[0.25em]" style={{ color: t.accent }}>{interpolate(it.date, ctx.vars)}</p>
              <p className="mt-1 text-xl" style={{ color: t.text, fontFamily: fontStack(t.display) }}>{interpolate(it.title, ctx.vars)}</p>
              {it.text ? <p className="mt-1 leading-relaxed" style={{ color: t.soft }}>{interpolate(it.text, ctx.vars)}</p> : null}
              {it.image?.assetId && ctx.assets[it.image.assetId] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ctx.assets[it.image.assetId]} alt={it.image.alt} className="mt-3 w-full rounded-lg object-cover" loading="lazy" />
              ) : null}
            </li>
          ))}
        </ol>
      );
    case "person": {
      const name = b.nameFieldKey ? (ctx.values[b.nameFieldKey] ?? b.name) : b.name;
      const img = b.image?.assetId ? ctx.assets[b.image.assetId] : null;
      return (
        <div data-reveal={reveal} className="text-center">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt={name} className="mx-auto mb-5 aspect-[4/5] w-48 rounded-t-full object-cover shadow-xl" loading="lazy" />
          ) : null}
          <p className="text-[0.7rem] uppercase tracking-[0.3em]" style={{ color: t.accent }}>{b.role}</p>
          <p className="mt-2 text-[2.6rem] leading-tight" style={{ color: t.text, fontFamily: fontStack(t.script) }}>{name}</p>
          {b.bio ? <p className="mx-auto mt-2 max-w-xs leading-relaxed" style={{ color: t.soft }}>{interpolate(b.bio, ctx.vars)}</p> : null}
        </div>
      );
    }
    case "event-details":
      return <EventDetails keys={b.fieldKeys} ctx={ctx} />;
    case "map":
      return <VenueCard venue={ctx.venues[b.venueIndex] ?? ctx.venues[0]} theme={t} />;
    case "countdown":
      return <Countdown target={ctx.values[b.targetFieldKey] ?? ctx.data.eventStartsAt} theme={t} />;
    case "rsvp":
      return (
        <div id="rsvp" data-reveal={reveal} className="rounded-3xl p-6 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)] backdrop-blur-md" style={{ background: t.card, color: t.text }}>
          <h3 className="mb-1 text-center text-3xl" style={{ fontFamily: fontStack(t.display) }}>{b.heading ?? "Xác nhận tham dự"}</h3>
          <p className="mb-6 text-center text-sm" style={{ color: t.soft }}>Sự hiện diện của bạn là niềm vinh hạnh của chúng tôi</p>
          <RsvpForm data={ctx.data} mode={ctx.mode} accent={t.accent} onSaved={ctx.onRsvp} />
        </div>
      );
    case "decor": {
      const o = getOrnament(b.assetId);
      if (!o) return null;
      const recolor = Object.fromEntries(Object.entries(b.recolor ?? {}).map(([k, v]) => [k, resolveColor(v, ctx.story.tokens, t.accent)]));
      return (
        <div data-reveal={reveal} data-depth={b.depth} className="mx-auto w-40" aria-hidden>
          <OrnamentSvg ornament={o} colors={{ ink: t.accent, accent: t.accent, fill: "transparent", ...recolor }} className="w-full" />
        </div>
      );
    }
    case "qr-gift":
      return <Gift block={b} ctx={ctx} />;
  }
  void scene;
  return null;
}

/** A couple of tilted photo prints floating in the hero, from the story's own photos. */
function OpeningPhotos({ ctx }: { ctx: SceneContext }) {
  const photos: string[] = [];
  for (const s of ctx.story.scenes) {
    for (const b of s.blocks) {
      const add = (id?: string | null) => id && ctx.assets[id] && photos.push(ctx.assets[id]);
      if (b.type === "image") add(b.image.assetId);
      if (b.type === "gallery") b.images.forEach((i) => add(i.assetId));
      if (b.type === "person") add(b.image?.assetId);
    }
  }
  if (!photos.length) return null;
  const two = photos.slice(0, 2);
  return (
    <div className="relative mx-auto mb-10 h-[340px] w-full max-w-[340px] [perspective:900px]" aria-hidden>
      {two.map((src, i) => (
        <div key={src} data-reveal="rise" data-depth={0.5 + i * 0.3} className="absolute w-[62%] bg-white p-2 shadow-[0_25px_45px_-20px_rgb(0_0_0/0.5)]" style={{ left: i ? "34%" : "2%", top: i ? "28%" : "0%", transform: `rotate(${i ? 7 : -6}deg)`, borderColor: ctx.theme.accent }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="aspect-[3/4] w-full object-cover" />
        </div>
      ))}
    </div>
  );
}

function EventDetails({ keys, ctx }: { keys: string[]; ctx: SceneContext }) {
  const t = ctx.theme;
  const ev = eventDate(ctx.values.event_at ?? ctx.data.eventStartsAt);
  const lines = keys.filter((k) => k !== "event_at" && ctx.values[k]?.trim());
  return (
    <div data-reveal="rise" className="space-y-6 text-center">
      {ev ? (
        <div className="flex items-center justify-center gap-5" style={{ color: t.text }}>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.25em]" style={{ color: t.accent }}>{ev.weekday}</p>
            <p className="mt-1 text-sm" style={{ color: t.soft }}>Lúc {ev.time}</p>
          </div>
          <p className="text-[5.5rem] leading-none" style={{ fontFamily: fontStack(t.display), color: t.accent }}>{ev.day}</p>
          <div className="border-l pl-5 text-left" style={{ borderColor: `${t.accent}66` }}>
            <p className="text-lg" style={{ fontFamily: fontStack(t.display) }}>Tháng {ev.month}</p>
            <p className="text-lg" style={{ fontFamily: fontStack(t.display) }}>{ev.year}</p>
          </div>
        </div>
      ) : null}
      <div className="space-y-2">
        {lines.map((k) => {
          const f = ctx.doc.fields.find((x) => x.key === k);
          return (
            <p key={k} className="whitespace-pre-line leading-relaxed" style={{ color: k === "venue" ? t.text : t.soft, fontFamily: fontStack(k === "venue" ? t.display : t.body), fontSize: k === "venue" ? "1.35rem" : undefined }}>
              {f?.type === "datetime" ? null : interpolate(ctx.values[k], ctx.vars)}
            </p>
          );
        })}
      </div>
    </div>
  );
}

function VenueCard({ venue, theme: t }: { venue: Venue; theme: Theme }) {
  const q = encodeURIComponent(venue.address || venue.name);
  return (
    <div data-reveal="rise" className="overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]" style={{ background: t.card }}>
      <iframe title={`Bản đồ: ${venue.name}`} src={`https://www.google.com/maps?q=${q}&output=embed`} className="h-56 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      <div className="p-5 text-center" style={{ color: t.text }}>
        <p className="text-xl" style={{ fontFamily: fontStack(t.display) }}>{venue.name}</p>
        {venue.address !== venue.name ? <p className="mt-1 text-sm" style={{ color: t.soft }}>{venue.address}</p> : null}
        {venue.notes ? <p className="mt-2 text-sm" style={{ color: t.soft }}>{venue.notes}</p> : null}
        <a href={venue.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex rounded-full px-5 py-2 text-sm text-white" style={{ background: t.accent }}>
          Chỉ đường
        </a>
      </div>
    </div>
  );
}

function Countdown({ target, theme: t }: { target: string | null | undefined; theme: Theme }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const end = target ? new Date(target).getTime() : NaN;
  if (Number.isNaN(end)) return null;
  const left = Math.max(0, end - (now ?? end));
  const parts = [
    ["Ngày", Math.floor(left / 86400000)],
    ["Giờ", Math.floor(left / 3600000) % 24],
    ["Phút", Math.floor(left / 60000) % 60],
    ["Giây", Math.floor(left / 1000) % 60],
  ] as const;
  if (now !== null && left === 0) return <p className="text-center text-2xl" style={{ color: t.accent, fontFamily: fontStack(t.display) }}>Ngày vui đã đến!</p>;
  return (
    <div data-reveal="rise" className="grid grid-cols-4 gap-2.5" role="timer" aria-label="Đếm ngược đến ngày sự kiện">
      {parts.map(([label, v]) => (
        <div key={label} className="rounded-2xl py-4 text-center shadow-[0_18px_40px_-25px_rgb(0_0_0/0.4)] backdrop-blur" style={{ background: t.card }}>
          <p className="text-3xl tabular-nums" style={{ color: t.accent, fontFamily: fontStack(t.display) }}>{now === null ? "–" : String(v).padStart(2, "0")}</p>
          <p className="mt-1 text-[0.65rem] uppercase tracking-[0.2em]" style={{ color: t.soft }}>{label}</p>
        </div>
      ))}
    </div>
  );
}

function Gift({ block: b, ctx }: { block: Extract<SceneBlock, { type: "qr-gift" }>; ctx: SceneContext }) {
  const t = ctx.theme;
  const src = b.image.assetId ? ctx.assets[b.image.assetId] : null;
  return (
    <div data-reveal="rise" className="mx-auto max-w-[300px] rounded-3xl p-6 text-center shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]" style={{ background: t.card, color: t.text }}>
      <p className="text-lg" style={{ fontFamily: fontStack(t.display) }}>{b.label}</p>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`Mã QR: ${b.label}`} className="mx-auto mt-4 w-48 rounded-lg bg-white p-2" />
      ) : null}
      {b.accountText ? <p className="mt-3 whitespace-pre-line text-sm" style={{ color: t.soft }}>{b.accountText}</p> : null}
      {src ? (
        <a href={src} download={`qr-${b.id}.jpg`} className="mt-4 inline-flex rounded-full border px-4 py-1.5 text-xs" style={{ borderColor: t.accent, color: t.accent }}>
          Lưu QR
        </a>
      ) : null}
    </div>
  );
}
