-- Lets a parent/student see OTHER students' enrollment rows, but only
-- for a class they themselves (or their linked student) are also
-- enrolled in — not every enrollment in the system.
create policy "linked account can view teammates in shared classes"
  on public.student_programs for select
  using (
    exists (
      select 1
      from public.students s
      where (s.parent_profile_id = auth.uid() or s.student_profile_id = auth.uid())
        and exists (
          select 1 from public.student_programs sp2
          where sp2.student_id = s.id and sp2.program_id = student_programs.program_id
        )
    )
  );

-- Same idea for the students table itself, so a teammate's name can
-- actually be displayed (not just their enrollment row).
create policy "linked account can view teammates names"
  on public.students for select
  using (
    exists (
      select 1
      from public.student_programs sp_mine
      join public.students me on me.id = sp_mine.student_id
      where (me.parent_profile_id = auth.uid() or me.student_profile_id = auth.uid())
        and exists (
          select 1 from public.student_programs sp_theirs
          where sp_theirs.student_id = students.id
            and sp_theirs.program_id = sp_mine.program_id
        )
    )
  );
