import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ReactNode } from "react";
import { useLocation } from "react-router-dom";

interface Props {
  children: ReactNode;
}

/**
 * Instant route transitions — no exit wait, tiny fade only.
 * Previously used mode="wait" which delayed mount of the next page
 * until the exit animation finished, causing a visible blink/lag on
 * sidebar navigation. Now enter/exit overlap and the fade is short.
 */
export default function AnimatedRoutes({ children }: Props) {
  const location = useLocation();
  const reduced = useReducedMotion();
  const routeKey = location.pathname.split("/").slice(0, 3).join("/") || "/";

  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={routeKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.12, ease: "linear" }}
        style={{ minHeight: "100%" }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
