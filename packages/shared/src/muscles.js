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
export const MUSCLES_IN_GROUP = MUSCLE_LIST.reduce((acc, m) => ((acc[m.group] ??= []).push(m.id), acc), {})

// Gewicht per spier voor één set van een oefening.
// De spier met het grootste aandeel telt als 1 set, de rest in verhouding;
// meewerkende spieren tellen voor de helft.
export function muscleWeights(exercise) {
  const rows = exercise?.exercise_muscles ?? []
  if (!rows.length) {
    // Eigen oefening zonder fijne verdeling: hele groep telt mee
    const out = {}
    for (const id of MUSCLES_IN_GROUP[exercise?.muscle_group] ?? []) out[id] = 1
    for (const g of exercise?.secondary_muscles ?? []) for (const id of MUSCLES_IN_GROUP[g] ?? []) out[id] ??= 0.5
    return out
  }
  const maxP = Math.max(0, ...rows.filter((r) => r.role === 'primary').map((r) => Number(r.share)))
  const maxS = Math.max(0, ...rows.filter((r) => r.role === 'secondary').map((r) => Number(r.share)))
  const out = {}
  for (const r of rows) {
    const s = Number(r.share)
    out[r.muscle_id] = r.role === 'primary' ? (maxP ? s / maxP : 1) : 0.5 * (maxS ? s / maxS : 1)
  }
  return out
}
