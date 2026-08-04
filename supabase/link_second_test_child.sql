update public.students
set parent_profile_id = (select id from auth.users where email = 'general@stemcoliseum.org')
where name = 'John Peelen';
