import clsx from "clsx";

/**
 * Emblem: a red seal carrying "मा" with a gold shirorekha (the Devanagari
 * headline bar) running across it — the bar is the brand's signature line.
 */
export function LogoMark({ className, title = "मानवसेवा अधिकारी" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title}>
      <circle cx="32" cy="32" r="31" fill="#b4141e" />
      <circle cx="32" cy="32" r="27.5" fill="none" stroke="#c9971c" strokeWidth="1.4" />
      <rect x="9" y="22.5" width="46" height="3.4" rx="1" fill="#c9971c" />
      <text
        x="32"
        y="47"
        textAnchor="middle"
        fontSize="27"
        fontWeight="800"
        fill="#ffffff"
        style={{ fontFamily: "var(--font-noto-serif-dev), 'Nirmala UI', 'Mangal', serif" }}
      >
        मा
      </text>
    </svg>
  );
}

type Variant = "nameplate" | "compact" | "light";

export function Logo({ variant = "compact", className }: { variant?: Variant; className?: string }) {
  if (variant === "nameplate") {
    return (
      <span className={clsx("inline-flex items-center gap-3 sm:gap-4", className)}>
        <LogoMark className="h-12 w-12 sm:h-16 sm:w-16 shrink-0" />
        <span className="flex flex-col leading-none">
          <span className="font-serif font-extrabold tracking-tight text-[2rem] sm:text-5xl lg:text-[3.6rem] text-ink">
            मानवसेवा <span className="text-brand">अधिकारी</span>
          </span>
        </span>
      </span>
    );
  }
  const light = variant === "light";
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-9 w-9 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className={clsx("font-serif font-extrabold text-[1.35rem] tracking-tight", light ? "text-white" : "text-ink")}>
          मानवसेवा <span className={light ? "text-gold" : "text-brand"}>अधिकारी</span>
        </span>
        <span className={clsx("mt-1 text-[10px] font-semibold tracking-[0.18em] uppercase", light ? "text-white/60" : "text-muted")}>
          Manav Seva Adhikari
        </span>
      </span>
    </span>
  );
}
