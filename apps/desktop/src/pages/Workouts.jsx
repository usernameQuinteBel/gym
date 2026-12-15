import { useMemo } from 'react'
import { formatDuration } from '@gym/shared'
import { summarize } from '@gym/shared/stats'
import { fmt, useTraining } from '../lib'

const longDate = new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })

export default function Workouts() {
  const { sessions, error } = useTraining(182)
  const list = useMemo(() => (sessions ? [...sessions].reverse() : null), [sessions])

  return (
    <div className="page">
      <header className="page-head"><h1>Workouts</h1></header>
      {error && <p className="error">{error}</p>}
      {!list && !error && <div className="loading"><div className="spinner" /></div>}
      {list && !list.length && <p className="empty">Nog geen workouts.</p>}
      {!!list?.length && (
        <table className="table">
          <thead><tr><th>Datum</th><th>Workout</th><th>Oefeningen</th><th className="right">Sets</th><th className="right">Volume</th><th className="right">Duur</th></tr></thead>
          <tbody>
            {list.map((s) => {
              const sum = summarize([s])
              return (
                <tr key={s.id}>
                  <td className="muted">{longDate.format(s.start)}</td>
                  <td style={{ fontWeight: 500 }}>{s.name}</td>
                  <td className="muted">{s.exercise_logs.map((l) => l.exercises.name).join(', ')}</td>
                  <td className="right">{sum.sets}</td>
                  <td className="right">{fmt(sum.volume)} kg</td>
                  <td className="right">{formatDuration(s.end - s.start)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
