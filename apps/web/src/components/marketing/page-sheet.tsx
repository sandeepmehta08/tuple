import { cn } from "@/lib/cn";

/** Inner-page rhythm: sections sit 80 / 112px apart. Home and pricing use full-width .screen sections instead. */
export function InnerSheet({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex flex-col gap-20 md:gap-28", className)}>{children}</div>;
}
