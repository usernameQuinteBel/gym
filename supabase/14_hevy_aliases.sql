-- GYM APP - stap 14: Hevy-namen koppelen aan oefeningen met spieren en foto's
-- Zonder koppeling maakt de import een eigen oefening zonder fijne spieren, en dan telt
-- die niet mee op het 3D-lichaam.

create table if not exists public.exercise_aliases (
  alias       text primary key,
  exercise_id uuid not null references public.exercises(id) on delete cascade
);
alter table public.exercise_aliases enable row level security;
drop policy if exists "exercise_aliases_select" on public.exercise_aliases;
create policy "exercise_aliases_select" on public.exercise_aliases for select to authenticated using (true);

-- Hevy-naam -> media_slug van de oefening in de database
insert into public.exercise_aliases (alias, exercise_id)
select lower(v.alias), e.id
from (values
  ('Chest Dip (Weighted)','Dips_-_Chest_Version'),
  ('Chest Dip','Dips_-_Chest_Version'),
  ('Bicep Curl (Dumbbell)','Dumbbell_Bicep_Curl'),
  ('Single Arm Triceps Pushdown (Cable)','Triceps_Pushdown'),
  ('Triceps Pushdown','Triceps_Pushdown'),
  ('Seated Chest Flys (Cable)','Cable_Crossover'),
  ('Cable Fly Crossovers','Cable_Crossover'),
  ('Bench Press (Dumbbell)','Dumbbell_Bench_Press'),
  ('Seated Incline Curl (Dumbbell)','Incline_Dumbbell_Curl'),
  ('Bench Press (Smith Machine)','Smith_Machine_Bench_Press'),
  ('Straight Arm Lat Pulldown (Cable)','Straight-Arm_Pulldown'),
  ('Chest Fly (Machine)','Butterfly'),
  ('Seated Wrist Curl (Barbell)','Seated_Palm-Up_Barbell_Wrist_Curl'),
  ('Seated Wrist Extension (Barbell)','Seated_Palms-Down_Barbell_Wrist_Curl'),
  ('Reverse Fly Single Arm (Cable)','Cable_Rear_Delt_Fly'),
  ('Rear Delt Reverse Fly (Machine)','Reverse_Machine_Flyes'),
  ('Seated Lateral Raise (Dumbbell)','Seated_Side_Lateral_Raise'),
  ('Front Raise (Cable)','Front_Cable_Raise'),
  ('Hack Squat (Machine)','Hack_Squat'),
  ('Shoulder Press (Machine Plates)','Machine_Shoulder_Military_Press'),
  ('Seated Shoulder Press (Machine)','Machine_Shoulder_Military_Press'),
  ('Incline Bench Press (Smith Machine)','Smith_Machine_Incline_Bench_Press'),
  ('Reverse Curl (Barbell)','Reverse_Barbell_Curl'),
  ('Bench Press - Close Grip (Barbell)','Close-Grip_Barbell_Bench_Press'),
  ('Pull Up (Weighted)','Weighted_Pull_Ups'),
  ('Pull Up','Pullups'),
  ('Cable Crunch','Cable_Crunch'),
  ('T Bar Row','T-Bar_Row_with_Handle'),
  ('Seated Row (Machine)','Leverage_Iso_Row'),
  ('Iso-Lateral Row (Machine)','Leverage_Iso_Row'),
  ('Leg Raise Parallel Bars','Hanging_Leg_Raise'),
  ('EZ Bar Biceps Curl','EZ-Bar_Curl'),
  ('Single Arm Lateral Raise (Cable)','Cable_Seated_Lateral_Raise'),
  ('Dumbbell Row','One-Arm_Dumbbell_Row'),
  ('Overhead Triceps Extension (Cable)','Cable_Rope_Overhead_Triceps_Extension'),
  ('Crunch (Machine)','Ab_Crunch_Machine'),
  ('Seated Dip Machine','Dip_Machine'),
  ('Back Extension (Weighted Hyperextension)','Hyperextensions_Back_Extensions'),
  ('Incline Chest Press (Machine)','Leverage_Incline_Chest_Press'),
  ('Lying Leg Curl (Machine)','Lying_Leg_Curls'),
  ('JM Press (Barbell)','JM_Press'),
  ('Seated Cable Row - V Grip (Cable)','Seated_Cable_Rows'),
  ('Supine Press','Dumbbell_Bench_Press_with_Neutral_Grip'),
  ('Preacher Curl (Dumbbell)','One_Arm_Dumbbell_Preacher_Curl'),
  ('Behind the Back Curl (Cable)','Standing_One-Arm_Cable_Curl'),
  ('Single Arm Lat Pulldown','One_Arm_Lat_Pulldown'),
  ('Preacher Curl (Barbell)','Preacher_Curl'),
  ('Seated Overhead Press (Barbell)','Seated_Barbell_Military_Press'),
  ('Side Bend','Dumbbell_Side_Bend'),
  ('Seated Leg Curl (Machine)','Seated_Leg_Curl'),
  ('Overhead Press (Smith Machine)','Smith_Machine_Overhead_Shoulder_Press'),
  ('Iso-Lateral Chest Press (Machine)','Leverage_Chest_Press')
) as v(alias, slug)
join lateral (select id from public.exercises where media_slug = v.slug and is_common order by id limit 1) e on true
on conflict (alias) do update set exercise_id = excluded.exercise_id;

