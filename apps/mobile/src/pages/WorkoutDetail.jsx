import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteWorkout, getWorkout, formatKg, MUSCLES } from '@gym/shared'
import useStartWorkout from '../lib/useStartWorkout'
import AppButton from '../components/AppButton'
import ActionSheet from '../components/ActionSheet'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/Banner'
import NavBar from '../components/NavBar'
import ExerciseThumb from '../components/ExerciseThumb'
import { ChevronRightIcon, EllipsisIcon } from '../components/Icons'

function repsText(we) {
  if (we.rep_min && we.rep_max && we.rep_min !== we.rep_max) return `${we.rep_min}–${we.rep_max} reps`
  if (we.rep_min || we.rep_max) return `${we.rep_min || we.rep_max} reps`
  return null
}

export default function WorkoutDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { start, busy, error: startError } = useStartWorkout()
  const [workout, setWorkout] = useState(null)
  const [error, setError] = useState('')
  const [menu, setMenu] = useState(false)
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

  return (
    <>
      <NavBar back="/workouts" backLabel="Workouts"
        right={workout && <button type="button" className="icon-btn" onClick={() => setMenu(true)} aria-label="Meer acties"><EllipsisIcon /></button>} />

      <ErrorBanner>{error}</ErrorBanner>
      {!workout && !error && <div className="center-screen"><div className="spinner" /></div>}

      {workout && (
        <>
          <header className="page-head">
            <h1 className="large-title">{workout.name}</h1>
            <p className="secondary">
              {workout.workout_exercises.length} oefeningen · {workout.is_public ? 'zichtbaar voor vrienden' : 'alleen voor jou'}
            </p>
          </header>

          <AppButton variant="primary" loading={busy} onClick={() => start(workout.id)}>Start workout</AppButton>
          <ErrorBanner>{startError}</ErrorBanner>

          <ul className="group with-thumbs">
            {workout.workout_exercises.map((we) => (
              <li key={we.id}>
                <Link to={`/exercises/${we.exercise_id}`} className="row">
                  <ExerciseThumb exercise={we.exercises} />
                  <span className="row-main">
                    <span className="row-title">{we.exercises.name}</span>
                    <span className="row-sub">
                      {[`${we.target_sets} sets`, repsText(we), we.target_weight_kg != null ? `${formatKg(we.target_weight_kg)} kg` : null, MUSCLES[we.exercises.muscle_group]].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <ChevronRightIcon className="row-chevron" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <ActionSheet open={menu} onCancel={() => setMenu(false)} actions={[
        { label: 'Bewerk routine', onClick: () => navigate(`/workouts/${id}/edit`) },
        { label: 'Verwijder routine', destructive: true, onClick: () => { setMenu(false); setConfirmDelete(true) } },
      ]} />

      <ConfirmDialog open={confirmDelete} title="Routine verwijderen?" danger busy={deleting}
        text="Je gelogde sessies blijven bewaard. Alleen de routine zelf verdwijnt."
        confirmLabel="Verwijder routine" onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)} />
    </>
  )
}
