-- =========================================================
-- GYM APP - STAP 4: uitleg, beelden en privé eigen oefeningen
-- Beelden: free-exercise-db (public domain), lokaal in /public/exercises
-- =========================================================

alter table public.exercises
  add column media_slug text,
  add column instructions text[] not null default '{}',
  add column secondary_muscles public.muscle_group[] not null default '{}',
  add column level text check (level in ('beginner', 'intermediate', 'expert')),
  add column image_path text;  -- eigen foto in storage (privé)

-- Eigen oefeningen zijn privé: alleen de maker ziet en kiest ze
drop policy "exercises_select" on public.exercises;
create policy "exercises_select" on public.exercises
  for select to authenticated
  using (is_common or created_by = (select auth.uid()));

-- Wel nodig: de naam tonen in sessies van vrienden. Daarvoor een functie die alleen id + naam geeft.
create or replace function public.exercise_names(ids uuid[])
returns table (id uuid, name text)
language sql stable security definer set search_path = '' as $$
  select e.id, e.name from public.exercises e
  where e.id = any(ids)
    and (e.is_common or e.created_by = auth.uid() or private.are_friends(auth.uid(), e.created_by));
$$;
revoke all on function public.exercise_names(uuid[]) from public, anon;
grant execute on function public.exercise_names(uuid[]) to authenticated;

update public.exercises set media_slug = 'Barbell_Bench_Press_-_Medium_Grip', level = 'beginner', secondary_muscles = array['shoulders', 'triceps']::public.muscle_group[],
  instructions = array['Lig op de bank met je ogen onder de stang en je voeten plat op de grond.', 'Pak de stang iets breder dan schouderbreedte, trek je schouderbladen samen en til de stang uit het rek.', 'Laat de stang gecontroleerd zakken tot ze je borst net raakt, ellebogen ongeveer 45° van je lichaam.', 'Duw de stang in een rechte lijn terug omhoog tot je armen gestrekt zijn.']
  where is_common and name = 'Bench Press (Barbell)';
update public.exercises set media_slug = 'Incline_Dumbbell_Press', level = 'beginner', secondary_muscles = array['shoulders', 'triceps']::public.muscle_group[],
  instructions = array['Zet de bank op 30 à 45° en ga zitten met een dumbbell op elke dij.', 'Leg je achterover en breng de dumbbells naast je borst, handpalmen naar voren.', 'Duw ze omhoog tot ze boven je schouders bijna tegen elkaar komen.', 'Laat ze langzaam terug zakken tot je een stretch in je borst voelt.']
  where is_common and name = 'Incline Bench Press (Dumbbell)';
update public.exercises set media_slug = 'Cable_Crossover', level = 'beginner', secondary_muscles = array['shoulders']::public.muscle_group[],
  instructions = array['Zet beide katrollen hoog en neem in elke hand een handvat.', 'Zet een stap naar voren, buig lichtjes voorover en houd je ellebogen licht gebogen.', 'Breng je handen in een boog naar elkaar voor je borst en knijp even.', 'Laat je armen gecontroleerd terug openen tot je een stretch voelt.']
  where is_common and name = 'Chest Fly (Cable)';
update public.exercises set media_slug = 'Machine_Bench_Press', level = 'beginner', secondary_muscles = array['shoulders', 'triceps']::public.muscle_group[],
  instructions = array['Stel de zitting zo in dat de handvatten op borsthoogte zitten.', 'Zet je rug tegen het kussen en pak de handvatten vast.', 'Duw naar voren tot je armen bijna gestrekt zijn, zonder je ellebogen op slot te zetten.', 'Laat het gewicht langzaam terugkomen tot je een stretch in je borst voelt.']
  where is_common and name = 'Chest Press (Machine)';
