-- =========================================================
-- GYM APP - STAP 2: RLS-POLICIES + SEED
-- =========================================================

-- ---------- 0. Lichaamsgegevens apart (alleen voor jezelf zichtbaar) ----------
create table public.profile_private (
  id              uuid primary key references public.profiles(id) on delete cascade,
  height_cm       numeric(5,1) check (height_cm > 0),
  body_weight_kg  numeric(5,1) check (body_weight_kg > 0),
  updated_at      timestamptz not null default now()
);
alter table public.profile_private enable row level security;
alter table public.profiles drop column height_cm, drop column body_weight_kg;

-- ---------- 1. Helpers in schema private (niet bereikbaar via de API) ----------
create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b)
        or (f.requester_id = b and f.addressee_id = a))
  );
$$;

create or replace function private.can_view_user(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target = auth.uid() or private.are_friends(auth.uid(), target);
$$;

create or replace function private.can_view_workout(wid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workouts w
    where w.id = wid
      and (w.user_id = auth.uid() or (w.is_public and private.are_friends(auth.uid(), w.user_id)))
  );
$$;

create or replace function private.workout_owner(wid uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select user_id from public.workouts where id = wid;
$$;

create or replace function private.session_owner(sid uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select user_id from public.workout_sessions where id = sid;
$$;

create or replace function private.exercise_log_owner(elid uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select s.user_id
  from public.exercise_logs el
  join public.workout_sessions s on s.id = el.session_id
  where el.id = elid;
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- ---------- 2. PROFILES ----------
create policy "profiles_select" on public.profiles
  for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "profile_private_own" on public.profile_private
  for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- 3. EXERCISES ----------
create policy "exercises_select" on public.exercises
  for select to authenticated
  using (is_common or created_by = (select auth.uid()) or private.are_friends((select auth.uid()), created_by));
create policy "exercises_insert_own" on public.exercises
  for insert to authenticated
  with check (created_by = (select auth.uid()) and is_common = false);
create policy "exercises_update_own" on public.exercises
  for update to authenticated
  using (created_by = (select auth.uid()) and is_common = false)
  with check (created_by = (select auth.uid()) and is_common = false);
create policy "exercises_delete_own" on public.exercises
  for delete to authenticated
  using (created_by = (select auth.uid()) and is_common = false);

-- ---------- 4. WORKOUTS ----------
create policy "workouts_select" on public.workouts
  for select to authenticated
  using (user_id = (select auth.uid()) or (is_public and private.are_friends((select auth.uid()), user_id)));
create policy "workouts_insert_own" on public.workouts
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "workouts_update_own" on public.workouts
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "workouts_delete_own" on public.workouts
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "workout_exercises_select" on public.workout_exercises
  for select to authenticated using (private.can_view_workout(workout_id));
create policy "workout_exercises_insert_own" on public.workout_exercises
  for insert to authenticated with check (private.workout_owner(workout_id) = (select auth.uid()));
create policy "workout_exercises_update_own" on public.workout_exercises
  for update to authenticated
  using (private.workout_owner(workout_id) = (select auth.uid()))
  with check (private.workout_owner(workout_id) = (select auth.uid()));
create policy "workout_exercises_delete_own" on public.workout_exercises
  for delete to authenticated using (private.workout_owner(workout_id) = (select auth.uid()));

-- ---------- 5. SESSIONS + LOGS ----------
create policy "sessions_select" on public.workout_sessions
  for select to authenticated using (private.can_view_user(user_id));
create policy "sessions_insert_own" on public.workout_sessions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "sessions_update_own" on public.workout_sessions
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "sessions_delete_own" on public.workout_sessions
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "exercise_logs_select" on public.exercise_logs
  for select to authenticated using (private.can_view_user(private.session_owner(session_id)));
create policy "exercise_logs_insert_own" on public.exercise_logs
  for insert to authenticated with check (private.session_owner(session_id) = (select auth.uid()));
create policy "exercise_logs_update_own" on public.exercise_logs
  for update to authenticated
  using (private.session_owner(session_id) = (select auth.uid()))
  with check (private.session_owner(session_id) = (select auth.uid()));
create policy "exercise_logs_delete_own" on public.exercise_logs
  for delete to authenticated using (private.session_owner(session_id) = (select auth.uid()));

create policy "set_logs_select" on public.set_logs
  for select to authenticated using (private.can_view_user(private.exercise_log_owner(exercise_log_id)));
create policy "set_logs_insert_own" on public.set_logs
  for insert to authenticated with check (private.exercise_log_owner(exercise_log_id) = (select auth.uid()));
create policy "set_logs_update_own" on public.set_logs
  for update to authenticated
  using (private.exercise_log_owner(exercise_log_id) = (select auth.uid()))
  with check (private.exercise_log_owner(exercise_log_id) = (select auth.uid()));
create policy "set_logs_delete_own" on public.set_logs
  for delete to authenticated using (private.exercise_log_owner(exercise_log_id) = (select auth.uid()));

-- ---------- 6. FRIENDSHIPS ----------
create policy "friendships_select_own" on public.friendships
  for select to authenticated
  using (requester_id = (select auth.uid()) or addressee_id = (select auth.uid()));
create policy "friendships_send" on public.friendships
  for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'pending');
create policy "friendships_accept" on public.friendships
  for update to authenticated
  using (addressee_id = (select auth.uid()) and status = 'pending')
  with check (addressee_id = (select auth.uid()) and status = 'accepted');
create policy "friendships_delete" on public.friendships
  for delete to authenticated
  using (requester_id = (select auth.uid()) or addressee_id = (select auth.uid()));

-- alleen de status mag gewijzigd worden (niet wie de vrienden zijn)
revoke update on public.friendships from authenticated, anon;
grant update (status) on public.friendships to authenticated;

-- ---------- 7. SEED: gedeelde oefeningen ----------
insert into public.exercises (name, muscle_group, equipment, is_common) values
  ('Bench Press (Barbell)', 'chest', 'barbell', true),
  ('Incline Bench Press (Dumbbell)', 'chest', 'dumbbell', true),
  ('Chest Fly (Cable)', 'chest', 'cable', true),
  ('Chest Press (Machine)', 'chest', 'machine', true),
  ('Push-up', 'chest', 'bodyweight', true),
  ('Deadlift (Barbell)', 'back', 'barbell', true),
  ('Pull-up', 'back', 'bodyweight', true),
  ('Lat Pulldown (Cable)', 'back', 'cable', true),
  ('Bent Over Row (Barbell)', 'back', 'barbell', true),
  ('Seated Row (Cable)', 'back', 'cable', true),
  ('One Arm Row (Dumbbell)', 'back', 'dumbbell', true),
  ('Overhead Press (Barbell)', 'shoulders', 'barbell', true),
  ('Shoulder Press (Dumbbell)', 'shoulders', 'dumbbell', true),
  ('Lateral Raise (Dumbbell)', 'shoulders', 'dumbbell', true),
  ('Face Pull (Cable)', 'shoulders', 'cable', true),
  ('Reverse Fly (Machine)', 'shoulders', 'machine', true),
  ('Bicep Curl (Barbell)', 'biceps', 'barbell', true),
  ('Hammer Curl (Dumbbell)', 'biceps', 'dumbbell', true),
  ('Preacher Curl (Machine)', 'biceps', 'machine', true),
  ('Bicep Curl (Cable)', 'biceps', 'cable', true),
  ('Triceps Pushdown (Cable)', 'triceps', 'cable', true),
  ('Skull Crusher (EZ Bar)', 'triceps', 'barbell', true),
  ('Overhead Triceps Extension (Dumbbell)', 'triceps', 'dumbbell', true),
  ('Dips', 'triceps', 'bodyweight', true),
  ('Wrist Curl (Dumbbell)', 'forearms', 'dumbbell', true),
  ('Squat (Barbell)', 'quads', 'barbell', true),
  ('Leg Press (Machine)', 'quads', 'machine', true),
  ('Leg Extension (Machine)', 'quads', 'machine', true),
  ('Bulgarian Split Squat (Dumbbell)', 'quads', 'dumbbell', true),
  ('Goblet Squat (Dumbbell)', 'quads', 'dumbbell', true),
  ('Romanian Deadlift (Barbell)', 'hamstrings', 'barbell', true),
  ('Leg Curl (Machine)', 'hamstrings', 'machine', true),
  ('Hip Thrust (Barbell)', 'glutes', 'barbell', true),
  ('Glute Kickback (Cable)', 'glutes', 'cable', true),
  ('Standing Calf Raise (Machine)', 'calves', 'machine', true),
  ('Seated Calf Raise (Machine)', 'calves', 'machine', true),
  ('Plank', 'abs', 'bodyweight', true),
  ('Crunch (Cable)', 'abs', 'cable', true),
  ('Hanging Leg Raise', 'abs', 'bodyweight', true),
  ('Kettlebell Swing', 'full_body', 'kettlebell', true),
  ('Treadmill', 'cardio', 'machine', true),
  ('Rowing Machine', 'cardio', 'machine', true);
