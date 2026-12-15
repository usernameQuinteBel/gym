import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { listExercises, listRecentSessions, EQUIPMENT, MUSCLES } from '@gym/shared'
import { resolveMachines } from '@gym/shared/machines'
import ErrorBanner from '../components/Banner'
import NavBar from '../components/NavBar'
import ExerciseThumb from '../components/ExerciseThumb'
import ExerciseInfoSheet from '../components/ExerciseInfoSheet'
import { ChevronRightIcon, PlusIcon, SearchIcon } from '../components/Icons'

// Grote groepen zoals in de gym: armen en benen samen
const GROUPS = [
  { id: 'chest', name: 'Borst', muscles: ['chest'] },
  { id: 'back', name: 'Rug', muscles: ['back'] },
  { id: 'shoulders', name: 'Schouders', muscles: ['shoulders'] },
  { id: 'arms', name: 'Armen', muscles: ['biceps', 'triceps', 'forearms'] },
  { id: 'legs', name: 'Benen', muscles: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors'] },
  { id: 'abs', name: 'Buik', muscles: ['abs'] },
]
const MODES = [['muscles', 'Spieren'], ['machines', 'Toestellen'], ['all', 'Alle']]

function weekStart() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

export default function Exercises() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const mode = params.get('m') ?? 'muscles'
  const groupId = params.get('groep')
  const machineId = params.get('toestel')
  const [exercises, setExercises] = useState(null)
  const [sessions, setSessions] = useState([])
  const [query, setQuery] = useState('')
  const [info, setInfo] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listExercises().then(setExercises).catch((e) => setError(e.message))
    listRecentSessions(user.id, 20).then(setSessions).catch(() => {})
  }, [user.id])

  const go = (next) => setParams(next, { replace: false })
  const byId = useMemo(() => new Map((exercises ?? []).map((e) => [e.id, e])), [exercises])

  const groupStats = useMemo(() => {
    const from = weekStart()
    return GROUPS.map((g) => {
      const list = (exercises ?? []).filter((e) => g.muscles.includes(e.muscle_group) && e.category !== 'other')
      const week = sessions.filter((s) => new Date(s.started_at) >= from && s.exercise_logs.some((l) => g.muscles.includes(byId.get(l.exercise_id)?.muscle_group))).length
      return { ...g, count: list.length, week }
    })
  }, [exercises, sessions, byId])

  const machines = useMemo(() => resolveMachines(exercises ?? []), [exercises])
  const group = GROUPS.find((g) => g.id === groupId)
  const machine = machines.find((m) => m.id === machineId)

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (exercises ?? [])
      .filter((e) => (!group || (group.muscles.includes(e.muscle_group) && e.category !== 'other')) && (!q || e.name.toLowerCase().includes(q)))
      .sort((a, b) => (a.is_common ? 1 : 0) - (b.is_common ? 1 : 0) || (b.staple ? 1 : 0) - (a.staple ? 1 : 0) || a.name.localeCompare(b.name))
  }, [exercises, query, group])

  const row = (ex, title, sub) => (
    <li key={ex.id + (title ?? '')}>
      <Link to={`/exercises/${ex.id}`} className="row">
        <ExerciseThumb exercise={ex} onClick={(e) => setInfo({ ex: e, sub })} />
        <span className="row-main">
          <span className="row-title">{title ?? ex.name}</span>
          <span className="row-sub">{sub ?? `${MUSCLES[ex.muscle_group]}${ex.equipment ? ' · ' + (EQUIPMENT[ex.equipment] ?? ex.equipment) : ''}${ex.is_common ? '' : ' · alleen jij'}`}</span>
        </span>
        <ChevronRightIcon className="row-chevron" />
      </Link>
    </li>
  )

  const sub = group ?? machine
  return (
    <>
      <NavBar back={sub ? -1 : '/workouts'} backLabel={sub ? 'Oefeningen' : 'Workouts'} title={sub ? sub.name : undefined}
        right={<Link to="/exercises/new" className="icon-btn" aria-label="Nieuwe oefening"><PlusIcon size={24} /></Link>} />

      {!sub && (
        <>
          <header className="page-head"><h1 className="large-title">Oefeningen</h1></header>
          <div className="segmented" role="tablist">
            {MODES.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={mode === k} className={mode === k ? 'selected' : ''} onClick={() => go({ m: k })}>{l}</button>)}
          </div>
        </>
      )}

      <ErrorBanner>{error}</ErrorBanner>
      {exercises === null && !error && <div className="spinner" />}

      {exercises && !sub && mode === 'muscles' && (
        <div className="tile-grid">
          {groupStats.map((g) => (
            <button key={g.id} type="button" className="tile" onClick={() => go({ m: 'muscles', groep: g.id })}>
              <span className="tile-title">{g.name}</span>
              <span className="tile-sub">{g.count} oefeningen</span>
              <span className="tile-foot">{g.week ? `${g.week} ${g.week === 1 ? 'sessie' : 'sessies'} deze week` : 'geen deze week'}</span>
              <span className="tile-bar"><span style={{ width: `${Math.min(1, g.week / 2) * 100}%` }} /></span>
            </button>
          ))}
        </div>
      )}

      {exercises && !sub && mode === 'machines' && (
        <ul className="group with-thumbs">
          {machines.map((m) => (
            <li key={m.id}>
              <button type="button" className="row" onClick={() => go({ m: 'machines', toestel: m.id })}>
                <ExerciseThumb exercise={m.moves[0].ex} />
                <span className="row-main">
                  <span className="row-title">{m.name}</span>
                  <span className="row-sub">{m.moves.map((mv) => mv.label).join(' · ')}</span>
                </span>
                <ChevronRightIcon className="row-chevron" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {machine && <ul className="group with-thumbs">{machine.moves.map((mv) => row(mv.ex, mv.label, mv.target))}</ul>}

      {exercises && (group || mode === 'all') && !machine && (
        <>
          <div className="search">
            <SearchIcon />
            <input type="search" placeholder="Zoek" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een oefening" />
          </div>
          {list.length ? <ul className="group with-thumbs">{list.slice(0, 150).map((ex) => row(ex))}</ul> : <p className="row-empty">Niets gevonden.</p>}
        </>
      )}

      {info && <ExerciseInfoSheet exercise={info.ex} target={machine ? info.sub : null} onClose={() => setInfo(null)} />}
    </>
  )
}
