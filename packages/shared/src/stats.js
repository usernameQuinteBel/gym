// Berekeningen voor het dashboard. Gsm en pc gebruiken dezelfde functies,
// zodat cijfers overal gelijk zijn.
import { supabase } from './supabase.js'
import { estimate1RM } from './api.js'
import { MUSCLE_LIST, muscleWeights } from './muscles.js'

// Spiergroepen die op de lichaamskaart staan (cardio en full_body niet)
export const MAP_MUSCLES = ['chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs', 'back', 'glutes', 'quads', 'adductors', 'hamstrings', 'calves', 'neck']

const DAY = 24 * 60 * 60 * 1000

// Alle afgeronde sessies sinds een datum, met oefeningen en afgevinkte sets
export async function fetchTrainingData(userId, since) {
  const { data, error } = await supabase
    .from('workout_sessions')
    .select(`id, name, started_at, finished_at,
      exercise_logs(exercise_id, exercises(id, name, muscle_group, secondary_muscles, exercise_muscles(muscle_id, role, share)),
        set_logs(set_type, weight_kg, reps, completed))`)
    .eq('user_id', userId)
    .not('finished_at', 'is', null)
    .gte('started_at', since.toISOString())
    .order('started_at', { ascending: true })
  if (error) throw error
  return data.map((s) => ({
    ...s,
    start: new Date(s.started_at),
    end: new Date(s.finished_at),
    exercise_logs: s.exercise_logs
      .filter((l) => l.exercises)
      .map((l) => ({ ...l, sets: l.set_logs.filter((x) => x.completed) })),
  }))
}

// Werksets (zonder opwarmsets) van een oefening in een sessie
const workSets = (log) => log.sets.filter((x) => x.set_type !== 'warmup')

// Een set telt 1 voor de hoofdspier en 0,5 voor elke secundaire spier
export function muscleLoad(sessions) {
  const load = Object.fromEntries(MAP_MUSCLES.map((m) => [m, { sets: 0, volume: 0, exercises: new Set() }]))
  for (const s of sessions) {
    for (const log of s.exercise_logs) {
      const sets = workSets(log)
      if (!sets.length) continue
      const vol = sets.reduce((v, x) => v + (Number(x.weight_kg) || 0) * (x.reps || 0), 0)
      const primary = log.exercises.muscle_group
      if (load[primary]) {
        load[primary].sets += sets.length
        load[primary].volume += vol
        load[primary].exercises.add(log.exercises.name)
      }
      for (const m of log.exercises.secondary_muscles ?? []) {
        if (load[m] && m !== primary) {
          load[m].sets += sets.length * 0.5
          load[m].volume += vol * 0.5
        }
      }
    }
  }
  return load
}

// Niveau 0–5 voor de kleur op de kaart, op basis van sets per week
export function loadLevel(setsPerWeek) {
  if (setsPerWeek <= 0) return 0
  if (setsPerWeek < 3) return 1
  if (setsPerWeek < 6) return 2
  if (setsPerWeek < 10) return 3
  if (setsPerWeek < 15) return 4
  return 5
}
export const LEVEL_LABELS = ['Niet getraind', '1–2 sets', '3–5 sets', '6–9 sets', '10–14 sets', '15+ sets']

export function summarize(sessions) {
  let sets = 0
  let volume = 0
  let ms = 0
  for (const s of sessions) {
    ms += s.end - s.start
    for (const log of s.exercise_logs) {
      for (const x of workSets(log)) {
        sets++
        volume += (Number(x.weight_kg) || 0) * (x.reps || 0)
      }
    }
  }
  return { workouts: sessions.length, sets, volume, minutes: Math.round(ms / 60000) }
}

export function sessionsBetween(sessions, from, to) {
  return sessions.filter((s) => s.start >= from && s.start < to)
}

// Begin van de week (maandag 00:00)
export function startOfWeek(date) {
  const d = new Date(date)
  const day = (d.getDay() + 6) % 7
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - day)
  return d
}

