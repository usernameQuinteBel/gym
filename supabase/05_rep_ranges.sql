-- =========================================================
-- GYM APP - STAP 5: eigen rep-bereiken per doel
-- =========================================================
alter table public.profiles
  add column rep_ranges jsonb not null
  default '{"strength": [3, 6], "hypertrophy": [6, 12], "endurance": [12, 20]}'::jsonb;

-- Elk bereik: twee gehele getallen, min ≤ max, tussen 1 en 50
alter table public.profiles add constraint rep_ranges_valid check (
  jsonb_typeof(rep_ranges -> 'strength') = 'array'
  and jsonb_typeof(rep_ranges -> 'hypertrophy') = 'array'
  and jsonb_typeof(rep_ranges -> 'endurance') = 'array'
  and (rep_ranges -> 'strength' ->> 0)::int between 1 and 50
  and (rep_ranges -> 'strength' ->> 1)::int between (rep_ranges -> 'strength' ->> 0)::int and 50
  and (rep_ranges -> 'hypertrophy' ->> 0)::int between 1 and 50
  and (rep_ranges -> 'hypertrophy' ->> 1)::int between (rep_ranges -> 'hypertrophy' ->> 0)::int and 50
  and (rep_ranges -> 'endurance' ->> 0)::int between 1 and 50
  and (rep_ranges -> 'endurance' ->> 1)::int between (rep_ranges -> 'endurance' ->> 0)::int and 50
);
