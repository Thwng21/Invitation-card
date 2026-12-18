"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Fades/rises content into view once. Respects reduced motion. */
export function Reveal({ children, delay = 0, y = 28, className, as = "div" }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "section" | "li" | "article" }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 1.1, ease: EASE, delay }}
    >
      {children}
    </Tag>
  );
}

const lineVariants: Variants = {
  hidden: { y: "110%" },
  show: (i: number) => ({ y: "0%", transition: { duration: 1.2, ease: EASE, delay: 0.08 * i } }),
};

/** Headline whose lines rise from behind a mask, line by line. */
export function SplitLines({ lines, className, lineClassName = "", startDelay = 0, inView = false }: { lines: ReactNode[]; className?: string; lineClassName?: string; startDelay?: number; inView?: boolean }) {
  const reduce = useReducedMotion();
  const trigger = inView ? { whileInView: "show" as const, viewport: { once: true } } : { animate: "show" as const };
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span className={`block ${lineClassName}`} custom={i + startDelay * 10} variants={lineVariants} initial={reduce ? false : "hidden"} {...trigger}>
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