update public.exercises set media_slug = 'Pushups', level = 'beginner', secondary_muscles = array['shoulders', 'triceps', 'abs']::public.muscle_group[],
  instructions = array['Zet je handen iets breder dan je schouders, je lichaam in een rechte lijn van hoofd tot hielen.', 'Span je buik en bilspieren aan.', 'Zak tot je borst bijna de grond raakt, ellebogen schuin naar achter.', 'Duw jezelf terug omhoog zonder je heupen te laten zakken.']
  where is_common and name = 'Push-up';
update public.exercises set media_slug = 'Barbell_Deadlift', level = 'intermediate', secondary_muscles = array['hamstrings', 'glutes', 'forearms']::public.muscle_group[],
  instructions = array['Sta met je voeten op heupbreedte, de stang boven het midden van je voet.', 'Buig door je heupen en knieën en pak de stang net buiten je benen vast.', 'Maak je rug recht, borst omhoog, en span je lichaam aan.', 'Duw de grond weg en kom recht door heupen en knieën tegelijk te strekken, de stang dicht bij je benen.', 'Breng de stang gecontroleerd terug naar de grond met een rechte rug.']
  where is_common and name = 'Deadlift (Barbell)';
update public.exercises set media_slug = 'Pullups', level = 'intermediate', secondary_muscles = array['biceps', 'forearms']::public.muscle_group[],
  instructions = array['Hang aan de stang met je handen iets breder dan schouderbreedte, handpalmen van je weg.', 'Trek je schouders naar beneden en span je buik aan.', 'Trek jezelf omhoog tot je kin boven de stang komt.', 'Laat jezelf langzaam zakken tot je armen gestrekt zijn.']
  where is_common and name = 'Pull-up';
update public.exercises set media_slug = 'Wide-Grip_Lat_Pulldown', level = 'beginner', secondary_muscles = array['biceps']::public.muscle_group[],
  instructions = array['Ga zitten met je dijen onder de kussens en pak de stang breed vast.', 'Leun een klein beetje achterover en houd je borst omhoog.', 'Trek de stang naar je bovenborst door je ellebogen naar beneden en achter te brengen.', 'Laat de stang gecontroleerd terug omhoog gaan tot je armen gestrekt zijn.']
  where is_common and name = 'Lat Pulldown (Cable)';
update public.exercises set media_slug = 'Bent_Over_Barbell_Row', level = 'intermediate', secondary_muscles = array['biceps', 'hamstrings']::public.muscle_group[],
  instructions = array['Pak de stang op schouderbreedte en buig voorover vanuit je heupen tot je romp bijna horizontaal is.', 'Houd je rug recht en je knieën licht gebogen.', 'Trek de stang naar je buik en knijp je schouderbladen samen.', 'Laat de stang langzaam zakken tot je armen gestrekt zijn.']
  where is_common and name = 'Bent Over Row (Barbell)';
update public.exercises set media_slug = 'Seated_Cable_Rows', level = 'beginner', secondary_muscles = array['biceps']::public.muscle_group[],
  instructions = array['Ga zitten met je voeten tegen de steun en pak het handvat vast.', 'Zit rechtop met je borst omhoog en je knieën licht gebogen.', 'Trek het handvat naar je buik en breng je schouderbladen naar elkaar.', 'Laat het gewicht gecontroleerd terug naar voren gaan zonder je rug rond te maken.']
  where is_common and name = 'Seated Row (Cable)';
update public.exercises set media_slug = 'One-Arm_Dumbbell_Row', level = 'beginner', secondary_muscles = array['biceps']::public.muscle_group[],
  instructions = array['Zet één knie en één hand op de bank, je rug recht en evenwijdig met de grond.', 'Neem met de andere hand een dumbbell, arm gestrekt naar beneden.', 'Trek de dumbbell naar je heup, elleboog dicht bij je lichaam.', 'Laat hem langzaam zakken en wissel na je set van kant.']
  where is_common and name = 'One Arm Row (Dumbbell)';
