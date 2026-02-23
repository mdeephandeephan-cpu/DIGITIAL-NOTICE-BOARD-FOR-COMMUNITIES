-- Seed default categories
insert into public.categories (name, slug, description, color) values
  ('Academic', 'academic', 'Academic announcements and updates', '#2563eb'),
  ('Events', 'events', 'Campus events and activities', '#16a34a'),
  ('Sports', 'sports', 'Sports team updates and schedules', '#ea580c'),
  ('Club Activities', 'clubs', 'Student club announcements', '#8b5cf6'),
  ('Administration', 'admin', 'Administrative notices and policies', '#dc2626'),
  ('General', 'general', 'General campus notices', '#6b7280')
on conflict (name) do nothing;
