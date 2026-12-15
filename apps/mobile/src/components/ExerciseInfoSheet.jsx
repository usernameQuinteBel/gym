import { MUSCLE_NAMES, muscleWeights } from '@gym/shared/muscles'
import { useEffect, useState } from 'react'
import { EQUIPMENT, MUSCLES, getExercise } from '@gym/shared'
import Sheet from './Sheet'
import ExerciseMedia from './ExerciseMedia'

// Uitleg over een oefening: beweging, spieren en stappen. Met onPick kies je ze meteen.
export default function ExerciseInfoSheet({ exercise: given, target, onClose, onPick }) {
  const [full, setFull] = useState(null)
  // In een sessie of routine zit niet alle info mee: haal de volledige oefening op
  useEffect(() => {
    setFull(null)
    if (given?.id && !(given.instructions && given.exercise_muscles)) getExercise(given.id).then(setFull).catch(() => {})
  }, [given?.id])
  const exercise = full ?? given
  if (!exercise) return null
  const w = Object.entries(muscleWeights(exercise)).sort((a, b) => b[1] - a[1])
  const main = w.filter(([, v]) => v >= 0.5).map(([m]) => MUSCLE_NAMES[m])
  const help = w.filter(([, v]) => v < 0.5).map(([m]) => MUSCLE_NAMES[m])

  return (
    <Sheet open title={exercise.name} onClose={onClose}
      right={onPick && <button type="button" className="text-btn strong" onClick={() => onPick(exercise)}>Kies</button>}>
      <ExerciseMedia exercise={exercise} />

      <div className="group-block">
        <ul className="group">
          {target && <li className="row"><span className="row-main row-title">Traint vooral</span><span className="row-value">{target}</span></li>}
          <li className="row">
            <span className="row-main row-title">Hoofdspieren</span>
            <span className="row-value wrap">{main.join(', ') || MUSCLES[exercise.muscle_group]}</span>
          </li>
          {help.length > 0 && (
            <li className="row"><span className="row-main row-title">Helpen mee</span><span className="row-value wrap">{help.join(', ')}</span></li>
          )}
          {exercise.equipment && (
            <li className="row"><span className="row-main row-title">Materiaal</span><span className="row-value">{EQUIPMENT[exercise.equipment] ?? exercise.equipment}</span></li>
          )}
        </ul>
      </div>

      {exercise.instructions?.length > 0 && (
        <div className="group-block">
          <p className="group-header">Uitvoering</p>
          <ol className="group steps">{exercise.instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
        </div>
      )}

      {onPick && <button type="button" className="btn btn-primary" onClick={() => onPick(exercise)}>Kies deze oefening</button>}
    </Sheet>
  )
}
