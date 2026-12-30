import { supabase } from './supabase.js'
import { onLocalize, t } from './i18n.js'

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
  adductors: 'Adductoren',
  neck: 'Nek',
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

// Namen volgen de gekozen taal
const NL_MUSCLES = { ...MUSCLES }, NL_EQUIPMENT = { ...EQUIPMENT }
onLocalize(() => {
  for (const k in NL_MUSCLES) MUSCLES[k] = t(NL_MUSCLES[k])
  for (const k in NL_EQUIPMENT) EQUIPMENT[k] = t(NL_EQUIPMENT[k])
})

function check({ data, error }) {
  if (error) throw error
  return data
}

// ---------- Oefeningen ----------
const EXERCISE_FIELDS = 'id, name, muscle_group, equipment, is_common, created_by, media_slug, media_local, image_path, instructions, secondary_muscles, level, category, staple, exercise_muscles(muscle_id, role, share)'

// Gedeelde oefeningen + je eigen oefeningen. Die van vrienden mag je lezen (voor hun workouts), maar ze horen niet in jouw lijst.
export async function listExercises() {
  const { data: { session } } = await supabase.auth.getSession()
  const uid = session?.user?.id
  let q = supabase.from('exercises').select(EXERCISE_FIELDS).order('name')
  if (uid) q = q.or(`is_common.eq.true,created_by.eq.${uid}`)
  return check(await q)
}

export async function getExercise(id) {
  return check(await supabase.from('exercises').select(EXERCISE_FIELDS).eq('id', id).single())
}

export async function createExercise(userId, { name, muscle_group, equipment, instructions = [], image_path = null }) {
  return check(
    await supabase
      .from('exercises')
      .insert({ name, muscle_group, equipment: equipment || null, instructions, image_path, created_by: userId, is_common: false })
      .select(EXERCISE_FIELDS)
      .single()
  )
}

export async function updateExercise(id, changes) {
  return check(await supabase.from('exercises').update(changes).eq('id', id).select(EXERCISE_FIELDS).single())
}

export async function deleteExercise(id) {
  const { error } = await supabase.from('exercises').delete().eq('id', id)
  if (error?.code === '23503') throw new Error('Deze oefening zit nog in een routine of gelogde sessie. Haal ze daar eerst weg.')
  if (error) throw error
}

// Beeld van een gedeelde oefening (Free Exercise DB, public domain), frame 0 of 1.
// De 42 basisoefeningen staan lokaal in zwart-wit; de rest komt via jsDelivr
// en wordt in de app met CSS zwart-wit getoond.
// Beelden van Free Exercise DB staan als webp op de site zelf (/exercises).
// De pc-app laadt ze van gym.quintedev.be (VITE_MEDIA_BASE).
const MEDIA_BASE = import.meta.env?.VITE_MEDIA_BASE ?? ''
export function exerciseImageUrl(ex, frame = 0) {
  if (!ex?.media_slug) return null
  return `${MEDIA_BASE}/exercises/${ex.media_slug}-${frame}.webp`
}

// Eigen foto: verkleinen naar max 1024 px webp en privé opslaan
export async function uploadExerciseImage(userId, file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.8))
  const path = `${userId}/${crypto.randomUUID()}.webp`
  const { error } = await supabase.storage.from('exercise-images').upload(path, blob, { contentType: 'image/webp' })
  if (error) throw error
  return path
}

const signedCache = new Map()
export async function signedImageUrl(path) {
  if (!path) return null
  const hit = signedCache.get(path)
  if (hit && hit.expires > Date.now()) return hit.url
  const { data, error } = await supabase.storage.from('exercise-images').createSignedUrl(path, 3600)
  if (error) throw error
  signedCache.set(path, { url: data.signedUrl, expires: Date.now() + 50 * 60 * 1000 })
  return data.signedUrl
}

// Geschiedenis van één oefening: alle afgeronde sessies, nieuwste eerst
export async function getExerciseHistory(userId, exerciseId) {
  const rows = check(
    await supabase
      .from('exercise_logs')
      .select('id, workout_sessions!inner(id, name, started_at, finished_at, user_id), set_logs(set_number, set_type, weight_kg, reps, completed)')
      .eq('exercise_id', exerciseId)
      .eq('workout_sessions.user_id', userId)
      .not('workout_sessions.finished_at', 'is', null)
  )
  return rows
    .map((r) => ({
      sessionId: r.workout_sessions.id,
      name: r.workout_sessions.name,
      date: new Date(r.workout_sessions.started_at),
      sets: r.set_logs.filter((x) => x.completed).sort((a, b) => a.set_number - b.set_number),
    }))
    .filter((h) => h.sets.length)
    .sort((a, b) => b.date - a.date)
}

