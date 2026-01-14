/**
 * @file index.tsx
 * @input Framer Motion config, React children
 * @output Shared motion primitives, helpers, and defaults for Nextjs routes
 * @pos App / Nextjs Motion
 * @invariant Reduced-motion preferences are respected
 */
"use client";

import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  type Transition,
  type Variants,
} from "framer-motion";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

export const motionEasings = {
  ritual: [0.22, 1, 0.36, 1] as const,
  drift: [0.16, 1, 0.3, 1] as const,
};

export const baseTransition: Transition = {
  duration: 0.6,
  ease: motionEasings.ritual,
};

export const slowTransition: Transition = {
  duration: 0.9,
  ease: motionEasings.drift,
};

export const pageVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.12,
    },
  },
};

export const sectionVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0 },
};

export const containerVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.08,
    },
  },
};

export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1 },
};

export const panelVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.98 },
};

export const listVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

export const listItemVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

export const useReducedMotion = (): boolean => {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === "undefined" || !("matchMedia" in window)) {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !("matchMedia" in window)) {
      return;
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReduced(media.matches);
    update();

    if ("addEventListener" in media) {
      media.addEventListener("change", update);
      return () => {
        media.removeEventListener("change", update);
      };
    }

    if ("addListener" in media) {
      media.addListener(update);
      return () => {
        media.removeListener(update);
      };
    }

    return;
  }, []);

  return prefersReduced;
};

export function MotionRoot(props: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <MotionConfig
      reducedMotion={reducedMotion ? "always" : "never"}
      transition={baseTransition}
    >
      <LazyMotion features={domAnimation}>{props.children}</LazyMotion>
    </MotionConfig>
  );
}

export { AnimatePresence, m };