-- Bestaande eigen oefeningen uit de import samenvoegen met de gekoppelde oefening
with m as (
  select x.id as old_id, a.exercise_id as new_id
  from public.exercises x join public.exercise_aliases a on a.alias = lower(x.name)
  where not x.is_common
)
update public.exercise_logs l set exercise_id = m.new_id from m where l.exercise_id = m.old_id;
with m as (
  select x.id as old_id, a.exercise_id as new_id
  from public.exercises x join public.exercise_aliases a on a.alias = lower(x.name)
  where not x.is_common
)
update public.workout_exercises w set exercise_id = m.new_id from m where w.exercise_id = m.old_id;
delete from public.exercises x using public.exercise_aliases a
where a.alias = lower(x.name) and not x.is_common
  and not exists (select 1 from public.exercise_logs l where l.exercise_id = x.id)
  and not exists (select 1 from public.workout_exercises w where w.exercise_id = x.id);

-- Spiergroep beter raden (reverse fly is schouder, niet borst)
create or replace function public.guess_muscle_group(t text)
returns public.muscle_group language sql immutable as $$
  select case
    when t ~* '(rear delt|reverse fl|face pull)' then 'shoulders'
    when t ~* '(bench|chest|fly|flye|push ?up|pec|dip|crossover)' then 'chest'
    when t ~* '(tricep|pushdown|skull|kickback|jm press)' then 'triceps'
    when t ~* '(curl)' and t !~* '(leg curl|hamstring|wrist)' then 'biceps'
    when t ~* '(shoulder|overhead press|military|lateral raise|front raise|arnold|upright)' then 'shoulders'
    when t ~* '(row|pulldown|pull ?up|chin ?up|lat |deadlift|shrug|back extension|hyperextension)' then 'back'
    when t ~* '(squat|leg press|leg extension|lunge|split squat|step ?up|hack)' then 'quads'
    when t ~* '(leg curl|hamstring|romanian|rdl|good morning|nordic)' then 'hamstrings'
    when t ~* '(hip thrust|glute|abduct)' then 'glutes'
    when t ~* '(adduct)' then 'adductors'
    when t ~* '(calf|calves)' then 'calves'
    when t ~* '(crunch|plank|sit ?up|ab |abs|leg raise|oblique|russian twist|wood ?chop|side bend)' then 'abs'
    when t ~* '(wrist|forearm|grip|farmer)' then 'forearms'
    when t ~* '(run|bike|cycling|rowing machine|elliptical|treadmill|walk|stair|swim|jump rope)' then 'cardio'
    else 'full_body'
  end::public.muscle_group
