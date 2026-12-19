// Weekoverzicht voor Groei: welke spieren goed getraind zijn, welke te weinig,
// en per workout of je sterker werd dan de vorige keer.
import { supabase } from './supabase.js'
import { estimate1RM } from './api.js'
import { MUSCLE_LIST } from './muscles.js'
import { fineLoad, sessionsBetween, startOfWeek } from './stats.js'
import { getLang } from './i18n.js'

const DAY = 24 * 60 * 60 * 1000
const workSets = (log) => log.sets.filter((x) => x.set_type !== 'warmup')
// Kleine spieren die weinig zeggen over een schema
const SKIP = new Set(['neck', 'tibialis'])

export const GOOD_SETS = 10
export const LOW_SETS = 6

function bestSet(log) {
  let best = null
  for (const x of workSets(log)) {
    const e = estimate1RM(x.weight_kg, x.reps)
    if (e && (!best || e > best.e)) best = { w: Number(x.weight_kg) || 0, r: x.reps || 0, e }
  }
  return best
}

export function weekReport(sessions, weekStart) {
  const from = startOfWeek(weekStart)
  const to = new Date(from); to.setDate(to.getDate() + 7)
  const inWeek = sessionsBetween(sessions, from, to)
  const load = fineLoad(inWeek)
  const muscles = MUSCLE_LIST.filter((m) => !SKIP.has(m.id)).map((m) => {
    const sets = Math.round(load[m.id].sets * 10) / 10
    const status = sets >= GOOD_SETS ? 'good' : sets >= LOW_SETS ? 'ok' : sets > 0 ? 'low' : 'none'
    return { id: m.id, name: m.name, group: m.group, sets, status }
  })

  // Per workout: beste set per oefening tegenover de vorige keer dat je die oefening deed
  const workouts = inWeek.map((s) => {
    const exercises = s.exercise_logs.map((log) => {
      const best = bestSet(log)
      if (!best) return null
      let prev = null
      for (let i = sessions.indexOf(s) - 1; i >= 0 && !prev; i--) {
        const pl = sessions[i].exercise_logs.find((l) => l.exercise_id === log.exercise_id)
        if (pl) prev = bestSet(pl)
      }
      const trend = !prev ? 'new' : best.e > prev.e * 1.005 ? 'up' : best.e < prev.e * 0.995 ? 'down' : 'same'
      return { id: log.exercise_id, name: log.exercises.name, group: log.exercises.muscle_group, sets: workSets(log).length, best, prev, trend }
    }).filter(Boolean)
    return {
      id: s.id, name: s.name || 'Workout', start: s.start, exercises,
      up: exercises.filter((e) => e.trend === 'up').length,
      down: exercises.filter((e) => e.trend === 'down').length,
    }
  })
  const done = to <= new Date()
  const days = done ? 7 : Math.max(1, Math.ceil((Date.now() - from) / DAY))
  // Kracht per spiergroep deze week: per oefening de beste set tegenover de vorige keer, gemiddeld per spiergroep
  const byGroup = new Map()
  for (const w of workouts) for (const e of w.exercises) {
    if (!e.prev || !e.group) continue
    const pct = (e.best.e / e.prev.e - 1) * 100
    const g = byGroup.get(e.group) ?? { group: e.group, items: [] }
    g.items.push({ ...e, pct })
    byGroup.set(e.group, g)
  }
  const groups = [...byGroup.values()].map((g) => {
    const top = [...g.items].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))[0]
    return { group: g.group, pct: g.items.reduce((a, x) => a + x.pct, 0) / g.items.length, count: g.items.length, top }
  }).sort((a, b) => b.pct - a.pct)
  const all = workouts.flatMap((w) => w.exercises)
  const totals = {
    sets: all.reduce((a, e) => a + e.sets, 0),
    up: all.filter((e) => e.trend === 'up').length,
    down: all.filter((e) => e.trend === 'down').length,
  }
  return { from, to, done, days, sessions: inWeek, muscles, workouts, groups, totals }
}

// Tekst voor de AI-coach
export function weekText(rep) {
  const kg = (b) => (b ? `${b.w} kg × ${b.r}` : '-')
  const lines = [
    `Week van ${rep.from.toISOString().slice(0, 10)}${rep.done ? '' : ` (nog bezig, ${rep.days} van 7 dagen voorbij)`}, ${rep.workouts.length} workouts.`,
    'Werksets per spier deze week (10 tot 20 is goed voor groei):',
    rep.muscles.map((m) => `${m.name}: ${m.sets}`).join(', '),
    '',
    ...rep.workouts.map((w) => [
      `Workout "${w.name}" op ${w.start.toISOString().slice(0, 10)}:`,
      ...w.exercises.map((e) => `- ${e.name}: ${e.sets} werksets, beste ${kg(e.best)}, vorige keer ${kg(e.prev)} (${{ up: 'sterker', down: 'zwakker', same: 'gelijk', new: 'nieuw' }[e.trend]})`),
    ].join('\n')),
  ]
  return lines.join('\n')
}

const key = (d) => {
  const x = startOfWeek(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export async function getWeekReview(userId, weekStart) {
  const { data, error } = await supabase.from('weekly_reviews').select('*')
    .eq('user_id', userId).eq('week_start', key(weekStart)).eq('lang', getLang()).maybeSingle()
  if (error) throw error
  return data
}

// Laat de coach de week beoordelen en bewaar het resultaat
export async function reviewWeek(userId, rep, context) {
  const { data, error } = await supabase.functions.invoke('coach', { body: { mode: 'week', week: weekText(rep), context, lang: getLang() } })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error ?? msg } catch { /* geen json */ }
    throw new Error(msg)
  }
  const row = {
    user_id: userId, week_start: key(rep.from), lang: getLang(), complete: rep.done,
    summary: data.summary, good: data.good, improve: data.improve, workouts: data.workouts ?? [],
  }
  const { data: saved, error: e2 } = await supabase.from('weekly_reviews').upsert(row, { onConflict: 'user_id,week_start,lang' }).select().single()
  if (e2) throw e2
  return saved
}
