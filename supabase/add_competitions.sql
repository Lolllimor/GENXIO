-- Competitions shown on the homepage ("Where we've competed"), managed from the admin.
-- Also creates a public storage bucket for their artwork/logos (only admins can upload).
-- Safe to run more than once.

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'Scrims' check (kind in ('Scrims', 'Tournament')),
  subtitle text,
  image_url text,
  logo_url text,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.competitions enable row level security;

drop policy if exists "anyone can read published competitions" on public.competitions;
create policy "anyone can read published competitions"
  on public.competitions for select
  using (published = true);

drop policy if exists "admins manage competitions" on public.competitions;
create policy "admins manage competitions"
  on public.competitions for all
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.competitions to anon, authenticated;

-- Storage bucket for the images (public to read, admin-only to write)
insert into storage.buckets (id, name, public)
values ('competitions', 'competitions', true)
on conflict (id) do nothing;

drop policy if exists "public read competition images" on storage.objects;
create policy "public read competition images"
  on storage.objects for select
  using (bucket_id = 'competitions');

drop policy if exists "admins upload competition images" on storage.objects;
create policy "admins upload competition images"
  on storage.objects for insert
  with check (bucket_id = 'competitions' and public.is_admin());

drop policy if exists "admins update competition images" on storage.objects;
create policy "admins update competition images"
  on storage.objects for update
  using (bucket_id = 'competitions' and public.is_admin());

drop policy if exists "admins delete competition images" on storage.objects;
create policy "admins delete competition images"
  on storage.objects for delete
  using (bucket_id = 'competitions' and public.is_admin());

-- Starting list (only if the table is empty)
insert into public.competitions (name, kind, subtitle, image_url, logo_url, sort_order)
select * from (values
  ('NGN Scrims', 'Scrims', 'Naija Gaming Network', null, null, 1),
  ('Elites Scrims', 'Scrims', null, null, null, 2),
  ('Devil''s Playground', 'Tournament', null, null, '/competitions/devil-playground-clear.webp', 3),
  ('Battle Royale Africa Championship', 'Tournament', null, '/competitions/br-africa-championship.webp', null, 4)
) as seed(name, kind, subtitle, image_url, logo_url, sort_order)
where not exists (select 1 from public.competitions);

notify pgrst, 'reload schema';