// Geschatte 1RM volgens Epley; boven 12 reps wordt de schatting onbetrouwbaar
export function estimate1RM(weight, reps) {
  const w = Number(weight) || 0
  if (!w || !reps) return 0
  if (reps === 1) return w
  return w * (1 + Math.min(reps, 12) / 30)
}

export function exerciseStats(history) {
  const perSession = [...history].reverse().map((h) => {
    const work = h.sets.filter((x) => x.set_type !== 'warmup')
    const sets = work.length ? work : h.sets
    return {
      date: h.date,
      heaviest: Math.max(...sets.map((x) => Number(x.weight_kg) || 0)),
      oneRM: Math.max(...sets.map((x) => estimate1RM(x.weight_kg, x.reps))),
      volume: sets.reduce((v, x) => v + (Number(x.weight_kg) || 0) * (x.reps || 0), 0),
      reps: sets.reduce((v, x) => v + (x.reps || 0), 0),
    }
  })
  const all = history.flatMap((h) => h.sets.filter((x) => x.set_type !== 'warmup'))
  const bestSet = all.reduce((best, x) => {
    const score = estimate1RM(x.weight_kg, x.reps)
    return score > (best?.score ?? 0) ? { ...x, score } : best
  }, null)
  return {
    perSession,
    sessions: history.length,
    heaviest: Math.max(0, ...perSession.map((p) => p.heaviest)),
    oneRM: Math.max(0, ...perSession.map((p) => p.oneRM)),
    bestVolume: Math.max(0, ...perSession.map((p) => p.volume)),
    totalReps: perSession.reduce((n, p) => n + p.reps, 0),
    bestSet,
  }
}

// ---------- Routines ----------
export async function listWorkouts(userId) {
  return check(
    await supabase
      .from('workouts')
      .select('id, name, updated_at, split_id, split_position, splits(name, is_active), workout_exercises(id, position, exercises(name))')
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
          exercises(id, name, muscle_group, equipment, media_slug, media_local, image_path))`)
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
          exercises(id, name, muscle_group, equipment, media_slug, media_local, image_path),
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
      .select('id, position, rest_seconds, exercise_id, exercises(id, name, muscle_group, equipment, media_slug, media_local, image_path)')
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
      .select('id, name, workout_id, started_at, finished_at, exercise_logs(id, exercise_id, set_logs(count))')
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
  if (h) return `${h}${t('u')} ${String(m).padStart(2, '0')}m`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatKg(n) {
  if (n === null || n === undefined) return ''
  return Number(n).toLocaleString('nl-BE', { maximumFractionDigits: 2 })
}

// ---------- Doel ----------
export function repRangeFor(profile) {
  return [profile?.goal_rep_min ?? 6, profile?.goal_rep_max ?? 12]
}

// Controleert een bereik uit invulvelden; geeft [min, max] of een foutmelding
export function parseRepRange(minText, maxText) {
  const min = Number(String(minText).trim())
  const max = Number(String(maxText).trim())
  if (!Number.isInteger(min) || !Number.isInteger(max)) return { error: t('Gebruik gehele getallen.') }
  if (min < 1 || max > 50) return { error: t('Kies tussen 1 en 50 reps.') }
  if (min > max) return { error: t('Het minimum is groter dan het maximum.') }
  return { range: [min, max] }
}

// ---------- Supplementen ----------
// Datum in lokale tijd als 'YYYY-MM-DD'
export function localDay(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export async function listSupplementLogs(userId, days = 14) {
  const from = new Date()
  from.setDate(from.getDate() - (days - 1))
  return check(
    await supabase.from('supplement_logs').select('day, kind').eq('user_id', userId).gte('day', localDay(from))
  )
}

export async function setSupplementTaken(userId, kind, day, taken) {
  if (taken) {
    check(await supabase.from('supplement_logs').upsert({ user_id: userId, kind, day }, { onConflict: 'user_id,day,kind', ignoreDuplicates: true }))
  } else {
    check(await supabase.from('supplement_logs').delete().eq('user_id', userId).eq('kind', kind).eq('day', day))
  }
}
