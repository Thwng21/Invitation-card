"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Sticky header that hides on scroll down and returns on scroll up. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setHidden(y > 240 && y > last);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-700 ease-[var(--ease-out-expo)] ${hidden ? "-translate-y-full" : "translate-y-0"} ${scrolled ? "border-b border-line/70 bg-paper/88 backdrop-blur-md" : "border-b border-transparent bg-transparent"}`}
    >
      {children}
    </header>
  );
}
