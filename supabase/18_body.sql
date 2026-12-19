-- Lengte en gewicht apart van het profiel: alleen zichtbaar voor jezelf,
-- en voor vrienden als je share_body aanzet.
create table if not exists public.profile_body (
  user_id         uuid primary key references public.profiles(id) on delete cascade,
  height_cm       numeric(5,1) check (height_cm > 0),
  body_weight_kg  numeric(5,1) check (body_weight_kg > 0),
  updated_at      timestamptz not null default now()
);

do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'height_cm') then
    execute 'insert into public.profile_body (user_id, height_cm, body_weight_kg)
      select id, height_cm, body_weight_kg from public.profiles
      where height_cm is not null or body_weight_kg is not null
      on conflict (user_id) do nothing';
  end if;
end $$;

alter table public.profiles drop column if exists height_cm, drop column if exists body_weight_kg;
alter table public.profiles add column if not exists share_body boolean not null default false;

create or replace function private.can_view_body(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target = auth.uid()
    or (private.are_friends(auth.uid(), target)
        and coalesce((select p.share_body from public.profiles p where p.id = target), false));
$$;
revoke all on function private.can_view_body(uuid) from public, anon;
grant execute on function private.can_view_body(uuid) to authenticated;

alter table public.profile_body enable row level security;
drop policy if exists "profile_body_select" on public.profile_body;
drop policy if exists "profile_body_own" on public.profile_body;
create policy "profile_body_select" on public.profile_body
  for select to authenticated using (private.can_view_body(user_id));
create policy "profile_body_own" on public.profile_body
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

select 'lichaam klaar' as status;
