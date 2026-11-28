-- =====================================================================
-- Hide ip_hash from the public API.
-- Anonymous visitors may read approved comments, but must not see the
-- hashed IP stored for rate limiting. Column-level grants enforce that;
-- staff (authenticated) and the server (service_role) keep full access.
-- Safe to re-run.
-- =====================================================================

revoke select on public.comments from anon;
grant select (id, article_id, name, body, status, created_at) on public.comments to anon;

-- anon never needs messages or media; RLS already returns no rows, but
-- remove the table privileges too (defence in depth).
revoke all on public.messages from anon;
revoke all on public.media from anon;
revoke all on public.staff from anon;
