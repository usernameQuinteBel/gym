import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { MUSCLES, listExercises, repRangeFor } from '@gym/shared'
import { fineLoad, fineStrengthChange } from '@gym/shared/stats'
import { SPLIT_TEMPLATES, getActiveSplit, muscleNeeds, reasonFor, saveSplit, suggestExercises } from '@gym/shared/splits'
import { useTraining } from '../lib'

const GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs', 'glutes', 'quads', 'hamstrings', 'adductors', 'calves', 'neck']
const WEEKS = 90 / 7
let key = 0
const newKey = () => `k${++key}`

export default function Schema() {
  const { user, profile } = useAuth()
  const { sessions, error: trainError } = useTraining(90)
  const [exercises, setExercises] = useState(null)
  const [draft, setDraft] = useState(null)      // split die je bewerkt
  const [removed, setRemoved] = useState([])    // dag-id's die weg moeten bij opslaan
  const [choosing, setChoosing] = useState(false)
  const [state, setState] = useState({ loading: true, saving: false, saved: false, error: '' })
  const [repMin, repMax] = repRangeFor(profile)

  useEffect(() => {
    Promise.all([listExercises(), getActiveSplit(user.id)])
      .then(([ex, split]) => {
        setExercises(ex)
        if (split) {
          setDraft({
            id: split.id,
            name: split.name,
            days: split.days.map((d) => ({
              key: newKey(), id: d.id, name: d.name, muscles: d.target_muscles ?? [],
              items: d.workout_exercises.map((we) => ({ key: newKey(), exercise: we.exercises, target_sets: we.target_sets, rep_min: we.rep_min, rep_max: we.rep_max, rest_seconds: we.rest_seconds })),
            })),
          })
        } else setChoosing(true)
        setState((s) => ({ ...s, loading: false }))
      })
      .catch((e) => setState((s) => ({ ...s, loading: false, error: e.message })))
  }, [user.id])

  const needs = useMemo(() => (sessions ? muscleNeeds(fineLoad(sessions), fineStrengthChange(sessions), WEEKS) : null), [sessions])
  const used = useMemo(() => new Set((sessions ?? []).flatMap((s) => s.exercise_logs.map((l) => l.exercise_id))), [sessions])
  const ready = exercises && needs

  const item = (exercise, compound) => ({ key: newKey(), exercise, target_sets: 3, rep_min: repMin, rep_max: repMax, rest_seconds: compound ? 150 : 90 })
  const suggestFor = (day) => {
    const exclude = new Set(day.items.map((it) => it.exercise.id))
    const count = Math.max(0, Math.min(7, Math.max(4, day.muscles.length * 2)) - day.items.length)
    return suggestExercises({ groups: day.muscles, exercises, needs, used, exclude, count })
      .map((s) => ({ ...item(s.exercise, s.compound), muscle: s.muscle }))
  }

  const pickTemplate = (t) => {
    const days = t.days.map((d) => {
      const day = { key: newKey(), name: d.name, muscles: d.muscles, items: [] }
      day.items = suggestFor(day)
      return day
    })
    if (draft?.id) setRemoved([]) // oude split blijft bestaan, wordt inactief
    setDraft({ name: t.name, days })
    setChoosing(false)
    setState((s) => ({ ...s, saved: false }))
  }

  const edit = (fn) => {
    setDraft((d) => fn(structuredClone(d)))
    setState((s) => ({ ...s, saved: false }))
  }
  const editDay = (k, fn) => edit((d) => ({ ...d, days: d.days.map((day) => (day.key === k ? fn(day) : day)) }))

  const save = async () => {
    setState((s) => ({ ...s, saving: true, error: '' }))
    try {
      const id = await saveSplit(user.id, draft, removed)
      const fresh = await getActiveSplit(user.id)
      setDraft((d) => ({ ...d, id, days: d.days.map((day, i) => ({ ...day, id: fresh.days[i]?.id })) }))
      setRemoved([])
      setState((s) => ({ ...s, saving: false, saved: true }))
    } catch (e) {
      setState((s) => ({ ...s, saving: false, error: e.message }))
    }
  }

  const error = state.error || trainError

  return (
    <div className="page" style={{ maxWidth: 1600 }}>
      <header className="page-head page-head-row">
        <h1>Schema</h1>
        {draft && !choosing && (
          <div className="head-actions">
            <button type="button" className="btn btn-plain" onClick={() => setChoosing(true)}>Andere split</button>
            <button type="button" className="btn" onClick={() => edit((d) => ({ ...d, days: [...d.days, { key: newKey(), name: `Dag ${d.days.length + 1}`, muscles: [], items: [] }] }))}>Dag toevoegen</button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={state.saving || state.saved || !draft.days.length}>
              {state.saving ? 'Opslaan…' : state.saved ? 'Opgeslagen' : 'Opslaan'}
            </button>
          </div>
        )}
      </header>

      {error && <p className="error">{error}</p>}
      {(state.loading || !ready) && !error && <div className="loading"><div className="spinner" /></div>}

      {ready && choosing && (
        <section className="section">
          <div className="template-list">
            {SPLIT_TEMPLATES.map((t) => (
              <button key={t.id} type="button" className="template" onClick={() => pickTemplate(t)}>
                <strong>{t.name}</strong>
                <span>{t.days.map((d) => d.name).join(' · ')}</span>
              </button>
            ))}
            <button type="button" className="template" onClick={() => pickTemplate({ name: 'Eigen split', days: [{ name: 'Dag 1', muscles: [] }] })}>
              <strong>Eigen split</strong>
              <span>Begin leeg</span>
            </button>
          </div>
          {draft && <button type="button" className="btn btn-plain" style={{ marginTop: 16 }} onClick={() => setChoosing(false)}>Annuleren</button>}
        </section>
      )}

      {ready && draft && !choosing && (
        <>
          <input className="split-name" value={draft.name} maxLength={40} aria-label="Naam van de split"
            onChange={(e) => edit((d) => ({ ...d, name: e.target.value }))} />
          <div className="split-days">
            {draft.days.map((day, i) => (
              <Day
                key={day.key}
                day={day}
                index={i}
                total={draft.days.length}
                needs={needs}
                exercises={exercises}
                onChange={(fn) => editDay(day.key, fn)}
                onSuggest={() => editDay(day.key, (d) => ({ ...d, items: [...d.items, ...suggestFor(d)] }))}
                onAdd={(ex) => editDay(day.key, (d) => ({ ...d, items: [...d.items, item(ex, false)] }))}
                onMove={(dir) => edit((d) => {
                  const days = [...d.days]
                  const [x] = days.splice(i, 1)
                  days.splice(i + dir, 0, x)
                  return { ...d, days }
                })}
                onRemove={() => {
                  if (day.id) setRemoved((r) => [...r, day.id])
                  edit((d) => ({ ...d, days: d.days.filter((x) => x.key !== day.key) }))
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function Day({ day, index, total, needs, exercises, onChange, onSuggest, onAdd, onMove, onRemove }) {
  const [editMuscles, setEditMuscles] = useState(!day.muscles.length)
  const toggle = (g) => onChange((d) => ({ ...d, muscles: d.muscles.includes(g) ? d.muscles.filter((x) => x !== g) : [...d.muscles, g] }))
  const setItem = (k, fields) => onChange((d) => ({ ...d, items: d.items.map((it) => (it.key === k ? { ...it, ...fields } : it)) }))
  const moveItem = (i, dir) => onChange((d) => {
    const items = [...d.items]
    const [x] = items.splice(i, 1)
    items.splice(i + dir, 0, x)
    return { ...d, items }
  })

  return (
    <section className="day">
      <div className="day-head">
        <input className="day-name" value={day.name} maxLength={80} aria-label="Naam van de dag" onChange={(e) => onChange((d) => ({ ...d, name: e.target.value }))} />
        <div className="day-tools">
          <button type="button" className="btn btn-plain icon" aria-label="Naar links" disabled={index === 0} onClick={() => onMove(-1)}>‹</button>
          <button type="button" className="btn btn-plain icon" aria-label="Naar rechts" disabled={index === total - 1} onClick={() => onMove(1)}>›</button>
          <button type="button" className="btn btn-plain icon" aria-label="Dag verwijderen" onClick={onRemove}>×</button>
        </div>
      </div>

      <button type="button" className="day-muscles" onClick={() => setEditMuscles((v) => !v)} aria-expanded={editMuscles}>
        {day.muscles.length ? day.muscles.map((g) => MUSCLES[g]).join(', ') : 'Kies spiergroepen'}
      </button>
      {editMuscles && (
        <div className="muscle-checks">
          {GROUPS.map((g) => (
            <label key={g}><input type="checkbox" checked={day.muscles.includes(g)} onChange={() => toggle(g)} /> {MUSCLES[g]}</label>
          ))}
        </div>
      )}

      <ol className="day-items">
        {day.items.map((it, i) => (
          <li key={it.key} className="day-item">
            <div className="day-item-main">
              <span className="nm">{it.exercise.name}</span>
              {it.muscle && <span className="why">{reasonFor(it.muscle, needs)}</span>}
            </div>
            <div className="day-item-sets">
              <input type="number" min="1" max="10" value={it.target_sets} aria-label="Sets" onChange={(e) => setItem(it.key, { target_sets: Math.max(1, Number(e.target.value) || 1) })} />
              <span>×</span>
              <input type="number" min="1" max="50" value={it.rep_min ?? ''} aria-label="Minimum reps" onChange={(e) => setItem(it.key, { rep_min: Number(e.target.value) || null })} />
              <span>–</span>
              <input type="number" min="1" max="50" value={it.rep_max ?? ''} aria-label="Maximum reps" onChange={(e) => setItem(it.key, { rep_max: Number(e.target.value) || null })} />
            </div>
            <div className="day-item-tools">
              <button type="button" className="btn btn-plain icon" aria-label="Omhoog" disabled={i === 0} onClick={() => moveItem(i, -1)}>↑</button>
              <button type="button" className="btn btn-plain icon" aria-label="Omlaag" disabled={i === day.items.length - 1} onClick={() => moveItem(i, 1)}>↓</button>
              <button type="button" className="btn btn-plain icon" aria-label="Verwijderen" onClick={() => onChange((d) => ({ ...d, items: d.items.filter((x) => x.key !== it.key) }))}>×</button>
            </div>
          </li>
        ))}
      </ol>

      <div className="day-foot">
        <button type="button" className="btn" onClick={onSuggest} disabled={!day.muscles.length}>Voorstellen</button>
        <ExerciseSearch exercises={exercises} onPick={onAdd} />
      </div>
    </section>
  )
}

function ExerciseSearch({ exercises, onPick }) {
  const [q, setQ] = useState('')
  const ref = useRef(null)
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (t.length < 2) return []
    const words = t.split(/\s+/)
    return exercises.filter((e) => words.every((w) => e.name.toLowerCase().includes(w))).slice(0, 8)
  }, [q, exercises])

  return (
    <div className="ex-search" ref={ref}>
      <input className="input" type="search" placeholder="Oefening toevoegen" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Oefening zoeken" />
      {!!hits.length && (
        <ul className="ex-search-list" role="listbox">
          {hits.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => { onPick(e); setQ('') }}>
                <span>{e.name}</span>
                <span className="muted">{MUSCLES[e.muscle_group]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
