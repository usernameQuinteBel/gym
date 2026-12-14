import { supabase } from './supabase'

export const MUSCLES = {
  chest: 'Borst',
  back: 'Rug',
  shoulders: 'Schouders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Onderarmen',
  quads: 'Quadriceps',
  hamstrings: 'Hamstrings',
  glutes: 'Bilspieren',
  calves: 'Kuiten',
  abs: 'Buik',
  full_body: 'Volledig lichaam',
  cardio: 'Cardio',
}

export const EQUIPMENT = {
  barbell: 'Halterstang',
  dumbbell: 'Dumbbell',
  cable: 'Kabel',
  machine: 'Machine',
  bodyweight: 'Lichaamsgewicht',
  kettlebell: 'Kettlebell',
  other: 'Ander',
}

function check({ data, error }) {
  if (error) throw error
  return data
}

// ---------- Oefeningen ----------
export async function listExercises() {
  return check(
    await supabase
      .from('exercises')
      .select('id, name, muscle_group, equipment, is_common, created_by')
      .order('name')
  )
}

export async function createExercise(userId, { name, muscle_group, equipment }) {
  return check(
    await supabase
      .from('exercises')
      .insert({ name, muscle_group, equipment: equipment || null, created_by: userId, is_common: false })
      .select('id, name, muscle_group, equipment, is_common, created_by')
      .single()
  )
}

// ---------- Routines ----------
export async function listWorkouts(userId) {
  return check(
    await supabase
      .from('workouts')
      .select('id, name, updated_at, workout_exercises(id, position, exercises(name))')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
  )
}

export async function getWorkout(id) {
  const w = check(
    await supabase
      .from('workouts')
      .select(`id, name, notes, is_public, user_id,
        workout_exercises(id, position, target_sets, rep_min, rep_max, target_weight_kg, rest_seconds, exercise_id,
          exercises(id, name, muscle_group, equipment))`)
      .eq('id', id)
      .single()
  )
  w.workout_exercises.sort((a, b) => a.position - b.position)
  return w
}

export async function saveWorkout(userId, { id, name, is_public, items }) {
  let workoutId = id
  if (id) {
    check(await supabase.from('workouts').update({ name, is_public }).eq('id', id))
    check(await supabase.from('workout_exercises').delete().eq('workout_id', id))
  } else {
    workoutId = check(
      await supabase.from('workouts').insert({ user_id: userId, name, is_public }).select('id').single()
    ).id
  }

  if (items.length) {
    check(
      await supabase.from('workout_exercises').insert(
        items.map((it, i) => ({
          workout_id: workoutId,
          exercise_id: it.exercise.id,
          position: i,
          target_sets: it.target_sets,
          rep_min: it.rep_min,
          rep_max: it.rep_max,
          target_weight_kg: it.target_weight_kg,
          rest_seconds: it.rest_seconds,
        }))
      )
    )
  }
  return workoutId
}

export async function deleteWorkout(id) {
  check(await supabase.from('workouts').delete().eq('id', id))
}

// ---------- Sessies ----------
export async function getActiveSession(userId) {
  return check(
    await supabase
      .from('workout_sessions')
      .select('id, name, started_at')
      .eq('user_id', userId)
      .is('finished_at', null)
      .maybeSingle()
  )
}

export async function startSession(userId, workout = null) {
  const session = check(
    await supabase
      .from('workout_sessions')
      .insert({ user_id: userId, workout_id: workout?.id ?? null, name: workout?.name ?? 'Workout' })
      .select('id')
      .single()
  )

  const items = workout?.workout_exercises ?? []
  if (items.length) {
    const logs = check(
      await supabase
        .from('exercise_logs')
        .insert(items.map((we, i) => ({
          session_id: session.id,
          exercise_id: we.exercise_id,
          position: i,
          rest_seconds: we.rest_seconds,
        })))
        .select('id, position')
    )
    logs.sort((a, b) => a.position - b.position)

    const sets = []
    logs.forEach((log, i) => {
      for (let n = 1; n <= items[i].target_sets; n++) {
        sets.push({ exercise_log_id: log.id, set_number: n })
      }
    })
    if (sets.length) check(await supabase.from('set_logs').insert(sets))
  }
  return session.id
}

