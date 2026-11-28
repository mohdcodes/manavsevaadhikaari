import Link from "next/link";
import { LogoMark } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="min-h-[70dvh] grid place-items-center px-4 text-center">
      <div>
        <LogoMark className="h-16 w-16 mx-auto" />
        <p className="mt-6 font-serif text-6xl font-extrabold text-brand">404</p>
        <h1 className="mt-2 font-serif text-2xl font-bold">यह पेज नहीं मिला</h1>
        <p className="mt-2 text-muted">हो सकता है खबर हटा दी गई हो या लिंक गलत हो।</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="bg-ink text-white px-5 py-2.5 font-semibold">होम पेज</Link>
          <Link href="/latest" className="border border-ink px-5 py-2.5 font-semibold">ताज़ा खबरें</Link>
        </div>
      </div>
    </div>
  );
}
