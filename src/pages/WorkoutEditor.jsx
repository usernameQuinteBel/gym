import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getWorkout, saveWorkout, parseNumber } from '../lib/api'
import AppButton from '../components/AppButton'
import AppInput from '../components/AppInput'
import ExercisePicker from '../components/ExercisePicker'
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, TrashIcon } from '../components/Icons'

let keySeq = 0
const newKey = () => `k${++keySeq}`

function toItem(we) {
  return {
    key: newKey(),
    exercise: we.exercises,
    target_sets: String(we.target_sets),
    rep_min: we.rep_min ? String(we.rep_min) : '',
    rep_max: we.rep_max ? String(we.rep_max) : '',
    target_weight_kg: we.target_weight_kg != null ? String(we.target_weight_kg) : '',
    rest_seconds: String(we.rest_seconds),
  }
}

export default function WorkoutEditor() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [items, setItems] = useState([])
  const [picker, setPicker] = useState(false)
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    getWorkout(id)
      .then((w) => {
        setName(w.name)
        setIsPublic(w.is_public)
        setItems(w.workout_exercises.map(toItem))
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  function addExercise(ex) {
    setItems((list) => [...list, { key: newKey(), exercise: ex, target_sets: '3', rep_min: '8', rep_max: '12', target_weight_kg: '', rest_seconds: '90' }])
    setPicker(false)
  }

  function update(key, field, value) {
    setItems((list) => list.map((it) => (it.key === key ? { ...it, [field]: value } : it)))
  }

  function move(index, dir) {
    setItems((list) => {
      const next = [...list]
      const target = index + dir
      if (target < 0 || target >= next.length) return list
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    if (!name.trim()) return setError('Geef je routine een naam.')
    if (!items.length) return setError('Voeg minstens één oefening toe.')

    const parsed = []
    for (const it of items) {
      const sets = parseNumber(it.target_sets)
      const min = parseNumber(it.rep_min)
      const max = parseNumber(it.rep_max)
      if (!sets || sets < 1 || !Number.isInteger(sets)) return setError(`${it.exercise.name}: aantal sets moet een geheel getal vanaf 1 zijn.`)
      if (min && max && max < min) return setError(`${it.exercise.name}: de hoogste reps zijn kleiner dan de laagste.`)
      parsed.push({
        exercise: it.exercise,
        target_sets: sets,
        rep_min: min ? Math.round(min) : null,
        rep_max: max ? Math.round(max) : null,
        target_weight_kg: parseNumber(it.target_weight_kg),
        rest_seconds: Math.round(parseNumber(it.rest_seconds) ?? 90),
      })
    }

    setSaving(true)
    try {
      const workoutId = await saveWorkout(user.id, { id, name: name.trim(), is_public: isPublic, items: parsed })
      navigate(`/workouts/${workoutId}`, { replace: true })
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  if (loading) return <div className="center-screen"><div className="spinner" /></div>

  return (
    <form className="stack-lg" onSubmit={handleSave}>
      <Link to={isEdit ? `/workouts/${id}` : '/workouts'} className="back-link"><ChevronLeftIcon /> Terug</Link>

      <header className="page-header">
        <h1 className="title">{isEdit ? 'Routine bewerken' : 'Nieuwe routine'}</h1>
      </header>

      <AppInput label="Naam" id="w-name" value={name} maxLength={80} placeholder="Bv. Push, Benen, Upper A"
        onChange={(e) => setName(e.target.value)} />

      <div className="segmented" role="radiogroup" aria-label="Zichtbaarheid">
        <button type="button" className={isPublic ? 'selected' : ''} onClick={() => setIsPublic(true)}>Vrienden zien hem</button>
        <button type="button" className={!isPublic ? 'selected' : ''} onClick={() => setIsPublic(false)}>Alleen ik</button>
      </div>

      <section className="section">
        <h2>Oefeningen</h2>
        {!items.length && <p className="muted">Nog geen oefeningen toegevoegd.</p>}

        {items.map((it, i) => (
          <div key={it.key} className="editor-item">
            <div className="editor-item-head">
              <strong>{it.exercise.name}</strong>
              <div className="row-actions">
                <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Omhoog"><ArrowUpIcon /></button>
                <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Omlaag"><ArrowDownIcon /></button>
                <button type="button" className="icon-btn" onClick={() => setItems((l) => l.filter((x) => x.key !== it.key))} aria-label="Verwijderen"><TrashIcon /></button>
              </div>
            </div>
            <div className="editor-grid">
              <AppInput label="Sets" id={`${it.key}-s`} inputMode="numeric" value={it.target_sets} onChange={(e) => update(it.key, 'target_sets', e.target.value)} />
              <AppInput label="Reps van" id={`${it.key}-min`} inputMode="numeric" value={it.rep_min} onChange={(e) => update(it.key, 'rep_min', e.target.value)} />
              <AppInput label="tot" id={`${it.key}-max`} inputMode="numeric" value={it.rep_max} onChange={(e) => update(it.key, 'rep_max', e.target.value)} />
              <AppInput label="Gewicht (kg)" id={`${it.key}-kg`} inputMode="decimal" placeholder="—" value={it.target_weight_kg} onChange={(e) => update(it.key, 'target_weight_kg', e.target.value)} />
              <AppInput label="Rust (sec)" id={`${it.key}-r`} inputMode="numeric" value={it.rest_seconds} onChange={(e) => update(it.key, 'rest_seconds', e.target.value)} />
            </div>
          </div>
        ))}

        <AppButton type="button" variant="secondary" onClick={() => setPicker(true)}>Oefening toevoegen</AppButton>
      </section>

      {error && <p className="error">{error}</p>}

      <AppButton type="submit" variant="primary" loading={saving}>Opslaan</AppButton>

      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={addExercise} />
    </form>
  )
}
