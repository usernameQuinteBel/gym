// Hevy-import: leest een Hevy-export (workouts.csv) en zet de workouts in je account.
// Werkt op twee manieren:
//  - vanuit de app of site: met je login (Authorization-header)
//  - vanuit een iPhone-opdracht: met je importsleutel in de URL (?key=...) of in de header x-import-key
// De sleutel en de import zelf worden gecontroleerd in de databasefunctie hevy_import.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-import-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const TZ = 'Europe/Brussels'
const MAX_BYTES = 15 * 1024 * 1024

function reply(body: Record<string, unknown>, status: number, asText: boolean) {
  if (asText) return new Response(String(body.message ?? body.error ?? ''), { status, headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' } })
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

// CSV met aanhalingstekens, komma's en regeleinden binnen velden
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], field = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++ } else q = false }
      else field += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
    } else field += c
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows
}

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }

// Tijdverschil van een tijdzone op een moment, in minuten
function offsetMinutes(utcMs: number, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]))
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
  return (asUtc - utcMs) / 60000
}

// Hevy schrijft "16 Dec 2026, 18:30" (lokale tijd); ISO-tijden kunnen ook
function toIso(s: string, tz: string): string | null {
  const v = (s ?? '').trim()
  if (!v) return null
  if (/^\d{4}-\d{2}-\d{2}T/.test(v)) { const d = new Date(v); return isNaN(+d) ? null : d.toISOString() }
  const m = v.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i)
  if (!m) { const d = new Date(v); return isNaN(+d) ? null : d.toISOString() }
  let h = +m[4]
  if (m[7]) { const pm = m[7].toLowerCase() === 'pm'; if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12 }
  const mon = MONTHS[m[2].toLowerCase()]
  if (!mon) return null
  const guess = Date.UTC(+m[3], mon - 1, +m[1], h, +m[5], +(m[6] ?? 0))
  const off = offsetMinutes(guess - offsetMinutes(guess, tz) * 60000, tz)
  return new Date(guess - off * 60000).toISOString()
}

