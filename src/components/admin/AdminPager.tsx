import Link from "next/link";

export function AdminPager({ page, total, perPage, base, params }: { page: number; total: number; perPage: number; base: string; params?: URLSearchParams }) {
  const pages = Math.ceil(total / perPage);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams(params);
    if (p > 1) sp.set("page", String(p));
    else sp.delete("page");
    const s = sp.toString();
    return s ? `${base}?${s}` : base;
  };
  const cls = "inline-flex h-9 items-center rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold hover:border-gray-900";
  return (
    <nav className="mt-4 flex items-center justify-between gap-2" aria-label="Pages (पेज)">
      {page > 1 ? <Link href={href(page - 1)} className={cls}>← Previous (पिछला)</Link> : <span />}
      <span className="text-sm text-gray-600">Page (पेज) {page} / {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className={cls}>Next (अगला) →</Link> : <span />}
    </nav>
  );
}
