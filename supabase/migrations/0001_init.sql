-- =====================================================================
-- Manav Seva Adhikari — database schema
-- Run once in Supabase Dashboard → SQL Editor (or `supabase db push`).
-- Safe to re-run: uses IF NOT EXISTS / ON CONFLICT where possible.
-- =====================================================================

create schema if not exists private;

-- ---------------------------------------------------------------------
-- Staff (who may use the admin panel). Supabase Auth users that are NOT
-- in this table have zero write access, even if they manage to sign up.
-- ---------------------------------------------------------------------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '',
  role       text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

-- Helper checks live in the non-exposed `private` schema.
-- SECURITY DEFINER is needed so policies on `staff` itself do not recurse;
-- both functions only ever look at the caller's own auth.uid().
create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff s where s.user_id = (select auth.uid()));
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff s
    where s.user_id = (select auth.uid()) and s.role = 'admin'
  );
$$;

revoke all on function private.is_staff() from public;
revoke all on function private.is_admin() from public;
-- anon needs EXECUTE too: public-read policies (sections, articles, comments,
-- ads) call is_staff() for every visitor. For anon, auth.uid() is null, so
-- both functions simply return false. The `private` schema is not exposed
-- via the Data API, so these cannot be called directly over REST.
grant usage on schema private to anon, authenticated;
grant execute on function private.is_staff() to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Sections (खबरों के सेक्शन) — a section may have child "types"
-- e.g. क्राइम → साइबर क्राइम, लखनऊ क्राइम
-- ---------------------------------------------------------------------
create table if not exists public.sections (
  id           bigint generated always as identity primary key,
  name         text not null check (char_length(name) between 1 and 80),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description  text not null default '',
  parent_id    bigint references public.sections (id) on delete cascade,
  color        text not null default '#b4141e',
  sort_order   integer not null default 0,
  show_in_nav  boolean not null default true,
  show_on_home boolean not null default true,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);
create index if not exists sections_parent_idx on public.sections (parent_id);

-- ---------------------------------------------------------------------
-- Articles (खबरें)
-- ---------------------------------------------------------------------
create table if not exists public.articles (
  id            bigint generated always as identity primary key,
  title         text not null check (char_length(title) between 3 and 300),
  slug          text not null unique,
  summary       text not null default '',
  content       text not null default '',
  cover_url     text,
  cover_alt     text not null default '',
  cover_caption text not null default '',
  video_url     text,
  youtube_id    text check (youtube_id is null or youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  gallery       jsonb not null default '[]'::jsonb check (jsonb_typeof(gallery) = 'array'),
  section_id    bigint references public.sections (id) on delete set null,
  tags          text[] not null default '{}',
  location      text not null default '',
  author_id     uuid references auth.users (id) on delete set null,
  author_name   text not null default '',
  status        text not null default 'draft' check (status in ('draft', 'published')),
  is_breaking   boolean not null default false,
  is_featured   boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  views         bigint not null default 0,
  fts           tsvector generated always as (
                  to_tsvector('simple'::regconfig,
                    coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(location, ''))
                ) stored
);
create index if not exists articles_feed_idx     on public.articles (status, published_at desc);
create index if not exists articles_section_idx  on public.articles (section_id, published_at desc);
create index if not exists articles_breaking_idx on public.articles (published_at desc) where is_breaking;
create index if not exists articles_featured_idx on public.articles (published_at desc) where is_featured;
create index if not exists articles_fts_idx      on public.articles using gin (fts);
create index if not exists articles_tags_idx     on public.articles using gin (tags);
create index if not exists articles_author_idx   on public.articles (author_id);

-- Bump updated_at on edits, but NOT when only the view counter changes.
drop trigger if exists articles_updated_at on public.articles;
create trigger articles_updated_at
  before update on public.articles
  for each row
  when (old.views is not distinct from new.views)
  execute function private.set_updated_at();

-- View counter: only callable by the server (service role).
create or replace function public.increment_article_views(p_id bigint)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.articles set views = views + 1 where id = p_id and status = 'published';
$$;
revoke execute on function public.increment_article_views(bigint) from public, anon, authenticated;
grant execute on function public.increment_article_views(bigint) to service_role;

-- ---------------------------------------------------------------------
-- Comments (moderated). Inserted only by the server after validation.
-- ---------------------------------------------------------------------
create table if not exists public.comments (
  id         bigint generated always as identity primary key,
  article_id bigint not null references public.articles (id) on delete cascade,
  name       text not null check (char_length(name) between 2 and 60),
  body       text not null check (char_length(body) between 2 and 1000),
  status     text not null default 'pending' check (status in ('pending', 'approved', 'spam')),
  ip_hash    text,
  created_at timestamptz not null default now()
);
create index if not exists comments_article_idx on public.comments (article_id, created_at desc);
create index if not exists comments_status_idx  on public.comments (status, created_at desc);

-- ---------------------------------------------------------------------
-- Contact messages (संपर्क फॉर्म)
-- ---------------------------------------------------------------------
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  name       text not null,
  phone      text not null,
  email      text not null default '',
  subject    text not null default '',
  body       text not null,
  is_read    boolean not null default false,
  ip_hash    text,
  created_at timestamptz not null default now()
);
create index if not exists messages_created_idx on public.messages (created_at desc);

