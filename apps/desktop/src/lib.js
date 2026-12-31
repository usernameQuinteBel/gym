import { useEffect, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { supabase } from '@gym/shared'
import { fetchTrainingData } from '@gym/shared/stats'
import { dateFormat, locale } from '@gym/shared/i18n'

export const DAY = 24 * 60 * 60 * 1000
export const fmt = (n, d = 0) => Number(n || 0).toLocaleString(locale(), { maximumFractionDigits: d })
export const dateFmt = dateFormat({ weekday: 'short', day: 'numeric', month: 'short' })

// ---------- Live verversen ----------
// Na een Hevy-import (of een workout op een ander toestel) laden alle pagina's de trainingsdata
// opnieuw, zonder de app te herstarten: via Supabase Realtime, en ook als je terug naar de app gaat.
const listeners = new Set()
let timer = null
let lastLoad = Date.now()
function refreshSoon(delay = 1200) {
  clearTimeout(timer)
  // een import zet veel workouts tegelijk: wacht tot het stil is
  timer = setTimeout(() => { lastLoad = Date.now(); listeners.forEach((f) => f()) }, delay)
}
let channelFor = null
function watch(uid) {
  if (channelFor === uid) return
  channelFor = uid
  supabase
    .channel('training-' + uid)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'workout_sessions', filter: `user_id=eq.${uid}` }, () => refreshSoon())
    .subscribe()
  const onBack = () => { if (document.visibilityState === 'visible' && Date.now() - lastLoad > 30000) refreshSoon(0) }
  window.addEventListener('focus', onBack)
  document.addEventListener('visibilitychange', onBack)
}

// Laadt alle afgeronde sessies van de laatste `days` dagen
export function useTraining(days, userId) {
  const { user } = useAuth()
  const uid = userId ?? user.id
  const [state, setState] = useState({ sessions: null, error: '' })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    watch(user.id)
    const f = () => setTick((n) => n + 1)
    listeners.add(f)
    return () => listeners.delete(f)
  }, [user.id])
  useEffect(() => {
    setState({ sessions: null, error: '' })
  }, [uid, days])
  useEffect(() => {
    let alive = true
    // bij verversen blijft de oude data staan tot de nieuwe er is (geen flits)
    fetchTrainingData(uid, new Date(Date.now() - days * DAY))
      .then((sessions) => alive && setState({ sessions, error: '' }))
      .catch((e) => alive && setState((s) => (s.sessions ? s : { sessions: [], error: e.message })))
    return () => { alive = false }
  }, [uid, days, tick])
  return state
}

export const RANGES = [
  { days: 7, label: '7 dagen' },
  { days: 30, label: '30 dagen' },
  { days: 90, label: '90 dagen' },
]

// Niveau 0–5 per spiergroep op basis van sets per week
export function levelsFor(load, weeks) {
  // load: per fijne spier { sets }
  const out = {}
  for (const [m, l] of Object.entries(load)) {
    const v = l.sets / weeks
    out[m] = v <= 0 ? 0 : v < 3 ? 1 : v < 6 ? 2 : v < 10 ? 3 : v < 15 ? 4 : 5
  }
  return out
}

// Per oefening: sessies, beste set, laatste datum (uit trainingsdata)
export function exerciseSummary(sessions) {
  const map = new Map()
  for (const s of sessions) {
    for (const log of s.exercise_logs) {
      const work = log.sets.filter((x) => x.set_type !== 'warmup')
      if (!work.length) continue
      const e = map.get(log.exercise_id) ?? { id: log.exercise_id, exercise: log.exercises, name: log.exercises.name, muscle: log.exercises.muscle_group, secondary: log.exercises.secondary_muscles ?? [], sessions: 0, sets: 0, best: 0, bestSet: null, last: null, first1RM: null, last1RM: null }
      e.sessions++
      e.sets += work.length
      let top = 0
      for (const x of work) {
        const w = Number(x.weight_kg) || 0
        const est = x.reps ? (x.reps === 1 ? w : w * (1 + Math.min(x.reps, 12) / 30)) : 0
        if (est > top) top = est
        if (est > e.best) { e.best = est; e.bestSet = { weight: w, reps: x.reps } }
      }
      if (e.first1RM == null && top) e.first1RM = top
      if (top) e.last1RM = top
      e.last = s.start
      map.set(log.exercise_id, e)
    }
  }
  return [...map.values()].map((e) => ({ ...e, change: e.first1RM && e.last1RM && e.sessions > 1 ? ((e.last1RM - e.first1RM) / e.first1RM) * 100 : null }))
}
