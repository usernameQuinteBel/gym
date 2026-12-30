import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { formatDuration, estimate1RM } from '@gym/shared'
import { recentRecords, summarize } from '@gym/shared/stats'
import { applyWeekPlan, detectRoutine } from '@gym/shared/routine'
import { useAuth } from '@gym/shared/auth'
import { fmt, useTraining } from '../lib'
import { dateFormat, t } from '@gym/shared/i18n'

const monthFmt = dateFormat({ month: 'long', year: 'numeric' })
const longDate = dateFormat({ weekday: 'short', day: 'numeric', month: 'short' })
const time = dateFormat({ hour: '2-digit', minute: '2-digit' })
const dayNames = () => Array.from({ length: 7 }, (_, i) => dateFormat({ weekday: 'short' }).format(new Date(2024, 0, 1 + i)))
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const work = (l) => l.sets.filter((x) => x.set_type !== 'warmup')
const best = (l) => {
  let b = null
  for (const x of work(l)) { const e = estimate1RM(x.weight_kg, x.reps); if (e && (!b || e > b.e)) b = { w: Number(x.weight_kg) || 0, r: x.reps, e } }
  return b
}
const TR = { up: '↑', down: '↓', same: '=', new: '•' }

export default function Workouts() {
  const [params, setParams] = useSearchParams()
  const { sessions, error } = useTraining(365)
  const list = useMemo(() => (sessions ? [...sessions].reverse() : null), [sessions])
  const records = useMemo(() => (sessions ? recentRecords(sessions, 999) : []), [sessions])
  const sel = list?.find((s) => s.id === params.get('id')) ?? list?.[0]
  const [month, setMonth] = useState(null)
  const { profile } = useAuth()
  // Schema: welke workout er per weekdag gepland staat, voor gemiste dagen in de kalender
  const planDays = useMemo(() => {
    const plan = sessions ? detectRoutine(sessions) : null
    if (!plan) return null
    const byKey = Object.fromEntries(plan.routines.map((r) => [r.key, r]))
    return applyWeekPlan(plan, profile?.week_plan ?? null).map((d) => byKey[d.key] ?? null)
  }, [sessions, profile?.week_plan])
  useEffect(() => { if (sel && !month) setMonth(new Date(sel.start.getFullYear(), sel.start.getMonth(), 1)) }, [sel, month])

  // Kalender: maandag eerst, 6 weken
  const cells = useMemo(() => {
    if (!month) return []
    const first = new Date(month)
    const lead = (first.getDay() + 6) % 7
    const start = new Date(first); start.setDate(1 - lead)
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start); d.setDate(start.getDate() + i)
      const items = (sessions ?? []).filter((s) => sameDay(s.start, d))
      const planned = planDays?.[(d.getDay() + 6) % 7]
      const today0 = new Date(); today0.setHours(0, 0, 0, 0)
      // Gemist: gepland, voorbij, geen workout, en na je eerste workout
      const missed = planned && !items.length && d < today0 && sessions?.length && d >= sessions[0].start ? planned : null
      return { d, inMonth: d.getMonth() === month.getMonth(), items, missed }
    })
  }, [month, sessions, planDays])
  const rows = cells.length && !cells.slice(35).some((c) => c.inMonth) ? cells.slice(0, 35) : cells

  const detail = useMemo(() => {
    if (!sel || !sessions) return null
    const idx = sessions.indexOf(sel)
    const ex = sel.exercise_logs.filter((l) => l.sets.length).map((l) => {
      const b = best(l)
      let prev = null
      for (let i = idx - 1; i >= 0 && !prev; i--) {
        const pl = sessions[i].exercise_logs.find((x) => (x.key ?? x.exercise_id) === (l.key ?? l.exercise_id))
        if (pl) prev = best(pl)
      }
      const trend = !prev || !b ? 'new' : b.e > prev.e * 1.005 ? 'up' : b.e < prev.e * 0.995 ? 'down' : 'same'
      return { l, b, prev, trend }
    })
    return { ex, sum: summarize([sel]), up: ex.filter((e) => e.trend === 'up').length, down: ex.filter((e) => e.trend === 'down').length, records: records.filter((r) => r.date.getTime() === sel.start.getTime()).length }
  }, [sel, sessions, records])

  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const today = new Date()
  const firstMonth = sessions?.[0] ? new Date(sessions[0].start.getFullYear(), sessions[0].start.getMonth(), 1) : null
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1)

  return (
    <div className="page">
      <header className="page-head"><h1>Workouts</h1></header>
      {error && <p className="error">{error}</p>}
      {!list && !error && <div className="loading"><div className="spinner" /></div>}
      {list && !list.length && <p className="empty">{t('Nog geen workouts. Log er een op je gsm, dan verschijnt ze hier.')}</p>}
      {!!list?.length && month && (
        <div className="wo-layout">
          <div className="wo-main">
            <section className="section wo-cal">
            <div className="wv-step wo-step">
              <button type="button" className="btn btn-plain icon" aria-label={t('Vorige maand')} disabled={firstMonth && month <= firstMonth} onClick={() => shift(-1)}>‹</button>
              <h2 className="wo-month">{monthFmt.format(month)}</h2>
              <button type="button" className="btn btn-plain icon" aria-label={t('Volgende maand')} disabled={month >= thisMonth} onClick={() => shift(1)}>›</button>
              {month < thisMonth && <button type="button" className="btn btn-plain" onClick={() => setMonth(thisMonth)}>{t('Vandaag')}</button>}
            </div>
              <div className="wo-days">{dayNames().map((n) => <span key={n}>{n}</span>)}</div>
              <div className="wo-grid">
                {rows.map((c) => (
                  <div key={c.d.toISOString()} className={'wo-cell' + (c.inMonth ? '' : ' out') + (sameDay(c.d, today) ? ' today' : '') + (sel && c.items.includes(sel) ? ' on' : '')}>
                    <span className="wo-num">{c.d.getDate()}</span>
                    {c.items.map((s) => (
                      <button key={s.id} type="button" className={'wo-chip' + (s === sel ? ' on' : '')} onClick={() => setParams({ id: s.id }, { replace: true })}
                        title={`${s.name} · ${formatDuration(s.end - s.start)}`}>
                        <span>{s.name}</span>
                      </button>
                    ))}
                    {c.missed && c.inMonth && <span className="wo-miss" title={t('{w} stond gepland', { w: c.missed.name })}>✕ {c.missed.name}</span>}
                    {c.items.length === 1 && <span className="wo-dur faint">{formatDuration(c.items[0].end - c.items[0].start)}</span>}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {sel && detail && (
            <section className="section wo-detail" key={sel.id}>
              <div className="wo-head">
                <h2 className="detail-title">{sel.name}</h2>
                <p className="muted small">{longDate.format(sel.start)} · {time.format(sel.start)} · {formatDuration(sel.end - sel.start)}</p>
                <p className="wk-score">
                  {detail.up > 0 && <span className="up">{t('{n} sterker', { n: detail.up })}</span>}
                  {detail.down > 0 && <span className="down">{t('{n} lichter', { n: detail.down })}</span>}
                  {!detail.up && !detail.down && <span className="muted">{t('Gelijk aan de vorige keer')}</span>}
                </p>
              </div>
              <div className="wo-stats">
                <div><span className="kpi-label">{t('Werksets')}</span><b>{detail.sum.sets}</b></div>
                <div><span className="kpi-label">Volume</span><b>{fmt(detail.sum.volume)} kg</b></div>
                <div><span className="kpi-label">Records</span><b>{detail.records}</b></div>
              </div>
              <div className="wo-ex">
                {detail.ex.map(({ l, b, prev, trend }, i) => (
                  <div key={i} className="wo-exc">
                    <div className="wo-exh">
                      <span className={'md-tr t-' + trend}>{TR[trend]}</span>
                      <strong>{l.exercises.name}</strong>
                    </div>
                    <ol className="wo-sets">
                      {l.sets.map((x, j) => (
                        <li key={j} className={x.set_type === 'warmup' ? 'warm' : ''}>
                          <span className="faint">{x.set_type === 'warmup' ? 'W' : j + 1 - l.sets.filter((y, k) => k < j && y.set_type === 'warmup').length}</span>
                          <span>{fmt(x.weight_kg, 1)} × {x.reps}</span>
                        </li>
                      ))}
                    </ol>
                    <span className="wo-prev faint">{prev ? t('vorige keer {w} × {r}', { w: fmt(prev.w, 1), r: prev.r }) : t('eerste keer')}</span>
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
