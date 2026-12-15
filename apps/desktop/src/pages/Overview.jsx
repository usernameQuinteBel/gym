import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MUSCLES, formatDuration } from '@gym/shared'
import { muscleLoad, recentRecords, sessionsBetween, summarize, startOfWeek } from '@gym/shared/stats'
import { DAY, dateFmt, fmt, useTraining } from '../lib'
import BodyMap from '../components/BodyMap'

// De week is nog bezig, dus geen percentage: gewoon de vergelijking met vorige week
function Delta({ before, unit = '' }) {
  return <span className="kpi-delta">Vorige week {fmt(before)}{unit}</span>
}

export default function Overview() {
  const { sessions, error } = useTraining(90)

  const data = useMemo(() => {
    if (!sessions) return null
    const weekStart = startOfWeek(new Date())
    const prevStart = new Date(weekStart.getTime() - 7 * DAY)
    const thisWeek = summarize(sessionsBetween(sessions, weekStart, new Date(Date.now() + DAY)))
    const lastWeek = summarize(sessionsBetween(sessions, prevStart, weekStart))
    const last30 = sessionsBetween(sessions, new Date(Date.now() - 30 * DAY), new Date(Date.now() + DAY))
    return { thisWeek, lastWeek, load30: muscleLoad(last30), records: recentRecords(sessions), recent: [...sessions].reverse().slice(0, 6) }
  }, [sessions])

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Overzicht</h1>
          <p>Deze week, vanaf maandag.</p>
        </div>
      </header>

      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="loading"><div className="spinner" /></div>}

      {data && (
        <>
          <div className="kpis">
            <div className="kpi"><span className="kpi-label">Workouts</span><span className="kpi-value">{data.thisWeek.workouts}</span><Delta before={data.lastWeek.workouts} /></div>
            <div className="kpi"><span className="kpi-label">Werksets</span><span className="kpi-value">{data.thisWeek.sets}</span><Delta before={data.lastWeek.sets} /></div>
            <div className="kpi"><span className="kpi-label">Volume</span><span className="kpi-value">{fmt(data.thisWeek.volume)}<small>kg</small></span><Delta before={data.lastWeek.volume} unit=" kg" /></div>
            <div className="kpi"><span className="kpi-label">Trainingstijd</span><span className="kpi-value">{fmt(data.thisWeek.minutes)}<small>min</small></span><Delta before={data.lastWeek.minutes} unit=" min" /></div>
          </div>

          <div className="grid-main">
            <section className="section">
              <div className="section-head"><h2>Recente workouts</h2></div>
              {data.recent.length ? (
                <ul className="rows">
                  {data.recent.map((s) => {
                    const sets = s.exercise_logs.reduce((n, l) => n + l.sets.filter((x) => x.set_type !== 'warmup').length, 0)
                    return (
                      <li key={s.id}>
                        <span className="grow">
                          <span className="title">{s.name}</span>
                          <span className="sub"> · {s.exercise_logs.map((l) => l.exercises.name).slice(0, 3).join(', ')}{s.exercise_logs.length > 3 ? ' …' : ''}</span>
                        </span>
                        <span className="value">{sets} sets</span>
                        <span className="value">{formatDuration(s.end - s.start)}</span>
                        <span className="value" style={{ width: 96, textAlign: 'right' }}>{dateFmt.format(s.start)}</span>
                      </li>
                    )
                  })}
                </ul>
              ) : <p className="empty">Nog geen workouts. Log je eerste workout op je gsm.</p>}

              <div className="section-head" style={{ marginTop: 20 }}><h2>Nieuwe records</h2></div>
              {data.records.length ? (
                <table className="table">
                  <thead><tr><th>Oefening</th><th className="right">Set</th><th className="right">Geschatte 1RM</th><th className="right">Datum</th></tr></thead>
                  <tbody>
                    {data.records.map((r) => (
                      <tr key={r.exerciseId + r.date}>
                        <td>{r.name}</td>
                        <td className="right">{fmt(r.weight, 1)} kg × {r.reps}</td>
                        <td className="right">{fmt(r.score, 1)} kg <span className="muted">(+{fmt(r.gain, 1)})</span></td>
                        <td className="right muted">{dateFmt.format(r.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="empty">Records verschijnen zodra je een oefening zwaarder of vaker doet dan voordien.</p>}
            </section>

            <section className="section">
              <div className="section-head"><h2>Spieren, laatste 30 dagen</h2><Link to="/lichaam">Details</Link></div>
              <div className="panel panel-pad">
                <BodyMap load={data.load30} weeks={30 / 7} compact />
              </div>
              <p className="muted" style={{ fontSize: 13 }}>
                Meest getraind: {Object.entries(data.load30).sort((a, b) => b[1].sets - a[1].sets).filter(([, l]) => l.sets > 0).slice(0, 3).map(([m]) => MUSCLES[m].toLowerCase()).join(', ') || 'nog niets'}.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
