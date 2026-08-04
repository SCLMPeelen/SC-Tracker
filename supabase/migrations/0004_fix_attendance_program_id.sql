-- Safe to run even if some of this already applied — every step either
-- checks first or uses IF NOT EXISTS / IF EXISTS guards.

alter table public.programs
  add column if not exists grade_type text not null default 'pass_fail'
    check (grade_type in ('pass_fail', 'letter'));

alter table public.attendance add column if not exists program_id uuid references public.programs(id);

update public.attendance a
set program_id = (
  select sp.program_id
  from public.student_programs sp
  where sp.student_id = a.student_id
  order by sp.enrolled_at
  limit 1
)
where a.program_id is null;

alter table public.attendance alter column program_id set not null;

alter table public.attendance drop constraint if exists attendance_student_id_session_date_key;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'attendance_student_program_date_key'
  ) then
    alter table public.attendance add constraint attendance_student_program_date_key
      unique (student_id, program_id, session_date);
  end if;
end $$;
