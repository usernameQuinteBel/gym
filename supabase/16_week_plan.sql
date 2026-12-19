-- Eigen weekindeling op de Schema-pagina: per dag een workout, 'rest' of null (automatisch)
alter table public.profiles add column if not exists week_plan jsonb;
select 'week_plan klaar' as status;
