-- =========================================================
-- GYM APP - STAP 3: aanpassingen voor sessies loggen
-- =========================================================

-- Lege gewicht/reps toelaten: een set die nog niet ingevuld is, is null (niet 0)
alter table public.set_logs
  alter column weight_kg drop not null,
  alter column weight_kg drop default,
  alter column reps drop not null,
  alter column reps drop default;

-- Rusttijd per oefening in een sessie (overgenomen uit de routine)
alter table public.exercise_logs
  add column rest_seconds int not null default 90 check (rest_seconds >= 0);

-- Maximaal één lopende sessie per gebruiker
create unique index one_active_session_per_user
  on public.workout_sessions (user_id) where finished_at is null;
