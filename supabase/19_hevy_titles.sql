-- GYM APP - stap 19: Hevy-namen bewaren en oefeningen met tijd of afstand
-- 1. Elke oefening in een workout krijgt de naam die je in Hevy ziet (ook als hij gekoppeld is
--    aan een oefening uit de bibliotheek). Zo toont het schema dezelfde oefeningen als Hevy.
-- 2. Sets met alleen tijd (plank) of afstand (lopen) worden niet meer overgeslagen.
-- 3. Bij de volgende import worden alle Hevy-workouts opnieuw ingelezen met die gegevens.

alter table public.exercise_logs add column if not exists title text check (char_length(title) <= 80);
alter table public.set_logs
  add column if not exists duration_seconds int check (duration_seconds >= 0),
  add column if not exists distance_m numeric(9,1) check (distance_m >= 0);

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
      insert into exercise_logs (session_id, exercise_id, position, notes, title)
      values (sid, eid, ex_pos, nullif(left(ex->>'notes', 1000), ''), t) returning id into lid;
      ex_pos := ex_pos + 1;
      set_no := 0;
      for st in select * from jsonb_array_elements(coalesce(ex->'sets', '[]')) loop
        set_no := set_no + 1;
        insert into set_logs (exercise_log_id, set_number, set_type, weight_kg, reps, rpe, duration_seconds, distance_m, completed)
        values (lid, set_no,
                (case st->>'type' when 'warmup' then 'warmup' when 'failure' then 'failure' when 'dropset' then 'drop' when 'drop' then 'drop' else 'normal' end)::public.set_type,
                case when st->>'weight_kg' is not null then least(greatest((st->>'weight_kg')::numeric, 0), 9999) end,
                case when st->>'reps' is not null then least(greatest((st->>'reps')::int, 0), 1000) end,
                case when (st->>'rpe')::numeric between 1 and 10 then (st->>'rpe')::numeric end,
                case when st->>'seconds' is not null then least(greatest((st->>'seconds')::int, 0), 86400) end,
                case when st->>'meters' is not null then least(greatest((st->>'meters')::numeric, 0), 1000000) end,
                true);
      end loop;
    end loop;
  end loop;
  return jsonb_build_object('imported', n_new, 'updated', n_upd, 'skipped', n_same, 'new_exercises', n_ex_new);
end $$;
revoke all on function public.hevy_import(text, jsonb) from public;
grant execute on function public.hevy_import(text, jsonb) to anon, authenticated;

update public.workout_sessions set source_hash = null where source = 'hevy';

select 'hevy klaar' as status, (select count(*) from public.workout_sessions where source = 'hevy') as workouts;