// Sets per week voor één spiergroep, de laatste `weeks` weken
export function weeklySets(sessions, muscle, weeks = 12) {
  const first = startOfWeek(new Date(Date.now() - (weeks - 1) * 7 * DAY))
  // Weken optellen via de kalender, zodat zomer- en wintertijd de maandag niet verschuiven
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(first)
    d.setDate(d.getDate() + i * 7)
    return { week: d, sets: 0 }
  })
  for (const s of sessions) {
    const i = Math.round((startOfWeek(s.start) - first) / (7 * DAY))
    if (i < 0 || i >= weeks) continue
    const load = muscleLoad([s])
    buckets[i].sets += muscle ? load[muscle].sets : Object.values(load).reduce((n, l) => n + l.sets, 0)
  }
  return buckets
}

// Krachtverandering per spiergroep: beste geschatte 1RM per oefening in het
// eerste en het laatste derde van de periode, gemiddeld over de oefeningen.
export function strengthChange(sessions) {
  if (sessions.length < 2) return {}
  const t0 = sessions[0].start.getTime()
  const t1 = sessions[sessions.length - 1].start.getTime()
  const span = t1 - t0
  if (span < 7 * DAY) return {}
  const early = t0 + span / 3
  const late = t1 - span / 3

  const byExercise = new Map()
  for (const s of sessions) {
    const t = s.start.getTime()
    const phase = t <= early ? 'early' : t >= late ? 'late' : null
    if (!phase) continue
    for (const log of s.exercise_logs) {
      const best = Math.max(0, ...workSets(log).map((x) => estimate1RM(x.weight_kg, x.reps)))
      if (!best) continue
      const e = byExercise.get(log.exercise_id) ?? { muscle: log.exercises.muscle_group, name: log.exercises.name, early: 0, late: 0 }
      e[phase] = Math.max(e[phase], best)
      byExercise.set(log.exercise_id, e)
    }
  }

  const result = {}
  for (const e of byExercise.values()) {
    if (!e.early || !e.late || !MAP_MUSCLES.includes(e.muscle)) continue
    const pct = ((e.late - e.early) / e.early) * 100
    const r = (result[e.muscle] ??= { total: 0, n: 0, exercises: [] })
    r.total += pct
    r.n++
    r.exercises.push({ name: e.name, pct, early: e.early, late: e.late })
  }
  for (const m of Object.keys(result)) {
    result[m].pct = result[m].total / result[m].n
    result[m].exercises.sort((a, b) => b.pct - a.pct)
  }
  return result
}

// Nieuwe records: sets die de beste geschatte 1RM van een oefening verbeterden
export function recentRecords(sessions, limit = 5) {
  const best = new Map()
  const records = []
  for (const s of sessions) {
    for (const log of s.exercise_logs) {
      for (const x of workSets(log)) {
        const score = estimate1RM(x.weight_kg, x.reps)
        if (!score) continue
        const prev = best.get(log.exercise_id)
        if (prev !== undefined && score > prev) {
          records.push({ date: s.start, name: log.exercises.name, exerciseId: log.exercise_id, weight: Number(x.weight_kg), reps: x.reps, score, gain: score - prev })
        }
        if (prev === undefined || score > prev) best.set(log.exercise_id, score)
      }
    }
  }
  // Per oefening alleen het laatste record
  const seen = new Set()
  return records.reverse().filter((r) => (seen.has(r.exerciseId) ? false : seen.add(r.exerciseId))).slice(0, limit)
}

// Verhoudingen die vaak scheef groeien
export function balance(load) {
  const s = (keys) => keys.reduce((n, k) => n + (load[k]?.sets ?? 0), 0)
  return [
    { label: 'Duwen en trekken', a: 'Duwen', b: 'Trekken', av: s(['chest', 'shoulders', 'triceps']), bv: s(['back', 'biceps']) },
    { label: 'Voor- en achterkant been', a: 'Quadriceps', b: 'Hamstrings en bilspieren', av: s(['quads']), bv: s(['hamstrings', 'glutes']) },
    { label: 'Boven- en onderlichaam', a: 'Boven', b: 'Onder', av: s(['chest', 'shoulders', 'biceps', 'triceps', 'back', 'forearms']), bv: s(['quads', 'hamstrings', 'glutes', 'calves']) },
  ]
}


// ---------- Fijne spieren ----------

