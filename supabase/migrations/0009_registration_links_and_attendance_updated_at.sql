-- Optional link parents can follow to register for a program.
alter table public.programs add column if not exists registration_url text;

-- Accurate "last saved" time for attendance, since upserting an existing
-- row doesn't touch created_at.
alter table public.attendance add column if not exists updated_at timestamptz not null default now();