const num = (s: string | undefined) => {
  if (s == null || s.trim() === '') return null
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

type HevySet = { type: string; weight_kg: number | null; reps: number | null; rpe: number | null; seconds: number | null; meters: number | null }
type HevyExercise = { title: string; notes: string; sets: HevySet[] }
type HevyWorkout = { ref: string; title: string; start: string; end: string | null; description: string; exercises: HevyExercise[] }

function toWorkouts(csv: string, tz: string): HevyWorkout[] {
  const rows = parseCsv(csv.replace(/^﻿/, ''))
  if (rows.length < 2) return []
  const head = rows[0].map((h) => h.trim().toLowerCase())
  const col = (name: string) => head.indexOf(name)
  const need = ['title', 'start_time', 'exercise_title']
  if (need.some((n) => col(n) < 0)) throw new Error('Dit lijkt geen Hevy-export (workouts.csv). Exporteer in Hevy: Profiel › Instellingen › Exporteren en importeren › Workouts exporteren.')
  const iKg = col('weight_kg'), iLbs = col('weight_lbs')
  const byKey = new Map<string, HevyWorkout>()
  for (const r of rows.slice(1)) {
    const g = (i: number) => (i >= 0 ? r[i] ?? '' : '')
    const title = g(col('title')).trim(), rawStart = g(col('start_time')).trim()
    const start = toIso(rawStart, tz)
    if (!start) continue
    const key = `${rawStart}|${title}`
    let w = byKey.get(key)
    if (!w) {
      w = { ref: `hevy:${start}`, title, start, end: toIso(g(col('end_time')), tz), description: g(col('description')), exercises: [] }
      byKey.set(key, w)
    }
    const exTitle = g(col('exercise_title')).trim()
    if (!exTitle) continue
    let ex = w.exercises[w.exercises.length - 1]
    // een nieuwe oefening begint als de titel verandert of de setnummering opnieuw begint
    const setIndex = num(g(col('set_index')))
    if (!ex || ex.title !== exTitle || setIndex === 0) {
      ex = { title: exTitle, notes: g(col('exercise_notes')), sets: [] }
      w.exercises.push(ex)
    }
    const kg = iKg >= 0 ? num(g(iKg)) : iLbs >= 0 && num(g(iLbs)) != null ? Math.round(num(g(iLbs))! * 0.45359237 * 100) / 100 : null
    const reps = num(g(col('reps')))
    const seconds = num(g(col('duration_seconds')))
    const km = col('distance_km') >= 0 ? num(g(col('distance_km'))) : col('distance_miles') >= 0 && num(g(col('distance_miles'))) != null ? num(g(col('distance_miles')))! * 1.609344 : null
    // oefeningen met alleen tijd (plank) of afstand (lopen) tellen ook
    if (kg == null && reps == null && !seconds && !km) continue
    ex.sets.push({ type: g(col('set_type')).trim().toLowerCase() || 'normal', weight_kg: kg, reps: reps == null ? null : Math.round(reps), rpe: num(g(col('rpe'))),
      seconds: seconds ? Math.round(seconds) : null, meters: km ? Math.round(km * 10000) / 10 : null })
  }
  return [...byKey.values()]
    .map((w) => ({ ...w, exercises: w.exercises.filter((e) => e.sets.length) }))
    .filter((w) => w.exercises.length)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = new URL(req.url)
  const asText = url.searchParams.get('format') === 'text'
  if (req.method !== 'POST') return reply({ error: 'Alleen POST' }, 405, asText)

  const key = (req.headers.get('x-import-key') || url.searchParams.get('key'))?.trim() || null
  const auth = req.headers.get('Authorization') ?? ''
  const anon = (Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY'))!
  // zonder login sturen we alleen de publieke sleutel mee; de importsleutel bepaalt dan wie je bent
  const userJwt = auth.startsWith('Bearer ') && auth.slice(7) !== anon ? auth : null
  if (!key && !userJwt) return reply({ error: 'Log in of geef je importsleutel mee.' }, 401, asText)
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, anon, userJwt ? { global: { headers: { Authorization: userJwt } } } : {})

  // het bestand komt als ruwe tekst (opdracht) of als formulier met een bestand (app)
  let csv = ''
  const type = req.headers.get('content-type') ?? ''
  try {
    if (type.includes('multipart/form-data')) {
      const form = await req.formData()
      const f = [...form.values()].find((v) => typeof v !== 'string') as File | undefined
      csv = f ? await f.text() : String(form.get('csv') ?? '')
    } else if (type.includes('application/json')) {
      csv = String((await req.json()).csv ?? '')
    } else {
      csv = await req.text()
    }
  } catch {
    return reply({ error: 'Het bestand kon niet gelezen worden.' }, 400, asText)
  }
  if (!csv.trim()) return reply({ error: 'Geen bestand ontvangen.' }, 400, asText)
  if (csv.length > MAX_BYTES) return reply({ error: 'Bestand is te groot.' }, 413, asText)

  let workouts: HevyWorkout[]
  try { workouts = toWorkouts(csv, url.searchParams.get('tz') || TZ) } catch (e) { return reply({ error: (e as Error).message }, 400, asText) }
  if (!workouts.length) return reply({ error: 'Geen workouts gevonden in het bestand.' }, 400, asText)

  let imported = 0, updated = 0, skipped = 0, newExercises = 0
  for (let i = 0; i < workouts.length; i += 150) {
    const { data, error } = await supabase.rpc('hevy_import', { p_key: key, p_workouts: workouts.slice(i, i + 150) })
    if (error) {
      console.log('hevy_import', error.message)
      const bad = /importsleutel/i.test(error.message)
      return reply({ error: bad ? 'Je sleutel klopt niet. Maak een nieuwe link op gym.quintedev.be bij Account.' : 'Importeren mislukt.' }, bad ? 401 : 500, asText)
    }
    imported += data.imported; updated += data.updated ?? 0; skipped += data.skipped; newExercises += data.new_exercises
  }
  // Wat in Hevy verwijderd is, staat niet meer in de export: ook hier weghalen
  const from = workouts.reduce((m, w) => (w.start < m ? w.start : m), workouts[0].start)
  const { data: removed } = await supabase.rpc('hevy_prune', { p_key: key, p_refs: workouts.map((w) => w.ref), p_from: from })
  const parts = []
  if (imported) parts.push(`${imported} ${imported === 1 ? 'nieuwe workout' : 'nieuwe workouts'}`)
  if (updated) parts.push(`${updated} bijgewerkt`)
  if (removed) parts.push(`${removed} verwijderd`)
  const message = parts.length ? `${parts.join(', ')}. ${skipped} stonden er al.` : `Niets nieuws: alle ${skipped} workouts stonden er al.`
  console.log(`hevy-import: ${imported} nieuw, ${updated} bijgewerkt, ${removed ?? 0} verwijderd, ${skipped} ongewijzigd, ${newExercises} nieuwe oefeningen`)
  return reply({ message, imported, updated, removed: removed ?? 0, skipped, new_exercises: newExercises }, 200, asText)
})
