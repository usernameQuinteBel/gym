import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { MUSCLE_GROUP_OF, MUSCLES_IN_GROUP } from '@gym/shared/muscles'
import { MAP_MUSCLES, fineLoad, muscleLoad, sessionsBetween, startOfWeek } from '@gym/shared/stats'
import { dateFormat, t } from '@gym/shared/i18n'
import { fmt, levelsFor, useTraining } from '../lib'
import MuscleViewer from '../components/MuscleViewer'
import Info from '../components/Info'

const WEEKS = 12
const weekFmt = dateFormat({ day: 'numeric', month: 'long' })
const shortFmt = dateFormat({ day: 'numeric', month: 'short' })
const GOOD = 10
const OK = 6
// Oefening om voor te stellen als je die spiergroep nog nooit deed
const FALLBACK = { chest: 'Bench Press', shoulders: 'Lateral Raise', back: 'Lat Pulldown', biceps: 'Bicep Curl', triceps: 'Triceps Pushdown', forearms: 'Wrist Curl', abs: 'Cable Crunch', glutes: 'Hip Thrust', quads: 'Leg Press', adductors: 'Adductor Machine', hamstrings: 'Lying Leg Curl', calves: 'Standing Calf Raise', neck: 'Shrug' }
const STATUS = [
  ['good', 'Goed getraind', '10 sets of meer'],
  ['ok', 'Op weg', '6 tot 10 sets'],
  ['low', 'Te weinig', '1 tot 6 sets'],
  ['none', 'Niet getraind', 'geen sets'],
]
const statusOf = (v) => (v >= GOOD ? 'good' : v >= OK ? 'ok' : v > 0 ? 'low' : 'none')
const round = (v) => Math.round(v * 2) / 2

const weekStartFor = (offset) => {
  const d = startOfWeek(new Date())
  d.setDate(d.getDate() - offset * 7)
  return d
}
const weekEnd = (d) => { const e = new Date(d); e.setDate(e.getDate() + 7); return e }
const workSetCount = (list) => list.reduce((n, s) => n + s.exercise_logs.reduce((m, l) => m + l.sets.filter((x) => x.set_type !== 'warmup').length, 0), 0)

function Row({ r, onOpen, onHover, active }) {
  const d = Math.round(r.delta)
  return (
    <button type="button" className={'mg-row' + (active ? ' active' : '')} onClick={onOpen}
      onMouseEnter={() => onHover(r.g)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(r.g)} onBlur={() => onHover(null)}>
      <span className="mg-top">
        <span className="mg-name">{MUSCLES[r.g]}</span>
        <span className="mg-sets">{t('{n} sets', { n: fmt(r.sets, 1) })}</span>
        <span className={'mg-delta' + (d > 0 ? ' up' : d < 0 ? ' down' : '')} title={t('Tegenover vorige week')}>{d > 0 ? `↑${d}` : d < 0 ? `↓${-d}` : '='}</span>
      </span>
      <span className="mg-bar" aria-hidden="true"><i className={'s-' + r.status} style={{ width: `${Math.max(2, Math.min(r.sets, 20) / 20 * 100)}%` }} /></span>
      <span className={'mg-sub' + (r.tip || r.short ? ' tip' : '')}>{r.tip ? t('Probeer: {x}', { x: r.tip }) : r.short ? t('Nog {n} sets tot 10', { n: r.short }) : r.exercises.join(', ')}</span>
    </button>
  )
}

