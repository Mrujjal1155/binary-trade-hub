import type { Variants, Transition } from "framer-motion";

export type PageTransitionType =
  | "fade"
  | "slide"
  | "slide-up"
  | "zoom"
  | "scale"
  | "flip"
  | "none";

export interface PageTransitionOptions {
  type?: PageTransitionType;
  duration?: number;
  ease?: Transition["ease"];
}

export const DEFAULT_TRANSITION: Required<PageTransitionOptions> = {
  type: "fade",
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1], // "expo-out" — modern, elegant
};

// GPU-friendly variants: transform + opacity only.
export const pageVariants: Record<PageTransitionType, Variants> = {
  none: {
    initial: { opacity: 1 },
    animate: { opacity: 1 },
    exit: { opacity: 1 },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  slide: {
    initial: { opacity: 0, x: 24 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -24 },
  },
  "slide-up": {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -12 },
  },
  zoom: {
    initial: { opacity: 0, scale: 1.04 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.98 },
  },
  scale: {
    initial: { opacity: 0, scale: 0.96 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.98 },
  },
  flip: {
    initial: { opacity: 0, rotateX: -8, y: 8 },
    animate: { opacity: 1, rotateX: 0, y: 0 },
    exit: { opacity: 0, rotateX: 6, y: -6 },
  },
};

// Choose a sensible per-route transition. Admin = fade (data heavy),
// auth = scale (focused), trading = slide-up (immersive).
export function pickTransitionForPath(pathname: string): PageTransitionType {
  if (pathname.startsWith("/admin")) return "fade";
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot") ||
    pathname.startsWith("/reset")
  )
    return "scale";
  if (pathname.startsWith("/trading") || pathname.startsWith("/tournament"))
    return "slide-up";
  return "fade";
}
