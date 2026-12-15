-- Stap 8: supplementen. Instellingen per profiel, dagelijkse vinkjes in
-- supplement_logs (alleen voor jezelf zichtbaar).

alter table public.profiles
  add column supplements_enabled boolean not null default false,
  add column drink_enabled       boolean not null default false,
  add column drink_name          text    not null default 'Yanga' check (char_length(drink_name) between 1 and 30),
  add column drink_minutes       int     not null default 20 check (drink_minutes between 5 and 120),
  add column creatine_enabled    boolean not null default false,
  add column protein_enabled     boolean not null default false;

create table public.supplement_logs (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  day       date not null,
  kind      text not null check (kind in ('creatine', 'protein')),
  taken_at  timestamptz not null default now(),
  primary key (user_id, day, kind)
);

alter table public.supplement_logs enable row level security;

create policy "supplement_logs_select_own" on public.supplement_logs
  for select to authenticated using (user_id = (select auth.uid()));
create policy "supplement_logs_insert_own" on public.supplement_logs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "supplement_logs_delete_own" on public.supplement_logs
  for delete to authenticated using (user_id = (select auth.uid()));
