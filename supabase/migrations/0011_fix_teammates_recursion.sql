-- The two teammate policies from migration 0010 caused infinite RLS
-- recursion: checking "students" required checking "student_programs",
-- which itself required checking "students" again. Fix it the same way
-- is_staff() avoids recursion — a security definer function whose
-- internal query bypasses RLS.
drop policy if exists "linked account can view teammates in shared classes" on public.student_programs;
drop policy if exists "linked account can view teammates names" on public.students;

create or replace function public.shares_class_with(target_student_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.students s
    join public.student_programs sp_mine on sp_mine.student_id = s.id
    join public.student_programs sp_theirs on sp_theirs.program_id = sp_mine.program_id
    where (s.parent_profile_id = auth.uid() or s.student_profile_id = auth.uid())
      and sp_theirs.student_id = target_student_id
  );
$$;

create policy "linked account can view teammates in shared classes"
  on public.student_programs for select
  using (public.shares_class_with(student_programs.student_id));

create policy "linked account can view teammates names"
  on public.students for select
  using (public.shares_class_with(students.id));
