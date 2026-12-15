// Toestellen in de fitness, met de bewegingen die je erop doet.
// `exercise` is de naam in de tabel exercises, `label` de korte naam, `target` de spier die je ermee traint.
export const MACHINES = [
  {
    id: 'fly', name: 'Fly-machine', alias: 'pec deck',
    moves: [
      { exercise: 'Butterfly', label: 'Fly', target: 'Borst' },
      { exercise: 'Reverse Fly (Machine)', label: 'Reverse fly', target: 'Achterste schouder' },
    ],
  },
  {
    id: 'chest-press', name: 'Chest press',
    moves: [
      { exercise: 'Chest Press (Machine)', label: 'Chest press', target: 'Middelste borst' },
      { exercise: 'Leverage Incline Chest Press', label: 'Incline chest press', target: 'Bovenste borst' },
      { exercise: 'Leverage Decline Chest Press', label: 'Decline chest press', target: 'Onderste borst' },
      { exercise: 'Leverage Chest Press', label: 'Chest press (plate loaded)', target: 'Borst' },
    ],
  },
  {
    id: 'shoulder-press', name: 'Schouderpress',
    moves: [
      { exercise: 'Machine Shoulder (Military) Press', label: 'Shoulder press', target: 'Voorste schouder' },
      { exercise: 'Leverage Shoulder Press', label: 'Shoulder press (plate loaded)', target: 'Voorste schouder' },
    ],
  },
  {
    id: 'lat-pulldown', name: 'Lat pulldown',
    moves: [
      { exercise: 'Lat Pulldown (Cable)', label: 'Lat pulldown, brede greep', target: 'Brede rugspier' },
      { exercise: 'Close-Grip Front Lat Pulldown', label: 'Lat pulldown, smalle greep', target: 'Brede rugspier' },
      { exercise: 'V-Bar Pulldown', label: 'V-bar pulldown', target: 'Brede rugspier, onderkant' },
      { exercise: 'Underhand Cable Pulldowns', label: 'Pulldown, onderhandse greep', target: 'Brede rugspier en biceps' },
      { exercise: 'One Arm Lat Pulldown', label: 'Pulldown met één arm', target: 'Brede rugspier' },
      { exercise: 'Straight-Arm Pulldown', label: 'Straight-arm pulldown', target: 'Brede rugspier' },
    ],
  },
  {
    id: 'seated-row', name: 'Kabelroeien (zittend)',
    moves: [
      { exercise: 'Seated Row (Cable)', label: 'Seated row, smalle greep', target: 'Middenrug' },
      { exercise: 'Elevated Cable Rows', label: 'Seated row, ellebogen hoog', target: 'Bovenrug' },
      { exercise: 'Seated One-arm Cable Pulley Rows', label: 'Row met één arm', target: 'Brede rugspier' },
      { exercise: 'Cable Rope Rear-Delt Rows', label: 'Rear-delt row met touw', target: 'Achterste schouder' },
    ],
  },
  {
    id: 'row-machine', name: 'Roeimachine (borststeun)',
    moves: [
      { exercise: 'Leverage Iso Row', label: 'Machine row', target: 'Bovenrug' },
      { exercise: 'Leverage High Row', label: 'High row', target: 'Brede rugspier en bovenrug' },
      { exercise: 'Lying T-Bar Row', label: 'T-bar row met borststeun', target: 'Middenrug' },
    ],
  },
  {
    id: 'cable', name: 'Kabelstation',
    moves: [
      { exercise: 'Chest Fly (Cable)', label: 'Cable fly', target: 'Borst' },
      { exercise: 'Low Cable Crossover', label: 'Cable fly van laag naar hoog', target: 'Bovenste borst' },
      { exercise: 'Cable Rear Delt Fly', label: 'Rear delt fly', target: 'Achterste schouder' },
      { exercise: 'Face Pull (Cable)', label: 'Face pull', target: 'Achterste schouder en bovenrug' },
      { exercise: 'Cable Seated Lateral Raise', label: 'Lateral raise', target: 'Zijkant schouder' },
      { exercise: 'Upright Cable Row', label: 'Upright row', target: 'Zijkant schouder en trapezius' },
      { exercise: 'Triceps Pushdown (Cable)', label: 'Triceps pushdown, stang', target: 'Triceps' },
      { exercise: 'Triceps Pushdown - Rope Attachment', label: 'Triceps pushdown, touw', target: 'Triceps, buitenste kop' },
      { exercise: 'Triceps Overhead Extension with Rope', label: 'Overhead extension, touw', target: 'Triceps, lange kop' },
      { exercise: 'Bicep Curl (Cable)', label: 'Biceps curl', target: 'Biceps' },
      { exercise: 'Cable Hammer Curls - Rope Attachment', label: 'Hammer curl, touw', target: 'Brachialis en onderarm' },
      { exercise: 'Crunch (Cable)', label: 'Cable crunch', target: 'Buik' },
      { exercise: 'Pallof Press', label: 'Pallof press', target: 'Schuine buikspieren' },
      { exercise: 'Glute Kickback (Cable)', label: 'Glute kickback', target: 'Billen' },
      { exercise: 'Pull Through', label: 'Pull through', target: 'Billen en hamstrings' },
      { exercise: 'Cable Shrugs', label: 'Shrugs', target: 'Bovenste trapezius' },
    ],
  },
  {
    id: 'smith', name: 'Smith machine',
    moves: [
      { exercise: 'Smith Machine Bench Press', label: 'Bench press', target: 'Borst' },
      { exercise: 'Smith Machine Incline Bench Press', label: 'Incline bench press', target: 'Bovenste borst' },
      { exercise: 'Smith Machine Overhead Shoulder Press', label: 'Shoulder press', target: 'Voorste schouder' },
      { exercise: 'Smith Machine Bent Over Row', label: 'Bent-over row', target: 'Middenrug' },
      { exercise: 'Smith Machine Squat', label: 'Squat', target: 'Quadriceps' },
      { exercise: 'Smith Machine Stiff-Legged Deadlift', label: 'Stiff-legged deadlift', target: 'Hamstrings' },
      { exercise: 'Smith Machine Calf Raise', label: 'Calf raise', target: 'Kuiten' },
      { exercise: 'Smith Machine Close-Grip Bench Press', label: 'Close-grip bench press', target: 'Triceps' },
    ],
  },
  {
    id: 'leg-press', name: 'Leg press',
    moves: [
      { exercise: 'Leg Press (Machine)', label: 'Leg press', target: 'Quadriceps en billen' },
      { exercise: 'Narrow Stance Leg Press', label: 'Leg press, voeten smal', target: 'Quadriceps' },
      { exercise: 'Calf Press On The Leg Press Machine', label: 'Calf press', target: 'Kuiten' },
    ],
  },
  {
    id: 'hack-squat', name: 'Hack squat',
    moves: [
      { exercise: 'Hack Squat', label: 'Hack squat', target: 'Quadriceps' },
      { exercise: 'Narrow Stance Hack Squats', label: 'Hack squat, voeten smal', target: 'Quadriceps, buitenkant' },
    ],
  },
  {
    id: 'leg-extension', name: 'Leg extension',
    moves: [
      { exercise: 'Leg Extension (Machine)', label: 'Leg extension', target: 'Quadriceps' },
      { exercise: 'Single-Leg Leg Extension', label: 'Leg extension met één been', target: 'Quadriceps' },
    ],
  },
  {
    id: 'leg-curl', name: 'Leg curl',
    moves: [
      { exercise: 'Seated Leg Curl', label: 'Seated leg curl', target: 'Hamstrings' },
      { exercise: 'Leg Curl (Machine)', label: 'Lying leg curl', target: 'Hamstrings' },
      { exercise: 'Standing Leg Curl', label: 'Standing leg curl', target: 'Hamstrings' },
    ],
  },
  {
    id: 'hip', name: 'Adductor / abductor',
    moves: [
      { exercise: 'Thigh Adductor', label: 'Adductor (benen naar binnen)', target: 'Adductoren' },
      { exercise: 'Thigh Abductor', label: 'Abductor (benen naar buiten)', target: 'Middelste bilspier' },
    ],
  },
  {
    id: 'calf', name: 'Kuitmachine',
    moves: [
      { exercise: 'Standing Calf Raise (Machine)', label: 'Staand', target: 'Kuiten (gastrocnemius)' },
      { exercise: 'Seated Calf Raise (Machine)', label: 'Zittend', target: 'Kuiten (soleus)' },
    ],
  },
  {
    id: 'arm', name: 'Arm-machines',
    moves: [
      { exercise: 'Preacher Curl (Machine)', label: 'Preacher curl', target: 'Biceps' },
      { exercise: 'Machine Bicep Curl', label: 'Biceps curl', target: 'Biceps' },
      { exercise: 'Machine Triceps Extension', label: 'Triceps extension', target: 'Triceps' },
      { exercise: 'Dip Machine', label: 'Dip machine', target: 'Triceps en onderste borst' },
    ],
  },
  {
    id: 'back-ext', name: 'Rugbank / hyperextension',
    moves: [
      { exercise: 'Hyperextensions (Back Extensions)', label: 'Back extension', target: 'Onderrug' },
      { exercise: 'Glute Ham Raise', label: 'Glute ham raise', target: 'Hamstrings' },
      { exercise: 'Reverse Hyperextension', label: 'Reverse hyperextension', target: 'Billen en onderrug' },
    ],
  },
  {
    id: 'abs', name: 'Buikmachine',
    moves: [{ exercise: 'Ab Crunch Machine', label: 'Ab crunch', target: 'Buik' }],
  },
]

