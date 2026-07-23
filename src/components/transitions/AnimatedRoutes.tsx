import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import {
  DEFAULT_TRANSITION,
  PageTransitionOptions,
  pageVariants,
  pickTransitionForPath,
} from "./pageVariants";

interface Props extends PageTransitionOptions {
  children: ReactNode;
}

/**
 * Global page-transition orchestrator. Wraps <Routes> and animates
 * whenever the pathname changes.
 *
 * - Uses `AnimatePresence mode="wait"` so exit finishes before enter.
 * - GPU-accelerated (transform + opacity).
 * - Respects `prefers-reduced-motion`.
 * - Per-route defaults (see pickTransitionForPath); override globally by
 *   passing `type` / `duration` / `ease` props.
 */
export default function AnimatedRoutes({
  children,
  type,
  duration = DEFAULT_TRANSITION.duration,
  ease = DEFAULT_TRANSITION.ease,
}: Props) {
  const location = useLocation();
  const reduced = useReducedMotion();

  const resolvedType = type ?? pickTransitionForPath(location.pathname);
  const variants = pageVariants[reduced ? "fade" : resolvedType];

  // Key on the first path segment so nested navigations (e.g. /trading?asset=…)
  // don't retrigger a full-page animation on every query change.
  const routeKey = location.pathname.split("/").slice(0, 3).join("/") || "/";

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={variants}
        transition={{ duration: reduced ? 0 : duration, ease }}
        // NOTE: intentionally no `perspective` / `will-change` here — those
        // create a containing block for `position: fixed` descendants, which
        // would break the mobile bottom nav and other fixed overlays.
        // framer-motion applies `will-change` internally only during the
        // active animation, which does not persistently trap fixed children.
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
