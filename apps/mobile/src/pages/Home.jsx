import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { formatDuration, formatKg, getActiveSession, listRecentSessions } from '@gym/shared'
import useStartWorkout from '../lib/useStartWorkout'
import AppButton from '../components/AppButton'
import ErrorBanner from '../components/Banner'
import SupplementChecks from '../components/SupplementChecks'

const dateFmt = new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })

export default function Home() {
  const { user, profile } = useAuth()
  const { start, busy, error: startError } = useStartWorkout()
  const [active, setActive] = useState(undefined)
  const [recent, setRecent] = useState(null)
  const [error, setError] = useState('')
  const name = profile?.display_name ?? profile?.username ?? ''

  useEffect(() => {
    Promise.all([getActiveSession(user.id), listRecentSessions(user.id)])
      .then(([a, r]) => { setActive(a); setRecent(r) })
      .catch((e) => setError(e.message))
  }, [user.id])

  return (
    <>
      <header className="page-head">
        <p className="footnote">{dateFmt.format(new Date())}</p>
        <h1 className="large-title">Hallo, {name}</h1>
      </header>

      {active === null && (
        <div className="stack">
          <AppButton variant="primary" loading={busy} onClick={() => start()}>Start lege workout</AppButton>
          <Link to="/workouts" className="btn btn-secondary">Kies een routine</Link>
        </div>
      )}

      <ErrorBanner>{error || startError}</ErrorBanner>

      <SupplementChecks userId={user.id} profile={profile} />

      <div className="group-block">
        <p className="group-header big">Recent</p>
        {recent === null && !error && <div className="center-screen" style={{ minHeight: 80 }}><div className="spinner" /></div>}
        {recent?.length === 0 && <p className="group-footer">Nog geen workouts. Je afgeronde sessies komen hier.</p>}
        {!!recent?.length && (
          <ul className="group">
            {recent.map((s) => {
              const sets = s.exercise_logs.reduce((n, l) => n + (l.set_logs?.[0]?.count ?? 0), 0)
              return (
                <li key={s.id}>
                  <div className="row">
                    <span className="row-main">
                      <span className="row-title headline">{s.name}</span>
                      <span className="row-sub">
                        {dateFmt.format(new Date(s.started_at))} · {formatDuration(new Date(s.finished_at) - new Date(s.started_at))} · {s.exercise_logs.length} oef. · {formatKg(sets)} sets
                      </span>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="group-block">
        <p className="group-header big">Vrienden</p>
        <p className="group-footer">Als je vrienden een workout afronden, zie je die hier.</p>
      </div>
    </>
  )
}