// Koppel de toestellen aan de echte oefeningen uit de database; bewegingen zonder match vallen weg.
export function resolveMachines(exercises) {
  const byName = new Map(exercises.map((e) => [e.name.toLowerCase(), e]))
  return MACHINES
    .map((m) => ({ ...m, moves: m.moves.map((mv) => ({ ...mv, ex: byName.get(mv.exercise.toLowerCase()) })).filter((mv) => mv.ex) }))
    .filter((m) => m.moves.length)
}

// Doelgebieden om op te filteren: gewone namen in plaats van Latijn
export const TARGETS = [
  { id: 'chest_upper', name: 'Bovenste borst', muscles: ['pec_upper'] },
  { id: 'chest', name: 'Borst', muscles: ['pec_mid', 'pec_lower'] },
  { id: 'delt_front', name: 'Voorste schouder', muscles: ['delt_front'] },
  { id: 'delt_side', name: 'Zijkant schouder', muscles: ['delt_side'] },
  { id: 'delt_rear', name: 'Achterste schouder', muscles: ['delt_rear'] },
  { id: 'upper_back', name: 'Bovenrug', muscles: ['traps_mid', 'rhomboids', 'traps_lower'] },
  { id: 'lats', name: 'Brede rugspier', muscles: ['lats', 'teres_major'] },
  { id: 'traps', name: 'Trapezius (nek)', muscles: ['traps_upper'] },
  { id: 'lower_back', name: 'Onderrug', muscles: ['erectors'] },
  { id: 'biceps', name: 'Biceps', muscles: ['biceps_brachii', 'brachialis'] },
  { id: 'triceps', name: 'Triceps', muscles: ['triceps_long', 'triceps_lateral', 'triceps_medial'] },
  { id: 'forearms', name: 'Onderarmen', muscles: ['brachioradialis', 'forearm_flexors', 'forearm_extensors'] },
  { id: 'abs', name: 'Buik', muscles: ['rectus_abdominis', 'obliques'] },
  { id: 'glutes', name: 'Billen', muscles: ['glute_max', 'glute_med'] },
  { id: 'quads', name: 'Quadriceps', muscles: ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'] },
  { id: 'hamstrings', name: 'Hamstrings', muscles: ['biceps_femoris', 'semitendinosus', 'semimembranosus'] },
  { id: 'adductors', name: 'Adductoren', muscles: ['adductors'] },
  { id: 'calves', name: 'Kuiten', muscles: ['gastrocnemius', 'soleus'] },
]
