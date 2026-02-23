-- Bookmarks table
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  announcement_id uuid references public.announcements(id) on delete cascade,
  created_at timestamptz default now(),
  unique(user_id, announcement_id)
);

alter table public.bookmarks enable row level security;

create policy "bookmarks_select_own" on public.bookmarks
  for select to authenticated using (auth.uid() = user_id);

create policy "bookmarks_insert_own" on public.bookmarks
  for insert to authenticated with check (auth.uid() = user_id);

create policy "bookmarks_delete_own" on public.bookmarks
  for delete to authenticated using (auth.uid() = user_id);

-- Push notification subscriptions
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  endpoint text not null,
  keys jsonb not null,
  created_at timestamptz default now()
);

alter table public.push_subscriptions enable row level security;

create policy "push_select_own" on public.push_subscriptions
  for select to authenticated using (auth.uid() = user_id);

create policy "push_insert_own" on public.push_subscriptions
  for insert to authenticated with check (auth.uid() = user_id);

create policy "push_delete_own" on public.push_subscriptions
  for delete to authenticated using (auth.uid() = user_id);
