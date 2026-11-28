const IST = "Asia/Kolkata";

/** "28 नवंबर 2026, 02:15 PM" in IST regardless of server timezone. */
export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("hi-IN", {
    timeZone: IST,
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("hi-IN", {
    timeZone: IST,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export function todayLong() {
  return new Intl.DateTimeFormat("hi-IN", {
    timeZone: IST,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

/** "5 मिनट पहले" style. Falls back to a date after 7 days. */
export function timeAgo(iso: string | null | undefined) {
  if (!iso) return "";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "अभी-अभी";
  if (diff < 3600) return `${Math.floor(diff / 60)} मिनट पहले`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} घंटे पहले`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} दिन पहले`;
  return formatDate(iso);
}

export function formatPhone(p: string) {
  const d = p.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `${d.slice(0, 5)}-${d.slice(5)}` : p;
}

export function readingMinutes(html: string) {
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function stripHtml(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Wall-clock helpers, kept out of component bodies for the React purity lint. */
export const daysAgoIso = (days: number) => new Date(Date.now() - days * 86400_000).toISOString();
export const isFuture = (iso: string | null | undefined) => Boolean(iso) && new Date(iso!).getTime() > Date.now();
