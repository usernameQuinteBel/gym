import { t } from './i18n.js'
import { supabase } from './supabase.js'
import { MUSCLE_LIST, MUSCLE_NAMES, MUSCLES_IN_GROUP, muscleWeights } from './muscles.js'

function check({ data, error }) {
  if (error) throw error
  return data
}

// ---------- Kant-en-klare splits ----------
const LEGS = ['quads', 'hamstrings', 'glutes', 'adductors', 'calves']

export const SPLIT_TEMPLATES = [
  {
    id: 'ppl', name: 'Push / Pull / Legs',
    days: [
      { name: 'Push', muscles: ['chest', 'shoulders', 'triceps'] },
      { name: 'Pull', muscles: ['back', 'biceps', 'forearms'] },
      { name: 'Legs', muscles: LEGS },
    ],
  },
  {
    id: 'cbal', name: 'Chest / Back / Arms / Legs',
    days: [
      { name: 'Chest', muscles: ['chest'] },
      { name: 'Back', muscles: ['back'] },
      { name: 'Arms', muscles: ['biceps', 'triceps', 'forearms', 'shoulders'] },
      { name: 'Legs', muscles: LEGS },
    ],
  },
  {
    id: 'ul', name: 'Upper / Lower',
    days: [
      { name: 'Upper', muscles: ['chest', 'back', 'shoulders', 'biceps', 'triceps'] },
      { name: 'Lower', muscles: [...LEGS, 'abs'] },
    ],
  },
  {
    id: 'arnold', name: 'Arnold split',
    days: [
      { name: 'Chest en back', muscles: ['chest', 'back'] },
      { name: 'Shoulders en arms', muscles: ['shoulders', 'biceps', 'triceps', 'forearms'] },
      { name: 'Legs', muscles: [...LEGS, 'abs'] },
    ],
  },
  {
    id: 'bro', name: 'Bro split',
    days: [
      { name: 'Chest', muscles: ['chest'] },
      { name: 'Back', muscles: ['back'] },
      { name: 'Shoulders', muscles: ['shoulders'] },
      { name: 'Arms', muscles: ['biceps', 'triceps', 'forearms'] },
      { name: 'Legs', muscles: LEGS },
    ],
  },
  {
    id: 'full', name: 'Full body',
    days: [{ name: 'Full body', muscles: ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes'] }],
  },
]

// ---------- Voorstellen op basis van sterke en zwakke punten ----------
// Kleine spieren krijgen een lager weekdoel in sets.
const MINOR = new Set(['serratus', 'teres_major', 'infraspinatus', 'rhomboids', 'traps_lower', 'brachioradialis', 'forearm_flexors', 'forearm_extensors', 'vastus_intermedius', 'tibialis', 'soleus', 'neck', 'glute_med'])
const weeklyGoal = (id) => (MINOR.has(id) ? 4 : 10)
const SKIP = /stretch|smr|foam|roll(?:er)?\b|warm.?up|mobility|myofascial/i

// load: fineLoad() van de laatste weken; change: fineStrengthChange(); weeks: periode in weken
// Geeft per fijne spier: sets per week, doel en hoe groot de achterstand is (0..1).
export function muscleNeeds(load, change, weeks) {
  const out = {}
  for (const m of MUSCLE_LIST) {
    const perWeek = (load?.[m.id]?.sets ?? 0) / weeks
    const goal = weeklyGoal(m.id)
    const deficit = Math.max(0, goal - perWeek) / goal
    const drop = (change?.[m.id]?.pct ?? 0) < 0 ? 0.2 : 0
    out[m.id] = { perWeek, goal, need: 0.25 + deficit + drop, weak: perWeek < goal / 2 }
  }
  return out
}

// Kiest oefeningen voor één dag. groups: spiergroepen van die dag,
// exercises: alle oefeningen (met exercise_muscles), used: Set van oefening-id's
// die je al eens deed, exclude: Set van id's die al op de dag staan.
export function suggestExercises({ groups, exercises, needs, used = new Set(), exclude = new Set(), count }) {
  const targets = new Set(groups.flatMap((g) => MUSCLES_IN_GROUP[g] ?? []))
  if (!targets.size) return []
  const need = Object.fromEntries([...targets].map((id) => [id, needs[id]?.need ?? 1]))
  const n = count ?? Math.min(7, Math.max(4, groups.length * 2))

  const pool = exercises
    .filter((e) => !exclude.has(e.id) && (e.category ?? 'strength') === 'strength' && !SKIP.test(e.name) && e.muscle_group !== 'cardio' && e.muscle_group !== 'full_body')
    .map((e) => ({ e, w: muscleWeights(e) }))
    .filter(({ w }) => Object.keys(w).some((id) => targets.has(id) && w[id] >= 1))

  const picked = []
  const names = new Set()
  while (picked.length < n) {
    let best = null
    for (const c of pool) {
      if (picked.includes(c)) continue
      let gain = 0
      let outside = 0
      let main = null
      for (const [id, w] of Object.entries(c.w)) {
        if (targets.has(id)) {
          const g = w * need[id]
          gain += g
          if (!main || g > main.g) main = { id, g }
        } else if (w >= 1) outside += w // hoofdspier buiten deze dag; meehelpende spieren tellen niet
      }
      let score = gain - 0.25 * outside
      if (c.e.staple) score += 1.2
      if (used.has(c.e.id)) score += 0.8
      if (c.e.is_common === false) score += 0.3
      if (c.e.level === 'expert') score -= 0.6
      if (!c.e.equipment || c.e.equipment === 'other') score -= 0.2
      if (names.has(stem(c.e.name))) score -= 1
      if (!best || score > best.score) best = { c, score, main }
    }
    if (!best || best.score <= 0.2) break
    picked.push(best.c)
    names.add(stem(best.c.e.name))
    for (const [id, w] of Object.entries(best.c.w)) if (need[id] != null) need[id] *= 1 - 0.65 * Math.min(1, w)
    best.c.main = best.main?.id
  }

  // Grote oefeningen (veel spieren) eerst
  return picked
    .sort((a, b) => Object.keys(b.w).length - Object.keys(a.w).length)
    .map(({ e, w, main }) => ({ exercise: e, muscle: main, compound: Object.keys(w).length >= 3 }))
}

// "Incline Dumbbell Press" en "Incline Barbell Press" tellen als dezelfde beweging
function stem(name) {
  return name.toLowerCase().replace(/\b(barbell|dumbbell|cable|machine|smith|kettlebell|ez[- ]?bar|lever|band|with|on|the|a|alternate|alternating|single|one|arm|leg)\b/g, '').replace(/[^a-z]/g, '').replace(/s$/, '')
}

export function reasonFor(muscle, needs) {
  if (!muscle) return ''
  const n = needs[muscle]
  return `${MUSCLE_NAMES[muscle]}${n?.weak ? ` · ${t('zwak punt')}` : ''}`
}

// ---------- Opslaan en laden ----------
export async function getActiveSplit(userId) {
  const split = check(
    await supabase.from('splits').select('id, name').eq('user_id', userId).eq('is_active', true).maybeSingle()
  )
  if (!split) return null
  const days = check(
    await supabase
      .from('workouts')
      .select(`id, name, split_position, target_muscles,
        workout_exercises(id, position, target_sets, rep_min, rep_max, rest_seconds, exercise_id,
          exercises(id, name, muscle_group, equipment, media_slug, media_local, is_common, level, category, staple, secondary_muscles, exercise_muscles(muscle_id, role, share)))`)
      .eq('split_id', split.id)
      .order('split_position')
  )
  for (const d of days) d.workout_exercises.sort((a, b) => a.position - b.position)
  return { ...split, days }
}

// split: { id?, name, days: [{ id?, name, muscles, items: [{ exercise, target_sets, rep_min, rep_max, rest_seconds }] }] }
// removedDayIds: workouts die uit de split zijn gehaald
export async function saveSplit(userId, split, removedDayIds = []) {
  let splitId = split.id
  if (splitId) {
    check(await supabase.from('splits').update({ name: split.name }).eq('id', splitId))
  } else {
    check(await supabase.from('splits').update({ is_active: false }).eq('user_id', userId).eq('is_active', true))
    splitId = check(await supabase.from('splits').insert({ user_id: userId, name: split.name }).select('id').single()).id
  }
  if (removedDayIds.length) check(await supabase.from('workouts').delete().in('id', removedDayIds))

  for (const [i, day] of split.days.entries()) {
    const fields = { name: day.name, split_id: splitId, split_position: i, target_muscles: day.muscles }
    let id = day.id
    if (id) {
      check(await supabase.from('workouts').update(fields).eq('id', id))
      check(await supabase.from('workout_exercises').delete().eq('workout_id', id))
    } else {
      id = check(await supabase.from('workouts').insert({ user_id: userId, is_public: true, ...fields }).select('id').single()).id
    }
    if (day.items.length) {
      check(
        await supabase.from('workout_exercises').insert(
          day.items.map((it, pos) => ({
            workout_id: id,
            exercise_id: it.exercise.id,
            position: pos,
            target_sets: it.target_sets,
            rep_min: it.rep_min,
            rep_max: it.rep_max,
            rest_seconds: it.rest_seconds,
          }))
        )
      )
    }
  }
  return splitId
}

export async function deleteSplit(id) {
  check(await supabase.from('splits').delete().eq('id', id))
}
