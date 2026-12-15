import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listExercises, createExercise, MUSCLES, EQUIPMENT } from '../lib/api'
import Sheet from './Sheet'
import PickerRow from './Picker'
import ErrorBanner from './Banner'
import ExerciseThumb from './ExerciseThumb'
import { SearchIcon } from './Icons'

const muscleOptions = [{ value: '', label: 'Alle spiergroepen' }, ...Object.entries(MUSCLES).map(([value, label]) => ({ value, label }))]
const equipmentOptions = [{ value: '', label: 'Geen of ander' }, ...Object.entries(EQUIPMENT).filter(([v]) => v !== 'other').map(([value, label]) => ({ value, label }))]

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
    else { setQuery(''); setCreating(false); setError('') }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((e) => (!muscle || e.muscle_group === muscle) && (!q || e.name.toLowerCase().includes(q)))
  }, [exercises, query, muscle])

  const own = filtered.filter((e) => !e.is_common)
  const common = filtered.filter((e) => e.is_common)

  async function handleCreate() {
    if (!form.name.trim()) return setError('Geef de oefening een naam.')
    setBusy(true)
    setError('')
    try {
      const ex = await createExercise(user.id, { ...form, name: form.name.trim() })
      onPick(ex)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (creating) {
    return (
      <Sheet open={open} title="Nieuwe oefening" onClose={onClose}
        left={<button type="button" className="text-btn" onClick={() => setCreating(false)}>Annuleer</button>}
        right={<button type="button" className="text-btn strong" disabled={busy || !form.name.trim()} onClick={handleCreate}>Voeg toe</button>}>
        <div className="group-block">
          <div className="group">
            <label className="row">
              <span className="row-label">Naam</span>
              <input className="row-input" value={form.name} autoFocus maxLength={80} placeholder="Bv. Cable Lateral Raise"
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <PickerRow label="Spiergroep" value={form.muscle_group} options={muscleOptions.slice(1)}
              onChange={(v) => setForm({ ...form, muscle_group: v })} />
            <PickerRow label="Materiaal" value={form.equipment} options={equipmentOptions}
              onChange={(v) => setForm({ ...form, equipment: v })} />
          </div>
          <p className="group-footer">Alleen jij ziet en kiest deze oefening. Een foto en uitleg voeg je later toe op de pagina van de oefening.</p>
        </div>
        <ErrorBanner>{error}</ErrorBanner>
      </Sheet>
    )
  }

  return (
    <Sheet open={open} title="Kies oefening" onClose={onClose}
      left={<button type="button" className="text-btn" onClick={onClose}>Annuleer</button>}
      right={<button type="button" className="text-btn strong" onClick={() => { setCreating(true); setForm((f) => ({ ...f, name: query })) }}>Nieuw</button>}>
      <div className="stack">
        <div className="search">
          <SearchIcon />
          <input type="search" placeholder="Zoek" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een oefening" />
        </div>
        <div className="group">
          <PickerRow label="Spiergroep" value={muscle} options={muscleOptions} onChange={setMuscle} />
        </div>
      </div>

      <ErrorBanner>{error}</ErrorBanner>

      {[['Mijn oefeningen', own], ['Alle oefeningen', common]].map(([title, list]) => !!list.length && (
        <div className="group-block" key={title}>
          <p className="group-header">{title}</p>
          <ul className="group with-thumbs">
            {list.map((ex) => (
              <li key={ex.id}>
                <button type="button" className="row" onClick={() => onPick(ex)}>
                  <ExerciseThumb exercise={ex} />
                  <span className="row-main">
                    <span className="row-title">{ex.name}</span>
                    <span className="row-sub">{MUSCLES[ex.muscle_group]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {!filtered.length && <p className="row-empty">Niets gevonden. Tik op Nieuw om zelf een oefening te maken.</p>}
    </Sheet>
  )
}
