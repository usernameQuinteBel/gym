-- =========================================================
-- GYM APP - SCHEMA
-- =========================================================

create type public.training_goal as enum ('strength', 'hypertrophy', 'endurance');
create type public.experience_level as enum ('beginner', 'intermediate', 'advanced');
create type public.set_type as enum ('normal', 'warmup', 'failure', 'drop');
create type public.progression_type as enum ('fixed', 'progressive_overload');
create type public.friendship_status as enum ('pending', 'accepted');
create type public.muscle_group as enum (
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
  'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'full_body', 'cardio'
);

create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  username        text not null unique check (char_length(username) between 3 and 30),
  display_name    text,
  bio             text check (char_length(bio) <= 300),
  avatar_url      text,
  goal            public.training_goal not null default 'hypertrophy',
  experience      public.experience_level not null default 'beginner',
  training_since  date,
  height_cm       numeric(5,1) check (height_cm > 0),
  body_weight_kg  numeric(5,1) check (body_weight_kg > 0),
  created_at      timestamptz not null default now()
);

create table public.exercises (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 80),
  muscle_group  public.muscle_group not null,
  equipment     text,
  is_common     boolean not null default false,
  created_by    uuid references public.profiles(id) on delete cascade,
  created_at    timestamptz not null default now(),
  constraint exercises_owner_check check (is_common or created_by is not null)
);

create table public.workouts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  notes       text,
  is_public   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.workout_exercises (
  id                uuid primary key default gen_random_uuid(),
  workout_id        uuid not null references public.workouts(id) on delete cascade,
  exercise_id       uuid not null references public.exercises(id) on delete restrict,
  position          int  not null default 0,
  target_sets       int  not null default 3 check (target_sets > 0),
  rep_min           int  check (rep_min > 0),
  rep_max           int  check (rep_max > 0),
  target_weight_kg  numeric(6,2) check (target_weight_kg >= 0),
  progression       public.progression_type not null default 'fixed',
  rest_seconds      int  not null default 90 check (rest_seconds >= 0),
  constraint rep_range_check check (rep_min is null or rep_max is null or rep_max >= rep_min)
);

create table public.workout_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  workout_id   uuid references public.workouts(id) on delete set null,
  name         text not null,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  notes        text,
  photo_url    text,
  constraint session_time_check check (finished_at is null or finished_at >= started_at)
);

create table public.exercise_logs (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.workout_sessions(id) on delete cascade,
  exercise_id  uuid not null references public.exercises(id) on delete restrict,
  position     int  not null default 0,
  notes        text
);

create table public.set_logs (
  id               uuid primary key default gen_random_uuid(),
  exercise_log_id  uuid not null references public.exercise_logs(id) on delete cascade,
  set_number       int  not null check (set_number > 0),
  set_type         public.set_type not null default 'normal',
  weight_kg        numeric(6,2) not null default 0 check (weight_kg >= 0),
  reps             int  not null default 0 check (reps >= 0),
  rpe              numeric(3,1) check (rpe between 1 and 10),
  completed        boolean not null default false,
  created_at       timestamptz not null default now()
);

create table public.friendships (
  id            uuid primary key default gen_random_uuid(),
  requester_id  uuid not null references public.profiles(id) on delete cascade,
  addressee_id  uuid not null references public.profiles(id) on delete cascade,
  status        public.friendship_status not null default 'pending',
  created_at    timestamptz not null default now(),
  constraint no_self_friend check (requester_id <> addressee_id)
);

create unique index friendships_pair_unique
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create index on public.exercises (created_by);
create index on public.exercises (muscle_group);
create index on public.workouts (user_id);
create index on public.workout_exercises (workout_id);
create index on public.workout_sessions (user_id, started_at desc);
create index on public.exercise_logs (session_id);
create index on public.exercise_logs (exercise_id);
create index on public.set_logs (exercise_log_id);
create index on public.friendships (addressee_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', 'user_' || substr(new.id::text, 1, 8)),
    new.raw_user_meta_data ->> 'display_name'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger workouts_updated_at
  before update on public.workouts
  for each row execute function public.set_updated_at();

alter table public.profiles          enable row level security;
alter table public.exercises         enable row level security;
alter table public.workouts          enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sessions  enable row level security;
alter table public.exercise_logs     enable row level security;
alter table public.set_logs          enable row level security;
alter table public.friendships       enable row level security;
