-- New role: 'school_admin'. Used by staff at a partner school who need a
-- read-only record of what their own students are doing (grades,
-- attendance, schedule, announcements) across all our programs — same
-- slice of data a parent sees, just scoped by school instead of by
-- parent_profile_id/student_profile_id.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('staff', 'parent', 'student', 'school_admin'));

-- Which school this account/student belongs to. Null on profiles unless
-- role = 'school_admin'; null on students until staff tags them.
alter table public.profiles add column if not exists school text;
alter table public.students add column if not exists school text;

create or replace function public.is_school_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'school_admin'
  );
$$;

-- A school_admin's own `school` value, used to scope every policy below.
-- security definer so it can read profiles without recursing through RLS.
create or replace function public.my_school()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select school from public.profiles where id = auth.uid();
$$;

create policy "school admin can view own school's students"
  on public.students for select
  using (public.is_school_admin() and school is not null and school = public.my_school());

create policy "school admin can view own school's enrollment"
  on public.student_programs for select
  using (
    public.is_school_admin()
    and exists (
      select 1 from public.students s
      where s.id = student_programs.student_id
        and s.school is not null and s.school = public.my_school()
    )
  );

create policy "school admin can view own school's skill progress"
  on public.skill_progress for select
  using (
    public.is_school_admin()
    and exists (
      select 1 from public.students s
      where s.id = skill_progress.student_id
        and s.school is not null and s.school = public.my_school()
    )
  );

create policy "school admin can view own school's attendance"
  on public.attendance for select
  using (
    public.is_school_admin()
    and exists (
      select 1 from public.students s
      where s.id = attendance.student_id
        and s.school is not null and s.school = public.my_school()
    )
  );

create policy "school admin can view own school's assignment grades"
  on public.assignment_grades for select
  using (
    public.is_school_admin()
    and exists (
      select 1 from public.students s
      where s.id = assignment_grades.student_id
        and s.school is not null and s.school = public.my_school()
    )
  );