-- ---------------------------------------------------------------------
-- Ads (विज्ञापन) shown in fixed placements
-- ---------------------------------------------------------------------
create table if not exists public.ads (
  id         bigint generated always as identity primary key,
  title      text not null,
  image_url  text not null,
  link_url   text not null default '',
  placement  text not null check (placement in ('header', 'home_middle', 'sidebar', 'article')),
  is_active  boolean not null default true,
  starts_at  timestamptz,
  ends_at    timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Media library index (files themselves live in Storage bucket `media`)
-- ---------------------------------------------------------------------
create table if not exists public.media (
  id          bigint generated always as identity primary key,
  path        text not null unique,
  url         text not null,
  kind        text not null check (kind in ('image', 'video')),
  mime        text not null default '',
  size_bytes  bigint not null default 0,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists media_created_idx on public.media (created_at desc);
create index if not exists media_uploader_idx on public.media (uploaded_by);

-- ---------------------------------------------------------------------
-- Site settings — single row
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  id         smallint primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.staff         enable row level security;
alter table public.sections      enable row level security;
alter table public.articles      enable row level security;
alter table public.comments      enable row level security;
alter table public.messages      enable row level security;
alter table public.ads           enable row level security;
alter table public.media         enable row level security;
alter table public.site_settings enable row level security;

-- staff
drop policy if exists "staff: read self or admin" on public.staff;
create policy "staff: read self or admin" on public.staff for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "staff: admin insert" on public.staff;
create policy "staff: admin insert" on public.staff for insert to authenticated
  with check ((select private.is_admin()));
drop policy if exists "staff: admin update" on public.staff;
create policy "staff: admin update" on public.staff for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "staff: admin delete" on public.staff;
create policy "staff: admin delete" on public.staff for delete to authenticated
  using ((select private.is_admin()) and user_id <> (select auth.uid()));

-- sections
drop policy if exists "sections: public read active" on public.sections;
create policy "sections: public read active" on public.sections for select to anon, authenticated
  using (is_active or (select private.is_staff()));
drop policy if exists "sections: admin insert" on public.sections;
create policy "sections: admin insert" on public.sections for insert to authenticated
  with check ((select private.is_admin()));
drop policy if exists "sections: admin update" on public.sections;
create policy "sections: admin update" on public.sections for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "sections: admin delete" on public.sections;
create policy "sections: admin delete" on public.sections for delete to authenticated
  using ((select private.is_admin()));

-- articles
drop policy if exists "articles: public read published" on public.articles;
create policy "articles: public read published" on public.articles for select to anon, authenticated
  using ((status = 'published' and published_at <= now()) or (select private.is_staff()));
drop policy if exists "articles: staff insert" on public.articles;
create policy "articles: staff insert" on public.articles for insert to authenticated
  with check ((select private.is_staff()));
drop policy if exists "articles: staff update" on public.articles;
create policy "articles: staff update" on public.articles for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
drop policy if exists "articles: admin delete" on public.articles;
create policy "articles: admin delete" on public.articles for delete to authenticated
  using ((select private.is_admin()));

-- comments
drop policy if exists "comments: public read approved" on public.comments;
create policy "comments: public read approved" on public.comments for select to anon, authenticated
  using (status = 'approved' or (select private.is_staff()));
drop policy if exists "comments: staff update" on public.comments;
create policy "comments: staff update" on public.comments for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
drop policy if exists "comments: staff delete" on public.comments;
create policy "comments: staff delete" on public.comments for delete to authenticated
  using ((select private.is_staff()));

-- messages
drop policy if exists "messages: staff read" on public.messages;
create policy "messages: staff read" on public.messages for select to authenticated
  using ((select private.is_staff()));
drop policy if exists "messages: staff update" on public.messages;
create policy "messages: staff update" on public.messages for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
drop policy if exists "messages: staff delete" on public.messages;
create policy "messages: staff delete" on public.messages for delete to authenticated
  using ((select private.is_staff()));

-- ads
drop policy if exists "ads: public read running" on public.ads;
create policy "ads: public read running" on public.ads for select to anon, authenticated
  using (
    (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
    or (select private.is_staff())
  );
drop policy if exists "ads: staff insert" on public.ads;
create policy "ads: staff insert" on public.ads for insert to authenticated
  with check ((select private.is_staff()));
drop policy if exists "ads: staff update" on public.ads;
create policy "ads: staff update" on public.ads for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
drop policy if exists "ads: staff delete" on public.ads;
create policy "ads: staff delete" on public.ads for delete to authenticated
  using ((select private.is_staff()));

-- media
drop policy if exists "media: staff read" on public.media;
create policy "media: staff read" on public.media for select to authenticated
  using ((select private.is_staff()));
drop policy if exists "media: staff insert" on public.media;
create policy "media: staff insert" on public.media for insert to authenticated
  with check ((select private.is_staff()) and uploaded_by = (select auth.uid()));
drop policy if exists "media: staff delete" on public.media;
create policy "media: staff delete" on public.media for delete to authenticated
  using ((select private.is_staff()));

-- site_settings
drop policy if exists "settings: public read" on public.site_settings;
create policy "settings: public read" on public.site_settings for select to anon, authenticated
  using (true);
drop policy if exists "settings: admin update" on public.site_settings;
create policy "settings: admin update" on public.site_settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- =====================================================================
-- Data API grants (new tables are NOT auto-exposed on recent projects)
-- RLS above decides which rows each role actually sees.
-- =====================================================================
grant usage on schema public to anon, authenticated, service_role;
grant select on public.sections, public.articles, public.comments, public.ads, public.site_settings to anon;
grant select, insert, update, delete on
  public.staff, public.sections, public.articles, public.comments,
  public.messages, public.ads, public.media
  to authenticated;
grant select, update on public.site_settings to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- =====================================================================
-- Storage bucket for images & videos (public read via CDN URL)
-- =====================================================================
insert into storage.buckets (id, name, public, allowed_mime_types)
values (
  'media', 'media', true,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif',
        'video/mp4','video/webm','video/quicktime']
)
on conflict (id) do nothing;

drop policy if exists "media bucket: staff read" on storage.objects;
create policy "media bucket: staff read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select private.is_staff()));
drop policy if exists "media bucket: staff upload" on storage.objects;
create policy "media bucket: staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select private.is_staff()));
drop policy if exists "media bucket: staff update" on storage.objects;
create policy "media bucket: staff update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select private.is_staff()))
  with check (bucket_id = 'media' and (select private.is_staff()));
drop policy if exists "media bucket: staff delete" on storage.objects;
create policy "media bucket: staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select private.is_staff()));

-- =====================================================================
-- Seed: default settings + starter sections (edit/delete from admin)
-- =====================================================================
insert into public.site_settings (id, data) values (1, jsonb_build_object(
  'phone', '7275544010',
  'whatsapp', '917007549250',
  'email', 'noor.alam780@gmail.com',
  'address', 'लखनऊ, उत्तर प्रदेश, भारत',
  'tagline', 'सत्य • सेवा • समाज के साथ',
  'tickerFallback', jsonb_build_array(
    'अपनी खबर या विज्ञापन के लिए संपर्क करें: 72755-44010'
  ),
  'facebook', '', 'youtube', '', 'instagram', '', 'x', '',
  'editorName', '',
  'grievanceOfficer', '',
  'grievanceEmail', 'noor.alam780@gmail.com',
  'registration', ''
))
on conflict (id) do nothing;

insert into public.sections (name, slug, description, color, sort_order) values
  ('लखनऊ',          'lucknow',        'राजधानी लखनऊ की हर खबर',                  '#b4141e', 1),
  ('उत्तर प्रदेश',  'uttar-pradesh',  'प्रदेश के ज़िलों से खबरें',                 '#9a3412', 2),
  ('राजनीति',       'politics',       'सरकार, चुनाव और नीतियां',                   '#1e3a8a', 3),
  ('क्राइम',        'crime',          'अपराध और पुलिस कार्रवाई',                   '#7f1d1d', 4),
  ('दुर्घटना',      'accident',       'सड़क हादसे और आपात घटनाएं',                 '#c2410c', 5),
  ('देश',           'national',       'देश भर की बड़ी खबरें',                      '#0f766e', 6),
  ('अंतरराष्ट्रीय', 'international',  'दुनिया की खबरें',                           '#0369a1', 7),
  ('त्योहार',       'festivals',      'त्योहार, मेले और संस्कृति',                 '#b45309', 8),
  ('मनोरंजन',       'entertainment',  'फिल्म, टीवी और संगीत',                      '#6d28d9', 9),
  ('ज्ञान',         'knowledge',      'शिक्षा, सेहत, रोज़गार और सामान्य ज्ञान',     '#047857', 10),
  ('जन-समस्या',     'public-issues',  'आपके इलाके की आवाज़',                       '#374151', 11)
on conflict (slug) do nothing;

insert into public.sections (name, slug, description, parent_id, color, sort_order, show_in_nav, show_on_home)
select v.name, v.slug, '', p.id, p.color, v.sort_order, false, false
from (values
  ('लखनऊ क्राइम', 'lucknow-crime', 'crime', 1),
  ('साइबर क्राइम', 'cyber-crime',  'crime', 2),
  ('शिक्षा',       'education',    'knowledge', 1),
  ('सेहत',         'health',       'knowledge', 2),
  ('रोज़गार',      'jobs',         'knowledge', 3)
) as v(name, slug, parent_slug, sort_order)
join public.sections p on p.slug = v.parent_slug
on conflict (slug) do nothing;
