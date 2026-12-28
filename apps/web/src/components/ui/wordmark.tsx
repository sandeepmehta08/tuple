import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

/* Brand. "(tuple)" set in Geist Mono, with orange brackets. */

export interface WordmarkProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** Font size in px. Default 22. */
  size?: number;
  /** White, for dark surfaces. */
  inverse?: boolean;
}

export function Wordmark({ size = 22, inverse = false, className, style, ...rest }: WordmarkProps) {
  return (
    <span className={cn("wordmark", inverse && "wordmark--inverse", className)} style={{ fontSize: size, ...style }} {...rest}>
      <span className="wordmark__p">(</span>tuple<span className="wordmark__p">)</span>
    </span>
  );
}

/** Compact mark for tight spaces: "(t)". Decorative, so pair it with a label. */
export function Mark({ size = 18, className, style, ...rest }: Omit<ComponentPropsWithoutRef<"span">, "children"> & { size?: number }) {
  return (
    <span aria-hidden="true" className={cn("wordmark", className)} style={{ fontSize: size, ...style }} {...rest}>
      <span className="wordmark__p">(</span>t<span className="wordmark__p">)</span>
    </span>
  );
}
