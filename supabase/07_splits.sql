-- Stap 7: schema's (splits). Een split is een geordende reeks workouts,
-- bv. Push / Pull / Legs. Per workout bewaren we welke spiergroepen die dag
-- traint, zodat de app oefeningen kan voorstellen.

create table public.splits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create unique index one_active_split_per_user on public.splits(user_id) where is_active;

alter table public.workouts
  add column split_id       uuid references public.splits(id) on delete cascade,
  add column split_position int,
  add column target_muscles public.muscle_group[] not null default '{}';

alter table public.splits enable row level security;

create policy "splits_select" on public.splits
  for select to authenticated using (private.can_view_user(user_id));
create policy "splits_insert_own" on public.splits
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "splits_update_own" on public.splits
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "splits_delete_own" on public.splits
  for delete to authenticated using (user_id = (select auth.uid()));

-- Een workout mag alleen aan een eigen split hangen
create or replace function private.check_workout_split()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.split_id is not null and not exists (
    select 1 from public.splits s where s.id = new.split_id and s.user_id = new.user_id
  ) then
    raise exception 'split hoort niet bij deze gebruiker';
  end if;
  return new;
end $$;

create trigger workouts_check_split
  before insert or update of split_id on public.workouts
  for each row execute function private.check_workout_split();


-- Soort oefening en bekende basisoefeningen, zodat voorstellen bij
-- krachtoefeningen blijven en eerst de bekende lifts kiezen.
alter table public.exercises
  add column category text not null default 'strength',
  add column staple boolean not null default false;

