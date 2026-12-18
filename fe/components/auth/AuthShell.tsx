import type { ReactNode } from "react";
import { getOrnament, OrnamentSvg } from "@/components/design/ornaments";

/** Split editorial layout for authentication screens. */
export function AuthShell({ eyebrow, title, intro, children, ornament = "orn:wreath-botanical" }: { eyebrow: string; title: ReactNode; intro?: ReactNode; children: ReactNode; ornament?: string }) {
  const orn = getOrnament(ornament);
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="grain relative hidden overflow-hidden bg-night text-paper lg:block" aria-hidden>
        {orn ? <OrnamentSvg ornament={orn} colors={{ ink: "#d8c39b", accent: "#b08d57", fill: "transparent" }} className="absolute left-1/2 top-1/2 w-[70%] -translate-x-1/2 -translate-y-1/2 opacity-25" /> : null}
        <div className="absolute inset-x-12 bottom-12">
          <p className="font-serif text-3xl italic leading-snug text-paper/80">“Một tấm thiệp đẹp không chỉ báo tin. Nó mở đầu cho ký ức.”</p>
        </div>
      </aside>
      <div className="flex items-center justify-center px-5 pb-16 pt-28 md:px-10">
        <div className="w-full max-w-md">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.02]">{title}</h1>
          {intro ? <div className="mt-4 text-ink-soft">{intro}</div> : null}
          <div className="mt-10">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function safeNext(next: string | null | undefined, fallback = "/tai-khoan"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
