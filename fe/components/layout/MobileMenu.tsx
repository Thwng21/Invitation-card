"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { NAV } from "@/lib/site";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="grid size-10 place-items-center rounded-full hover:bg-ink/5 lg:hidden" aria-label={open ? "Đóng menu" : "Mở menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="relative block h-3 w-5">
          <span className={`absolute left-0 top-0 h-px w-full bg-ink transition-transform duration-500 ${open ? "translate-y-1.5 rotate-45" : ""}`} />
          <span className={`absolute bottom-0 left-0 h-px w-full bg-ink transition-transform duration-500 ${open ? "-translate-y-1.5 -rotate-45" : ""}`} />
        </span>
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-x-0 top-[4.25rem] bottom-0 z-40 overflow-y-auto bg-paper px-6 pb-12 pt-8 lg:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            <nav aria-label="Menu di động" className="flex flex-col">
              {NAV.map((n, i) => (
                <motion.div key={n.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05, duration: 0.6 }}>
                  <Link href={n.href} className="block border-b border-line py-5 font-display text-4xl">
                    {n.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="mt-10 flex gap-6 text-sm text-ink-soft">
              <Link href="/tai-khoan">Tài khoản</Link>
              <Link href="/yeu-thich">Yêu thích</Link>
              <Link href="/gio-hang">Giỏ hàng</Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
