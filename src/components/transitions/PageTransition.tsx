import { motion, useReducedMotion } from "framer-motion";
import { ReactNode } from "react";
import {
  DEFAULT_TRANSITION,
  PageTransitionOptions,
  pageVariants,
} from "./pageVariants";

interface Props extends PageTransitionOptions {
  children: ReactNode;
  className?: string;
}

/**
 * Wrap a page's root element in this to opt into a specific transition
 * (overrides the route-level default in <AnimatedRoutes />).
 *
 * Hardware-accelerated (transform/opacity only) and respects
 * `prefers-reduced-motion`.
 */
export default function PageTransition({
  children,
  className,
  type = DEFAULT_TRANSITION.type,
  duration = DEFAULT_TRANSITION.duration,
  ease = DEFAULT_TRANSITION.ease,
}: Props) {
  const reduced = useReducedMotion();
  const variants = pageVariants[reduced ? "fade" : type];

  return (
    <motion.div
      className={className}
      initial="initial"
      animate="animate"
      exit="exit"
      variants={variants}
      transition={{ duration: reduced ? 0 : duration, ease }}
      style={{
        willChange: "transform, opacity",
        transformOrigin: "center center",
        backfaceVisibility: "hidden",
      }}
    >
      {children}
    </motion.div>
  );
}
