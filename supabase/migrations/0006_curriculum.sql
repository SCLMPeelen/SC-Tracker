-- Free-form notes/curriculum reference for instructors. Only staff can
-- edit it (existing "staff can manage programs" policy already covers
-- this new column); we just don't surface it in the parent/student UI.
alter table public.programs add column if not exists curriculum text;
