import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listExercises, MUSCLES } from '@gym/shared'
import { exerciseSummary, fmt, useTraining } from '../lib'
import ExImg from '../components/ExImg'

const GROUPS = [
  ['chest', 'Borst', ['chest']], ['back', 'Rug', ['back']], ['shoulders', 'Schouders', ['shoulders']],
  ['arms', 'Armen', ['biceps', 'triceps', 'forearms']], ['legs', 'Benen', ['quads', 'hamstrings', 'glutes', 'calves', 'adductors']], ['abs', 'Buik', ['abs']],
]
const GEAR = [['machine', 'Machine'], ['cable', 'Kabel'], ['dumbbell', 'Dumbbell'], ['barbell', 'Halterstang'], ['bodyweight', 'Eigen gewicht']]
const STEP = 48

export default function Exercises() {
  const navigate = useNavigate()
  const [all, setAll] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [groups, setGroups] = useState(new Set())
  const [gear, setGear] = useState(new Set())
  const [done, setDone] = useState(true)
  const [staple, setStaple] = useState(false)
  const [limit, setLimit] = useState(STEP)
  const { sessions } = useTraining(365)

  useEffect(() => { listExercises().then(setAll).catch((e) => setError(e.message)) }, [])
  const stats = useMemo(() => new Map((sessions ? exerciseSummary(sessions) : []).map((e) => [e.id, e])), [sessions])

  const toggle = (set, setter, v) => { const n = new Set(set); n.has(v) ? n.delete(v) : n.add(v); setter(n); setLimit(STEP) }
  const muscles = new Set(GROUPS.filter(([id]) => groups.has(id)).flatMap(([, , m]) => m))

  const shown = useMemo(() => {
    if (!all) return null
    const q = query.trim().toLowerCase()
    return all
      .filter((e) => (!done || stats.has(e.id)) && (!staple || e.staple) && (!muscles.size || muscles.has(e.muscle_group)) && (!gear.size || gear.has(e.equipment)) && (!q || e.name.toLowerCase().includes(q)))
      .filter((e) => done || q || e.category !== 'other')
      .sort((a, b) => (stats.get(b.id)?.last ?? 0) - (stats.get(a.id)?.last ?? 0) || (b.staple ? 1 : 0) - (a.staple ? 1 : 0) || a.name.localeCompare(b.name))
  }, [all, stats, query, done, staple, groups, gear]) // eslint-disable-line react-hooks/exhaustive-deps

  const summary = [shown ? `${shown.length} oefeningen` : null, ...GROUPS.filter(([id]) => groups.has(id)).map(([, l]) => l), gear.size ? GEAR.filter(([v]) => gear.has(v)).map(([, l]) => l).join(' en ') : null].filter(Boolean).join(' · ')

  const check = (on, label, onChange) => (
    <label className="check" key={label}>
      <input type="checkbox" checked={on} onChange={onChange} />
      <span className="check-box" aria-hidden="true" />
      <span>{label}</span>
    </label>
  )

  return (
    <div className="page">
      <header className="page-head page-head-row">
        <h1>Oefeningen</h1>
        <input className="input search-wide" type="search" placeholder="Zoek een oefening of toestel" value={query}
          onChange={(e) => { setQuery(e.target.value); setLimit(STEP) }} aria-label="Zoek een oefening" />
      </header>
      {error && <p className="error">{error}</p>}

      <div className="filter-layout">
        <aside className="section filters">
          <div className="filter-group"><span className="kpi-label">Spiergroep</span>{GROUPS.map(([id, l]) => check(groups.has(id), l, () => toggle(groups, setGroups, id)))}</div>
          <div className="filter-group"><span className="kpi-label">Materiaal</span>{GEAR.map(([v, l]) => check(gear.has(v), l, () => toggle(gear, setGear, v)))}</div>
          <div className="filter-group"><span className="kpi-label">Tonen</span>
            {check(done, 'Alleen gedaan', () => { setDone(!done); setLimit(STEP) })}
            {check(staple, 'Alleen basisoefeningen', () => { setStaple(!staple); setLimit(STEP) })}
          </div>
          <button type="button" className="btn btn-wide" onClick={() => { setGroups(new Set()); setGear(new Set()); setDone(false); setStaple(false); setQuery('') }}>Wis filters</button>
        </aside>

        <div className="cards-col">
          <p className="muted small">{summary}</p>
          {!shown && !error && <div className="loading"><div className="spinner" /></div>}
          {shown && !shown.length && <p className="empty">{done ? 'Nog niets gedaan met deze filters. Zet "Alleen gedaan" uit om alles te zien.' : 'Niets gevonden.'}</p>}
          <div className="ex-cards">
            {shown?.slice(0, limit).map((e) => {
              const st = stats.get(e.id)
              return (
                <button key={e.id} type="button" className="ex-card" onClick={() => navigate(`/oefeningen/${e.id}`)}>
                  <ExImg exercise={e} size="100%" radius={14} className="ex-card-img" />
                  <span className="ex-card-name">{e.name}</span>
                  <span className="muted small">{MUSCLES[e.muscle_group]}</span>
                  <span className="ex-card-foot">
                    <span className="kpi-label">Beste set</span>
                    <span className={st?.bestSet ? '' : 'faint'}>{st?.bestSet ? `${fmt(st.bestSet.weight, 1)} kg × ${st.bestSet.reps}` : 'Nog niet gedaan'}</span>
                  </span>
                </button>
              )
            })}
          </div>
          {shown && shown.length > limit && <button type="button" className="btn more-btn" onClick={() => setLimit((l) => l + STEP)}>Toon meer</button>}
        </div>
      </div>
    </div>
  )
}