export async function getSession(id) {
  const s = check(
    await supabase
      .from('workout_sessions')
      .select(`id, name, started_at, finished_at, user_id, workout_id,
        exercise_logs(id, position, rest_seconds, exercise_id,
          exercises(id, name, muscle_group, equipment),
          set_logs(id, set_number, set_type, weight_kg, reps, rpe, completed))`)
      .eq('id', id)
      .single()
  )
  s.exercise_logs.sort((a, b) => a.position - b.position)
  s.exercise_logs.forEach((l) => l.set_logs.sort((a, b) => a.set_number - b.set_number))
  return s
}

// Laatste afgewerkte sets per oefening (voor de kolom "Vorige")
export async function getPreviousSets(userId, exerciseIds, excludeSessionId) {
  if (!exerciseIds.length) return {}
  const sessions = check(
    await supabase
      .from('workout_sessions')
      .select('id')
      .eq('user_id', userId)
      .not('finished_at', 'is', null)
      .order('started_at', { ascending: false })
      .limit(30)
  ).filter((s) => s.id !== excludeSessionId)
  if (!sessions.length) return {}

  const order = sessions.map((s) => s.id)
  const logs = check(
    await supabase
      .from('exercise_logs')
      .select('exercise_id, session_id, set_logs(set_number, weight_kg, reps, set_type, completed)')
      .in('session_id', order)
      .in('exercise_id', [...new Set(exerciseIds)])
  )

  const result = {}
  for (const sid of order) {
    for (const l of logs.filter((x) => x.session_id === sid)) {
      if (!result[l.exercise_id]) {
        result[l.exercise_id] = l.set_logs.filter((s) => s.completed).sort((a, b) => a.set_number - b.set_number)
      }
    }
  }
  return result
}

export async function addExerciseLog(sessionId, exerciseId, position, restSeconds = 90) {
  const log = check(
    await supabase
      .from('exercise_logs')
      .insert({ session_id: sessionId, exercise_id: exerciseId, position, rest_seconds: restSeconds })
      .select('id, position, rest_seconds, exercise_id, exercises(id, name, muscle_group, equipment)')
      .single()
  )
  const set = await addSet(log.id, 1)
  return { ...log, set_logs: [set] }
}

export async function deleteExerciseLog(id) {
  check(await supabase.from('exercise_logs').delete().eq('id', id))
}

export async function addSet(exerciseLogId, setNumber, setType = 'normal') {
  return check(
    await supabase
      .from('set_logs')
      .insert({ exercise_log_id: exerciseLogId, set_number: setNumber, set_type: setType })
      .select('id, set_number, set_type, weight_kg, reps, rpe, completed')
      .single()
  )
}

export async function updateSet(id, changes) {
  check(await supabase.from('set_logs').update(changes).eq('id', id))
}

export async function deleteSet(id) {
  check(await supabase.from('set_logs').delete().eq('id', id))
}

// Afronden: niet-afgevinkte sets en lege oefeningen vallen weg
export async function finishSession(id, { openSetIds, emptyLogIds }) {
  if (openSetIds.length) check(await supabase.from('set_logs').delete().in('id', openSetIds))
  if (emptyLogIds.length) check(await supabase.from('exercise_logs').delete().in('id', emptyLogIds))
  check(await supabase.from('workout_sessions').update({ finished_at: new Date().toISOString() }).eq('id', id))
}

export async function discardSession(id) {
  check(await supabase.from('workout_sessions').delete().eq('id', id))
}

export async function listRecentSessions(userId, limit = 5) {
  return check(
    await supabase
      .from('workout_sessions')
      .select('id, name, started_at, finished_at, exercise_logs(id, set_logs(count))')
      .eq('user_id', userId)
      .not('finished_at', 'is', null)
      .order('started_at', { ascending: false })
      .limit(limit)
  )
}

// ---------- Hulpfuncties ----------
export function parseNumber(value) {
  if (value === null || value === undefined) return null
  const str = String(value).trim().replace(',', '.')
  if (str === '') return null
  const n = Number(str)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h) return `${h}u ${String(m).padStart(2, '0')}m`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatKg(n) {
  if (n === null || n === undefined) return ''
  return Number(n).toLocaleString('nl-BE', { maximumFractionDigits: 2 })
}
