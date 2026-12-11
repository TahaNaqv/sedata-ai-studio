import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

/** Three connected nodes forming an “S”. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M21.5 9.5H13a3.5 3.5 0 0 0 0 7h6a3.5 3.5 0 0 1 0 7h-8.5"
        fill="none"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="21.5" cy="9.5" r="2.6" className="fill-coral" stroke="white" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="2.3" fill="white" />
      <circle cx="10.5" cy="23.5" r="2.6" fill="white" />
    </svg>
  );
}

export function Brand({
  to = "/",
  inverted = false,
  className,
}: {
  to?: "/" | "/dashboard";
  inverted?: boolean;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn("inline-flex items-center gap-2.5 rounded-md", className)}
      aria-label="Sedata.AI home"
    >
      <BrandMark />
      <span
        className={cn(
          "font-display text-lg font-extrabold tracking-tight",
          inverted ? "text-white" : "text-foreground",
        )}
      >
        Sedata<span className={inverted ? "text-white/70" : "text-primary"}>.AI</span>
      </span>
    </Link>
  );
}
