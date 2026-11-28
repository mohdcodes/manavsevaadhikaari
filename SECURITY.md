# Security Policy

## Reporting a vulnerability

Please **do not open a public GitHub issue** for security problems.

Email the maintainers privately (see the contact details on the live website's
Contact page) with:

- a description of the issue and its impact,
- steps to reproduce,
- any proof-of-concept code.

You will get an acknowledgement within 7 days. Please give us a reasonable
amount of time to fix the issue before disclosing it publicly.

## How the project is secured

- **Database access is enforced by Postgres Row Level Security (RLS).** Every
  table has policies; anonymous visitors can only read published content.
  Staff permissions (`admin` / `editor`) are checked in the database itself,
  not only in the app.
- **Secrets never reach the browser.** Only `NEXT_PUBLIC_*` variables are
  exposed to the client. `SUPABASE_SECRET_KEY` and `DATABASE_URL` are
  server-only and must never be committed (`.env*` is git-ignored).
- **Article HTML is sanitised** on save (`sanitize-html`) before it is stored
  and rendered.
- **Public forms** (comments, contact) use a honeypot, a minimum fill time and
  per-IP rate limits; comments are moderated before they appear.

## If a secret leaks

Rotate it immediately in the Supabase dashboard
(Project Settings → API Keys), update `.env.local` / your hosting provider's
environment variables, and redeploy.
