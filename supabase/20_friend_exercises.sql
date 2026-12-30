-- GYM APP - stap 20: eigen oefeningen van vrienden zichtbaar in hun workouts
-- Je eigen oefeningen (ook die uit Hevy) blijven van jou: alleen jij kan ze aanpassen of kiezen.
-- Een vriend die jouw training mag zien (share_training), kan ze nu lezen, zodat hij je workouts volledig ziet.

drop policy if exists "exercises_select" on public.exercises;
create policy "exercises_select" on public.exercises
  for select to authenticated
  using (is_common or created_by = (select auth.uid()) or private.can_view_user(created_by));

drop policy if exists "exercise_muscles_select" on public.exercise_muscles;
create policy "exercise_muscles_select" on public.exercise_muscles for select to authenticated
  using (exists (select 1 from public.exercises e where e.id = exercise_id
    and (e.is_common or e.created_by = (select auth.uid()) or private.can_view_user(e.created_by))));

select 'vrienden oefeningen klaar' as status;