update public.exercises set media_slug = 'Standing_Military_Press', level = 'intermediate', secondary_muscles = array['triceps']::public.muscle_group[],
  instructions = array['Sta rechtop met de stang op je bovenborst, handen net buiten je schouders.', 'Span je buik en bilspieren aan.', 'Duw de stang recht omhoog en breng je hoofd licht naar achter om ze te laten passeren.', 'Strek je armen volledig boven je hoofd en laat de stang gecontroleerd terug zakken.']
  where is_common and name = 'Overhead Press (Barbell)';
update public.exercises set media_slug = 'Dumbbell_Shoulder_Press', level = 'beginner', secondary_muscles = array['triceps']::public.muscle_group[],
  instructions = array['Zit rechtop op een bank met rugleuning, dumbbells op schouderhoogte.', 'Houd je handpalmen naar voren en je ellebogen iets voor je lichaam.', 'Duw de dumbbells omhoog tot je armen bijna gestrekt zijn.', 'Laat ze langzaam terug zakken tot schouderhoogte.']
  where is_common and name = 'Shoulder Press (Dumbbell)';
update public.exercises set media_slug = 'Side_Lateral_Raise', level = 'beginner', secondary_muscles = array['shoulders']::public.muscle_group[],
  instructions = array['Sta rechtop met een dumbbell in elke hand naast je lichaam.', 'Houd je ellebogen licht gebogen.', 'Til je armen zijwaarts op tot schouderhoogte, alsof je water uitgiet.', 'Laat ze langzaam terug zakken zonder te zwaaien.']
  where is_common and name = 'Lateral Raise (Dumbbell)';
update public.exercises set media_slug = 'Face_Pull', level = 'intermediate', secondary_muscles = array['back']::public.muscle_group[],
  instructions = array['Zet de katrol op ooghoogte met een touw en pak beide uiteinden vast.', 'Zet een stap achteruit tot je armen gestrekt zijn.', 'Trek het touw naar je gezicht en breng je handen naast je oren, ellebogen hoog.', 'Laat het touw gecontroleerd terug naar voren gaan.']
  where is_common and name = 'Face Pull (Cable)';
update public.exercises set media_slug = 'Reverse_Machine_Flyes', level = 'beginner', secondary_muscles = array['back']::public.muscle_group[],
  instructions = array['Ga met je borst tegen het kussen zitten en pak de handvatten vast.', 'Houd je armen bijna gestrekt.', 'Breng je armen in een boog naar achter tot ze in lijn met je lichaam zijn.', 'Laat ze langzaam terugkomen.']
  where is_common and name = 'Reverse Fly (Machine)';
update public.exercises set media_slug = 'Barbell_Curl', level = 'beginner', secondary_muscles = array['forearms']::public.muscle_group[],
  instructions = array['Sta rechtop en pak de stang op schouderbreedte, handpalmen naar voren.', 'Houd je ellebogen tegen je zij.', 'Buig je armen en breng de stang naar je schouders.', 'Laat de stang langzaam zakken tot je armen gestrekt zijn.']
  where is_common and name = 'Bicep Curl (Barbell)';
update public.exercises set media_slug = 'Hammer_Curls', level = 'beginner', secondary_muscles = array['forearms']::public.muscle_group[],
  instructions = array['Sta rechtop met een dumbbell in elke hand, handpalmen naar je lichaam.', 'Houd je ellebogen tegen je zij.', 'Buig je arm en breng de dumbbell naar je schouder, je pols blijft neutraal.', 'Laat hem gecontroleerd zakken.']
  where is_common and name = 'Hammer Curl (Dumbbell)';
update public.exercises set media_slug = 'Machine_Preacher_Curls', level = 'beginner', secondary_muscles = array['forearms']::public.muscle_group[],
  instructions = array['Stel de zitting zo in dat je bovenarmen plat op het kussen liggen.', 'Pak de handvatten vast met je handpalmen naar boven.', 'Buig je armen tot je handen bij je schouders zijn.', 'Laat het gewicht langzaam terug zakken tot je armen bijna gestrekt zijn.']
  where is_common and name = 'Preacher Curl (Machine)';
