// Je schema afleiden uit wat je echt doet (je Hevy-workouts):
// welke workouts je doet, met welke oefeningen, en op welke dagen van de week.
const DAY = 86400000
export const WINDOW_DAYS = 56

const norm = (t) => (t ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim() || 'workout'
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0 }
const weekday = (d) => (d.getDay() + 6) % 7 // maandag = 0

// sessions: fetchTrainingData() (oud naar nieuw)
export function detectRoutine(sessions) {
  if (!sessions?.length) return null
  const last = sessions[sessions.length - 1].start
  const from = new Date(last.getTime() - WINDOW_DAYS * DAY)
  const recent = sessions.filter((s) => s.start >= from)
  const weeks = Math.max(1, Math.min(WINDOW_DAYS / 7, Math.ceil((last - recent[0].start) / (7 * DAY)) + 1))

  // workouts per (genormaliseerde) titel
  const byKey = new Map()
  for (const s of recent) {
    const k = norm(s.name)
    if (!byKey.has(k)) byKey.set(k, { key: k, name: s.name, sessions: [], days: Array(7).fill(0) })
    const r = byKey.get(k)
    r.name = s.name // nieuwste schrijfwijze
    r.sessions.push(s)
    r.days[weekday(s.start)] += 1
  }

  const routines = [...byKey.values()].map((r) => {
    const lastThree = r.sessions.slice(-3)
    const latest = lastThree[lastThree.length - 1]
    // oefeningen die in minstens de helft van de laatste sessies zitten, in de volgorde van de laatste keer
    const seen = new Map()
    lastThree.forEach((s) => s.exercise_logs.forEach((l, i) => {
      const e = seen.get(l.key ?? l.exercise_id) ?? { key: l.key ?? l.exercise_id, exercise: l.exercises, n: 0, pos: [], sets: [], reps: [], weight: 0 }
      const work = l.sets.filter((x) => x.set_type !== 'warmup')
      e.n += 1; e.pos.push(i); e.sets.push(work.length)
      work.forEach((x) => x.reps && e.reps.push(x.reps))
      if (s === latest) e.weight = Math.max(0, ...work.map((x) => Number(x.weight_kg) || 0))
      seen.set(e.key, e)
    }))
    const exercises = [...seen.values()]
      .filter((e) => e.n >= Math.ceil(lastThree.length / 2))
      .sort((a, b) => median(a.pos) - median(b.pos))
      .map((e) => ({
        key: e.key,
        exercise: e.exercise,
        sets: Math.max(1, median(e.sets)),
        repMin: e.reps.length ? Math.min(...e.reps) : null,
        repMax: e.reps.length ? Math.max(...e.reps) : null,
        weight: e.weight || null,
      }))
    return { key: r.key, name: r.name, count: r.sessions.length, perWeek: r.sessions.length / weeks, days: r.days, last: latest.start, exercises }
  }).sort((a, b) => b.count - a.count)

  // weekdag -> workout: wat je daar het vaakst doet, als het minstens twee keer gebeurde
  // (of in minstens een kwart van de weken, bij een korte geschiedenis één keer)
  const need = weeks >= 3 ? Math.max(2, Math.floor(weeks / 4)) : 1
  const week = Array.from({ length: 7 }, (_, d) => {
    let best = null
    for (const r of routines) if (r.days[d] >= need && (!best || r.days[d] > best.days[d])) best = r
    return best?.key ?? null
  })
  // een workout die je doet maar nergens staat: op zijn vaakste vrije dag
  for (const r of routines) {
    if (week.includes(r.key) || r.count < 2) continue
    const order = [0, 1, 2, 3, 4, 5, 6].filter((d) => r.days[d] > 0 && week[d] == null).sort((a, b) => r.days[b] - r.days[a])
    if (order.length) week[order[0]] = r.key
  }
  return { from: recent[0].start, to: last, weeks, routines, week }
}

// Eigen keuzes (profiel.week_plan) over het automatische schema leggen.
// Per dag: een workout-sleutel, 'rest' voor rust, of null om het automatisch te laten.
export function applyWeekPlan(plan, manual) {
  const keys = new Set(plan.routines.map((r) => r.key))
  return plan.week.map((auto, d) => {
    const m = manual?.[d]
    if (m === 'rest') return { key: null, manual: true }
    if (m && keys.has(m)) return { key: m, manual: true }
    return { key: auto, manual: false }
  })
}
export const routineKey = (t) => (t ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim() || 'workout'
