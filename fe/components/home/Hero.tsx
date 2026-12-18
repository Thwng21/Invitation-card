"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "motion/react";
import { ButtonLink } from "@/components/ui/Button";
import { SplitLines } from "@/components/ui/Reveal";
import { getOrnament, OrnamentSvg } from "@/components/design/ornaments";
import { canRender3D } from "@/components/three/paper";
import type { EnvelopeLook } from "@/components/three/EnvelopeScene";

const EnvelopeScene = dynamic(() => import("@/components/three/EnvelopeScene").then((m) => m.EnvelopeScene), {
  ssr: false,
  loading: () => null,
});

const LOOK_BASE = {
  envelope: "#e9dfcf",
  liner: { base: "#5c1520", line: "#b08d57", accent: "#d8c39b" },
  seal: "#7a1f2b",
  cardPaper: "#fbf7ef",
};

export function Hero({ templateCount }: { templateCount: number }) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [use3D, setUse3D] = useState<boolean | null>(null);
  const [caption, setCaption] = useState(false);
  const reduce = useReducedMotion();

  const look = useMemo<EnvelopeLook>(() => {
    const orn = getOrnament("orn:wreath-botanical")!;
    return {
      ...LOOK_BASE,
      card: {
        paper: "#fbf7ef",
        ink: "#2e3a2f",
        accent: "#b08d57",
        eyebrow: "Trân trọng kính mời",
        names: ["Thu Hà", "Minh Quân"],
        date: "THỨ BẢY · 12 · 09 · 2027",
        place: "Đồi thông Đà Lạt",
        // OrnamentSvg already declares xmlns; add an intrinsic size so the image decodes with dimensions.
        ornamentSvg: typeof window === "undefined" ? undefined : renderToStaticMarkup(<OrnamentSvg ornament={orn} colors={{ ink: "#2e3a2f", accent: "#b08d57", fill: "#fbf7ef" }} />).replace("<svg ", '<svg width="400" height="400" '),
      },
    };
  }, []);

  useEffect(() => setUse3D(canRender3D()), []);

  useEffect(() => {
    if (!section.current) return;
    gsap.registerPlugin(ScrollTrigger);
    // A short intro lifts the flap on load; scrolling then takes over.
    const intro = gsap.to(progress, { current: 0.16, duration: 2.2, delay: 0.6, ease: "power2.inOut" });
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        intro.kill();
        progress.current = Math.max(0.16, self.progress);
        setCaption(self.progress > 0.82);
      },
    });
    return () => {
      intro.kill();
      st.kill();
    };
  }, []);

  return (
    <section ref={section} className="relative h-[230vh]" aria-labelledby="hero-title">
      <div className="grain sticky top-0 flex h-dvh flex-col overflow-hidden bg-[radial-gradient(120%_80%_at_70%_40%,#fbf6ec_0%,#f3ecdf_55%,#eae0cf_100%)]">
        <div className="mx-auto grid h-full w-full max-w-[1440px] grid-rows-[auto_1fr] gap-4 px-5 pb-8 pt-28 md:px-10 lg:grid-cols-[1.05fr_1fr] lg:grid-rows-1 lg:items-center lg:pt-20">
          <div className="relative z-10">
            <motion.p className="eyebrow" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.2 }}>
              Xưởng thiết kế thiệp mời · Từ giấy in đến màn hình
            </motion.p>
            <h1 id="hero-title" className="mt-6 text-display">
              <SplitLines
                lines={[
                  <>Mỗi lời mời</>,
                  <>
                    là một <em className="font-display italic text-oxblood" style={{ fontVariationSettings: '"opsz" 144, "SOFT" 100' }}>tác phẩm</em>
                  </>,
                ]}
              />
            </h1>
            <motion.p className="mt-8 max-w-md text-[1.0625rem] leading-relaxed text-ink-soft" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.7, ease: [0.16, 1, 0.3, 1] }}>
              Thiệp in trên giấy cotton, thiệp online kể chuyện như một thước phim, phong bì mở ra trong không gian ba chiều, và mỗi khách mời nhận một lời mời mang đúng tên mình.
            </motion.p>
            <motion.div className="mt-10 flex flex-wrap items-center gap-3" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}>
              <ButtonLink href="/thiep" size="lg" arrow>
                Khám phá bộ sưu tập
              </ButtonLink>
              <ButtonLink href="/thiep?format=story" size="lg" variant="secondary">
                Thiệp kể chuyện
              </ButtonLink>
            </motion.div>
            {templateCount > 0 ? (
              <p className="mt-10 font-serif text-lg italic text-muted">{templateCount} thiết kế độc bản · mỗi mẫu một bản sắc riêng</p>
            ) : null}
          </div>

          <div className="relative h-full min-h-[46vh] lg:min-h-0">
            {use3D ? (
              <EnvelopeScene progress={progress} look={look} className="!absolute inset-0" />
            ) : use3D === false ? (
              <StaticEnvelope />
            ) : null}
            <p className={`pointer-events-none absolute bottom-6 right-0 max-w-[16rem] text-right font-serif text-lg italic text-ink-soft transition-all duration-1000 ${caption ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}>
              Mỗi mẫu thiệp đều có thể xem trước dưới dạng 3D, đúng chất liệu giấy bạn chọn.
            </p>
          </div>
        </div>
        <ScrollCue />
      </div>
    </section>
  );
}

function ScrollCue() {
  return (
    <div className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-muted md:flex" aria-hidden>
      <span className="eyebrow !text-[0.6rem]">Cuộn để mở thiệp</span>
      <span className="relative h-10 w-px overflow-hidden bg-line">
        <span className="absolute inset-x-0 top-0 h-1/2 animate-[cue_2.2s_var(--ease-in-out-quart)_infinite] bg-ink" />
      </span>
      <style>{`@keyframes cue{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </div>
  );
}

/** Fallback for no-WebGL / reduced motion: a layered CSS composition. */
function StaticEnvelope() {
  const orn = getOrnament("orn:wreath-botanical")!;
  return (
    <div className="absolute inset-0 grid place-items-center" aria-label="Thiệp mời và phong bì" role="img">
      <div className="relative aspect-[1.16/1.6] h-[78%] max-h-[560px]">
        <div className="absolute inset-0 rotate-[4deg] rounded-[2px] bg-[#e9dfcf] shadow-[var(--shadow-paper)]" />
        <div className="absolute inset-x-[5%] -top-[22%] bottom-[18%] -rotate-[3deg] rounded-[2px] bg-[#fbf7ef] px-[12%] py-[10%] text-center shadow-[var(--shadow-lift)]">
          <OrnamentSvg ornament={orn} colors={{ ink: "#2e3a2f", accent: "#b08d57", fill: "#fbf7ef" }} className="mx-auto w-1/2" />
          <p className="eyebrow mt-4">Trân trọng kính mời</p>
          <p className="mt-3 font-display text-4xl italic">Thu Hà</p>
          <p className="font-serif text-2xl italic text-gold">&</p>
          <p className="font-display text-4xl italic">Minh Quân</p>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[55%] rotate-[4deg] rounded-b-[2px] bg-[#e4d8c5] [clip-path:polygon(0_0,50%_45%,100%_0,100%_100%,0_100%)] shadow-[0_-1px_0_rgb(0_0_0/.04)]" />
      </div>
    </div>
  );
}
