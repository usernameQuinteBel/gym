import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { MAP_MUSCLES, balance, muscleLoad, strengthChange } from '@gym/shared/stats'
import { RANGES, fmt, useTraining } from '../lib'
import Segmented from '../components/Segmented'

export default function Muscles() {
  const navigate = useNavigate()
  const [days, setDays] = useState(30)
  const { sessions, error } = useTraining(days)
  const weeks = days / 7

  const d = useMemo(() => {
    if (!sessions) return null
    const load = muscleLoad(sessions)
    const change = strengthChange(sessions)
    const rows = MAP_MUSCLES.map((m) => ({ m, perWeek: load[m].sets / weeks, volume: load[m].volume, change: change[m]?.pct })).sort((a, b) => b.perWeek - a.perWeek)
    return { rows, max: Math.max(1, ...rows.map((r) => r.perWeek)), balance: balance(load) }
  }, [sessions, weeks])

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Spieren</h1>
        </div>
        <Segmented label="Periode" value={days} onChange={setDays} options={RANGES.map((r) => ({ value: r.days, label: r.label }))} />
      </header>

      {error && <p className="error">{error}</p>}
      {!d && !error && <div className="loading"><div className="spinner" /></div>}

      {d && (
        <div className="grid-main">
          <section className="section">
            <table className="table">
              <thead><tr><th>Spiergroep</th><th>Sets per week</th><th className="right">Volume</th><th className="right">Kracht</th></tr></thead>
              <tbody>
                {d.rows.map((r) => (
                  <tr key={r.m} className="row-link" onClick={() => navigate(`/spieren/${r.m}`)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate(`/spieren/${r.m}`)}>
                    <td style={{ fontWeight: 500 }}>{MUSCLES[r.m]}</td>
                    <td><span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span className="meter"><i style={{ width: `${(r.perWeek / d.max) * 100}%` }} /></span>{fmt(r.perWeek, 1)}</span></td>
                    <td className="right muted">{fmt(r.volume)} kg</td>
                    <td className="right">{r.change == null ? <span className="muted">—</span> : `${r.change > 0 ? '+' : ''}${fmt(r.change, 1)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="section" style={{ gap: 20 }}>
            <div className="section-head"><h2>Verhoudingen</h2></div>
            {d.balance.map((b) => {
              const total = b.av + b.bv
              const pa = total ? Math.round((b.av / total) * 100) : 50
              return (
                <div key={b.label} className="ratio">
                  <span>{b.label}</span>
                  <div className="ratio-bar" aria-hidden="true"><i style={{ flex: total ? b.av : 1 }} /><i style={{ flex: total ? b.bv : 1 }} /></div>
                  <div className="ratio-labels"><span><b>{b.a}</b> {total ? `${pa}%` : '—'}</span><span>{total ? `${100 - pa}%` : '—'} <b>{b.b}</b></span></div>
                </div>
              )
            })}
          </section>
        </div>
      )}
    </div>
  )
}
