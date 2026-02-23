-- Create communities table
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

alter table public.communities enable row level security;

create policy "communities_select_all" on public.communities
  for select to authenticated using (true);

create policy "communities_insert_auth" on public.communities
  for insert to authenticated with check (auth.uid() = created_by);

create policy "communities_update_owner" on public.communities
  for update to authenticated using (auth.uid() = created_by);

create policy "communities_delete_owner" on public.communities
  for delete to authenticated using (auth.uid() = created_by);

-- Community members join table
create table if not exists public.community_members (
  id uuid primary key default gen_random_uuid(),
  community_id uuid references public.communities(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  joined_at timestamptz default now(),
  unique(community_id, user_id)
);

alter table public.community_members enable row level security;

create policy "members_select_all" on public.community_members
  for select to authenticated using (true);

create policy "members_insert_own" on public.community_members
  for insert to authenticated with check (auth.uid() = user_id);

create policy "members_delete_own" on public.community_members
  for delete to authenticated using (auth.uid() = user_id);
