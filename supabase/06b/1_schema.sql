-- GYM APP - STAP 6b: fijne spieren, spieren per oefening, eigen doel, Free Exercise DB
-- (voer eerst 06a_enum.sql uit)

create table public.muscles (
  id text primary key,
  name_nl text not null,
  muscle_group public.muscle_group not null,
  sort int not null
);
alter table public.muscles enable row level security;
create policy "muscles_select" on public.muscles for select to authenticated using (true);

insert into public.muscles (id, name_nl, muscle_group, sort) values
  ('pec_upper', 'Bovenste borst', 'chest', 0),
  ('pec_mid', 'Middelste borst', 'chest', 1),
  ('pec_lower', 'Onderste borst', 'chest', 2),
  ('serratus', 'Serratus anterior', 'chest', 3),
  ('delt_front', 'Voorste deltaspier', 'shoulders', 4),
  ('delt_side', 'Zijdelingse deltaspier', 'shoulders', 5),
  ('delt_rear', 'Achterste deltaspier', 'shoulders', 6),
  ('traps_upper', 'Bovenste trapezius', 'back', 7),
  ('traps_mid', 'Middelste trapezius', 'back', 8),
  ('traps_lower', 'Onderste trapezius', 'back', 9),
  ('lats', 'Brede rugspier', 'back', 10),
  ('rhomboids', 'Ruitvormige spieren', 'back', 11),
  ('teres_major', 'Grote ronde spier', 'back', 12),
  ('infraspinatus', 'Onderdoornspier en kleine ronde spier', 'back', 13),
  ('erectors', 'Rugstrekkers', 'back', 14),
  ('biceps_brachii', 'Biceps', 'biceps', 15),
  ('brachialis', 'Brachialis', 'biceps', 16),
  ('triceps_long', 'Triceps, lange kop', 'triceps', 17),
  ('triceps_lateral', 'Triceps, buitenste kop', 'triceps', 18),
  ('triceps_medial', 'Triceps, binnenste kop', 'triceps', 19),
  ('brachioradialis', 'Brachioradialis', 'forearms', 20),
  ('forearm_flexors', 'Onderarmbuigers', 'forearms', 21),
  ('forearm_extensors', 'Onderarmstrekkers', 'forearms', 22),
  ('rectus_abdominis', 'Rechte buikspier', 'abs', 23),
  ('obliques', 'Schuine buikspieren', 'abs', 24),
  ('glute_max', 'Grote bilspier', 'glutes', 25),
  ('glute_med', 'Middelste bilspier', 'glutes', 26),
  ('rectus_femoris', 'Rectus femoris', 'quads', 27),
  ('vastus_lateralis', 'Vastus lateralis', 'quads', 28),
  ('vastus_medialis', 'Vastus medialis', 'quads', 29),
  ('vastus_intermedius', 'Vastus intermedius', 'quads', 30),
  ('adductors', 'Adductoren', 'adductors', 31),
  ('biceps_femoris', 'Biceps femoris', 'hamstrings', 32),
  ('semitendinosus', 'Semitendinosus', 'hamstrings', 33),
  ('semimembranosus', 'Semimembranosus', 'hamstrings', 34),
  ('gastrocnemius', 'Gastrocnemius', 'calves', 35),
  ('soleus', 'Soleus', 'calves', 36),
  ('tibialis', 'Tibialis anterior', 'calves', 37),
  ('neck', 'Nekspieren', 'neck', 38);

create table public.exercise_muscles (
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  muscle_id   text not null references public.muscles(id),
  role        text not null check (role in ('primary', 'secondary')),
  share       numeric(3,2) not null check (share > 0 and share <= 1),
  primary key (exercise_id, muscle_id)
);
create index on public.exercise_muscles (muscle_id);
alter table public.exercise_muscles enable row level security;
create policy "exercise_muscles_select" on public.exercise_muscles for select to authenticated
  using (exists (select 1 from public.exercises e where e.id = exercise_id and (e.is_common or e.created_by = (select auth.uid()))));
create policy "exercise_muscles_write_own" on public.exercise_muscles for all to authenticated
  using (exists (select 1 from public.exercises e where e.id = exercise_id and not e.is_common and e.created_by = (select auth.uid())))
  with check (exists (select 1 from public.exercises e where e.id = exercise_id and not e.is_common and e.created_by = (select auth.uid())));

-- Eigen doel: vrije naam en rep-bereik
alter table public.profiles
  add column goal_name text not null default 'Spiermassa' check (char_length(goal_name) between 1 and 40),
  add column goal_rep_min int not null default 6 check (goal_rep_min between 1 and 50),
  add column goal_rep_max int not null default 12 check (goal_rep_max between 1 and 50),
  add constraint goal_rep_order check (goal_rep_min <= goal_rep_max);
alter table public.profiles drop constraint if exists rep_ranges_valid;
alter table public.profiles drop column if exists rep_ranges;

-- Beelden: eigen zwart-wit kopie (lokaal) of rechtstreeks van Free Exercise DB
alter table public.exercises add column media_local boolean not null default false;
update public.exercises set media_local = true where media_slug is not null;