update public.exercises set category = 'other' where media_slug in ('90_90_Hamstring','Adductor','Adductor_Groin','All_Fours_Quad_Stretch','Alternate_Leg_Diagonal_Bound','Ankle_Circles','Ankle_On_The_Knee','Anterior_Tibialis-SMR','Aqua_Jogging','Arm_Circles','Atlas_Stone_Trainer','Atlas_Stones','Axle_Deadlift','Backward_Drag','Backward_Medicine_Ball_Throw','Bear_Crawl_Sled_Drags','Behind_Head_Chest_Stretch','Bench_Jump','Bench_Sprint','Bicycling','Bicycling_Stationary','Box_Jump_Multiple_Response','Box_Skip','Brachialis-SMR','Burpees','Calf_Stretch_Elbows_Against_Wall','Calf_Stretch_Hands_Against_Wall','Calves-SMR','Car_Deadlift','Carioca_Quick_Step','Cat_Stretch','Catch_and_Overhead_Throw','Chair_Leg_Extended_Stretch','Chair_Lower_Back_Stretch','Chair_Upper_Body_Stretch','Chest_And_Front_Of_Shoulder_Stretch','Chest_Push_from_3_point_stance','Chest_Push_multiple_response','Chest_Push_single_response','Chest_Push_with_Run_Release','Chest_Stretch_on_Stability_Ball','Childs_Pose','Chin_To_Chest_Stretch','Circus_Bell','Clean','Clean_Deadlift','Clean_Pull','Clean_Shrug','Clean_and_Jerk','Clean_from_Blocks','Conans_Wheel','Crossover_Reverse_Lunge','Crucifix','Dancers_Stretch','Depth_Jump_Leap','Double_Leg_Butt_Kick','Drop_Push','Dumbbell_Seated_Box_Jump','Dynamic_Back_Stretch','Dynamic_Chest_Stretch','Elbow_Circles','Elbows_Back','Elliptical_Trainer','Fan_Bike','Farmers_Walk','Fast_Skipping','Foot-SMR','Forward_Drag_with_Press','Frankenstein_Squat','Frog_Hops','Front_Box_Jump','Front_Cone_Hops_or_hurdle_hops','Front_Leg_Raises','Groin_and_Back_Stretch','Groiners','Hamstring-SMR','Hamstring_Stretch','Hang_Clean','Hang_Clean_-_Below_the_Knees','Hang_Snatch','Hang_Snatch_-_Below_Knees','Heaving_Snatch_Balance','Heavy_Bag_Thrust','Hip_Circles_prone','Hug_A_Ball','Hug_Knees_To_Chest','Hurdle_Hops','IT_Band_and_Glute_Stretch','Iliotibial_Tract-SMR','Inchworm','Incline_Push-Up_Depth_Jump','Intermediate_Groin_Stretch','Intermediate_Hip_Flexor_and_Quad_Stretch','Iron_Crosses_stretch','Isometric_Chest_Squeezes','Jerk_Balance','Jerk_Dip_Squat','Jogging_Treadmill','Jumping_Jacks','Keg_Load','Kickboard_Swimming','Knee_Across_The_Body','Knee_Circles','Knee_Tuck_Jump','Kneeling_Arm_Drill','Kneeling_Forearm_Stretch','Kneeling_Hip_Flexor','Kneeling_Jump_Squat','Lateral_Bound','Lateral_Box_Jump','Lateral_Cone_Hops','Latissimus_Dorsi-SMR','Leg-Up_Hamstring_Stretch','Linear_3-Part_Start_Technique','Linear_Acceleration_Wall_Drill','Linear_Depth_Jump','Log_Lift','Looking_At_Ceiling','Lower_Back-SMR','Lower_Back_Curl','Lying_Bent_Leg_Groin','Lying_Crossover','Lying_Glute','Lying_Hamstring','Lying_Prone_Quadriceps','Medicine_Ball_Chest_Pass','Medicine_Ball_Full_Twist','Medicine_Ball_Scoop_Throw','Middle_Back_Stretch','Mountain_Climbers','Moving_Claw_Series','Muscle_Snatch','Neck-SMR','Olympic_Squat','On-Your-Back_Quad_Stretch','On_Your_Side_Quad_Stretch','One_Arm_Against_Wall','One_Half_Locust','One_Handed_Hang','One_Knee_To_Chest','Overhead_Lat','Overhead_Slam','Overhead_Squat','Overhead_Stretch','Overhead_Triceps','Pelvic_Tilt_Into_Bridge','Peroneals-SMR','Peroneals_Stretch','Piriformis-SMR','Plyo_Push-up','Posterior_Tibialis_Stretch','Power_Clean_from_Blocks','Power_Jerk','Power_Snatch','Power_Snatch_from_Blocks','Power_Stairs','Prowler_Sprint','Push_Press','Push_Press_-_Behind_the_Neck','Pyramid','Quad_Stretch','Quadriceps-SMR','Quick_Leap','Rack_Delivery','Rear_Leg_Raises','Recumbent_Bike','Return_Push_from_Stance','Rhomboids-SMR','Rickshaw_Carry','Rickshaw_Deadlift','Rocket_Jump','Romanian_Deadlift_from_Deficit','Rope_Jumping','Round_The_World_Shoulder_Stretch','Rowing_On_Water','Rowing_Stationary','Runners_Stretch','Running_Treadmill','Sandbag_Load','Scissor_Kick','Scissors_Jump','Seated_Biceps','Seated_Calf_Stretch','Seated_Floor_Hamstring_Stretch','Seated_Front_Deltoid','Seated_Glute','Seated_Hamstring','Seated_Hamstring_and_Calf_Stretch','Seated_Overhead_Stretch','Shadow_Boxing','Shoulder_Circles','Shoulder_Raise','Shoulder_Stretch','Side-Lying_Floor_Stretch','Side_Hop-Sprint','Side_Leg_Raises','Side_Lying_Groin_Stretch','Side_Neck_Stretch','Side_Standing_Long_Jump','Side_Wrist_Pull','Side_to_Side_Box_Shuffle','Single-Cone_Sprint_Drill','Single-Leg_Hop_Progression','Single-Leg_Lateral_Hop','Single-Leg_Stride_Jump','Single_Leg_Butt_Kick','Single_Leg_Push-off','Sit_Squats','Skating','Sled_Drag_-_Harness','Sled_Push','Sledgehammer_Swings','Snatch','Snatch_Balance','Snatch_Deadlift','Snatch_Shrug','Snatch_from_Blocks','Spinal_Stretch','Split_Clean','Split_Jerk','Split_Jump','Split_Snatch','Split_Squats','Stairmaster','Standing_Biceps_Stretch','Standing_Elevated_Quad_Stretch','Standing_Gastrocnemius_Calf_Stretch','Standing_Hamstring_and_Calf_Stretch','Standing_Hip_Circles','Standing_Hip_Flexors','Standing_Lateral_Stretch','Standing_Long_Jump','Standing_Pelvic_Tilt','Standing_Soleus_And_Achilles_Stretch','Standing_Toe_Touches','Standing_Two-Arm_Overhead_Throw','Star_Jump','Step_Mill','Stomach_Vacuum','Stride_Jump_Crossover','Superman','Supine_Chest_Throw','Supine_One-Arm_Overhead_Throw','Supine_Two-Arm_Overhead_Throw','Swimming_Backstroke','Swimming_Breaststroke','Swimming_Butterfly','Swimming_Freestyle','The_Straddle','Tire_Flip','Toe_Touchers','Torso_Rotation','Trail_Running_Walking','Tricep_Side_Stretch','Triceps_Stretch','Upper_Back-Leg_Grab','Upper_Back_Stretch','Upward_Stretch','Vertical_Swing','Walking_Treadmill','Wide_Stance_Stiff_Legs','Windmills','Worlds_Greatest_Stretch','Wrist_Circles','Yoke_Walk');
update public.exercises set staple = true where media_slug in ('Barbell_Bench_Press_-_Medium_Grip','Barbell_Incline_Bench_Press_-_Medium_Grip','Dumbbell_Bench_Press','Incline_Dumbbell_Press','Decline_Barbell_Bench_Press','Machine_Bench_Press','Dumbbell_Flyes','Incline_Dumbbell_Flyes','Butterfly','Flat_Bench_Cable_Flyes','Incline_Cable_Flye','Cable_Crossover','Dips_-_Chest_Version','Pushups','Low_Cable_Crossover','Barbell_Shoulder_Press','Dumbbell_Shoulder_Press','Arnold_Dumbbell_Press','Machine_Shoulder_Military_Press','Side_Lateral_Raise','Cable_Seated_Lateral_Raise','Front_Dumbbell_Raise','Reverse_Machine_Flyes','Seated_Bent-Over_Rear_Delt_Raise','Face_Pull','Cable_Rear_Delt_Fly','Standing_Dumbbell_Upright_Row','Pullups','Chin-Up','Wide-Grip_Lat_Pulldown','Close-Grip_Front_Lat_Pulldown','V-Bar_Pulldown','Bent_Over_Barbell_Row','One-Arm_Dumbbell_Row','Seated_Cable_Rows','T-Bar_Row_with_Handle','Lying_T-Bar_Row','Straight-Arm_Pulldown','Barbell_Deadlift','Rack_Pulls','Barbell_Shrug','Dumbbell_Shrug','Hyperextensions_Back_Extensions','Leverage_High_Row','Leverage_Iso_Row','Inverted_Row','Barbell_Curl','EZ-Bar_Curl','Dumbbell_Bicep_Curl','Hammer_Curls','Incline_Dumbbell_Curl','Preacher_Curl','Concentration_Curls','Cable_Hammer_Curls_-_Rope_Attachment','Machine_Preacher_Curls','Overhead_Cable_Curl','Triceps_Pushdown','Triceps_Pushdown_-_Rope_Attachment','Triceps_Pushdown_-_V-Bar_Attachment','Cable_Rope_Overhead_Triceps_Extension','EZ-Bar_Skullcrusher','Close-Grip_Barbell_Bench_Press','Dips_-_Triceps_Version','Standing_Dumbbell_Triceps_Extension','Machine_Triceps_Extension','Lying_Dumbbell_Tricep_Extension','Palms-Up_Barbell_Wrist_Curl_Over_A_Bench','Palms-Down_Wrist_Curl_Over_A_Bench','Reverse_Barbell_Curl','Barbell_Squat','Front_Barbell_Squat','Hack_Squat','Leg_Press','Goblet_Squat','Barbell_Lunge','Dumbbell_Lunges','Split_Squat_with_Dumbbells','Leg_Extensions','Lying_Leg_Curls','Seated_Leg_Curl','Romanian_Deadlift','Stiff-Legged_Dumbbell_Deadlift','Barbell_Hip_Thrust','Barbell_Glute_Bridge','Glute_Ham_Raise','Thigh_Adductor','Thigh_Abductor','Standing_Calf_Raises','Seated_Calf_Raise','Calf_Press_On_The_Leg_Press_Machine','Smith_Machine_Squat','Sumo_Deadlift','Good_Morning','Cable_Crunch','Hanging_Leg_Raise','Crunches','Plank','Ab_Roller','Ab_Crunch_Machine','Russian_Twist','Oblique_Crunches','Decline_Crunch');