update public.exercises set media_slug = 'Standing_Biceps_Cable_Curl', level = 'beginner', secondary_muscles = array['forearms']::public.muscle_group[],
  instructions = array['Zet de katrol laag en pak de stang vast, handpalmen naar boven.', 'Sta rechtop met je ellebogen tegen je zij.', 'Buig je armen en breng de stang naar je schouders.', 'Laat de stang gecontroleerd terug zakken.']
  where is_common and name = 'Bicep Curl (Cable)';
update public.exercises set media_slug = 'Triceps_Pushdown', level = 'beginner', secondary_muscles = '{}',
  instructions = array['Zet de katrol hoog en pak de stang of het touw vast.', 'Houd je ellebogen tegen je zij en leun een klein beetje voorover.', 'Duw naar beneden tot je armen gestrekt zijn.', 'Laat het handvat langzaam terugkomen tot je ellebogen ongeveer 90° gebogen zijn.']
  where is_common and name = 'Triceps Pushdown (Cable)';
update public.exercises set media_slug = 'EZ-Bar_Skullcrusher', level = 'intermediate', secondary_muscles = '{}',
  instructions = array['Lig op een bank met de EZ-stang gestrekt boven je borst.', 'Houd je bovenarmen stil.', 'Buig je ellebogen en laat de stang zakken naar je voorhoofd.', 'Strek je armen terug tot de beginpositie.']
  where is_common and name = 'Skull Crusher (EZ Bar)';
update public.exercises set media_slug = 'Standing_Dumbbell_Triceps_Extension', level = 'beginner', secondary_muscles = '{}',
  instructions = array['Sta of zit rechtop en houd één dumbbell met beide handen boven je hoofd.', 'Houd je bovenarmen naast je oren.', 'Laat de dumbbell achter je hoofd zakken door je ellebogen te buigen.', 'Strek je armen terug omhoog.']
  where is_common and name = 'Overhead Triceps Extension (Dumbbell)';
update public.exercises set media_slug = 'Dips_-_Triceps_Version', level = 'intermediate', secondary_muscles = array['chest', 'shoulders']::public.muscle_group[],
  instructions = array['Steun op de stangen met gestrekte armen, lichaam rechtop.', 'Laat jezelf zakken door je ellebogen te buigen tot ze ongeveer 90° zijn.', 'Houd je ellebogen dicht bij je lichaam voor meer triceps.', 'Duw jezelf terug omhoog tot je armen gestrekt zijn.']
  where is_common and name = 'Dips';
update public.exercises set media_slug = 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench', level = 'beginner', secondary_muscles = '{}',
  instructions = array['Ga op je knieën naast een bank zitten en leg je onderarm erop, hand over de rand.', 'Houd een dumbbell vast met je handpalm naar boven.', 'Laat je pols langzaam naar beneden zakken.', 'Krul je pols zo ver mogelijk omhoog.']
  where is_common and name = 'Wrist Curl (Dumbbell)';
update public.exercises set media_slug = 'Barbell_Full_Squat', level = 'intermediate', secondary_muscles = array['glutes', 'hamstrings', 'abs']::public.muscle_group[],
  instructions = array['Leg de stang op je bovenrug en zet je voeten op schouderbreedte.', 'Span je buik aan en houd je borst omhoog.', 'Zak door heupen en knieën tot je dijen minstens horizontaal zijn, knieën in de richting van je tenen.', 'Duw door je hele voet terug omhoog.']
  where is_common and name = 'Squat (Barbell)';
update public.exercises set media_slug = 'Leg_Press', level = 'beginner', secondary_muscles = array['glutes', 'hamstrings']::public.muscle_group[],
  instructions = array['Ga zitten met je rug tegen het kussen en je voeten op schouderbreedte op het platform.', 'Ontgrendel de veiligheid.', 'Laat het platform zakken tot je knieën ongeveer 90° gebogen zijn.', 'Duw het terug weg zonder je knieën op slot te zetten.']
  where is_common and name = 'Leg Press (Machine)';