$$;

-- Standaardverdeling over fijne spieren voor een oefening die we niet kennen
create or replace function public.default_muscles(g public.muscle_group)
returns table (muscle_id text, share numeric) language sql immutable as $$
  select v.muscle_id, v.share::numeric from (values
    ('chest'::public.muscle_group, 'pec_mid', 0.5), ('chest', 'pec_upper', 0.3), ('chest', 'pec_lower', 0.2),
    ('back', 'lats', 0.45), ('back', 'traps_mid', 0.2), ('back', 'rhomboids', 0.2), ('back', 'teres_major', 0.15),
    ('shoulders', 'delt_front', 0.35), ('shoulders', 'delt_side', 0.45), ('shoulders', 'delt_rear', 0.2),
    ('biceps', 'biceps_brachii', 0.7), ('biceps', 'brachialis', 0.3),
    ('triceps', 'triceps_long', 0.4), ('triceps', 'triceps_lateral', 0.35), ('triceps', 'triceps_medial', 0.25),
    ('forearms', 'forearm_flexors', 0.5), ('forearms', 'forearm_extensors', 0.3), ('forearms', 'brachioradialis', 0.2),
    ('abs', 'rectus_abdominis', 0.7), ('abs', 'obliques', 0.3),
    ('quads', 'rectus_femoris', 0.25), ('quads', 'vastus_lateralis', 0.3), ('quads', 'vastus_medialis', 0.25), ('quads', 'vastus_intermedius', 0.2),
    ('hamstrings', 'biceps_femoris', 0.4), ('hamstrings', 'semitendinosus', 0.3), ('hamstrings', 'semimembranosus', 0.3),
    ('glutes', 'glute_max', 0.7), ('glutes', 'glute_med', 0.3),
    ('adductors', 'adductors', 1.0),
    ('calves', 'gastrocnemius', 0.65), ('calves', 'soleus', 0.35)
  ) as v(g, muscle_id, share) where v.g = g
$$;

-- Eigen oefeningen zonder fijne spieren krijgen de standaardverdeling
insert into public.exercise_muscles (exercise_id, muscle_id, role, share)
select x.id, d.muscle_id, 'primary', d.share
from public.exercises x cross join lateral public.default_muscles(x.muscle_group) d
where not x.is_common and not exists (select 1 from public.exercise_muscles m where m.exercise_id = x.id)
on conflict do nothing;

-- ---------- Import als synchronisatie ----------
-- Een Hevy-export bevat altijd al je workouts. We herkennen een workout aan zijn starttijd:
-- nieuw = toevoegen, gewijzigd in Hevy = vervangen, ongewijzigd = overslaan.
alter table public.workout_sessions add column if not exists source_hash text;
update public.workout_sessions set source_ref = left(source_ref, 29) where source = 'hevy' and length(source_ref) > 29;

