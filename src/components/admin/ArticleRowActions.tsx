"use client";

import Link from "next/link";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { deleteArticle, setArticleStatus, toggleArticleFlag } from "@/app/actions/admin";
import { Button, useAction } from "@/components/admin/ui";

export function ArticleRowActions({
  id, slug, status, isBreaking, isFeatured, canDelete,
}: { id: number; slug: string; status: "draft" | "published"; isBreaking: boolean; isFeatured: boolean; canDelete: boolean }) {
  const { pending, run } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Link href={`/admin/articles/${id}`} className="inline-flex h-8 items-center gap-1 rounded-md border border-gray-300 bg-white px-3 text-sm font-semibold hover:border-gray-900">
        <Pencil className="h-3.5 w-3.5" /> Edit (एडिट)
      </Link>
      {status === "published" ? (
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => setArticleStatus(id, "draft"), { confirm: "This story will be removed from the website (moved to draft). Continue? (खबर वेबसाइट से हट जाएगी)", success: "Story moved to draft (खबर ड्राफ्ट में गई)" })}>
          Unpublish (ड्राफ्ट)
        </Button>
      ) : (
        <Button size="sm" disabled={pending} onClick={() => run(() => setArticleStatus(id, "published"), { success: "Story published (खबर प्रकाशित हुई)" })}>
          Publish (प्रकाशित करें)
        </Button>
      )}
      <Button size="sm" variant={isBreaking ? "primary" : "ghost"} disabled={pending} title="Show in breaking ticker"
        onClick={() => run(() => toggleArticleFlag(id, "is_breaking", !isBreaking))}>
        Breaking (ब्रेकिंग)
      </Button>
      <Button size="sm" variant={isFeatured ? "primary" : "ghost"} disabled={pending} title="Featured on home page"
        onClick={() => run(() => toggleArticleFlag(id, "is_featured", !isFeatured))}>
        Featured (मुख्य)
      </Button>
      {status === "published" && (
        <a href={`/news/${slug}`} target="_blank" rel="noopener" title="View on website (वेबसाइट पर देखें)" aria-label="View on website (वेबसाइट पर देखें)" className="grid h-8 w-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100">
          <ExternalLink className="h-4 w-4" />
        </a>
      )}
      {canDelete && (
        <button type="button" disabled={pending} title="Delete permanently (हमेशा के लिए मिटाएं)" aria-label="Delete (मिटाएं)"
          onClick={() => run(() => deleteArticle(id), { confirm: "This story will be permanently deleted. Are you sure? (खबर हमेशा के लिए मिट जाएगी)", success: "Story deleted (खबर मिटा दी गई)" })}
          className="grid h-8 w-8 place-items-center rounded-md text-red-700 hover:bg-red-50 disabled:opacity-50">
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
