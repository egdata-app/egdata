import { useCallback, useEffect, useRef, useState } from "react";
import NumberFlow, { type Format } from "@number-flow/react";
import { cn } from "@/lib/utils";
import { useInView, usePrefersReducedMotion } from "./use-in-view";

export interface AnimatedStatProps {
  value: number;
  format?: Format;
  locales?: Intl.LocalesArgument;
  prefix?: string;
  suffix?: string;
  animated?: boolean;
  className?: string;
}

export function AnimatedStat({
  value,
  format,
  locales,
  prefix,
  suffix,
  animated = true,
  className,
}: AnimatedStatProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const shouldAnimate = animated && !prefersReducedMotion;
  const { ref: inViewRef, inView } = useInView({ threshold: 0.2, once: true });
  const elementRef = useRef<HTMLSpanElement | null>(null);
  const [stagedZero, setStagedZero] = useState(false);

  const setRefs = useCallback(
    (node: HTMLSpanElement | null) => {
      elementRef.current = node;
      inViewRef(node);
    },
    [inViewRef],
  );

  useEffect(() => {
    if (!shouldAnimate || inView || typeof window === "undefined") {
      return;
    }

    const rect = elementRef.current?.getBoundingClientRect();
    const isInitiallyVisible =
      rect !== undefined && rect.top < window.innerHeight && rect.bottom > 0;

    if (isInitiallyVisible) {
      return;
    }

    // Offscreen on initial mount: stage at 0 on next frame so it rolls up when scrolled into view.
    const frame = window.requestAnimationFrame(() => setStagedZero(true));
    return () => window.cancelAnimationFrame(frame);
  }, [shouldAnimate, inView]);

  const displayValue = !shouldAnimate || inView || !stagedZero ? value : 0;

  return (
    <span ref={setRefs} className="inline-flex items-baseline">
      <NumberFlow
        value={displayValue}
        locales={locales}
        format={format}
        prefix={prefix}
        suffix={suffix}
        animated={shouldAnimate}
        respectMotionPreference
        willChange={shouldAnimate}
        className={cn("tabular-nums", className)}
      />
    </span>
  );
}
