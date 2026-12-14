import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteWorkout, getWorkout, formatKg, MUSCLES } from '../lib/api'
import useStartWorkout from '../lib/useStartWorkout'
import AppButton from '../components/AppButton'
import ConfirmDialog from '../components/ConfirmDialog'
import { ChevronLeftIcon } from '../components/Icons'

export default function WorkoutDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { start, busy, error: startError } = useStartWorkout()
  const [workout, setWorkout] = useState(null)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    getWorkout(id).then(setWorkout).catch((e) => setError(e.message))
  }, [id])

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteWorkout(id)
      navigate('/workouts', { replace: true })
    } catch (e) {
      setError(e.message)
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  if (error) return <p className="error">{error}</p>
  if (!workout) return <div className="center-screen"><div className="spinner" /></div>

  return (
    <>
      <Link to="/workouts" className="back-link"><ChevronLeftIcon /> Workouts</Link>

      <header className="page-header">
        <h1 className="title">{workout.name}</h1>
        <p className="muted">
          {workout.workout_exercises.length} oefeningen · {workout.is_public ? 'zichtbaar voor vrienden' : 'alleen voor jou'}
        </p>
      </header>

      <AppButton variant="primary" loading={busy} onClick={() => start(workout.id)}>Workout starten</AppButton>
      {startError && <p className="error">{startError}</p>}

      <section className="section">
        <ul className="list">
          {workout.workout_exercises.map((we) => (
            <li key={we.id} className="list-row static">
              <span>
                {we.exercises.name}
                <small className="muted">
                  {we.target_sets} sets
                  {we.rep_min && we.rep_max ? ` · ${we.rep_min}–${we.rep_max} reps` : we.rep_min || we.rep_max ? ` · ${we.rep_min || we.rep_max} reps` : ''}
                  {we.target_weight_kg != null ? ` · ${formatKg(we.target_weight_kg)} kg` : ''}
                  {` · ${MUSCLES[we.exercises.muscle_group]}`}
                </small>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section stack">
        <Link to={`/workouts/${workout.id}/edit`} className="btn btn-secondary">Bewerken</Link>
        <AppButton variant="danger" onClick={() => setConfirmDelete(true)}>Routine verwijderen</AppButton>
      </section>

      <ConfirmDialog open={confirmDelete} title="Routine verwijderen?" danger busy={deleting}
        text="Je gelogde sessies blijven bewaard. Alleen de routine zelf verdwijnt."
        confirmLabel="Verwijderen" onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)} />
    </>
  )
}