update public.exercises set media_slug = 'Leg_Extensions', level = 'beginner', secondary_muscles = '{}',
  instructions = array['Ga zitten met het kussen net boven je enkels.', 'Pak de handvatten naast de zitting vast.', 'Strek je benen tot ze bijna recht zijn en knijp je dijspieren aan.', 'Laat het gewicht langzaam terug zakken.']
  where is_common and name = 'Leg Extension (Machine)';
update public.exercises set media_slug = 'Split_Squat_with_Dumbbells', level = 'intermediate', secondary_muscles = array['glutes', 'hamstrings']::public.muscle_group[],
  instructions = array['Leg je achterste voet op een bank en zet je voorste voet een grote stap vooruit.', 'Houd een dumbbell in elke hand.', 'Zak recht naar beneden tot je voorste dij bijna horizontaal is.', 'Duw door je voorste hiel terug omhoog en wissel na je set van been.']
  where is_common and name = 'Bulgarian Split Squat (Dumbbell)';
update public.exercises set media_slug = 'Goblet_Squat', level = 'beginner', secondary_muscles = array['glutes']::public.muscle_group[],
  instructions = array['Houd één dumbbell verticaal tegen je borst.', 'Zet je voeten iets breder dan schouderbreedte.', 'Zak diep door je heupen en knieën, ellebogen tussen je knieën.', 'Duw jezelf terug omhoog met je borst rechtop.']
  where is_common and name = 'Goblet Squat (Dumbbell)';
update public.exercises set media_slug = 'Romanian_Deadlift', level = 'intermediate', secondary_muscles = array['glutes', 'back']::public.muscle_group[],
  instructions = array['Sta rechtop met de stang voor je dijen.', 'Houd je knieën licht gebogen en je rug recht.', 'Duw je heupen naar achter en laat de stang langs je benen zakken tot je een stretch in je hamstrings voelt.', 'Kom terug recht door je heupen naar voren te duwen.']
  where is_common and name = 'Romanian Deadlift (Barbell)';
update public.exercises set media_slug = 'Lying_Leg_Curls', level = 'beginner', secondary_muscles = array['calves']::public.muscle_group[],
  instructions = array['Lig op je buik op de machine met het kussen net boven je hielen.', 'Pak de handvatten vast.', 'Buig je knieën en trek het kussen zo ver mogelijk naar je billen.', 'Laat het langzaam terugkomen.']
  where is_common and name = 'Leg Curl (Machine)';
update public.exercises set media_slug = 'Barbell_Hip_Thrust', level = 'intermediate', secondary_muscles = array['hamstrings']::public.muscle_group[],
  instructions = array['Zit op de grond met je bovenrug tegen een bank en de stang over je heupen.', 'Zet je voeten plat op de grond op heupbreedte.', 'Duw je heupen omhoog tot je lichaam van knieën tot schouders recht is en knijp je bilspieren aan.', 'Laat je heupen gecontroleerd zakken.']
  where is_common and name = 'Hip Thrust (Barbell)';
update public.exercises set media_slug = 'Glute_Kickback', level = 'beginner', secondary_muscles = array['hamstrings']::public.muscle_group[],
  instructions = array['Maak een enkelband vast aan de lage katrol.', 'Sta naar de machine toe en houd je vast.', 'Duw je been naar achter met een licht gebogen knie en knijp je bilspier aan.', 'Laat het been gecontroleerd terugkomen en wissel na je set.']
  where is_common and name = 'Glute Kickback (Cable)';
