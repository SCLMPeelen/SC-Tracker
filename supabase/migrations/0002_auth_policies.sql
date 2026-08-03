-- Runs automatically whenever someone signs up, creating their matching
-- profiles row. full_name and role can be passed in at signup time
-- (role defaults to 'parent' if not given).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    coalesce(new.raw_user_meta_data->>'role', 'parent')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper used inside policies below to check "is the logged-in user staff?"
-- security definer lets it read profiles without re-triggering RLS on
-- itself (which would otherwise cause infinite recursion).
create or replace function public.is_staff()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'staff'
  );
$$;

-- profiles: staff can see everyone; everyone can see (and edit) their own row.
create policy "staff or self can view profile"
  on public.profiles for select
  using (public.is_staff() or id = auth.uid());

create policy "staff or self can update profile"
  on public.profiles for update
  using (public.is_staff() or id = auth.uid());

-- programs & skills: any logged-in user can view; only staff can manage.
create policy "logged in users can view programs"
  on public.programs for select
  using (auth.uid() is not null);

create policy "staff can manage programs"
  on public.programs for all
  using (public.is_staff())
  with check (public.is_staff());

create policy "logged in users can view skills"
  on public.skills for select
  using (auth.uid() is not null);

create policy "staff can manage skills"
  on public.skills for all
  using (public.is_staff())
  with check (public.is_staff());

-- students: staff see everyone; a parent/student sees only their linked student(s).
create policy "staff or linked account can view student"
  on public.students for select
  using (
    public.is_staff()
    or parent_profile_id = auth.uid()
    or student_profile_id = auth.uid()
  );

create policy "staff can manage students"
  on public.students for all
  using (public.is_staff())
  with check (public.is_staff());

-- student_programs: same visibility rule as students, via the linked student.
create policy "staff or linked account can view enrollment"
  on public.student_programs for select
  using (
    public.is_staff()
    or exists (
      select 1 from public.students s
      where s.id = student_programs.student_id
        and (s.parent_profile_id = auth.uid() or s.student_profile_id = auth.uid())
    )
  );

create policy "staff can manage enrollment"
  on public.student_programs for all
  using (public.is_staff())
  with check (public.is_staff());

-- skill_progress: same visibility rule, only staff can record progress.
create policy "staff or linked account can view skill progress"
  on public.skill_progress for select
  using (
    public.is_staff()
    or exists (
      select 1 from public.students s
      where s.id = skill_progress.student_id
        and (s.parent_profile_id = auth.uid() or s.student_profile_id = auth.uid())
    )
  );

create policy "staff can manage skill progress"
  on public.skill_progress for all
  using (public.is_staff())
  with check (public.is_staff());

-- attendance: same visibility rule, only staff can record attendance.
create policy "staff or linked account can view attendance"
  on public.attendance for select
  using (
    public.is_staff()
    or exists (
      select 1 from public.students s
      where s.id = attendance.student_id
        and (s.parent_profile_id = auth.uid() or s.student_profile_id = auth.uid())
    )
  );

create policy "staff can manage attendance"
  on public.attendance for all
  using (public.is_staff())
  with check (public.is_staff());
