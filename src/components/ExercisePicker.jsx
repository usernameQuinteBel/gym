import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listExercises, createExercise, MUSCLES, EQUIPMENT } from '../lib/api'
import Sheet from './Sheet'
import AppButton from './AppButton'
import AppInput from './AppInput'
import { SearchIcon } from './Icons'

export default function ExercisePicker({ open, onClose, onPick }) {
  const { user } = useAuth()
  const [exercises, setExercises] = useState([])
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', muscle_group: 'chest', equipment: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) listExercises().then(setExercises).catch((e) => setError(e.message))
    else {
      setQuery('')
      setCreating(false)
      setError('')
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((e) => (!muscle || e.muscle_group === muscle) && (!q || e.name.toLowerCase().includes(q)))
  }, [exercises, query, muscle])

  async function handleCreate(e) {
    e.preventDefault()
    if (!form.name.trim()) return
    setBusy(true)
    setError('')
    try {
      const ex = await createExercise(user.id, { ...form, name: form.name.trim() })
      setExercises((list) => [...list, ex].sort((a, b) => a.name.localeCompare(b.name)))
      onPick(ex)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} title={creating ? 'Eigen oefening' : 'Oefening kiezen'} onClose={onClose}>
      {creating ? (
        <form className="stack" onSubmit={handleCreate}>
          <AppInput label="Naam" id="ex-name" value={form.name} autoFocus
            onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} />
          <label className="field">
            <span className="field-label">Spiergroep</span>
            <select className="input" value={form.muscle_group} onChange={(e) => setForm({ ...form, muscle_group: e.target.value })}>
              {Object.entries(MUSCLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Materiaal</span>
            <select className="input" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })}>
              <option value="">Geen of ander</option>
              {Object.entries(EQUIPMENT).filter(([v]) => v !== 'other').map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          {error && <p className="error">{error}</p>}
          <AppButton type="submit" variant="primary" loading={busy}>Toevoegen</AppButton>
          <AppButton type="button" variant="secondary" onClick={() => setCreating(false)}>Terug naar de lijst</AppButton>
        </form>
      ) : (
        <>
          <div className="search">
            <SearchIcon />
            <input className="input" type="search" placeholder="Zoeken" value={query}
              onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select className="input" value={muscle} onChange={(e) => setMuscle(e.target.value)} aria-label="Spiergroep">
            <option value="">Alle spiergroepen</option>
            {Object.entries(MUSCLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>

          {error && <p className="error">{error}</p>}

          <ul className="list">
            {filtered.map((ex) => (
              <li key={ex.id}>
                <button type="button" className="list-row" onClick={() => onPick(ex)}>
                  <span>
                    {ex.name}
                    <small className="muted">{MUSCLES[ex.muscle_group]}{ex.is_common ? '' : ' · eigen'}</small>
                  </span>
                </button>
              </li>
            ))}
            {!filtered.length && <li className="muted list-empty">Geen oefeningen gevonden.</li>}
          </ul>

          <AppButton variant="secondary" onClick={() => { setCreating(true); setForm((f) => ({ ...f, name: query })) }}>
            Eigen oefening maken
          </AppButton>
        </>
      )}
    </Sheet>
  )
}
