import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { formatDuration } from '@gym/shared'
import { recentRecords, summarize } from '@gym/shared/stats'
import { fmt, useTraining } from '../lib'
import ExImg from '../components/ExImg'
import { dateFormat, t } from '@gym/shared/i18n'

const shortDate = dateFormat({ weekday: 'short', day: 'numeric', month: 'short' })
const longDate = dateFormat({ weekday: 'long', day: 'numeric', month: 'long' })
const time = dateFormat({ hour: '2-digit', minute: '2-digit' })
const vol = (v) => (v >= 1000 ? `${fmt(v)} kg` : `${fmt(v)} kg`)

export default function Workouts() {
  const [params, setParams] = useSearchParams()
  const { sessions, error } = useTraining(365)
  const list = useMemo(() => (sessions ? [...sessions].reverse() : null), [sessions])
  const records = useMemo(() => (sessions ? recentRecords(sessions, 999) : []), [sessions])
  const sel = list?.find((s) => s.id === params.get('id')) ?? list?.[0]
  const selSum = sel && summarize([sel])
  const selRecords = sel ? records.filter((r) => r.date.getTime() === sel.start.getTime()) : []

  return (
    <div className="page">
      <header className="page-head"><h1>Workouts</h1></header>
      {error && <p className="error">{error}</p>}
      {!list && !error && <div className="loading"><div className="spinner" /></div>}
      {list && !list.length && <p className="empty">{t('Nog geen workouts. Log er een op je gsm, dan verschijnt ze hier.')}</p>}
      {!!list?.length && (
        <div className="master-detail">
          <section className="section list-panel">
            <ul className="plain-list">
              {list.map((s) => {
                const sum = summarize([s])
                return (
                  <li key={s.id}>
                    <button type="button" className={'list-item' + (s === sel ? ' selected' : '')} onClick={() => setParams({ id: s.id }, { replace: true })}>
                      <span className="li-top"><strong>{s.name}</strong><span className="faint">{shortDate.format(s.start)}</span></span>
                      <span className="muted">{sum.sets} sets · {vol(sum.volume)} · {formatDuration(s.end - s.start)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          {sel && (
            <section className="section detail-panel" key={sel.id}>
              <div>
                <h2 className="detail-title">{sel.name}</h2>
                <p className="muted">{longDate.format(sel.start)} · {time.format(sel.start)}</p>
              </div>
              <div className="stat-tiles">
                <div><span className="kpi-label">{t('Duur')}</span><span className="kpi-value">{formatDuration(sel.end - sel.start)}</span></div>
                <div><span className="kpi-label">Volume</span><span className="kpi-value">{vol(selSum.volume)}</span></div>
                <div><span className="kpi-label">{t('Werksets')}</span><span className="kpi-value">{selSum.sets}</span></div>
                <div><span className="kpi-label">Records</span><span className="kpi-value">{selRecords.length}</span></div>
              </div>
              <div className="ex-sets-grid">
                {sel.exercise_logs.map((l, i) => (
                  <div key={i} className="ex-sets">
                    <div className="ex-sets-head"><ExImg exercise={l.exercises} size={36} radius={8} /><strong>{l.exercises.name}</strong></div>
                    {l.sets.map((x, j) => (
                      <div key={j} className="ex-set">
                        <span className="faint">{x.set_type === 'warmup' ? 'W' : j + 1 - l.sets.filter((y, k) => k < j && y.set_type === 'warmup').length}</span>
                        <span>{fmt(x.weight_kg, 1)} kg</span>
                        <span className="muted">× {x.reps}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