// Sets en volume per fijne spier. Gewicht per set: zie muscleWeights.
export function fineLoad(sessions) {
  const load = Object.fromEntries(MUSCLE_LIST.map((m) => [m.id, { sets: 0, volume: 0, exercises: new Map() }]))
  for (const s of sessions) {
    for (const log of s.exercise_logs) {
      const sets = workSets(log)
      if (!sets.length) continue
      const vol = sets.reduce((v, x) => v + (Number(x.weight_kg) || 0) * (x.reps || 0), 0)
      for (const [m, w] of Object.entries(muscleWeights(log.exercises))) {
        if (!load[m]) continue
        load[m].sets += sets.length * w
        load[m].volume += vol * w
        load[m].exercises.set(log.exercise_id, (load[m].exercises.get(log.exercise_id) ?? 0) + sets.length * w)
      }
    }
  }
  return load
}

export function weeklyFineSets(sessions, muscleId, weeks = 12) {
  const first = startOfWeek(new Date(Date.now() - (weeks - 1) * 7 * DAY))
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(first)
    d.setDate(d.getDate() + i * 7)
    return { week: d, sets: 0 }
  })
  for (const s of sessions) {
    const i = Math.round((startOfWeek(s.start) - first) / (7 * DAY))
    if (i < 0 || i >= weeks) continue
    for (const log of s.exercise_logs) {
      const w = muscleWeights(log.exercises)[muscleId]
      if (w) buckets[i].sets += workSets(log).length * w
    }
  }
  return buckets
}

// Krachtverandering per fijne spier: oefeningen waar de spier een hoofdrol speelt (gewicht ≥ 0,5)
export function fineStrengthChange(sessions) {
  if (sessions.length < 2) return {}
  const t0 = sessions[0].start.getTime()
  const t1 = sessions[sessions.length - 1].start.getTime()
  const span = t1 - t0
  if (span < 7 * DAY) return {}
  const early = t0 + span / 3
  const late = t1 - span / 3
  const byEx = new Map()
  for (const s of sessions) {
    const t = s.start.getTime()
    const phase = t <= early ? 'early' : t >= late ? 'late' : null
    if (!phase) continue
    for (const log of s.exercise_logs) {
      const best = Math.max(0, ...workSets(log).map((x) => estimate1RM(x.weight_kg, x.reps)))
      if (!best) continue
      const e = byEx.get(log.exercise_id) ?? { name: log.exercises.name, weights: muscleWeights(log.exercises), early: 0, late: 0 }
      e[phase] = Math.max(e[phase], best)
      byEx.set(log.exercise_id, e)
    }
  }
  const out = {}
  for (const e of byEx.values()) {
    if (!e.early || !e.late) continue
    const pct = ((e.late - e.early) / e.early) * 100
    for (const [m, w] of Object.entries(e.weights)) {
      if (w < 0.5) continue
      const r = (out[m] ??= { total: 0, n: 0, exercises: [] })
      r.total += pct
      r.n++
      r.exercises.push({ name: e.name, pct, early: e.early, late: e.late })
    }
  }
  for (const m of Object.keys(out)) out[m].pct = out[m].total / out[m].n
  return out
}

// Tegenover elkaar liggende spieren, in sets per week
export const ANTAGONISTS = [
  { label: 'Borst en rug', a: { name: 'Borst', ids: ['pec_upper', 'pec_mid', 'pec_lower'] }, b: { name: 'Rug', ids: ['lats', 'rhomboids', 'traps_mid'] } },
  { label: 'Deltaspier', a: { name: 'Voorste', ids: ['delt_front'] }, b: { name: 'Achterste', ids: ['delt_rear'] } },
  { label: 'Bovenarm', a: { name: 'Biceps', ids: ['biceps_brachii', 'brachialis'] }, b: { name: 'Triceps', ids: ['triceps_long', 'triceps_lateral', 'triceps_medial'] } },
  { label: 'Bovenbeen', a: { name: 'Quadriceps', ids: ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis'] }, b: { name: 'Hamstrings', ids: ['biceps_femoris', 'semitendinosus', 'semimembranosus'] } },
  { label: 'Romp', a: { name: 'Buik', ids: ['rectus_abdominis', 'obliques'] }, b: { name: 'Rugstrekkers', ids: ['erectors'] } },
]

// Gemiddelde sets per week over de spieren van één kant
export function sideValue(load, ids, weeks) {
  return ids.reduce((n, id) => n + (load[id]?.sets ?? 0), 0) / ids.length / weeks
}
