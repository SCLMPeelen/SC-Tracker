-- Optional enrollment cap per class. Null/0 means unlimited.
alter table public.programs add column if not exists capacity int;

-- Enrollment status so students beyond capacity land on a waitlist
-- instead of being silently blocked or over-filling the roster.
alter table public.student_programs
  add column if not exists status text not null default 'enrolled'
    check (status in ('enrolled', 'waitlisted'));

-- Contact phone number, self-editable by parents/students on their own
-- profile (already covered by the existing "staff or self can update
-- profile" policy).
alter table public.profiles add column if not exists phone text;
