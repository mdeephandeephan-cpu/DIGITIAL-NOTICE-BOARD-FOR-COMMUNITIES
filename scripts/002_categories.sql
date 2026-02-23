-- Create categories table
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  color text default '#2563eb',
  created_at timestamptz default now()
);

alter table public.categories enable row level security;

-- All authenticated users can view categories
create policy "categories_select_all" on public.categories
  for select to authenticated using (true);

-- Only admins can manage categories
create policy "categories_insert_admin" on public.categories
  for insert to authenticated with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "categories_update_admin" on public.categories
  for update to authenticated using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "categories_delete_admin" on public.categories
  for delete to authenticated using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
