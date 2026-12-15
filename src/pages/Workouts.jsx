import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listWorkouts } from '../lib/api'
import useStartWorkout from '../lib/useStartWorkout'
import AppButton from '../components/AppButton'
import ErrorBanner from '../components/Banner'
import { ChevronRightIcon, PlusIcon } from '../components/Icons'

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
      <header className="page-head page-head-row">
        <h1 className="large-title">Workouts</h1>
        <Link to="/workouts/new" className="icon-btn" aria-label="Nieuwe routine"><PlusIcon size={26} /></Link>
      </header>

      <AppButton variant="primary" loading={busy} onClick={() => start()}>Start lege workout</AppButton>
      <ErrorBanner>{error || startError}</ErrorBanner>

      <div className="group-block">
        <p className="group-header big">Routines</p>
        {workouts === null && !error && <div className="spinner" />}
        {workouts?.length === 0 && (
          <ul className="group">
            <li><Link to="/workouts/new" className="row action"><PlusIcon /> Maak je eerste routine</Link></li>
          </ul>
        )}
        {!!workouts?.length && (
          <ul className="group">
            {workouts.map((w) => {
              const names = [...w.workout_exercises].sort((a, b) => a.position - b.position).map((we) => we.exercises?.name).filter(Boolean)
              return (
                <li key={w.id}>
                  <Link to={`/workouts/${w.id}`} className="row">
                    <span className="row-main">
                      <span className="row-title headline">{w.name}</span>
                      <span className="row-sub">{names.length ? names.join(', ') : 'Geen oefeningen'}</span>
                    </span>
                    <ChevronRightIcon className="row-chevron" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="group-block">
        <ul className="group">
          <li>
            <Link to="/exercises" className="row">
              <span className="row-main"><span className="row-title">Oefeningen</span></span>
              <span className="row-value">Uitleg en statistieken</span>
              <ChevronRightIcon className="row-chevron" />
            </Link>
          </li>
        </ul>
      </div>
    </>
  )
}
