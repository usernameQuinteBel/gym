import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { formatDuration, getActiveSession, listRecentSessions } from '../lib/api'
import useNow from '../lib/useNow'
import useStartWorkout from '../lib/useStartWorkout'
import AppButton from '../components/AppButton'
import { ChevronRightIcon } from '../components/Icons'

const dateFmt = new Intl.DateTimeFormat('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' })

export default function Home() {
  const { user, profile } = useAuth()
  const { start, busy, error: startError } = useStartWorkout()
  const now = useNow(30000)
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
      <header className="page-header">
        <h1 className="title">Hallo, {name}</h1>
        {recent?.length === 0 && <p className="muted">Nog geen workouts gelogd.</p>}
      </header>

      {active ? (
        <div className="panel">
          <div>
            <h2>{active.name} loopt nog</h2>
            <p className="muted">Gestart {formatDuration(now - new Date(active.started_at).getTime())} geleden</p>
          </div>
          <Link to={`/session/${active.id}`} className="btn btn-primary">Verdergaan</Link>
        </div>
      ) : (
        <div className="stack">
          <AppButton variant="primary" loading={busy} onClick={() => start()}>Lege workout starten</AppButton>
          <Link to="/workouts" className="btn btn-secondary">Routine kiezen</Link>
        </div>
      )}

      {(error || startError) && <p className="error">{error || startError}</p>}

      {!!recent?.length && (
        <section className="section">
          <h2>Recent</h2>
          <ul className="list">
            {recent.map((s) => {
              const sets = s.exercise_logs.reduce((n, l) => n + (l.set_logs?.[0]?.count ?? 0), 0)
              const duration = new Date(s.finished_at) - new Date(s.started_at)
              return (
                <li key={s.id} className="list-row static">
                  <span>
                    {s.name}
                    <small className="muted">
                      {dateFmt.format(new Date(s.started_at))} · {formatDuration(duration)} · {s.exercise_logs.length} oefeningen · {sets} sets
                    </small>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="section">
        <h2>Vrienden</h2>
        <p className="muted">Als je vrienden een workout afronden, zie je die hier.</p>
      </section>
    </>
  )
}
