-- Stap 9: voortgangsfoto's en de coach-chat. Alles alleen zichtbaar voor jezelf.

create table public.progress_photos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  taken_on    date not null default current_date,
  image_path  text not null,
  note        text check (char_length(note) <= 1000),
  good        text check (char_length(good) <= 1000),
  improve     text check (char_length(improve) <= 1000),
  snapshot    jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index on public.progress_photos (user_id, taken_on desc);

create table public.coach_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        text not null check (role in ('user', 'assistant')),
  content     text not null check (char_length(content) <= 8000),
  image_path  text,
  created_at  timestamptz not null default now()
);
create index on public.coach_messages (user_id, created_at);

alter table public.progress_photos enable row level security;
alter table public.coach_messages enable row level security;

create policy "progress_photos_own_select" on public.progress_photos for select to authenticated using (user_id = (select auth.uid()));
create policy "progress_photos_own_insert" on public.progress_photos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "progress_photos_own_update" on public.progress_photos for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "progress_photos_own_delete" on public.progress_photos for delete to authenticated using (user_id = (select auth.uid()));

create policy "coach_messages_own_select" on public.coach_messages for select to authenticated using (user_id = (select auth.uid()));
create policy "coach_messages_own_insert" on public.coach_messages for insert to authenticated with check (user_id = (select auth.uid()));
create policy "coach_messages_own_delete" on public.coach_messages for delete to authenticated using (user_id = (select auth.uid()));

-- Privé opslag, één map per gebruiker
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "progress_photos_files_select" on storage.objects for select to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "progress_photos_files_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "progress_photos_files_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
