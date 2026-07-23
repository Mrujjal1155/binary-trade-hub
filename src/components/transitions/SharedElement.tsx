import { motion, MotionProps, useReducedMotion } from "framer-motion";
import { ElementType, ReactNode } from "react";

interface Props extends MotionProps {
  id: string;
  as?: ElementType;
  className?: string;
  children?: ReactNode;
}

/**
 * Shared-element (magic-move) transition primitive.
 *
 * Render two elements on different routes with the same `id` and framer-motion
 * will morph position/size between them.
 *
 * Example:
 *   <SharedElement id={`asset-${symbol}`} className="rounded-xl">…</SharedElement>
 */
export default function SharedElement({
  id,
  as = "div",
  className,
  children,
  ...rest
}: Props) {
  const reduced = useReducedMotion();
  const MotionTag = motion(as as ElementType) as ElementType;

  return (
    <MotionTag
      layoutId={reduced ? undefined : id}
      className={className}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: "transform" }}
      {...rest}
    >
      {children}
    </MotionTag>
  );
}
