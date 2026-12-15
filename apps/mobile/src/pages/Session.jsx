import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import {
  addExerciseLog, addSet, deleteExerciseLog, deleteSet, discardSession, finishSession,
  formatDuration, formatKg, getPreviousSets, getSession, parseNumber, updateSet,
} from '@gym/shared'
import useNow from '../lib/useNow'
import AppButton from '../components/AppButton'
import ConfirmDialog from '../components/ConfirmDialog'
import ExercisePicker from '../components/ExercisePicker'
import ErrorBanner from '../components/Banner'
import ExerciseThumb from '../components/ExerciseThumb'
import ExerciseInfoSheet from '../components/ExerciseInfoSheet'
import DrinkBar from '../components/DrinkBar'
import SwipeRow from '../components/SwipeRow'
import { restTimerEnabled } from '../lib/restTimer'
import { CheckIcon, PlusIcon, TrashIcon } from '../components/Icons'

const TYPE_ORDER = ['normal', 'warmup', 'failure', 'drop']
const TYPE_LABEL = { warmup: 'W', failure: 'F', drop: 'D' }
const TYPE_NAME = { normal: 'Normale set', warmup: 'Opwarmset', failure: 'Tot falen', drop: 'Dropset' }

// Gewicht als tekst met komma (Belgische notatie)
const kgText = (n) => String(Number(n)).replace('.', ',')

// Set uit de database naar bewerkbare vorm (tekstvelden)
function toDraft(s) {
  return { ...s, w: s.weight_kg != null ? kgText(s.weight_kg) : '', r: s.reps != null ? String(s.reps) : '' }
}

