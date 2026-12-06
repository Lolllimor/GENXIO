-- Landing-page videos, uploaded to Cloudinary from the admin.
-- The video file lives on Cloudinary; this table stores its address and the details shown on the site.
-- Safe to run more than once.

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text,
  public_id text not null,           -- Cloudinary public id (used to delete the file)
  video_url text not null,           -- Cloudinary secure URL
  duration numeric,                  -- seconds
  width integer,
  height integer,
  bytes bigint,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.videos enable row level security;

drop policy if exists "anyone can read published videos" on public.videos;
create policy "anyone can read published videos"
  on public.videos for select
  using (published = true);

drop policy if exists "admins manage videos" on public.videos;
create policy "admins manage videos"
  on public.videos for all
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.videos to anon, authenticated;

notify pgrst, 'reload schema';
