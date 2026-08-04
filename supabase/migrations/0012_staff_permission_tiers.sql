-- Two staff tiers: 'admin' (full access, including deleting classes and
-- students) and 'assistant' (everything else — attendance, grades,
-- roster, announcements — but not deletion). Existing staff are
-- backfilled to 'admin' so nobody gets locked out by this migration.
alter table public.profiles
  add column if not exists staff_tier text check (staff_tier in ('admin', 'assistant'));

update public.profiles set staff_tier = 'admin' where role = 'staff' and staff_tier is null;

-- Treats an unset tier as the least-privileged option, so any staff
-- profile created later without an explicit tier defaults to 'assistant'
-- rather than silently getting admin rights.
create or replace function public.is_admin_staff()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'staff' and coalesce(staff_tier, 'assistant') = 'admin'
  );
$$;

-- Split the old "staff can manage programs" (all commands) policy so
-- deletion specifically requires admin tier.
drop policy if exists "staff can manage programs" on public.programs;

create policy "staff can insert programs"
  on public.programs for insert
  with check (public.is_staff());

create policy "staff can update programs"
  on public.programs for update
  using (public.is_staff())
  with check (public.is_staff());

create policy "admin staff can delete programs"
  on public.programs for delete
  using (public.is_admin_staff());

-- Same split for students.
drop policy if exists "staff can manage students" on public.students;

create policy "staff can insert students"
  on public.students for insert
  with check (public.is_staff());

create policy "staff can update students"
  on public.students for update
  using (public.is_staff())
  with check (public.is_staff());

create policy "admin staff can delete students"
  on public.students for delete
  using (public.is_admin_staff());
