import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { getActiveSession, listRecentSessions, listSupplementLogs, localDay, setSupplementTaken } from '@gym/shared'
import { getActiveSplit } from '@gym/shared/splits'
import useStartWorkout from '../lib/useStartWorkout'
import AppButton from '../components/AppButton'
import ErrorBanner from '../components/Banner'
import ExerciseThumb from '../components/ExerciseThumb'

const DAYS = ['M', 'D', 'W', 'D', 'V', 'Z', 'Z']
const SUPPS = [
  { kind: 'creatine', label: 'Creatine', done: 'Creatine genomen', flag: 'creatine_enabled' },
  { kind: 'protein', label: 'Proteïne', done: 'Proteïne genomen', flag: 'protein_enabled' },
]

function greeting(h = new Date().getHours()) {
  if (h < 6) return 'Goedenacht'
  if (h < 12) return 'Goedemorgen'
  if (h < 18) return 'Goedemiddag'
  return 'Goedenavond'
}

// Afronden op 5 minuten: 75 → '1u 15m', 40 → '40 min'
function fmtMinutes(m) {
  const r = Math.round(m / 5) * 5
  return r >= 60 ? `${Math.floor(r / 60)}u ${String(r % 60).padStart(2, '0')}m` : `${r} min`
}

// Maandag van deze week, 00:00
function weekStart() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

// Welke dag van de split is de volgende: die na de laatst gedane, anders de eerste
function nextDay(split, sessions) {
  if (!split?.days?.length) return null
  const ids = split.days.map((d) => d.id)
  const last = sessions.find((s) => ids.includes(s.workout_id))
  if (!last) return split.days[0]
  return split.days[(ids.indexOf(last.workout_id) + 1) % ids.length]
}

export default function Home() {
  const { user, profile } = useAuth()
  const { start, busy, error: startError } = useStartWorkout()
  const [active, setActive] = useState(undefined)
  const [recent, setRecent] = useState([])
  const [split, setSplit] = useState(undefined)
  const [taken, setTaken] = useState(new Set())
  const [error, setError] = useState('')
  const name = profile?.display_name ?? profile?.username ?? ''
  const initial = name.slice(0, 1).toUpperCase()
  const today = localDay()
  const supps = SUPPS.filter((s) => profile?.supplements_enabled && profile[s.flag])

  useEffect(() => {
    Promise.all([getActiveSession(user.id), listRecentSessions(user.id, 20), getActiveSplit(user.id).catch(() => null)])
      .then(([a, r, sp]) => { setActive(a); setRecent(r); setSplit(sp) })
      .catch((e) => setError(e.message))
    listSupplementLogs(user.id, 2).then((rows) => setTaken(new Set(rows.map((r) => `${r.kind}|${r.day}`)))).catch(() => {})
  }, [user.id])

  const next = useMemo(() => nextDay(split, recent), [split, recent])
  const week = useMemo(() => {
    const from = weekStart()
    const trained = new Set(recent.filter((s) => new Date(s.started_at) >= from).map((s) => (new Date(s.started_at).getDay() + 6) % 7))
    const todayIdx = (new Date().getDay() + 6) % 7
    return DAYS.map((d, i) => ({ d, done: trained.has(i), today: i === todayIdx }))
  }, [recent])
  const weekCount = week.filter((w) => w.done).length

  async function toggle(kind) {
    const k = `${kind}|${today}`
    const on = !taken.has(k)
    setTaken((s) => { const n = new Set(s); on ? n.add(k) : n.delete(k); return n })
    try { await setSupplementTaken(user.id, kind, today, on) } catch (e) {
      setError(e.message)
      setTaken((s) => { const n = new Set(s); on ? n.delete(k) : n.add(k); return n })
    }
  }

  const exercises = next?.workout_exercises ?? []
  const minutes = exercises.reduce((m, we) => m + (we.target_sets ?? 3) * (1 + (we.rest_seconds ?? 90) / 60), 0)

  return (
    <>
      <header className="page-head page-head-row home-head">
        <h1 className="large-title">{greeting()}</h1>
        <Link to="/profile" className="avatar" aria-label="Profiel">{initial}</Link>
      </header>

      <ErrorBanner>{error || startError}</ErrorBanner>

      {active === null && (
        <section className="hero-card">
          {next ? (
            <>
              <p className="hero-label">Volgende in je schema</p>
              <h2 className="hero-title">{next.name}</h2>
              <p className="hero-sub">{exercises.length} oefeningen{minutes ? ` · ongeveer ${fmtMinutes(minutes)}` : ''}</p>
              {exercises.length > 0 && (
                <div className="hero-thumbs">
                  {exercises.slice(0, 4).map((we) => <ExerciseThumb key={we.id} exercise={we.exercises} />)}
                  {exercises.length > 4 && <span className="hero-more">+{exercises.length - 4}</span>}
                </div>
              )}
              <AppButton variant="primary" loading={busy} onClick={() => start(next.id)}>Start workout</AppButton>
            </>
          ) : (
            <>
              <p className="hero-label">Klaar om te trainen?</p>
              <h2 className="hero-title">Nieuwe workout</h2>
              <p className="hero-sub">Start leeg of kies een routine. Een schema maak je op de pc-app.</p>
              <div className="hero-actions">
                <AppButton variant="primary" loading={busy} onClick={() => start()}>Start lege workout</AppButton>
                <Link to="/workouts" className="btn btn-secondary">Kies een routine</Link>
              </div>
            </>
          )}
        </section>
      )}

      <section className="week-card" aria-label="Deze week">
        <div className="week-head"><span>Deze week</span><strong>{weekCount} {weekCount === 1 ? 'workout' : 'workouts'}</strong></div>
        <div className="week-days">
          {week.map((w, i) => <span key={i} className={`week-day${w.done ? ' done' : ''}${w.today ? ' today' : ''}`}>{w.d}</span>)}
        </div>
      </section>

      {supps.length > 0 && (
        <div className="stack">
          <p className="section-label">Supplementen</p>
          <div className="chips wrap">
            {supps.map((s) => {
              const on = taken.has(`${s.kind}|${today}`)
              return <button key={s.kind} type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => toggle(s.kind)}>{on ? s.done : s.label}</button>
            })}
          </div>
        </div>
      )}

      <div className="group-block">
        <p className="group-header big">Vrienden</p>
        <p className="group-footer">Als je vrienden een workout afronden, zie je die hier.</p>
      </div>
    </>
  )
}
