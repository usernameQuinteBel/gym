-- GYM APP - stap 21: live verversen
-- De pc-app en de site krijgen een seintje als er workouts bijkomen of veranderen (bv. na een Hevy-import).
-- Realtime volgt de RLS: je krijgt alleen seintjes over je eigen workouts.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'workout_sessions') then
    alter publication supabase_realtime add table public.workout_sessions;
  end if;
end $$;

select 'live klaar' as status;
