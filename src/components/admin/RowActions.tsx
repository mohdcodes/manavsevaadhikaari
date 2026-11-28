"use client";

import { deleteComment, deleteMessage, moderateComment, setMessageRead } from "@/app/actions/admin";
import { Button, useAction } from "@/components/admin/ui";

export function CommentActions({ id, status }: { id: number; status: "pending" | "approved" | "spam" }) {
  const { pending, run } = useAction();
  return (
    <div className="flex flex-wrap gap-1.5">
      {status !== "approved" && (
        <Button size="sm" disabled={pending} onClick={() => run(() => moderateComment(id, "approved"), { success: "Comment approved (कमेंट मंज़ूर)" })}>Approve (मंज़ूर करें)</Button>
      )}
      {status === "approved" && (
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => moderateComment(id, "pending"), { success: "Comment hidden (कमेंट छिपा दिया)" })}>Hide (छिपाएं)</Button>
      )}
      {status !== "spam" && (
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => moderateComment(id, "spam"), { success: "Marked as spam (स्पैम में डाला)" })}>Spam (स्पैम)</Button>
      )}
      <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => deleteComment(id), { confirm: "Delete comment? (कमेंट मिटाएं?)", success: "Comment deleted (कमेंट मिटा दिया)" })}>Delete (मिटाएं)</Button>
    </div>
  );
}

export function MessageActions({ id, isRead }: { id: number; isRead: boolean }) {
  const { pending, run } = useAction();
  return (
    <div className="flex gap-1.5">
      <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => setMessageRead(id, !isRead))}>
        {isRead ? "Mark unread (नया मार्क करें)" : "Mark read (पढ़ लिया)"}
      </Button>
      <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => deleteMessage(id), { confirm: "Delete message? (संदेश मिटाएं?)", success: "Message deleted (संदेश मिटा दिया)" })}>Delete (मिटाएं)</Button>
    </div>
  );
}
