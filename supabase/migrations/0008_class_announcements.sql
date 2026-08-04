-- Short dated notes staff can post per class, visible to parents/students
-- linked to that class (e.g. "bring safety glasses next week").
create table public.class_announcements (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id)
);

alter table public.class_announcements enable row level security;

create policy "logged in users can view class announcements"
  on public.class_announcements for select
  using (auth.uid() is not null);

create policy "staff can manage class announcements"
  on public.class_announcements for all
  using (public.is_staff())
  with check (public.is_staff());
