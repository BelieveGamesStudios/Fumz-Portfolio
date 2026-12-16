-- Create creative_works table for motion graphics and videos
create table if not exists public.creative_works (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  work_type text not null default 'motion_graphics' check (work_type in ('motion_graphics', 'video')),
  media_source text not null default 'stream' check (media_source in ('stream', 'upload')),
  video_url text not null,
  thumbnail_url text,
  tags text[] not null default '{}'::text[],
  status text not null default 'published' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_creative_works_user_created
  on public.creative_works (user_id, created_at desc);

create index if not exists idx_creative_works_status_created
  on public.creative_works (status, created_at desc);

alter table public.creative_works enable row level security;

grant select on table public.creative_works to anon, authenticated;
grant insert, update, delete on table public.creative_works to authenticated;

drop policy if exists "creative_works_public_read" on public.creative_works;
create policy "creative_works_public_read"
  on public.creative_works for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "creative_works_select_own" on public.creative_works;
create policy "creative_works_select_own"
  on public.creative_works for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "creative_works_insert_own" on public.creative_works;
create policy "creative_works_insert_own"
  on public.creative_works for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "creative_works_update_own" on public.creative_works;
create policy "creative_works_update_own"
  on public.creative_works for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "creative_works_delete_own" on public.creative_works;
create policy "creative_works_delete_own"
  on public.creative_works for delete
  to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.creative_works is 'Motion graphics and video creative works with streaming links, direct uploads, and tool tags';
