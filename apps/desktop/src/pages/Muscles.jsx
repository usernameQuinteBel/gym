import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { MUSCLE_LIST } from '@gym/shared/muscles'
import { ANTAGONISTS, fineLoad, fineStrengthChange, sideValue } from '@gym/shared/stats'
import { RANGES, fmt, useTraining } from '../lib'
import Segmented from '../components/Segmented'

const GROUP_ORDER = ['chest', 'shoulders', 'back', 'biceps', 'triceps', 'forearms', 'abs', 'glutes', 'quads', 'adductors', 'hamstrings', 'calves', 'neck']

export default function Muscles() {
  const navigate = useNavigate()
  const [days, setDays] = useState(30)
  const { sessions, error } = useTraining(days)
  const weeks = days / 7

  const d = useMemo(() => {
    if (!sessions) return null
    const load = fineLoad(sessions)
    const change = fineStrengthChange(sessions)
    const rows = MUSCLE_LIST.map((m) => ({ ...m, perWeek: load[m.id].sets / weeks, volume: load[m.id].volume, change: change[m.id]?.pct }))
    const max = Math.max(1, ...rows.map((r) => r.perWeek))
    const pairs = ANTAGONISTS.map((p) => ({ ...p, av: sideValue(load, p.a.ids, weeks), bv: sideValue(load, p.b.ids, weeks) }))
    const pairMax = Math.max(1, ...pairs.flatMap((p) => [p.av, p.bv]))
    return { rows, max, pairs, pairMax }
  }, [sessions, weeks])

  const open = (id) => navigate(`/spieren/${id}`)

  return (
    <div className="page">
      <header className="page-head">
        <h1>Spieren</h1>
        <Segmented label="Periode" value={days} onChange={setDays} options={RANGES.map((r) => ({ value: r.days, label: r.label }))} />
      </header>

      {error && <p className="error">{error}</p>}
      {!d && !error && <div className="loading"><div className="spinner" /></div>}

      {d && (
        <div className="grid-main">
          <section className="section">
            <table className="table">
              <thead><tr><th>Spier</th><th>Sets per week</th><th className="right">Volume</th><th className="right">Kracht</th></tr></thead>
              <tbody>
                {GROUP_ORDER.map((g) => (
                  <GroupRows key={g} title={MUSCLES[g]} rows={d.rows.filter((r) => r.group === g)} max={d.max} onOpen={open} />
                ))}
              </tbody>
            </table>
          </section>

          <section className="section">
            <div className="section-head"><h2>Tegenover elkaar</h2><span className="muted">sets per week</span></div>
            <div className="antagonists">
              {d.pairs.map((p) => (
                <div key={p.label} className="antagonist">
                  <div className="side left">
                    <span className="bar" style={{ width: `${(p.av / d.pairMax) * 100}%` }} />
                    <span className="val">{fmt(p.av, 1)}</span>
                    <span className="nm">{p.a.name}</span>
                  </div>
                  <span className="label">{p.label}</span>
                  <div className="side right">
                    <span className="bar" style={{ width: `${(p.bv / d.pairMax) * 100}%` }} />
                    <span className="val">{fmt(p.bv, 1)}</span>
                    <span className="nm">{p.b.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function GroupRows({ title, rows, max, onOpen }) {
  if (!rows.length) return null
  return (
    <>
      <tr className="group-title"><td colSpan={4}>{title}</td></tr>
      {rows.map((r) => (
        <tr key={r.id} className="row-link" onClick={() => onOpen(r.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen(r.id)}>
          <td>{r.name}</td>
          <td><span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span className="meter"><i style={{ width: `${(r.perWeek / max) * 100}%` }} /></span>{fmt(r.perWeek, 1)}</span></td>
          <td className="right muted">{fmt(r.volume)} kg</td>
          <td className="right">{r.change == null ? <span className="muted">—</span> : `${r.change > 0 ? '+' : ''}${fmt(r.change, 1)}%`}</td>
        </tr>
      ))}
    </>
  )
}
