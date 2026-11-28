<div align="center">

<img src="public/brand/logo-wide.png" alt="मानवसेवा अधिकारी" width="480" />

# मानवसेवा अधिकारी · Manav Seva Adhikari

**सत्य • सेवा • समाज के साथ**

A fast, SEO-ready Hindi news website with its own newsroom admin panel.
Built with Next.js 16 and Supabase.

[![License: MIT](https://img.shields.io/badge/License-MIT-red.svg)](LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Storage-3ECF8E?logo=supabase&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)

</div>

---

## Features

### Public website (Hindi)

- Home page with featured story, breaking-news ticker and section blocks
- Sections with sub-types (e.g. क्राइम → साइबर क्राइम), tags, search, latest news, videos
- Article pages with cover photo, YouTube or uploaded video, photo gallery, share buttons (WhatsApp, Facebook, X) and moderated comments
- Contact, advertise, about, editorial policy, grievance (IT Rules 2021), privacy and terms pages
- Ad slots: header, home middle, sidebar, inside articles — with start/end dates

### Newsroom admin panel (`/admin`, English with Hindi labels)

- Dashboard with publishing and reader stats
- Rich-text story editor: headline, summary, cover photo, gallery, YouTube / uploaded video, tags, location, scheduling, breaking/featured flags, unsaved-changes warning, `Ctrl+S` to save
- Media library: drag-and-drop upload, automatic WebP compression for photos, resumable uploads for large videos
- Deleting a story also removes its photos and videos from storage (files still used elsewhere are kept)
- Sections manager, comment moderation, contact-message inbox, ads manager
- Team management with two roles: **admin** (everything) and **editor** (news, media, comments, messages, ads)
- Site settings: phone, WhatsApp, email, social links, legal details

### SEO and AI discoverability

- Per-page metadata, canonical URLs, Open Graph / Twitter cards and a default share image
- Structured data: `NewsMediaOrganization`, `WebSite` with search, `NewsArticle`, `BreadcrumbList`
- `sitemap.xml`, Google News `news-sitemap.xml`, RSS `feed.xml`
- `robots.txt` that explicitly welcomes search engines and AI assistants (Googlebot, Bingbot, GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended and more)
- [`/llms.txt`](https://llmstxt.org) — a plain-text site map for AI tools

## Tech stack

| Layer | Choice |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Actions, Turbopack) |
| UI | React 19, Tailwind CSS 4, lucide-react icons, Tiptap editor |
| Database, auth, files | [Supabase](https://supabase.com) — Postgres with Row Level Security, Auth, Storage |
| Validation / safety | zod, sanitize-html |

## Project structure

```
src/
  app/
    (site)/          public website pages
    admin/           admin panel (login, dashboard, news, sections, media, …)
    actions/         server actions (admin + public forms)
    api/             view counter endpoint
    feed.xml/ llms.txt/ news-sitemap.xml/ robots.ts sitemap.ts
  components/
    admin/           admin UI (editor, media picker, managers)
    site/            public UI (header, cards, sidebar, …)
  lib/               data access, auth, Supabase clients, helpers
  proxy.ts           session refresh + /admin guard
supabase/migrations/ database schema, security policies, seed data
scripts/             one-off setup scripts (database, first admin)
```

## Getting started

### 1. Requirements

- Node.js 20 or newer
- A free [Supabase](https://supabase.com) project

### 2. Install

```bash
git clone https://github.com/mohdcodes/manavsevaadhikaari.git
cd manavsevaadhikaari
npm install
cp .env.example .env.local
```

### 3. Configure `.env.local`

| Variable | Where to find it | Exposed to browser? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → Publishable key | yes |
| `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys → Secret key | **no — server only** |
| `NEXT_PUBLIC_SITE_URL` | Your public domain, e.g. `https://example.com` | yes |
| `DATABASE_URL` | Supabase → Connect → Session pooler (only for `npm run db:setup`) | no |
| `TRUSTED_IP_HEADER` | Header your host sets with the visitor IP: `true-client-ip` (Render, default) or `x-real-ip` (Vercel) | no |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Google Search Console / Bing Webmaster Tools (optional) | yes |

### 4. Create the database

Either paste `supabase/migrations/0001_init.sql` into the Supabase **SQL Editor** and run it, or run:

```bash
npm run db:setup      # needs DATABASE_URL (+ SUPABASE_CA_PATH, or ALLOW_INSECURE_TLS=1)
```

This creates all tables, Row Level Security policies, the `media` storage bucket and starter sections.

### 5. Create the first admin

```bash
npm run admin:create -- you@example.com "Your Name"
```

A temporary password is printed once — change it after logging in (**Settings → Change password**). After that, admins can add more team members from **Team** in the panel.

### 6. Run

```bash
npm run dev           # http://localhost:3000  (admin: /admin)
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run db:setup` | Apply all SQL migrations and verify the result |
| `npm run admin:create -- <email> "<name>"` | Create or promote an admin account |
| `npm run keep-alive -- <site-url> [seconds]` | Ping `/api/health` on an interval to keep a free host awake |

## Deployment

### Render (recommended setup)

The repo includes a [`render.yaml`](render.yaml) Blueprint.

1. In Render: **New → Blueprint**, connect GitHub and pick this repository.
2. Fill in the values Render asks for: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL` (your final domain, e.g. `https://example.com`). The verification codes are optional.
3. Click **Apply**. The first build takes a few minutes; the site appears at `https://<service>.onrender.com`.
4. Add your domain under **Settings → Custom Domains**, add the DNS records Render shows at your domain registrar, and wait for the certificate.
5. If `NEXT_PUBLIC_SITE_URL` changes, redeploy: `NEXT_PUBLIC_*` values are baked in at build time.

`DATABASE_URL` is not needed at runtime — never add it to the host.

### Other hosts

Any Node 20+ host works (`npm ci && npm run build`, then `npm start`). On Vercel set `TRUSTED_IP_HEADER=x-real-ip`.

### Keeping a free instance awake

Render's free plan sleeps after 15 minutes without traffic (the next visitor waits ~50 s), and Supabase's free plan pauses after 7 idle days. `/api/health` answers with a tiny database read, so pinging it every 5–10 minutes keeps both awake:

- **24/7 (recommended):** create a free job at [cron-job.org](https://cron-job.org) or a monitor at [UptimeRobot](https://uptimerobot.com) for `https://your-site/api/health`, every 5 minutes.
- **From your own computer** (only while it is on): `npm run keep-alive -- https://your-site.onrender.com 300` (the last number is seconds).

### After the first deploy

Submit `https://your-domain/sitemap.xml` and `/news-sitemap.xml` in Google Search Console and Bing Webmaster Tools (Bing powers ChatGPT search).

## Security

Access control lives in the database (Row Level Security), so even a leaked publishable key cannot read drafts or write data. See [SECURITY.md](SECURITY.md) for details and how to report a vulnerability.

## License

The source code is released under the [MIT License](LICENSE).
The name **मानवसेवा अधिकारी / Manav Seva Adhikari**, its logo, and all published news content are **not** covered by the MIT license and remain the property of their owners.
