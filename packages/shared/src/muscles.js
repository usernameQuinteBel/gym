import { onLocalize, t } from './i18n.js'
// Fijne spierindeling (zelfde ids als de tabel public.muscles en de meshes in het 3D-model)
export const MUSCLE_LIST = [
  { id: 'pec_upper', name: 'Bovenste borst', group: 'chest' },
  { id: 'pec_mid', name: 'Middelste borst', group: 'chest' },
  { id: 'pec_lower', name: 'Onderste borst', group: 'chest' },
  { id: 'serratus', name: 'Serratus anterior', group: 'chest' },
  { id: 'delt_front', name: 'Voorste deltaspier', group: 'shoulders' },
  { id: 'delt_side', name: 'Zijdelingse deltaspier', group: 'shoulders' },
  { id: 'delt_rear', name: 'Achterste deltaspier', group: 'shoulders' },
  { id: 'traps_upper', name: 'Bovenste trapezius', group: 'back' },
  { id: 'traps_mid', name: 'Middelste trapezius', group: 'back' },
  { id: 'traps_lower', name: 'Onderste trapezius', group: 'back' },
  { id: 'lats', name: 'Brede rugspier', group: 'back' },
  { id: 'rhomboids', name: 'Ruitvormige spieren', group: 'back' },
  { id: 'teres_major', name: 'Grote ronde spier', group: 'back' },
  { id: 'infraspinatus', name: 'Onderdoornspier en kleine ronde spier', group: 'back' },
  { id: 'erectors', name: 'Rugstrekkers', group: 'back' },
  { id: 'biceps_brachii', name: 'Biceps', group: 'biceps' },
  { id: 'brachialis', name: 'Brachialis', group: 'biceps' },
  { id: 'triceps_long', name: 'Triceps, lange kop', group: 'triceps' },
  { id: 'triceps_lateral', name: 'Triceps, buitenste kop', group: 'triceps' },
  { id: 'triceps_medial', name: 'Triceps, binnenste kop', group: 'triceps' },
  { id: 'brachioradialis', name: 'Brachioradialis', group: 'forearms' },
  { id: 'forearm_flexors', name: 'Onderarmbuigers', group: 'forearms' },
  { id: 'forearm_extensors', name: 'Onderarmstrekkers', group: 'forearms' },
  { id: 'rectus_abdominis', name: 'Rechte buikspier', group: 'abs' },
  { id: 'obliques', name: 'Schuine buikspieren', group: 'abs' },
  { id: 'glute_max', name: 'Grote bilspier', group: 'glutes' },
  { id: 'glute_med', name: 'Middelste bilspier', group: 'glutes' },
  { id: 'rectus_femoris', name: 'Rectus femoris', group: 'quads' },
  { id: 'vastus_lateralis', name: 'Vastus lateralis', group: 'quads' },
  { id: 'vastus_medialis', name: 'Vastus medialis', group: 'quads' },
  { id: 'vastus_intermedius', name: 'Vastus intermedius', group: 'quads' },
  { id: 'adductors', name: 'Adductoren', group: 'adductors' },
  { id: 'biceps_femoris', name: 'Biceps femoris', group: 'hamstrings' },
  { id: 'semitendinosus', name: 'Semitendinosus', group: 'hamstrings' },
  { id: 'semimembranosus', name: 'Semimembranosus', group: 'hamstrings' },
  { id: 'gastrocnemius', name: 'Gastrocnemius', group: 'calves' },
  { id: 'soleus', name: 'Soleus', group: 'calves' },
  { id: 'tibialis', name: 'Tibialis anterior', group: 'calves' },
  { id: 'neck', name: 'Nekspieren', group: 'neck' },
]
export const MUSCLE_NAMES = Object.fromEntries(MUSCLE_LIST.map((m) => [m.id, m.name]))
export const MUSCLE_GROUP_OF = Object.fromEntries(MUSCLE_LIST.map((m) => [m.id, m.group]))
const NL_NAMES = MUSCLE_LIST.map((m) => m.name)
onLocalize(() => MUSCLE_LIST.forEach((m, i) => { m.name = t(NL_NAMES[i]); MUSCLE_NAMES[m.id] = m.name }))
export const MUSCLES_IN_GROUP = MUSCLE_LIST.reduce((acc, m) => ((acc[m.group] ??= []).push(m.id), acc), {})

