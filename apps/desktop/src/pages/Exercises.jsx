import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { dateFmt, exerciseSummary, fmt, useTraining } from '../lib'

export default function Exercises() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const { sessions, error } = useTraining(182)
  const list = useMemo(() => (sessions ? exerciseSummary(sessions).sort((a, b) => b.last - a.last) : null), [sessions])
  const shown = list?.filter((e) => e.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Oefeningen</h1>
        </div>
        <input className="input" type="search" placeholder="Zoek" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een oefening" style={{ width: 240 }} />
      </header>

      {error && <p className="error">{error}</p>}
      {!list && !error && <div className="loading"><div className="spinner" /></div>}
      {list && !list.length && <p className="empty">Nog geen oefeningen gelogd.</p>}

      {!!shown?.length && (
        <table className="table">
          <thead><tr><th>Oefening</th><th>Spiergroep</th><th className="right">Sessies</th><th className="right">Beste set</th><th className="right">1RM</th><th className="right">Verandering</th><th className="right">Laatst</th></tr></thead>
          <tbody>
            {shown.map((e) => (
              <tr key={e.id} className="row-link" onClick={() => navigate(`/oefeningen/${e.id}`)}>
                <td style={{ fontWeight: 500 }}>{e.name}</td>
                <td className="muted">{MUSCLES[e.muscle]}</td>
                <td className="right">{e.sessions}</td>
                <td className="right">{e.bestSet ? `${fmt(e.bestSet.weight, 1)} kg × ${e.bestSet.reps}` : '—'}</td>
                <td className="right">{fmt(e.best, 1)} kg</td>
                <td className="right">{e.change == null ? <span className="muted">—</span> : `${e.change > 0 ? '+' : ''}${fmt(e.change, 1)}%`}</td>
                <td className="right muted">{dateFmt.format(e.last)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
