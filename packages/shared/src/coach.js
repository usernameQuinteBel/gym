import { getLang } from './i18n.js'
import { supabase } from './supabase.js'
import { MUSCLES, estimate1RM, repRangeFor } from './api.js'
import { MAP_MUSCLES, fineLoad, fineStrengthChange, muscleLoad, sessionsBetween } from './stats.js'
import { MUSCLE_LIST } from './muscles.js'

const DAY = 24 * 60 * 60 * 1000
const BUCKET = 'progress-photos'

function check({ data, error }) {
  if (error) throw error
  return data
}

// ---------- Stand van zaken ----------
// sessions: afgeronde sessies van minstens de laatste 90 dagen (fetchTrainingData)
export function buildSnapshot(sessions, profile, at = new Date()) {
  const end = new Date(at.getTime() + DAY)
  const last30 = sessionsBetween(sessions, new Date(at.getTime() - 30 * DAY), end)
  const weeks = 30 / 7
  const load = muscleLoad(last30)
  const setsPerWeek = Object.fromEntries(MAP_MUSCLES.map((m) => [m, round(load[m].sets / weeks)]))

  // Beste set per oefening (geschatte 1RM) over alles tot nu
  const best = new Map()
  for (const s of sessionsBetween(sessions, new Date(0), end)) {
    for (const log of s.exercise_logs) {
      for (const x of log.sets ?? log.set_logs ?? []) {
        if (x.set_type === 'warmup' || !x.completed) continue
        const e = estimate1RM(x.weight_kg, x.reps)
        if (!e) continue
        const cur = best.get(log.exercise_id)
        if (!cur || e > cur.e1rm) best.set(log.exercise_id, { name: log.exercises.name, e1rm: round(e), weight: Number(x.weight_kg), reps: x.reps })
      }
    }
  }
  const lifts = [...best.values()].sort((a, b) => b.e1rm - a.e1rm).slice(0, 6)
  const [repMin, repMax] = repRangeFor(profile)

  return {
    date: at.toISOString().slice(0, 10),
    goal: profile?.goal_name ?? null,
    reps: [repMin, repMax],
    workoutsPerWeek: round(last30.length / weeks),
    setsPerWeek,
    lifts,
  }
}

const round = (n) => Math.round(n * 10) / 10

// Korte tekst over je training, meegestuurd naar de coach
// Per oefening de werksets van de laatste keer, nieuwste eerst (voor "welk gewicht neem ik?")
const shortDate = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'short' })
function lastTimes(sessions, limit = 30) {
  const seen = new Set()
  const out = []
  for (let i = sessions.length - 1; i >= 0 && out.length < limit; i--) {
    const s = sessions[i]
    for (const l of s.exercise_logs) {
      if (seen.has(l.exercise_id)) continue
      const work = l.sets.filter((x) => x.set_type !== 'warmup' && x.reps)
      if (!work.length) continue
      seen.add(l.exercise_id)
      out.push(`${l.exercises.name} ${work.map((x) => `${Number(x.weight_kg) || 0}×${x.reps}`).join(', ')} (${shortDate.format(s.start)})`)
    }
  }
  return out
}

export function coachContext(sessions, profile) {
  const now = new Date()
  const last30 = sessionsBetween(sessions, new Date(now.getTime() - 30 * DAY), new Date(now.getTime() + DAY))
  const weeks = 30 / 7
  const fine = fineLoad(last30)
  const change = fineStrengthChange(sessions)
  const snap = buildSnapshot(sessions, profile, now)
  const lines = [
    `Doel: ${snap.goal ?? 'niet ingesteld'}. Rep-bereik: ${profile?.goal_rep_min != null ? `${snap.reps[0]}–${snap.reps[1]} reps` : 'niet ingesteld'}.`,
    `Workouts per week (laatste 30 dagen): ${snap.workoutsPerWeek}.`,
    'Werksets per week per spier (laatste 30 dagen): ' +
      MUSCLE_LIST.map((m) => `${m.name} ${round(fine[m.id].sets / weeks)}`).join(', ') + '.',
    'Krachtverandering per spier (geschatte 1RM, oudste vs nieuwste sessies): ' +
      (Object.entries(change).map(([id, c]) => `${MUSCLE_LIST.find((m) => m.id === id)?.name} ${c.pct > 0 ? '+' : ''}${round(c.pct)}%`).join(', ') || 'nog te weinig data') + '.',
    'Beste sets: ' + (snap.lifts.map((l) => `${l.name} ${l.weight} kg × ${l.reps} (≈${l.e1rm} kg 1RM)`).join('; ') || 'nog geen') + '.',
    'Laatste keer per oefening (werksets): ' + (lastTimes(sessions).join('; ') || 'nog geen') + '.',
  ]
  return lines.join('\n')
}

export function snapshotRows(snap) {
  return MAP_MUSCLES.map((m) => ({ id: m, name: MUSCLES[m], sets: snap?.setsPerWeek?.[m] ?? 0 }))
}

// ---------- Foto's ----------
export async function uploadProgressPhoto(userId, file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85))
  const path = `${userId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
  if (error) throw error
  return path
}

const signed = new Map()
export async function progressPhotoUrl(path) {
  if (!path) return null
  const hit = signed.get(path)
  if (hit && hit.expires > Date.now()) return hit.url
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)
  if (error) throw error
  signed.set(path, { url: data.signedUrl, expires: Date.now() + 50 * 60 * 1000 })
  return data.signedUrl
}

export async function listProgressPhotos(userId) {
  return check(
    await supabase.from('progress_photos').select('*').eq('user_id', userId).order('taken_on', { ascending: false }).order('created_at', { ascending: false })
  )
}

export async function createProgressPhoto(userId, fields) {
  return check(await supabase.from('progress_photos').insert({ user_id: userId, ...fields }).select('*').single())
}

export async function updateProgressPhoto(id, fields) {
  check(await supabase.from('progress_photos').update(fields).eq('id', id))
}

export async function deleteProgressPhoto(photo) {
  check(await supabase.from('progress_photos').delete().eq('id', photo.id))
  await supabase.storage.from(BUCKET).remove([photo.image_path])
}

// ---------- Chat ----------
export async function listCoachMessages(userId, limit = 100) {
  const rows = check(
    await supabase.from('coach_messages').select('id, role, content, image_path, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(limit)
  )
  return rows.reverse()
}

export async function askCoach({ message, imagePath = null, context = '' }) {
  const { data, error } = await supabase.functions.invoke('coach', { body: { message, image_path: imagePath, context, lang: getLang() } })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error ?? msg } catch { /* geen json */ }
    throw new Error(msg)
  }
  return data
}

// Laat Gemini een voortgangsfoto beoordelen: { good, improve }
export async function assessPhoto({ imagePath, note = '', context = '', previous = null }) {
  const { data, error } = await supabase.functions.invoke('coach', { body: { mode: 'assess', image_path: imagePath, note, context, previous, lang: getLang() } })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error ?? msg } catch { /* geen json */ }
    throw new Error(msg)
  }
  return data
}

export async function clearCoachMessages(userId) {
  check(await supabase.from('coach_messages').delete().eq('user_id', userId))
}
