import Image from "next/image";
import clsx from "clsx";
import { SITE_NAME } from "@/lib/env";

/**
 * Brand assets (generated from public/brand/logo-source.png):
 *   /brand/logo-wide.png  full logo, 1200×448, transparent background
 *   /logo.png             emblem only, 512×512, transparent background
 */

/** Round emblem — globe, people and pen nib. */
export function LogoMark({ className, title = SITE_NAME }: { className?: string; title?: string }) {
  return (
    <Image
      src="/logo.png"
      alt={title}
      width={512}
      height={512}
      className={clsx("object-contain", className)}
    />
  );
}

type Variant = "nameplate" | "compact" | "light";

/** Full logo. Transparent artwork with black + red lettering: on dark backgrounds use variant "light" (white card). */
export function Logo({ variant = "compact", className }: { variant?: Variant; className?: string }) {
  const size =
    variant === "nameplate"
      ? "h-24 sm:h-28 lg:h-32"
      : variant === "light"
        ? "h-20"
        : "h-10";
  return (
    <span className={clsx("inline-flex items-center", variant === "light" && "rounded-md bg-white px-3 py-2", className)}>
      <Image
        src="/brand/logo-wide.png"
        alt={SITE_NAME}
        width={1200}
        height={448}
        priority={variant === "nameplate"}
        sizes={variant === "nameplate" ? "340px" : variant === "light" ? "210px" : "110px"}
        className={clsx("w-auto", size)}
      />
    </span>
  );
}
