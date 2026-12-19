-- Vrienden: een verzoek moet eerst aanvaard worden. Daarna bepaalt ieder zelf wat de ander ziet.
-- share_training: workouts, sets en groei (standaard aan)
-- share_photos:   voortgangsfoto's (standaard uit)
alter table public.profiles
  add column if not exists share_training boolean not null default true,
  add column if not exists share_photos boolean not null default false;

create or replace function private.can_view_user(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target = auth.uid()
    or (private.are_friends(auth.uid(), target)
        and coalesce((select p.share_training from public.profiles p where p.id = target), false));
$$;

create or replace function private.can_view_photos(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select target = auth.uid()
    or (private.are_friends(auth.uid(), target)
        and coalesce((select p.share_photos from public.profiles p where p.id = target), false));
$$;

create or replace function private.can_view_photo_folder(folder text)
returns boolean language sql stable security definer set search_path = '' as $$
  select folder = auth.uid()::text
    or exists (select 1 from public.profiles p
               where p.id::text = folder and p.share_photos and private.are_friends(auth.uid(), p.id));
$$;

revoke all on function private.can_view_photos(uuid), private.can_view_photo_folder(text) from public, anon;
grant execute on function private.can_view_photos(uuid), private.can_view_photo_folder(text) to authenticated;

drop policy if exists "progress_photos_own_select" on public.progress_photos;
drop policy if exists "progress_photos_select" on public.progress_photos;
create policy "progress_photos_select" on public.progress_photos
  for select to authenticated using (private.can_view_photos(user_id));

drop policy if exists "progress_photos_files_select" on storage.objects;
create policy "progress_photos_files_select" on storage.objects for select to authenticated
  using (bucket_id = 'progress-photos' and private.can_view_photo_folder((storage.foldername(name))[1]));

select 'vrienden klaar' as status;
