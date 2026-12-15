import { useMemo } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { MAP_MUSCLES, muscleLoad, sessionsBetween, strengthChange, weeklySets } from '@gym/shared/stats'
import { DAY, dateFmt, exerciseSummary, fmt, useTraining } from '../lib'
import MuscleViewer from '../components/MuscleViewer'
import BarChart from '../components/BarChart'
import { ChevronLeftIcon } from '../components/Icons'

export default function MuscleDetail() {
  const { muscle } = useParams()
  const navigate = useNavigate()
  const { sessions, error } = useTraining(84)
  const valid = MAP_MUSCLES.includes(muscle)

  const d = useMemo(() => {
    if (!sessions || !valid) return null
    const last30 = sessionsBetween(sessions, new Date(Date.now() - 30 * DAY), new Date(Date.now() + DAY))
    const load = muscleLoad(last30)[muscle]
    const change = strengthChange(sessions)[muscle]
    const ex = exerciseSummary(sessions)
    return {
      perWeek: load.sets / (30 / 7),
      volume: load.volume,
      change,
      weekly: weeklySets(sessions, muscle, 12).map((b) => ({ week: b.week, value: b.sets })),
      primary: ex.filter((e) => e.muscle === muscle).sort((a, b) => b.sets - a.sets),
      secondary: ex.filter((e) => e.muscle !== muscle && e.secondary.includes(muscle)).sort((a, b) => b.sets - a.sets),
    }
  }, [sessions, muscle, valid])

  if (!valid) return <Navigate to="/spieren" replace />

  return (
    <div className="page" style={{ maxWidth: 1280 }}>
      <Link to="/spieren" className="back"><ChevronLeftIcon /> Spieren</Link>
      <header className="page-head">
        <div>
          <h1>{MUSCLES[muscle]}</h1>
        </div>
      </header>

      {error && <p className="error">{error}</p>}

      <div className="detail">
        <MuscleViewer focus={muscle} height={620} onSelect={(m) => navigate(`/spieren/${m}`)} />

        {!d ? <div className="loading"><div className="spinner" /></div> : (
          <div className="side-stack" style={{ gap: 32 }}>
            <div className="stat-row">
              <div><span>Sets per week</span><b>{fmt(d.perWeek, 1)}</b></div>
              <div><span>Volume, 30 dagen</span><b>{fmt(d.volume)}<small>kg</small></b></div>
              <div><span>Kracht, 12 weken</span><b>{d.change ? `${d.change.pct > 0 ? '+' : ''}${fmt(d.change.pct, 1)}%` : '—'}</b></div>
            </div>

            <section className="section">
              <div className="section-head"><h2>Werksets per week</h2></div>
              <BarChart data={d.weekly} />
            </section>

            <section className="section">
              <div className="section-head"><h2>Oefeningen</h2><span className="muted">hoofdspier</span></div>
              {d.primary.length ? (
                <table className="table">
                  <thead><tr><th>Oefening</th><th className="right">Beste set</th><th className="right">1RM</th><th className="right">Verandering</th><th className="right">Laatst</th></tr></thead>
                  <tbody>
                    {d.primary.map((e) => (
                      <tr key={e.id} className="row-link" onClick={() => navigate(`/oefeningen/${e.id}`)}>
                        <td style={{ fontWeight: 500 }}>{e.name}</td>
                        <td className="right">{e.bestSet ? `${fmt(e.bestSet.weight, 1)} × ${e.bestSet.reps}` : '—'}</td>
                        <td className="right">{fmt(e.best, 1)} kg</td>
                        <td className="right">{e.change == null ? <span className="muted">—</span> : `${e.change > 0 ? '+' : ''}${fmt(e.change, 1)}%`}</td>
                        <td className="right muted">{dateFmt.format(e.last)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="empty">Nog geen oefening gelogd met deze spier als hoofdspier.</p>}
              {!!d.secondary.length && (
                <p className="muted" style={{ fontSize: 13 }}>Werkt ook mee bij: {d.secondary.map((e) => e.name).join(', ')}.</p>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