export default function Muscles() {
  const navigate = useNavigate()
  const [offset, setOffset] = useState(0)
  const [filter, setFilter] = useState(null)
  const [hover, setHover] = useState(null)
  const { sessions, error } = useTraining(WEEKS * 7 + 7)

  const strip = useMemo(() => (sessions ? Array.from({ length: WEEKS }, (_, i) => {
    const off = WEEKS - 1 - i
    const from = weekStartFor(off)
    return { off, from, sets: workSetCount(sessionsBetween(sessions, from, weekEnd(from))) }
  }) : []), [sessions])

  const d = useMemo(() => {
    if (!sessions) return null
    const from = weekStartFor(offset)
    const prevFrom = weekStartFor(offset + 1)
    const inWeek = sessionsBetween(sessions, from, weekEnd(from))
    const load = muscleLoad(inWeek)
    const prev = muscleLoad(sessionsBetween(sessions, prevFrom, from))
    // Laatst gedane oefening per spiergroep, als voorstel
    const lastEx = {}
    for (const s of sessions) for (const l of s.exercise_logs) if (l.exercises?.muscle_group) lastEx[l.exercises.muscle_group] = l.exercises.name
    // Nek traint bijna niemand apart: niet meetellen
    const rows = MAP_MUSCLES.filter((g) => g !== 'neck').map((g) => {
      const sets = round(load[g].sets)
      const status = statusOf(sets)
      return {
        g, sets, status, delta: sets - round(prev[g].sets),
        exercises: [...load[g].exercises].slice(0, 2),
        tip: status === 'none' ? (lastEx[g] ?? FALLBACK[g]) : null,
        short: status === 'low' ? Math.ceil(GOOD - sets) : 0,
      }
    }).sort((a, b) => b.sets - a.sets)
    const by = Object.fromEntries(STATUS.map(([k]) => [k, rows.filter((r) => r.status === k)]))
    return { from, rows, by, byGroup: Object.fromEntries(rows.map((r) => [r.g, r])), levels: levelsFor(fineLoad(inWeek), 1), workouts: inWeek.length }
  }, [sessions, offset])

  useEffect(() => { setHover(null) }, [offset])

  const maxSets = Math.max(1, ...strip.map((w) => w.sets))
  const open = (g) => navigate(`/spieren/${MUSCLES_IN_GROUP[g]?.[0] ?? g}`)
  const describe = (fine) => {
    const r = d?.byGroup[MUSCLE_GROUP_OF[fine]]
    if (!r) return null
    const dl = Math.round(r.delta)
    const change = dl > 0 ? t('{n} meer', { n: dl }) : dl < 0 ? t('{n} minder', { n: -dl }) : t('zoals vorige week')
    return `${MUSCLES[r.g]}: ${t('{n} sets', { n: fmt(r.sets, 1) })} · ${change}`
  }
  const label = offset === 0 ? t('deze week') : offset === 1 ? t('vorige week') : ''
  const col = (keys, title, dot) => (
    <section className={'section mg-col' + (filter && !keys.includes(filter) ? ' dim' : '')}>
      {keys.map((k, i) => (
        <div key={k} className={'mg-block' + (i ? ' sub' : '')}>
          <div className="mg-head"><span className={'dot s-' + k} />{t(i ? STATUS.find((s) => s[0] === k)[1] : title)}<span className="faint">{d.by[k].length}</span></div>
          {d.by[k].length
            ? d.by[k].map((r) => <Row key={r.g} r={r} onOpen={() => open(r.g)} onHover={setHover} active={hover === r.g} />)
            : <p className="muted small mg-empty">{t('Geen')}</p>}
        </div>
      ))}
    </section>
  )

  return (
    <div className="page muscles-page">
      <header className="page-head"><h1>{t('Spieren')}</h1></header>
      {error && <p className="error">{error}</p>}
      {!d && !error && <div className="loading"><div className="spinner" /></div>}

      {d && (
        <div className="wv">
          <div className="wv-picker">
            <div className="wv-step">
              <button type="button" className="btn btn-plain icon" aria-label={t('Vorige week')} disabled={offset >= WEEKS - 1} onClick={() => setOffset(offset + 1)}>‹</button>
              <h2>{t('Week van {d}', { d: weekFmt.format(d.from) })}</h2>
              {label && <span className="faint">{label}</span>}
              <button type="button" className="btn btn-plain icon" aria-label={t('Volgende week')} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>›</button>
            </div>
            <div className="wv-strip" role="group" aria-label={t('Kies een week')}>
              {strip.map((w) => (
                <button key={w.off} type="button" className={'wv-bar' + (w.off === offset ? ' on' : '')} onClick={() => setOffset(w.off)}
                  title={`${shortFmt.format(w.from)}: ${t('{n} werksets', { n: w.sets })}`} aria-label={`${shortFmt.format(w.from)}, ${t('{n} werksets', { n: w.sets })}`}>
                  <i style={{ height: `${Math.max(6, (w.sets / maxSets) * 100)}%` }} />
                </button>
              ))}
            </div>
          </div>

          <div className="kpis mg-counts" role="group" aria-label={t('Filter op status')}>
            {STATUS.map(([k, l, s]) => (
              <button key={k} type="button" className={'kpi mg-count' + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => setFilter(filter === k ? null : k)}>
                <span className="kpi-label"><span className={'dot s-' + k} />{t(l)}</span>
                <span className={'kpi-value s-' + k}>{d.by[k].length}<small>{t('spiergroepen')}</small></span>
                <span className="kpi-delta">{t(s)}</span>
              </button>
            ))}
          </div>

          <div className="mg-grid">
            <section className="section mg-body">
              <MuscleViewer levels={d.levels} highlight={hover} onSelect={(m) => navigate(`/spieren/${m}`)} describe={describe} height="100%" />
              <div className="mg-legend">
                <span className="muted small">{t('Sets per week')}</span>
                <span className="mg-scale">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className={'lvl-' + i} />)}</span>
                <span className="faint small">{t('↑ ↓ = tegenover vorige week')}</span>
              </div>
            </section>
            {col(['good'], 'Goed getraind')}
            {col(['ok'], 'Op weg')}
            {col(['low', 'none'], 'Te weinig')}
          </div>
        </div>
      )}
    </div>
  )
}
