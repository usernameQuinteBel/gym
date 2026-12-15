import { useMemo, useState } from 'react'
import { MUSCLES } from '@gym/shared'
import { MAP_MUSCLES, strengthChange, weeklySets } from '@gym/shared/stats'
import { fmt, useTraining } from '../lib'
import BarChart from '../components/BarChart'
import Segmented from '../components/Segmented'

const PERIODS = [
  { value: 56, label: '8 weken' },
  { value: 84, label: '12 weken' },
  { value: 182, label: '6 maanden' },
]

export default function Growth() {
  const [days, setDays] = useState(84)
  const [muscle, setMuscle] = useState(null)
  const { sessions, error } = useTraining(days)

  const data = useMemo(() => {
    if (!sessions) return null
    const change = strengthChange(sessions)
    const rows = MAP_MUSCLES.filter((m) => change[m]).map((m) => ({ m, ...change[m] })).sort((a, b) => b.pct - a.pct)
    return { rows, maxAbs: Math.max(5, ...rows.map((r) => Math.abs(r.pct))) }
  }, [sessions])

  const weeks = Math.round(days / 7)
  const bars = useMemo(() => (sessions ? weeklySets(sessions, muscle, weeks).map((b) => ({ week: b.week, value: b.sets })) : []), [sessions, muscle, weeks])
  const sel = muscle && data?.rows.find((r) => r.m === muscle)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Groei</h1>
          <p>Verandering in geschatte 1RM: je beste sets uit het eerste derde van de periode tegenover het laatste derde.</p>
        </div>
        <Segmented label="Periode" value={days} onChange={setDays} options={PERIODS} />
      </header>

      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="loading"><div className="spinner" /></div>}

      {data && (
        <div className="grid-2">
          <section className="section">
            <div className="section-head"><h2>Kracht per spiergroep</h2>{muscle && <button className="btn btn-plain" onClick={() => setMuscle(null)}>Toon alles</button>}</div>
            {data.rows.length ? (
              <div>
                {data.rows.map((r) => {
                  const w = (Math.abs(r.pct) / data.maxAbs) * 50
                  const neg = r.pct < 0
                  return (
                    <div key={r.m} className={'growth-row' + (muscle === r.m ? ' selected' : '')} onClick={() => setMuscle(r.m === muscle ? null : r.m)}
                      role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setMuscle(r.m)}>
                      <span>{MUSCLES[r.m]}</span>
                      <span className="growth-track" aria-hidden="true">
                        <i className={neg ? 'neg' : ''} style={neg ? { right: '50%', width: `${w}%` } : { left: '50%', width: `${w}%` }} />
                      </span>
                      <span className={'growth-value' + (neg ? ' neg' : '')}>{r.pct > 0 ? '+' : ''}{fmt(r.pct, 1)}%</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="empty">Te weinig gegevens. Doe dezelfde oefeningen minstens een week uit elkaar, dan verschijnt hier je groei.</p>
            )}

            {sel && (
              <table className="table" style={{ marginTop: 12 }}>
                <thead><tr><th>Oefening</th><th className="right">Begin</th><th className="right">Nu</th><th className="right">Verschil</th></tr></thead>
                <tbody>
                  {sel.exercises.map((e) => (
                    <tr key={e.name}>
                      <td>{e.name}</td>
                      <td className="right">{fmt(e.early, 1)} kg</td>
                      <td className="right">{fmt(e.late, 1)} kg</td>
                      <td className="right">{e.pct > 0 ? '+' : ''}{fmt(e.pct, 1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="section">
            <div className="section-head"><h2>Werksets per week{muscle ? `, ${MUSCLES[muscle].toLowerCase()}` : ''}</h2></div>
            <div className="panel panel-pad"><BarChart data={bars} /></div>
            <p className="muted" style={{ fontSize: 13 }}>Kies links een spiergroep om alleen die te zien. Secundaire spieren tellen voor de helft.</p>
          </section>
        </div>
      )}
    </div>
  )
}
