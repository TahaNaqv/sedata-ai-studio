import { Link } from "@tanstack/react-router";

export function Brand({ href = "/", dark = false }: { href?: "/" | "/dashboard"; dark?: boolean }) {
  return (
    <Link to={href} className={`inline-flex items-center gap-2.5 ${dark ? "text-primary-foreground" : "text-foreground"}`} aria-label="Sedata.AI home">
      <svg viewBox="0 0 34 34" className="h-8 w-8 text-primary" aria-hidden="true">
        <path d="M9 10.5 24.5 8M9 10.5l16 13M25 8l-.5 15.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="9" cy="10.5" r="4" fill="currentColor" />
        <circle cx="25" cy="8" r="4" fill="currentColor" />
        <circle cx="24.5" cy="23.5" r="4" fill="currentColor" />
      </svg>
      <span className="font-display text-[19px] font-bold">Sedata<span className="text-primary">.AI</span></span>
    </Link>
  );
}