// Gewicht per spier voor één set van een oefening.
// De spier met het grootste aandeel telt als 1 set, de rest in verhouding;
// meewerkende spieren tellen voor de helft.
// Meehelpende spieren die echt meetellen, per groep van de hoofdspier.
// Een bankdruk is borst + voorkant schouder + triceps, een lat pulldown lats + biceps;
// stabilisatoren (zijkant schouder bij bankdruk, kuiten bij squat) tellen niet mee.
const T = { triceps_long: 0.5, triceps_lateral: 0.5, triceps_medial: 0.5 }
const H = { biceps_femoris: 0.5, semitendinosus: 0.5, semimembranosus: 0.5 }
// per groep van de hoofdspier: meehelpende spier -> maximaal gewicht
const SYNERGISTS = {
  chest: { delt_front: 0.5, ...T },
  back: { biceps_brachii: 0.5, brachialis: 0.3, brachioradialis: 0.2, delt_rear: 0.25, rhomboids: 0.3, traps_mid: 0.3, traps_lower: 0.15, teres_major: 0.3, lats: 0.5, erectors: 0.3 },
  shoulders: { ...T, traps_upper: 0.3, delt_front: 0.3, delt_side: 0.3, delt_rear: 0.3, traps_mid: 0.25, rhomboids: 0.25 },
  biceps: { brachialis: 0.5, brachioradialis: 0.4, forearm_flexors: 0.2 },
  triceps: { delt_front: 0.3, pec_lower: 0.3 },
  quads: { glute_max: 0.5, adductors: 0.3 },
  hamstrings: { glute_max: 0.5, erectors: 0.4 },
  glutes: { ...H, glute_med: 0.4, adductors: 0.3 },
  calves: { gastrocnemius: 0.5, soleus: 0.5 },
  abs: { obliques: 0.4, rectus_abdominis: 0.4 },
  forearms: { brachioradialis: 0.5, forearm_flexors: 0.5, forearm_extensors: 0.5 },
  adductors: { glute_max: 0.3 },
}

// Gewicht per fijne spier voor één set van deze oefening: hoofdspieren tot 1,
// meehelpende spieren volgens SYNERGISTS (andere spieren tellen niet).
export function muscleWeights(exercise) {
  const rows = exercise?.exercise_muscles ?? []
  if (!rows.length) {
    // Eigen oefening zonder fijne verdeling: hele groep telt mee
    const out = {}
    for (const id of MUSCLES_IN_GROUP[exercise?.muscle_group] ?? []) out[id] = 1
    for (const g of exercise?.secondary_muscles ?? []) for (const id of MUSCLES_IN_GROUP[g] ?? []) out[id] ??= 0.5
    return out
  }
  const prim = rows.filter((r) => r.role === 'primary')
  const maxP = Math.max(0, ...prim.map((r) => Number(r.share)))
  const out = {}
  for (const r of prim) out[r.muscle_id] = maxP ? Number(r.share) / maxP : 1
  const mainGroup = MUSCLE_GROUP_OF[prim.reduce((m, r) => (Number(r.share) > Number(m?.share ?? -1) ? r : m), null)?.muscle_id] ?? exercise?.muscle_group
  const caps = SYNERGISTS[mainGroup] ?? {}
  const sec = rows.filter((r) => r.role !== 'primary' && caps[r.muscle_id] != null && out[r.muscle_id] == null)
  // binnen elke groep relatief tot de grootste meehelper van die groep
  const maxIn = {}
  for (const r of sec) { const g = MUSCLE_GROUP_OF[r.muscle_id]; maxIn[g] = Math.max(maxIn[g] ?? 0, Number(r.share)) }
  for (const r of sec) {
    const g = MUSCLE_GROUP_OF[r.muscle_id]
    out[r.muscle_id] = caps[r.muscle_id] * (maxIn[g] ? Number(r.share) / maxIn[g] : 1)
  }
  return out
}
