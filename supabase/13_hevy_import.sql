-- GYM APP - stap 13: workouts importeren uit een Hevy-export (CSV)
-- De CSV wordt in de edge function "hevy-import" gelezen; deze functies zetten
-- de workouts in de database. Een importsleutel laat een iPhone-opdracht
-- importeren zonder in te loggen (alleen voor jouw account).

-- Herkomst van een sessie, zodat dezelfde workout niet twee keer binnenkomt
alter table public.workout_sessions
  add column if not exists source text,
  add column if not exists source_ref text;
create unique index if not exists workout_sessions_source_ref
  on public.workout_sessions (user_id, source_ref) where source_ref is not null;

-- Importsleutels: alleen de hash wordt bewaard, de sleutel zelf zie je één keer
create table if not exists public.import_keys (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  key_hash   text not null unique,
  created_at timestamptz not null default now()
);
alter table public.import_keys enable row level security;
create policy "import_keys_select_own" on public.import_keys for select to authenticated using (user_id = auth.uid());

create extension if not exists pgcrypto with schema extensions;

-- Nieuwe sleutel maken (vervangt de vorige)
create or replace function public.new_import_key()
returns text language plpgsql security definer set search_path = public, extensions as $$
declare k text;
begin
  if auth.uid() is null then raise exception 'Niet ingelogd'; end if;
  k := 'gym_' || encode(gen_random_bytes(24), 'hex');
  insert into import_keys (user_id, key_hash) values (auth.uid(), encode(digest(k, 'sha256'), 'hex'))
  on conflict (user_id) do update set key_hash = excluded.key_hash, created_at = now();
  return k;
end $$;
revoke all on function public.new_import_key() from public, anon;
grant execute on function public.new_import_key() to authenticated;

-- Spiergroep raden voor een oefening die we nog niet kennen
create or replace function public.guess_muscle_group(t text)
returns public.muscle_group language sql immutable as $$
  select case
    when t ~* '(bench|chest|fly|flye|push ?up|pec|dip)' then 'chest'
    when t ~* '(curl)' and t !~* '(leg curl|hamstring|wrist)' then 'biceps'
    when t ~* '(tricep|pushdown|skull|kickback)' then 'triceps'
    when t ~* '(shoulder|overhead press|military|lateral raise|front raise|rear delt|face pull|arnold|upright)' then 'shoulders'
    when t ~* '(row|pulldown|pull ?up|chin ?up|lat |deadlift|shrug|back extension|hyperextension)' then 'back'
    when t ~* '(squat|leg press|leg extension|lunge|split squat|step ?up|hack)' then 'quads'
    when t ~* '(leg curl|hamstring|romanian|rdl|good morning|nordic)' then 'hamstrings'
    when t ~* '(hip thrust|glute|kickback|abduct)' then 'glutes'
    when t ~* '(adduct)' then 'adductors'
    when t ~* '(calf|calves)' then 'calves'
    when t ~* '(crunch|plank|sit ?up|ab |abs|leg raise|oblique|russian twist|wood ?chop)' then 'abs'
    when t ~* '(wrist|forearm|grip|farmer)' then 'forearms'
    when t ~* '(run|bike|cycling|row(ing)? machine|elliptical|treadmill|walk|stair|swim|jump rope)' then 'cardio'
    else 'full_body'
  end::public.muscle_group
$$;

-- Workouts importeren. p_workouts is een lijst van:
-- { ref, title, start, end, description, exercises: [{ title, notes, sets: [{ type, weight_kg, reps, rpe }] }] }
create or replace function public.hevy_import(p_key text, p_workouts jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  w jsonb; ex jsonb; st jsonb;
  sid uuid; eid uuid; lid uuid;
  ex_pos int; set_no int;
  n_new int := 0; n_skip int := 0; n_ex_new int := 0;
  t text;
begin
  if uid is null and p_key is not null then
    select user_id into uid from import_keys where key_hash = encode(digest(p_key, 'sha256'), 'hex');
  end if;
  if uid is null then raise exception 'Ongeldige of ontbrekende importsleutel'; end if;
  if jsonb_typeof(p_workouts) <> 'array' or jsonb_array_length(p_workouts) > 5000 then raise exception 'Ongeldige gegevens'; end if;

  for w in select * from jsonb_array_elements(p_workouts) loop
    if exists (select 1 from workout_sessions where user_id = uid and source_ref = w->>'ref') then
      n_skip := n_skip + 1; continue;
    end if;
    insert into workout_sessions (user_id, name, started_at, finished_at, notes, source, source_ref)
    values (uid, left(coalesce(nullif(w->>'title', ''), 'Workout'), 80), (w->>'start')::timestamptz,
            greatest(coalesce((w->>'end')::timestamptz, (w->>'start')::timestamptz), (w->>'start')::timestamptz),
            nullif(left(w->>'description', 1000), ''), 'hevy', w->>'ref')
    returning id into sid;
    n_new := n_new + 1;
    ex_pos := 0;
    for ex in select * from jsonb_array_elements(coalesce(w->'exercises', '[]')) loop
      t := left(trim(ex->>'title'), 80);
      if t = '' then continue; end if;
      -- eerst je eigen oefening, dan een gewone oefening met dezelfde naam
      select id into eid from exercises
        where lower(name) = lower(t) and (created_by = uid or is_common)
        order by (created_by = uid) desc nulls last limit 1;
      if eid is null then
        insert into exercises (name, muscle_group, is_common, created_by)
        values (t, guess_muscle_group(t), false, uid) returning id into eid;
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
  return jsonb_build_object('imported', n_new, 'skipped', n_skip, 'new_exercises', n_ex_new);
end $$;
revoke all on function public.hevy_import(text, jsonb) from public;
grant execute on function public.hevy_import(text, jsonb) to anon, authenticated;
