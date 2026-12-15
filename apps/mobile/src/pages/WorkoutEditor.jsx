import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { getWorkout, saveWorkout, parseNumber, repRangeFor } from '@gym/shared'
import ExercisePicker from '../components/ExercisePicker'
import ExerciseThumb from '../components/ExerciseThumb'
import ExerciseInfoSheet from '../components/ExerciseInfoSheet'
import ErrorBanner from '../components/Banner'
import NavBar from '../components/NavBar'
import Switch from '../components/Switch'
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '../components/Icons'

let keySeq = 0
const newKey = () => `k${++keySeq}`

function toItem(we) {
  return {
    key: newKey(),
    exercise: we.exercises,
    target_sets: String(we.target_sets),
    rep_min: we.rep_min ? String(we.rep_min) : '',
    rep_max: we.rep_max ? String(we.rep_max) : '',
    target_weight_kg: we.target_weight_kg != null ? String(we.target_weight_kg).replace('.', ',') : '',
    rest_seconds: String(we.rest_seconds),
  }
}

const FIELDS = [
  ['target_sets', 'Sets', 'numeric', '3'],
  ['rep_min', 'Reps van', 'numeric', '8'],
  ['rep_max', 'Reps tot', 'numeric', '12'],
  ['target_weight_kg', 'Gewicht (kg)', 'decimal', 'Vrij'],
  ['rest_seconds', 'Rust (sec)', 'numeric', '90'],
]

export default function WorkoutEditor() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [items, setItems] = useState([])
  const [picker, setPicker] = useState(false)
  const [info, setInfo] = useState(null)
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    getWorkout(id)
      .then((w) => { setName(w.name); setIsPublic(w.is_public); setItems(w.workout_exercises.map(toItem)) })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  function addExercise(ex) {
    const [lo, hi] = repRangeFor(profile)
    setItems((list) => [...list, { key: newKey(), exercise: ex, target_sets: '3', rep_min: String(lo), rep_max: String(hi), target_weight_kg: '', rest_seconds: '90' }])
    setPicker(false)
  }

  const update = (key, field, value) => setItems((list) => list.map((it) => (it.key === key ? { ...it, [field]: value } : it)))

  function move(index, dir) {
    setItems((list) => {
      const next = [...list]
      const t = index + dir
      if (t < 0 || t >= next.length) return list
      ;[next[index], next[t]] = [next[t], next[index]]
      return next
    })
  }

  async function handleSave() {
    setError('')
    if (!name.trim()) return setError('Geef je routine een naam.')
    if (!items.length) return setError('Voeg minstens één oefening toe.')

    const parsed = []
    for (const it of items) {
      const sets = parseNumber(it.target_sets)
      const min = parseNumber(it.rep_min)
      const max = parseNumber(it.rep_max)
      if (!sets || sets < 1 || !Number.isInteger(sets)) return setError(`${it.exercise.name}: aantal sets moet een geheel getal vanaf 1 zijn.`)
      if (min && max && max < min) return setError(`${it.exercise.name}: "reps tot" is kleiner dan "reps van".`)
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

  return (
    <>
      <NavBar backLabel="Annuleer" back={isEdit ? `/workouts/${id}` : '/workouts'} title={isEdit ? 'Bewerk routine' : 'Nieuwe routine'}
        right={<button type="button" className="text-btn strong" onClick={handleSave} disabled={saving || loading}>{saving ? 'Bewaren…' : 'Bewaar'}</button>} />

      {loading ? <div className="center-screen"><div className="spinner" /></div> : (
        <>
          <div className="group-block" style={{ marginTop: 12 }}>
            <div className="group">
              <label className="row">
                <span className="row-label">Naam</span>
                <input className="row-input left" value={name} maxLength={80} placeholder="Bv. Push, Benen, Upper A"
                  onChange={(e) => setName(e.target.value)} />
              </label>
              <div className="row">
                <span className="row-main"><span className="row-title">Zichtbaar voor vrienden</span></span>
                <Switch checked={isPublic} onChange={setIsPublic} label="Zichtbaar voor vrienden" />
              </div>
            </div>
            <p className="group-footer">Vrienden kunnen een zichtbare routine bekijken en zelf starten.</p>
          </div>

          <ErrorBanner>{error}</ErrorBanner>

          {items.map((it, i) => (
            <div key={it.key} className="group">
              <div className="row">
                <ExerciseThumb exercise={it.exercise} onClick={setInfo} />
                <span className="row-main"><span className="row-title headline">{it.exercise.name}</span></span>
                <button type="button" className="icon-btn muted" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Hoger zetten"><ArrowUpIcon /></button>
                <button type="button" className="icon-btn muted" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Lager zetten"><ArrowDownIcon /></button>
                <button type="button" className="icon-btn" style={{ color: 'var(--destructive)' }} onClick={() => setItems((l) => l.filter((x) => x.key !== it.key))} aria-label="Verwijder uit routine"><TrashIcon /></button>
              </div>
              <div className="editor-fields">
                {FIELDS.map(([field, label, mode, ph]) => (
                  <label key={field} className="field">
                    <span>{label}</span>
                    <input inputMode={mode} value={it[field]} placeholder={ph} onChange={(e) => update(it.key, field, e.target.value)} />
                  </label>
                ))}
              </div>
            </div>
          ))}

          <ul className="group">
            <li><button type="button" className="row action" onClick={() => setPicker(true)}><PlusIcon /> Voeg oefening toe</button></li>
          </ul>
        </>
      )}

      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={addExercise} />
      {info && <ExerciseInfoSheet exercise={info} onClose={() => setInfo(null)} />}
    </>
  )
}
