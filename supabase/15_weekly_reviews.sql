-- Wekelijkse beoordeling door de coach (Groei-pagina)
create table if not exists public.weekly_reviews (
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  lang text not null default 'nl',
  complete boolean not null default true,
  summary text,
  good text,
  improve text,
  workouts jsonb not null default '[]',
  created_at timestamptz not null default now(),
  primary key (user_id, week_start, lang)
);
alter table public.weekly_reviews enable row level security;
drop policy if exists "eigen weekbeoordelingen" on public.weekly_reviews;
create policy "eigen weekbeoordelingen" on public.weekly_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.weekly_reviews to authenticated;
select 'weekly_reviews klaar' as status;
