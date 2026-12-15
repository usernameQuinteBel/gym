import { useMemo } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { MUSCLE_GROUP_OF, MUSCLE_NAMES, muscleWeights } from '@gym/shared/muscles'
import { fineLoad, fineStrengthChange, sessionsBetween, weeklyFineSets } from '@gym/shared/stats'
import { DAY, dateFmt, exerciseSummary, fmt, useTraining } from '../lib'
import MuscleViewer from '../components/MuscleViewer'
import BarChart from '../components/BarChart'
import { ChevronLeftIcon } from '../components/Icons'

export default function MuscleDetail() {
  const { muscle } = useParams()
  const navigate = useNavigate()
  const { sessions, error } = useTraining(84)
  const valid = Boolean(MUSCLE_NAMES[muscle])

  const d = useMemo(() => {
    if (!sessions || !valid) return null
    const last30 = sessionsBetween(sessions, new Date(Date.now() - 30 * DAY), new Date(Date.now() + DAY))
    const load = fineLoad(last30)[muscle]
    // Oefeningen met hun gewicht voor deze spier
    const weights = new Map()
    for (const s of sessions) for (const l of s.exercise_logs) {
      const w = muscleWeights(l.exercises)[muscle]
      if (w) weights.set(l.exercise_id, w)
    }
    const ex = exerciseSummary(sessions).filter((e) => weights.has(e.id)).map((e) => ({ ...e, w: weights.get(e.id) }))
    return {
      perWeek: load.sets / (30 / 7),
      volume: load.volume,
      change: fineStrengthChange(sessions)[muscle],
      weekly: weeklyFineSets(sessions, muscle, 12).map((b) => ({ week: b.week, value: b.sets })),
      main: ex.filter((e) => e.w >= 0.5).sort((a, b) => b.sets - a.sets),
      helps: ex.filter((e) => e.w < 0.5).sort((a, b) => b.sets - a.sets),
    }
  }, [sessions, muscle, valid])

  if (!valid) return <Navigate to="/" replace />

  return (
    <div className="page" style={{ maxWidth: 1280 }}>
      <Link to="/" className="back"><ChevronLeftIcon /> Home</Link>
      <header className="page-head">
        <div>
          <h1>{MUSCLE_NAMES[muscle]}</h1>
          <p>{MUSCLES[MUSCLE_GROUP_OF[muscle]]}</p>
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
              <div className="section-head"><h2>Sets per week</h2></div>
              <BarChart data={d.weekly} />
            </section>

            <section className="section">
              <div className="section-head"><h2>Oefeningen</h2></div>
              {d.main.length ? (
                <table className="table">
                  <thead><tr><th>Oefening</th><th className="right">Beste set</th><th className="right">1RM</th><th className="right">Verandering</th><th className="right">Laatst</th></tr></thead>
                  <tbody>
                    {d.main.map((e) => (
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
              ) : <p className="empty">Nog niets gelogd.</p>}
              {!!d.helps.length && <p className="muted" style={{ fontSize: 13 }}>Werkt ook mee bij {d.helps.map((e) => e.name).join(', ')}.</p>}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
