import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listWorkouts } from '../lib/api'
import useStartWorkout from '../lib/useStartWorkout'
import AppButton from '../components/AppButton'
import { ChevronRightIcon } from '../components/Icons'

export default function Workouts() {
  const { user } = useAuth()
  const { start, busy, error: startError } = useStartWorkout()
  const [workouts, setWorkouts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listWorkouts(user.id).then(setWorkouts).catch((e) => setError(e.message))
  }, [user.id])

  return (
    <>
      <header className="page-header">
        <h1 className="title">Workouts</h1>
      </header>

      <div className="stack">
        <AppButton variant="primary" loading={busy} onClick={() => start()}>Lege workout starten</AppButton>
        <Link to="/workouts/new" className="btn btn-secondary">Nieuwe routine</Link>
      </div>

      {(error || startError) && <p className="error">{error || startError}</p>}

      <section className="section">
        <h2>Mijn routines</h2>
        {workouts === null && !error && <div className="spinner" />}
        {workouts?.length === 0 && (
          <p className="muted">Nog geen routines. Maak er een met de oefeningen die je vaak doet.</p>
        )}
        {!!workouts?.length && (
          <ul className="list">
            {workouts.map((w) => {
              const names = [...w.workout_exercises].sort((a, b) => a.position - b.position).map((we) => we.exercises?.name)
              return (
                <li key={w.id}>
                  <Link to={`/workouts/${w.id}`} className="list-row">
                    <span>
                      {w.name}
                      <small className="muted">
                        {names.length ? names.slice(0, 3).join(', ') + (names.length > 3 ? ` en ${names.length - 3} meer` : '') : 'Geen oefeningen'}
                      </small>
                    </span>
                    <ChevronRightIcon />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}
