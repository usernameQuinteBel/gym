import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { listExercises, createExercise, MUSCLES, EQUIPMENT } from '@gym/shared'
import { muscleWeights } from '@gym/shared/muscles'
import { TARGETS, resolveMachines } from '@gym/shared/machines'
import Sheet from './Sheet'
import PickerRow from './Picker'
import ErrorBanner from './Banner'
import ExerciseThumb from './ExerciseThumb'
import ExerciseInfoSheet from './ExerciseInfoSheet'
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from './Icons'

const muscleOptions = Object.entries(MUSCLES).map(([value, label]) => ({ value, label }))
const equipmentOptions = [{ value: '', label: 'Geen of ander' }, ...Object.entries(EQUIPMENT).filter(([v]) => v !== 'other').map(([value, label]) => ({ value, label }))]
const EQUIP_CHIPS = [['', 'Alles'], ['machine', 'Machine'], ['cable', 'Kabel'], ['dumbbell', 'Dumbbell'], ['barbell', 'Halterstang'], ['bodyweight', 'Eigen gewicht']]
const MODES = [['machines', 'Toestellen'], ['muscle', 'Per spier'], ['search', 'Zoeken']]

// Hoeveel een oefening een doelgebied traint (0 tot 1)
function targetScore(ex, target) {
  const w = muscleWeights(ex)
  return Math.max(0, ...target.muscles.map((m) => w[m] ?? 0))
}

export default function ExercisePicker({ open, onClose, onPick }) {
  const { user } = useAuth()
  const [exercises, setExercises] = useState([])
  const [mode, setMode] = useState('machines')
  const [machineId, setMachineId] = useState(null)
  const [targetId, setTargetId] = useState('upper_back')
  const [equip, setEquip] = useState('')
  const [query, setQuery] = useState('')
  const [info, setInfo] = useState(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', muscle_group: 'chest', equipment: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) listExercises().then(setExercises).catch((e) => setError(e.message))
    else { setQuery(''); setCreating(false); setError(''); setMachineId(null); setInfo(null) }
  }, [open])

  const machines = useMemo(() => resolveMachines(exercises), [exercises])
  const machine = machines.find((m) => m.id === machineId)
  const target = TARGETS.find((t) => t.id === targetId)

  const byMuscle = useMemo(() => {
    if (mode !== 'muscle' || !target) return []
    return exercises
      .filter((e) => e.category !== 'other' && (!equip || e.equipment === equip))
      .map((e) => ({ e, s: targetScore(e, target) }))
      .filter((x) => x.s >= 0.5)
      .sort((a, b) => (b.e.staple ? 1 : 0) - (a.e.staple ? 1 : 0) || b.s - a.s || a.e.name.localeCompare(b.e.name))
      .map((x) => x.e)
  }, [exercises, mode, target, equip])

  const searched = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = exercises.filter((e) => (!equip || e.equipment === equip) && (!q || e.name.toLowerCase().includes(q)))
    return list.sort((a, b) => (b.is_common ? 0 : 1) - (a.is_common ? 0 : 1) || (b.staple ? 1 : 0) - (a.staple ? 1 : 0) || a.name.localeCompare(b.name))
  }, [exercises, query, equip])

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
            <PickerRow label="Spiergroep" value={form.muscle_group} options={muscleOptions} onChange={(v) => setForm({ ...form, muscle_group: v })} />
            <PickerRow label="Materiaal" value={form.equipment} options={equipmentOptions} onChange={(v) => setForm({ ...form, equipment: v })} />
          </div>
          <p className="group-footer">Alleen jij ziet en kiest deze oefening.</p>
        </div>
        <ErrorBanner>{error}</ErrorBanner>
      </Sheet>
    )
  }

  const row = (ex, title, sub, key) => (
    <li key={key ?? ex.id}>
      <div className="row pick-row">
        <ExerciseThumb exercise={ex} onClick={() => setInfo({ ex, target: sub })} />
        <button type="button" className="row-main pick-main" onClick={() => onPick(ex)}>
          <span className="row-title">{title ?? ex.name}</span>
          <span className="row-sub">{sub ?? `${MUSCLES[ex.muscle_group]}${ex.equipment ? ' · ' + (EQUIPMENT[ex.equipment] ?? ex.equipment) : ''}`}</span>
        </button>
      </div>
    </li>
  )

  const chips = (items, value, set) => (
    <div className="chips" role="listbox">
      {items.map(([v, l]) => (
        <button key={v} ref={value === v ? (el) => el?.scrollIntoView({ inline: 'center', block: 'nearest' }) : undefined} type="button" role="option" aria-selected={value === v} className={'chip' + (value === v ? ' on' : '')} onClick={() => set(v)}>{l}</button>
      ))}
    </div>
  )

  return (
    <Sheet open={open} title={machine ? machine.name : 'Kies oefening'} onClose={onClose}
      left={machine
        ? <button type="button" className="text-btn back" onClick={() => setMachineId(null)}><ChevronLeftIcon size={18} />Toestellen</button>
        : <button type="button" className="text-btn" onClick={onClose}>Annuleer</button>}
      right={<button type="button" className="text-btn strong" onClick={() => { setCreating(true); setForm((f) => ({ ...f, name: query })) }}>Nieuw</button>}>

      {!machine && (
        <div className="segmented" role="tablist">
          {MODES.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={mode === k} className={mode === k ? 'selected' : ''} onClick={() => setMode(k)}>{l}</button>)}
        </div>
      )}

      <ErrorBanner>{error}</ErrorBanner>

      {mode === 'machines' && !machine && (
        <ul className="group with-thumbs">
          {machines.map((m) => (
            <li key={m.id}>
              <button type="button" className="row" onClick={() => setMachineId(m.id)}>
                <ExerciseThumb exercise={m.moves[0].ex} />
                <span className="row-main">
                  <span className="row-title">{m.name}</span>
                  <span className="row-sub">{m.moves.map((mv) => mv.label).slice(0, 3).join(' · ')}{m.moves.length > 3 ? ` · +${m.moves.length - 3}` : ''}</span>
                </span>
                <ChevronRightIcon className="chev" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {mode === 'machines' && machine && (
        <div className="group-block">
          <ul className="group with-thumbs">{machine.moves.map((mv) => row(mv.ex, mv.label, mv.target, mv.exercise))}</ul>
          <p className="group-footer">Tik op de foto voor de uitleg.</p>
        </div>
      )}

      {mode === 'muscle' && (
        <>
          {chips(TARGETS.map((t) => [t.id, t.name]), targetId, setTargetId)}
          {chips(EQUIP_CHIPS, equip, setEquip)}
          {byMuscle.length
            ? <ul className="group with-thumbs">{byMuscle.slice(0, 60).map((e) => row(e))}</ul>
            : <p className="row-empty">Niets voor deze combinatie.</p>}
        </>
      )}

      {mode === 'search' && (
        <>
          <div className="search">
            <SearchIcon />
            <input type="search" placeholder="Zoek op naam" value={query} autoFocus onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een oefening" />
          </div>
          {chips(EQUIP_CHIPS, equip, setEquip)}
          {searched.length
            ? <ul className="group with-thumbs">{searched.slice(0, 80).map((e) => row(e))}</ul>
            : <p className="row-empty">Niets gevonden. Tik op Nieuw om zelf een oefening te maken.</p>}
        </>
      )}

      {info && <ExerciseInfoSheet exercise={info.ex} target={mode === 'machines' ? info.target : null} onClose={() => setInfo(null)} onPick={(ex) => { setInfo(null); onPick(ex) }} />}
    </Sheet>
  )
}
