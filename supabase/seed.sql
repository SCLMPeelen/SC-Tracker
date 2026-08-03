-- Sample/test data — safe to delete once real programs and students exist.

insert into public.programs (name) values
  ('FRC Robotics'),
  ('VEX Robotics');

insert into public.skills (program_id, name, sort_order) values
  ((select id from public.programs where name = 'FRC Robotics'), 'Wire a motor controller', 1),
  ((select id from public.programs where name = 'FRC Robotics'), 'Program autonomous mode', 2),
  ((select id from public.programs where name = 'FRC Robotics'), 'Build a drivetrain', 3),
  ((select id from public.programs where name = 'VEX Robotics'), 'Assemble a VEX chassis', 1),
  ((select id from public.programs where name = 'VEX Robotics'), 'Write a basic PID loop', 2);

-- A test student, linked to the parent and student test accounts we made earlier.
insert into public.students (name, parent_profile_id, student_profile_id) values (
  'Alex Rivera',
  (select id from auth.users where email = 'general@stemcoliseum.org'),
  (select id from auth.users where email = 'info@stemcoliseum.org')
);

insert into public.student_programs (student_id, program_id) values (
  (select id from public.students where name = 'Alex Rivera'),
  (select id from public.programs where name = 'FRC Robotics')
);

insert into public.skill_progress (student_id, skill_id, status, updated_by) values
  (
    (select id from public.students where name = 'Alex Rivera'),
    (select id from public.skills where name = 'Wire a motor controller'),
    'mastered',
    (select id from auth.users where email = 'luke.peelen@stemcoliseum.org')
  ),
  (
    (select id from public.students where name = 'Alex Rivera'),
    (select id from public.skills where name = 'Program autonomous mode'),
    'in_progress',
    (select id from auth.users where email = 'luke.peelen@stemcoliseum.org')
  );

insert into public.attendance (student_id, session_date, status, recorded_by) values
  (
    (select id from public.students where name = 'Alex Rivera'),
    '2026-07-27',
    'present',
    (select id from auth.users where email = 'luke.peelen@stemcoliseum.org')
  ),
  (
    (select id from public.students where name = 'Alex Rivera'),
    '2026-08-01',
    'absent',
    (select id from auth.users where email = 'luke.peelen@stemcoliseum.org')
  );