update public.exercises set media_slug = 'Standing_Calf_Raises', level = 'beginner', secondary_muscles = '{}',
  instructions = array['Zet je schouders onder de kussens en je voorvoeten op de rand.', 'Laat je hielen zakken tot je een stretch in je kuiten voelt.', 'Kom zo hoog mogelijk op je tenen.', 'Houd even vast en zak langzaam terug.']
  where is_common and name = 'Standing Calf Raise (Machine)';
update public.exercises set media_slug = 'Seated_Calf_Raise', level = 'beginner', secondary_muscles = '{}',
  instructions = array['Ga zitten met het kussen op je dijen en je voorvoeten op de rand.', 'Laat je hielen zakken tot een goede stretch.', 'Duw je hielen zo hoog mogelijk omhoog.', 'Zak langzaam terug.']
  where is_common and name = 'Seated Calf Raise (Machine)';
update public.exercises set media_slug = 'Plank', level = 'beginner', secondary_muscles = array['shoulders']::public.muscle_group[],
  instructions = array['Steun op je onderarmen en tenen, ellebogen onder je schouders.', 'Maak een rechte lijn van hoofd tot hielen.', 'Span je buik en bilspieren aan en adem rustig door.', 'Houd deze positie zo lang als je doel aangeeft.']
  where is_common and name = 'Plank';
update public.exercises set media_slug = 'Cable_Crunch', level = 'beginner', secondary_muscles = '{}',
  instructions = array['Kniel voor de hoge katrol en houd het touw naast je hoofd.', 'Houd je heupen stil.', 'Rol je romp naar beneden en breng je ellebogen naar je knieën.', 'Kom gecontroleerd terug omhoog.']
  where is_common and name = 'Crunch (Cable)';
update public.exercises set media_slug = 'Hanging_Leg_Raise', level = 'intermediate', secondary_muscles = array['forearms']::public.muscle_group[],
  instructions = array['Hang aan een stang met gestrekte armen.', 'Span je buik aan en voorkom zwaaien.', 'Til je benen op tot ze minstens horizontaal zijn.', 'Laat ze langzaam terug zakken.']
  where is_common and name = 'Hanging Leg Raise';
update public.exercises set media_slug = 'One-Arm_Kettlebell_Swings', level = 'intermediate', secondary_muscles = array['glutes', 'hamstrings', 'shoulders']::public.muscle_group[],
  instructions = array['Sta met je voeten iets breder dan schouderbreedte, de kettlebell voor je op de grond.', 'Pak hem vast, duw je heupen naar achter en zwaai hem tussen je benen.', 'Duw je heupen krachtig naar voren zodat de kettlebell tot borsthoogte zwaait.', 'Laat hem terug tussen je benen zwaaien en herhaal in één vloeiende beweging.']
  where is_common and name = 'Kettlebell Swing';
update public.exercises set media_slug = 'Jogging_Treadmill', level = 'beginner', secondary_muscles = array['quads', 'hamstrings', 'calves']::public.muscle_group[],
  instructions = array['Stap op de loopband en start op een rustig tempo.', 'Verhoog het tempo geleidelijk tot je doelsnelheid.', 'Loop rechtop en kijk vooruit.', 'Bouw op het einde een paar minuten af.']
  where is_common and name = 'Treadmill';
update public.exercises set media_slug = 'Rowing_Stationary', level = 'beginner', secondary_muscles = array['back', 'quads', 'biceps']::public.muscle_group[],
  instructions = array['Ga zitten, maak je voeten vast en pak het handvat.', 'Duw eerst af met je benen, leun dan licht achterover en trek het handvat naar je buik.', 'Breng je armen terug naar voren, dan je romp, en buig als laatste je knieën.', 'Houd een rustig, gelijkmatig ritme.']
  where is_common and name = 'Rowing Machine';

-- ---------- Storage: eigen foto's (privé, per gebruiker een map) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-images', 'exercise-images', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "exercise_images_own_select" on storage.objects for select to authenticated
  using (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "exercise_images_own_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "exercise_images_own_update" on storage.objects for update to authenticated
  using (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "exercise_images_own_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'exercise-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
