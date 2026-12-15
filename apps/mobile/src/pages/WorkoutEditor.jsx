import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { getWorkout, saveWorkout, parseNumber, repRangeFor } from '@gym/shared'
import ExercisePicker from '../components/ExercisePicker'
import ExerciseThumb from '../components/ExerciseThumb'
import ExerciseInfoSheet from '../components/ExerciseInfoSheet'
import ErrorBanner from '../components/Banner'
import NavBar from '../components/NavBar'
import Switch from '../components/Switch'
import { PlusIcon } from '../components/Icons'
import Sheet from '../components/Sheet'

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
  const [editKey, setEditKey] = useState(null)
  const [drag, setDrag] = useState(null) // { key, from, y0, dy, h }
  const listRef = useRef(null)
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

  // Slepen aan de grip: de rij volgt je vinger, loslaten zet ze op de nieuwe plek
  function startDrag(e, key, from) {
    const h = e.currentTarget.closest('li')?.offsetHeight ?? 72
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ key, from, y0: e.clientY, dy: 0, h })
  }
  function moveDrag(e) {
    if (!drag) return
    setDrag((d) => d && { ...d, dy: e.clientY - d.y0 })
  }
  function endDrag() {
    if (!drag) return
    const to = Math.max(0, Math.min(items.length - 1, drag.from + Math.round(drag.dy / drag.h)))
    if (to !== drag.from) setItems((list) => { const next = [...list]; const [it] = next.splice(drag.from, 1); next.splice(to, 0, it); return next })
    setDrag(null)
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

  const editing = items.find((it) => it.key === editKey)
  const editIndex = items.findIndex((it) => it.key === editKey)
  const minutes = items.reduce((m, it) => m + (parseNumber(it.target_sets) ?? 3) * (1 + (parseNumber(it.rest_seconds) ?? 90) / 60), 0)

  return (
    <>
      <NavBar backLabel="Annuleer" back={isEdit ? `/workouts/${id}` : '/workouts'} title={name || (isEdit ? 'Bewerk routine' : 'Nieuwe routine')}
        right={<button type="button" className="text-btn strong" onClick={handleSave} disabled={saving || loading}>{saving ? 'Bewaren…' : 'Bewaar'}</button>} />

      {loading ? <div className="center-screen"><div className="spinner" /></div> : (
        <>
          <div className="group name-row" style={{ marginTop: 12 }}>
            <label className="row">
              <input className="row-input left strong" value={name} maxLength={80} placeholder="Naam, bv. Push"
                onChange={(e) => setName(e.target.value)} aria-label="Naam van de routine" />
              <span className="row-value small">Zichtbaar</span>
              <Switch checked={isPublic} onChange={setIsPublic} label="Zichtbaar voor vrienden" />
            </label>
          </div>

          <ErrorBanner>{error}</ErrorBanner>

          {items.length > 0 && (
            <div className="group-block">
              <p className="group-header">{items.length} {items.length === 1 ? 'oefening' : 'oefeningen'}{minutes ? ` · ongeveer ${Math.round(minutes / 5) * 5} min` : ''}</p>
              <ul className="group with-thumbs" ref={listRef}>
                {items.map((it, i) => (
                  <li key={it.key} className={'edit-row' + (drag?.key === it.key ? ' dragging' : '')}
                    style={drag?.key === it.key ? { transform: `translateY(${drag.dy}px)` } : undefined}>
                    <ExerciseThumb exercise={it.exercise} onClick={setInfo} />
                    <button type="button" className="edit-main" onClick={() => setEditKey(it.key)}>
                      <span className="row-title">{it.exercise.name}</span>
                      <span className="edit-chips">
                        <span className="tag">{it.target_sets || '3'} × {it.rep_min || '?'}{it.rep_max && it.rep_max !== it.rep_min ? `–${it.rep_max}` : ''}</span>
                        <span className="tag">rust {it.rest_seconds || 90} s</span>
                        {it.target_weight_kg && <span className="tag">{it.target_weight_kg} kg</span>}
                      </span>
                    </button>
                    <span className="grip" aria-label="Versleep om te verplaatsen" role="button" tabIndex={0}
                      onPointerDown={(e) => startDrag(e, it.key, i)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
                      <GripIcon />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="group-footer">Tik op een oefening om sets en reps aan te passen. Sleep aan de streepjes om de volgorde te wijzigen.</p>
            </div>
          )}

          <ul className="group">
            <li>
              <button type="button" className="row action" onClick={() => setPicker(true)}>
                <PlusIcon /> Voeg oefening toe
              </button>
            </li>
          </ul>
        </>
      )}

      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={addExercise} />

      <Sheet open={!!editing} title={editing?.exercise.name ?? ''} onClose={() => setEditKey(null)}
        left={<span />} right={<button type="button" className="text-btn strong" onClick={() => setEditKey(null)}>Klaar</button>}>
        {editing && (
          <>
            <ul className="group">
              {STEPPERS.map(([field, label, step, min, unit]) => (
                <li key={field} className="row stepper-row">
                  <span className="row-main row-title">{label}</span>
                  <Stepper value={editing[field]} step={step} min={min} unit={unit}
                    onChange={(v) => update(editing.key, field, v)} />
                </li>
              ))}
              <li>
                <label className="row">
                  <span className="row-main row-title">Gewicht</span>
                  <input className="row-input" inputMode="decimal" placeholder="Vrij" value={editing.target_weight_kg}
                    onChange={(e) => update(editing.key, 'target_weight_kg', e.target.value)} />
                  <span className="row-value">kg</span>
                </label>
              </li>
            </ul>
            <div className="sheet-actions">
              <button type="button" className="pill" disabled={editIndex === 0} onClick={() => move(editIndex, -1)}>Hoger</button>
              <button type="button" className="pill" disabled={editIndex === items.length - 1} onClick={() => move(editIndex, 1)}>Lager</button>
              <button type="button" className="pill danger" onClick={() => { setItems((l) => l.filter((x) => x.key !== editing.key)); setEditKey(null) }}>Verwijder</button>
            </div>
          </>
        )}
      </Sheet>
      {info && <ExerciseInfoSheet exercise={info} onClose={() => setInfo(null)} />}
    </>
  )
}

const STEPPERS = [
  ['target_sets', 'Sets', 1, 1, ''],
  ['rep_min', 'Reps van', 1, 1, ''],
  ['rep_max', 'Reps tot', 1, 1, ''],
  ['rest_seconds', 'Rust', 15, 0, 's'],
]

function Stepper({ value, step, min, unit, onChange }) {
  const n = parseNumber(value) ?? 0
  const set = (v) => onChange(String(Math.max(min, v)))
  return (
    <span className="stepper">
      <button type="button" onClick={() => set(n - step)} aria-label="Minder" disabled={n <= min}><MinusIcon /></button>
      <span className="stepper-value">{value || '–'}{unit && value ? ` ${unit}` : ''}</span>
      <button type="button" onClick={() => set(n + step)} aria-label="Meer"><PlusIcon /></button>
    </span>
  )
}

const MinusIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
const GripIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 9h14M5 15h14" /></svg>
