-- One row per logged-in person (staff, parent, or student).
-- Links to Supabase's built-in auth.users table where emails/passwords live.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('staff', 'parent', 'student')),
  created_at timestamptz not null default now()
);

-- One row per program: FRC, FTC, VEX, combat robotics, a camp, etc.
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Skills/milestones that belong to a program.
create table public.skills (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- One row per student. student_profile_id starts null and gets filled in
-- later when an older student takes over their own login.
create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  parent_profile_id uuid references public.profiles(id) on delete set null,
  student_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Join table: a student can be in more than one program, and a program
-- has many students.
create table public.student_programs (
  student_id uuid not null references public.students(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  primary key (student_id, program_id)
);

-- One row per student per skill: their current status and when it changed.
create table public.skill_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'mastered')),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (student_id, skill_id)
);

-- One row per student per session date.
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  session_date date not null,
  status text not null check (status in ('present', 'absent')),
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (student_id, session_date)
);

-- Lock every table down by default. With RLS on and no policies yet,
-- nobody (other than us, working directly in the dashboard) can read or
-- write through the app. We'll add the actual access rules in the next
-- step, when we build auth for the three roles.
alter table public.profiles enable row level security;
alter table public.programs enable row level security;
alter table public.skills enable row level security;
alter table public.students enable row level security;
alter table public.student_programs enable row level security;
alter table public.skill_progress enable row level security;
alter table public.attendance enable row level security;
