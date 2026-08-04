-- Staff choose the grading style once, when they create the class.
alter table public.programs
  add column grade_type text not null default 'pass_fail'
    check (grade_type in ('pass_fail', 'letter'));

-- Gradable work within a class — separate from skills, which represent
-- what a student earns by passing the class overall.
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- One row per student per assignment. `grade` holds 'pass'/'fail' or a
-- letter grade depending on the assignment's program.grade_type — the
-- app's grading form restricts input to the right set of values, so we
-- don't need a database-level check here.
create table public.assignment_grades (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  grade text not null,
  graded_by uuid references public.profiles(id),
  graded_at timestamptz not null default now(),
  unique (student_id, assignment_id)
);

alter table public.assignments enable row level security;
alter table public.assignment_grades enable row level security;

create policy "logged in users can view assignments"
  on public.assignments for select
  using (auth.uid() is not null);

create policy "staff can manage assignments"
  on public.assignments for all
  using (public.is_staff())
  with check (public.is_staff());

create policy "staff or linked account can view assignment grades"
  on public.assignment_grades for select
  using (
    public.is_staff()
    or exists (
      select 1 from public.students s
      where s.id = assignment_grades.student_id
        and (s.parent_profile_id = auth.uid() or s.student_profile_id = auth.uid())
    )
  );

create policy "staff can manage assignment grades"
  on public.assignment_grades for all
  using (public.is_staff())
  with check (public.is_staff());

-- Attendance becomes per-class: add the column, backfill existing rows
-- using each student's first enrolled program, then lock it down.
alter table public.attendance add column program_id uuid references public.programs(id);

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

alter table public.attendance drop constraint attendance_student_id_session_date_key;
alter table public.attendance add constraint attendance_student_program_date_key
  unique (student_id, program_id, session_date);
