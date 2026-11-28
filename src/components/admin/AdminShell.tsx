"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import {
  ExternalLink, FileText, FolderTree, Image as ImageIcon, LayoutDashboard, LogOut, Megaphone,
  Menu, MessageSquare, Inbox, Settings, Users, X, PlusCircle,
} from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { signOut } from "@/app/actions/admin";
import { ToastProvider } from "@/components/admin/ui";
import type { StaffSession } from "@/lib/auth";

type Counts = { pendingComments: number; unreadMessages: number };

export function AdminShell({ staff, counts, children }: { staff: StaffSession; counts: Counts; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const isAdmin = staff.role === "admin";
  const nav = [
    { href: "/admin", label: "Dashboard (डैशबोर्ड)", Icon: LayoutDashboard, exact: true },
    { href: "/admin/articles", label: "News (खबरें)", Icon: FileText },
    { href: "/admin/sections", label: "Sections (सेक्शन)", Icon: FolderTree, adminOnly: true },
    { href: "/admin/media", label: "Media (मीडिया)", Icon: ImageIcon },
    { href: "/admin/comments", label: "Comments (कमेंट्स)", Icon: MessageSquare, badge: counts.pendingComments },
    { href: "/admin/messages", label: "Messages (संदेश)", Icon: Inbox, badge: counts.unreadMessages },
    { href: "/admin/ads", label: "Ads (विज्ञापन)", Icon: Megaphone },
    { href: "/admin/team", label: "Team (टीम)", Icon: Users, adminOnly: true },
    { href: "/admin/settings", label: "Settings (सेटिंग्स)", Icon: Settings },
  ].filter((n) => !n.adminOnly || isAdmin);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 h-16 border-b border-white/10">
        <LogoMark className="h-9 w-9" />
        <div className="leading-tight">
          <div className="font-serif font-extrabold text-white">मानवसेवा अधिकारी</div>
          <div className="text-[11px] uppercase tracking-widest text-white/50">Admin</div>
        </div>
      </div>
      <div className="p-3">
        <Link href="/admin/articles/new" className="flex items-center justify-center gap-2 rounded-md bg-[#b4141e] py-2.5 font-semibold text-white hover:bg-[#8a0f17]">
          <PlusCircle className="h-4 w-4" /> New story (नई खबर)
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 space-y-0.5">
        {nav.map(({ href, label, Icon, exact, badge }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href}
              className={clsx("flex items-center gap-3 rounded-md px-3 py-2 text-[15px]", active ? "bg-white/10 text-white font-semibold" : "text-white/70 hover:bg-white/5 hover:text-white")}>
              <Icon className="h-4.5 w-4.5" />
              <span className="flex-1">{label}</span>
              {badge ? <span className="rounded-full bg-[#b4141e] px-1.5 text-xs font-bold text-white">{badge}</span> : null}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3 space-y-1">
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-white/70 hover:text-white">
          <ExternalLink className="h-4 w-4" /> View website (वेबसाइट देखें)
        </a>
        <div className="px-3 pt-2 text-xs text-white/50 truncate">{staff.name || staff.email} · {staff.role === "admin" ? "Admin (एडमिन)" : "Editor (एडिटर)"}</div>
        <form action={signOut}>
          <button className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-white/70 hover:text-white">
            <LogOut className="h-4 w-4" /> Log out (लॉग आउट)
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-gray-50 font-sans text-gray-900">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 bg-[#13213f] lg:block">{sidebar}</aside>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-label="Close (बंद करें)" />
            <aside className="absolute inset-y-0 left-0 w-64 bg-[#13213f]">
              <button onClick={() => setOpen(false)} className="absolute right-2 top-4 p-1 text-white/70" aria-label="Close (बंद करें)"><X className="h-5 w-5" /></button>
              {sidebar}
            </aside>
          </div>
        )}

        <div className="lg:pl-60">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-gray-200 bg-white px-4 lg:hidden">
            <button onClick={() => setOpen(true)} className="-ml-1 p-1" aria-label="Menu (मेन्यू)"><Menu className="h-6 w-6" /></button>
            <span className="font-serif font-extrabold">Admin Panel (एडमिन पैनल)</span>
            <Link href="/admin/articles/new" className="ml-auto rounded-md bg-[#b4141e] px-3 py-1.5 text-sm font-semibold text-white">+ News (खबर)</Link>
          </header>
          <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