create or replace function public.hevy_user(p_key text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  if uid is null and p_key is not null then
    select user_id into uid from import_keys where key_hash = encode(digest(p_key, 'sha256'), 'hex');
  end if;
  if uid is null then raise exception 'Ongeldige of ontbrekende importsleutel'; end if;
  return uid;
end $$;
revoke all on function public.hevy_user(text) from public, anon, authenticated;

create or replace function public.hevy_import(p_key text, p_workouts jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := hevy_user(p_key);
  w jsonb; ex jsonb; st jsonb;
  sid uuid; eid uuid; lid uuid; old record;
  ex_pos int; set_no int; h text;
  n_new int := 0; n_upd int := 0; n_same int := 0; n_ex_new int := 0;
  t text;
begin
  if jsonb_typeof(p_workouts) <> 'array' or jsonb_array_length(p_workouts) > 5000 then raise exception 'Ongeldige gegevens'; end if;

  for w in select * from jsonb_array_elements(p_workouts) loop
    h := md5(w::text);
    select id, source_hash into old from workout_sessions where user_id = uid and source_ref = w->>'ref';
    if old.id is not null and old.source_hash is not distinct from h then
      n_same := n_same + 1; continue;
    end if;
    if old.id is not null then
      -- in Hevy aangepast: oude versie weg, nieuwe erin
      delete from workout_sessions where id = old.id;
      n_upd := n_upd + 1;
    else
      n_new := n_new + 1;
    end if;
    insert into workout_sessions (user_id, name, started_at, finished_at, notes, source, source_ref, source_hash)
    values (uid, left(coalesce(nullif(w->>'title', ''), 'Workout'), 80), (w->>'start')::timestamptz,
            greatest(coalesce((w->>'end')::timestamptz, (w->>'start')::timestamptz), (w->>'start')::timestamptz),
            nullif(left(w->>'description', 1000), ''), 'hevy', w->>'ref', h)
    returning id into sid;
    ex_pos := 0;
    for ex in select * from jsonb_array_elements(coalesce(w->'exercises', '[]')) loop
      t := left(trim(ex->>'title'), 80);
      if t = '' then continue; end if;
      eid := null;
      select exercise_id into eid from exercise_aliases where alias = lower(t);
      if eid is null then
        select id into eid from exercises
          where lower(name) = lower(t) and (created_by = uid or is_common)
          order by (created_by = uid) desc nulls last limit 1;
      end if;
      if eid is null then
        insert into exercises (name, muscle_group, is_common, created_by)
        values (t, guess_muscle_group(t), false, uid) returning id into eid;
        insert into exercise_muscles (exercise_id, muscle_id, role, share)
        select eid, d.muscle_id, 'primary', d.share from default_muscles(guess_muscle_group(t)) d;
        n_ex_new := n_ex_new + 1;
      end if;
      insert into exercise_logs (session_id, exercise_id, position, notes)
      values (sid, eid, ex_pos, nullif(left(ex->>'notes', 1000), '')) returning id into lid;
      ex_pos := ex_pos + 1;
      set_no := 0;
      for st in select * from jsonb_array_elements(coalesce(ex->'sets', '[]')) loop
        set_no := set_no + 1;
        insert into set_logs (exercise_log_id, set_number, set_type, weight_kg, reps, rpe, completed)
        values (lid, set_no,
                (case st->>'type' when 'warmup' then 'warmup' when 'failure' then 'failure' when 'dropset' then 'drop' when 'drop' then 'drop' else 'normal' end)::public.set_type,
                case when st->>'weight_kg' is not null then least(greatest((st->>'weight_kg')::numeric, 0), 9999) end,
                case when st->>'reps' is not null then least(greatest((st->>'reps')::int, 0), 1000) end,
                case when (st->>'rpe')::numeric between 1 and 10 then (st->>'rpe')::numeric end,
                true);
      end loop;
    end loop;
  end loop;
  return jsonb_build_object('imported', n_new, 'updated', n_upd, 'skipped', n_same, 'new_exercises', n_ex_new);
end $$;
revoke all on function public.hevy_import(text, jsonb) from public;
grant execute on function public.hevy_import(text, jsonb) to anon, authenticated;

-- Workouts die je in Hevy verwijderde: staan niet meer in de export (vanaf de eerste workout in het bestand)
create or replace function public.hevy_prune(p_key text, p_refs text[], p_from timestamptz)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := hevy_user(p_key); n int;
begin
  if p_refs is null or array_length(p_refs, 1) is null then return 0; end if;
  delete from workout_sessions
  where user_id = uid and source = 'hevy' and started_at >= p_from and not (source_ref = any (p_refs));
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.hevy_prune(text, text[], timestamptz) from public;
grant execute on function public.hevy_prune(text, text[], timestamptz) to anon, authenticated;

select (select count(*) from public.exercise_aliases) as koppelingen,
       (select count(*) from public.exercises where not is_common) as eigen_oefeningen,
       (select count(*) from public.workout_sessions where source = 'hevy') as hevy_workouts;
