-- When the class term as a whole runs, separate from the individual
-- meeting dates below.
alter table public.programs add column if not exists start_date date;
alter table public.programs add column if not exists end_date date;

-- The dates a class is scheduled to meet, set up ahead of time so
-- attendance gets taken against a known date rather than any typed date.
create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  session_date date not null,
  created_at timestamptz not null default now(),
  unique (program_id, session_date)
);

alter table public.class_sessions enable row level security;

create policy "logged in users can view class sessions"
  on public.class_sessions for select
  using (auth.uid() is not null);

create policy "staff can manage class sessions"
  on public.class_sessions for all
  using (public.is_staff())
  with check (public.is_staff());