export default function Session() {
  const { id } = useParams()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const now = useNow(1000)

  const [session, setSession] = useState(null)
  const [info, setInfo] = useState(null)
  const [logs, setLogs] = useState([])
  const [prev, setPrev] = useState({})
  const [picker, setPicker] = useState(false)
  const [confirm, setConfirm] = useState(null) // 'finish' | 'discard'
  const [busy, setBusy] = useState(false)
  const [rest, setRest] = useState(null) // { end, total }
  const [error, setError] = useState('')
  const vibrated = useRef(false)

  const fail = useCallback((err) => setError(err.message ?? String(err)), [])

  // Laden
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const s = await getSession(id)
        if (cancelled) return
        if (s.finished_at || s.user_id !== user.id) {
          navigate('/', { replace: true })
          return
        }
        setSession(s)
        const l = s.exercise_logs.map((log) => ({ ...log, sets: log.set_logs.map(toDraft) }))
        setLogs(l)
        setPrev(await getPreviousSets(user.id, l.map((x) => x.exercise_id), s.id))
      } catch (err) {
        if (!cancelled) fail(err)
      }
    }
    load()
    return () => { cancelled = true }
  }, [id, user.id, navigate, fail])

  // Scherm aan houden tijdens de workout
  useEffect(() => {
    let lock = null
    async function request() {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen')
      } catch { /* niet ondersteund of geweigerd */ }
    }
    request()
    const onVis = () => document.visibilityState === 'visible' && request()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      lock?.release?.()
    }
  }, [])

  // Rusttimer afgelopen: trillen en verbergen
  const restLeft = rest ? Math.max(0, rest.end - now) : 0
  useEffect(() => {
    if (rest && restLeft === 0 && !vibrated.current) {
      vibrated.current = true
      navigator.vibrate?.([200, 100, 200])
      const t = setTimeout(() => setRest(null), 1500)
      return () => clearTimeout(t)
    }
  }, [rest, restLeft])

  function startRest(seconds) {
    if (!seconds || !restTimerEnabled()) return
    vibrated.current = false
    setRest({ end: Date.now() + seconds * 1000, total: seconds })
  }

  function patchSet(logId, setId, changes) {
    setLogs((list) => list.map((l) => (l.id !== logId ? l : { ...l, sets: l.sets.map((s) => (s.id === setId ? { ...s, ...changes } : s)) })))
  }

  // Placeholder = vorige keer, zelfde setnummer
  function previousFor(log, index) {
    return prev[log.exercise_id]?.[index] ?? null
  }

  async function saveField(log, set, field) {
    const value = parseNumber(field === 'weight_kg' ? set.w : set.r)
    const clean = field === 'reps' && value != null ? Math.round(value) : value
    if (clean === set[field]) return
    patchSet(log.id, set.id, { [field]: clean })
    try {
      await updateSet(set.id, { [field]: clean })
    } catch (err) { fail(err) }
  }

  async function toggleDone(log, set, index) {
    setError('')
    if (set.completed) {
      patchSet(log.id, set.id, { completed: false })
      try { await updateSet(set.id, { completed: false }) } catch (err) { fail(err) }
      return
    }
    const p = previousFor(log, index)
    const weight = parseNumber(set.w) ?? (p ? Number(p.weight_kg) : null) ?? 0
    const repsRaw = parseNumber(set.r) ?? (p ? p.reps : null)
    if (repsRaw == null) {
      setError(`Vul de reps in voor ${log.exercises.name}.`)
      return
    }
    const reps = Math.round(repsRaw)
    patchSet(log.id, set.id, { completed: true, weight_kg: weight, reps, w: kgText(weight), r: String(reps) })
    try {
      await updateSet(set.id, { completed: true, weight_kg: weight, reps })
      if (set.set_type !== 'warmup') startRest(log.rest_seconds)
    } catch (err) { fail(err) }
  }

  async function cycleType(log, set) {
    const next = TYPE_ORDER[(TYPE_ORDER.indexOf(set.set_type) + 1) % TYPE_ORDER.length]
    patchSet(log.id, set.id, { set_type: next })
    try { await updateSet(set.id, { set_type: next }) } catch (err) { fail(err) }
  }

  async function handleAddSet(log) {
    const last = log.sets[log.sets.length - 1]
    const number = (last?.set_number ?? 0) + 1
    try {
      const s = await addSet(log.id, number)
      // Vorig gewicht van deze sessie overnemen als startwaarde
      const draft = toDraft(s)
      if (last?.w) draft.w = last.w
      setLogs((list) => list.map((l) => (l.id === log.id ? { ...l, sets: [...l.sets, draft] } : l)))
      if (draft.w) await updateSet(s.id, { weight_kg: parseNumber(draft.w) })
    } catch (err) { fail(err) }
  }

  async function handleDeleteSet(log, set) {
    setLogs((list) => list.map((l) => (l.id === log.id ? { ...l, sets: l.sets.filter((s) => s.id !== set.id) } : l)))
    try { await deleteSet(set.id) } catch (err) { fail(err) }
  }

  async function handleAddExercise(ex) {
    setPicker(false)
    try {
      const log = await addExerciseLog(session.id, ex.id, logs.length)
      setLogs((list) => [...list, { ...log, sets: log.set_logs.map(toDraft) }])
      if (!prev[ex.id]) {
        const p = await getPreviousSets(user.id, [ex.id], session.id)
        setPrev((old) => ({ ...old, ...p }))
      }
    } catch (err) { fail(err) }
  }

  async function handleDeleteExercise(log) {
    setLogs((list) => list.filter((l) => l.id !== log.id))
    try { await deleteExerciseLog(log.id) } catch (err) { fail(err) }
  }

  async function handleFinish() {
    setBusy(true)
    try {
      const openSetIds = []
      const emptyLogIds = []
      for (const l of logs) {
        const done = l.sets.filter((s) => s.completed)
        l.sets.filter((s) => !s.completed).forEach((s) => openSetIds.push(s.id))
        if (!done.length) emptyLogIds.push(l.id)
      }
      await finishSession(session.id, { openSetIds, emptyLogIds })
      navigate('/', { replace: true })
    } catch (err) {
      fail(err)
      setBusy(false)
      setConfirm(null)
    }
  }

  async function handleDiscard() {
    setBusy(true)
    try {
      await discardSession(session.id)
      navigate('/workouts', { replace: true })
    } catch (err) {
      fail(err)
      setBusy(false)
      setConfirm(null)
    }
  }

  if (!session) {
    return error ? <ErrorBanner>{error}</ErrorBanner> : <div className="center-screen"><div className="spinner" /></div>
  }

  const doneSets = logs.reduce((n, l) => n + l.sets.filter((s) => s.completed).length, 0)
  const volume = logs.reduce((v, l) => v + l.sets.filter((s) => s.completed).reduce((a, s) => a + (Number(s.weight_kg) || 0) * (s.reps || 0), 0), 0)

  return (
    <>
      <header className="session-bar">
        <div className="stack" style={{ gap: 2 }}>
          <h1>{session.name}</h1>
          <p className="session-stats">
            <span>Duur <b>{formatDuration(now - new Date(session.started_at).getTime())}</b></span>
            <span>Volume <b>{formatKg(Math.round(volume))} kg</b></span>
            <span>Sets <b>{doneSets}</b></span>
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-small" onClick={() => setConfirm('finish')}>Rond af</button>
      </header>

      <ErrorBanner>{error}</ErrorBanner>

      {profile?.supplements_enabled && profile?.drink_enabled && (
        <DrinkBar sessionId={session.id} startedAt={session.started_at} name={profile.drink_name || 'Yanga'} minutes={profile.drink_minutes || 20} now={now} />
      )}

      {logs.map((log) => {
        let normalCount = 0
        return (
          <section key={log.id} className="ex-card">
            <div className="ex-card-head">
              <ExerciseThumb exercise={log.exercises} onClick={setInfo} />
              <span className="row-main" role="link" tabIndex={0}
                onClick={() => navigate(`/exercises/${log.exercise_id}`)}
                onKeyDown={(e) => e.key === 'Enter' && navigate(`/exercises/${log.exercise_id}`)}>
                <span className="row-title">{log.exercises.name}</span>
                <span className="row-sub">Rust {formatDuration(log.rest_seconds * 1000)}</span>
              </span>
              <button type="button" className="icon-btn muted" onClick={() => handleDeleteExercise(log)} aria-label={`${log.exercises.name} verwijderen`}>
                <TrashIcon />
              </button>
            </div>

            <div className="set-grid set-head" aria-hidden="true">
              <span>Set</span><span>Vorige</span><span>kg</span><span>Reps</span><span />
            </div>

            {log.sets.map((set, i) => {
              if (set.set_type === 'normal') normalCount++
              const label = set.set_type === 'normal' ? normalCount : TYPE_LABEL[set.set_type]
              const p = previousFor(log, i)
              return (
                <SwipeRow key={set.id} onDelete={() => handleDeleteSet(log, set)}>
                <div className={'set-grid set-row' + (set.completed ? ' done' : '')}>
                  <button type="button" className={`set-type t-${set.set_type}`} onClick={() => cycleType(log, set)}
                    aria-label={`${TYPE_NAME[set.set_type]}, tik om te wisselen`}>
                    {label}
                  </button>
                  <span className={'prev' + (p ? '' : ' none')}>{p ? `${formatKg(p.weight_kg)} kg × ${p.reps}` : '—'}</span>
                  <input className="cell-input" inputMode="decimal" aria-label="Gewicht in kg"
                    placeholder={p ? formatKg(p.weight_kg) : '0'} value={set.w}
                    onChange={(e) => patchSet(log.id, set.id, { w: e.target.value })}
                    onBlur={() => saveField(log, set, 'weight_kg')} />
                  <input className="cell-input" inputMode="numeric" aria-label="Aantal reps"
                    placeholder={p ? String(p.reps) : '0'} value={set.r}
                    onChange={(e) => patchSet(log.id, set.id, { r: e.target.value })}
                    onBlur={() => saveField(log, set, 'reps')} />
                  <button type="button" className={'check-btn' + (set.completed ? ' on' : '')} onClick={() => toggleDone(log, set, i)}
                    aria-pressed={set.completed} aria-label={set.completed ? 'Set niet meer afgevinkt' : 'Set afvinken'}>
                    <CheckIcon size={18} />
                  </button>
                </div>
                </SwipeRow>
              )
            })}

            <div className="ex-card-foot">
              <button type="button" className="text-btn" onClick={() => handleAddSet(log)}><PlusIcon size={18} /> Set</button>
            </div>
          </section>
        )
      })}

      <ul className="group">
        <li><button type="button" className="row action" onClick={() => setPicker(true)}><PlusIcon /> Voeg oefening toe</button></li>
        <li><button type="button" className="row destructive" onClick={() => setConfirm('discard')}>Annuleer workout</button></li>
      </ul>

      {rest && (
        <div className="rest-bar" role="timer" aria-live="polite">
          <div className="rest-progress" style={{ width: `${(restLeft / (rest.total * 1000)) * 100}%` }} />
          <div className="rest-label">
            <span>{restLeft > 0 ? 'Rust' : 'Klaar'}</span>
            <strong>{restLeft > 0 ? formatDuration(restLeft) : 'Volgende set'}</strong>
          </div>
          <div className="rest-actions">
            <button type="button" onClick={() => setRest((r) => ({ ...r, end: r.end - 15000 }))} aria-label="15 seconden minder">−15</button>
            <button type="button" onClick={() => setRest((r) => ({ ...r, end: r.end + 15000, total: r.total + 15 }))} aria-label="15 seconden meer">+15</button>
            <button type="button" onClick={() => setRest(null)}>Sla over</button>
          </div>
        </div>
      )}

      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={handleAddExercise} />

      <ConfirmDialog open={confirm === 'finish'} title="Workout afronden?" busy={busy}
        text={doneSets ? 'Sets die je niet afvinkte, worden niet bewaard.' : 'Je hebt nog geen sets afgevinkt, dus er wordt niets bewaard.'}
        confirmLabel={doneSets ? 'Rond workout af' : 'Stop zonder bewaren'} danger={!doneSets}
        onConfirm={doneSets ? handleFinish : handleDiscard} onCancel={() => setConfirm(null)} />

      <ConfirmDialog open={confirm === 'discard'} title="Workout annuleren?" danger busy={busy}
        text="Alles van deze sessie wordt verwijderd."
        confirmLabel="Verwijder workout" onConfirm={handleDiscard} onCancel={() => setConfirm(null)} />
      {info && <ExerciseInfoSheet exercise={info} onClose={() => setInfo(null)} />}
    </>
  )
}
