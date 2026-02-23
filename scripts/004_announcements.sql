-- Core announcements table
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  author_id uuid not null references public.profiles(id),
  category_id uuid references public.categories(id),
  community_id uuid references public.communities(id),
  priority text default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  is_pinned boolean default false,
  is_published boolean default false,
  scheduled_at timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  attachments jsonb default '[]',
  tags text[] default '{}',
  view_count integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.announcements enable row level security;

-- Everyone can read published announcements
create policy "announcements_select_published" on public.announcements
  for select to authenticated using (
    is_published = true
    or author_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('admin', 'moderator')
    )
  );

-- Admins and moderators can create
create policy "announcements_insert_staff" on public.announcements
  for insert to authenticated with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('admin', 'moderator')
    )
  );

-- Author or admin can update
create policy "announcements_update_author" on public.announcements
  for update to authenticated using (
    author_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- Author or admin can delete
create policy "announcements_delete_author" on public.announcements
  for delete to authenticated using (
    author_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- Updated_at trigger
create or replace function public.update_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists announcements_updated_at on public.announcements;
create trigger announcements_updated_at
  before update on public.announcements
  for each row
  execute function public.update_updated_at();
