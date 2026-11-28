"use client";

import { useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import { Placeholder } from "@tiptap/extensions";
import clsx from "clsx";
import {
  Bold, Italic, Underline, Heading2, Heading3, List, ListOrdered, Quote, Link2, Image as ImageIcon,
  Video as YoutubeIcon, Minus, Undo2, Redo2,
} from "lucide-react";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { parseYouTubeId } from "@/lib/youtube";

function Tool({ on, onClick, label, children }: { on?: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} aria-pressed={on}
      className={clsx("grid h-8 w-8 place-items-center rounded", on ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100")}>
      {children}
    </button>
  );
}

function Toolbar({ editor, onImage }: { editor: Editor; onImage: () => void }) {
  const c = () => editor.chain().focus();
  return (
    <div className="sticky top-14 lg:top-0 z-10 flex flex-wrap gap-0.5 border-b border-gray-200 bg-white p-1.5">
      <Tool label="Bold (बोल्ड)" on={editor.isActive("bold")} onClick={() => c().toggleBold().run()}><Bold className="h-4 w-4" /></Tool>
      <Tool label="Italic (इटैलिक)" on={editor.isActive("italic")} onClick={() => c().toggleItalic().run()}><Italic className="h-4 w-4" /></Tool>
      <Tool label="Underline (अंडरलाइन)" on={editor.isActive("underline")} onClick={() => c().toggleUnderline().run()}><Underline className="h-4 w-4" /></Tool>
      <span className="mx-1 w-px bg-gray-200" />
      <Tool label="Subheading (उपशीर्षक)" on={editor.isActive("heading", { level: 2 })} onClick={() => c().toggleHeading({ level: 2 }).run()}><Heading2 className="h-4 w-4" /></Tool>
      <Tool label="Small subheading (छोटा उपशीर्षक)" on={editor.isActive("heading", { level: 3 })} onClick={() => c().toggleHeading({ level: 3 }).run()}><Heading3 className="h-4 w-4" /></Tool>
      <Tool label="Bullet list (बुलेट सूची)" on={editor.isActive("bulletList")} onClick={() => c().toggleBulletList().run()}><List className="h-4 w-4" /></Tool>
      <Tool label="Numbered list (नंबर सूची)" on={editor.isActive("orderedList")} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></Tool>
      <Tool label="Quote (उद्धरण)" on={editor.isActive("blockquote")} onClick={() => c().toggleBlockquote().run()}><Quote className="h-4 w-4" /></Tool>
      <span className="mx-1 w-px bg-gray-200" />
      <Tool label="Link (लिंक)" on={editor.isActive("link")} onClick={() => {
        const prev = editor.getAttributes("link").href as string | undefined;
        const url = window.prompt("Link (https://…) — leave empty to remove", prev ?? "https://");
        if (url === null) return;
        if (!url || url === "https://") c().extendMarkRange("link").unsetLink().run();
        else c().extendMarkRange("link").setLink({ href: url }).run();
      }}><Link2 className="h-4 w-4" /></Tool>
      <Tool label="Photos (फोटो)" onClick={onImage}><ImageIcon className="h-4 w-4" /></Tool>
      <Tool label="YouTube video (YouTube वीडियो)" onClick={() => {
        const url = window.prompt("YouTube link (YouTube लिंक)");
        const id = parseYouTubeId(url);
        if (id) c().setYoutubeVideo({ src: `https://www.youtube.com/watch?v=${id}` }).run();
        else if (url) window.alert("Invalid YouTube link (YouTube लिंक सही नहीं है)");
      }}><YoutubeIcon className="h-4 w-4" /></Tool>
      <Tool label="Divider line (लाइन)" onClick={() => c().setHorizontalRule().run()}><Minus className="h-4 w-4" /></Tool>
      <span className="mx-1 w-px bg-gray-200" />
      <Tool label="Undo (वापस)" onClick={() => c().undo().run()}><Undo2 className="h-4 w-4" /></Tool>
      <Tool label="Redo (आगे)" onClick={() => c().redo().run()}><Redo2 className="h-4 w-4" /></Tool>
    </div>
  );
}

export function RichEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const [picker, setPicker] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ inline: false }),
      Youtube.configure({ nocookie: true, modestBranding: true, controls: true }),
      Placeholder.configure({ placeholder: "Write the full story here… (यहां पूरी खबर लिखें — first paragraph should carry the key point)" }),
    ],
    content: value,
    editorProps: { attributes: { class: "article-body max-w-none" } },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  if (!editor) return <div className="h-[420px] rounded-md border border-gray-300 bg-white" />;

  return (
    <div className="editor-surface rounded-md border border-gray-300 bg-white">
      <Toolbar editor={editor} onImage={() => setPicker(true)} />
      <EditorContent editor={editor} />
      <MediaPicker
        open={picker}
        onClose={() => setPicker(false)}
        onSelect={(items) => items.forEach((i) => editor.chain().focus().setImage({ src: i.url }).run())}
      />
    </div>
  );
}
