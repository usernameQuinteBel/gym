import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { MUSCLES } from '@gym/shared'
import { startOfWeek } from '@gym/shared/stats'
import { coachContext } from '@gym/shared/coach'
import { getWeekReview, reviewWeek, weekReport } from '@gym/shared/week'
import { dateFormat, t } from '@gym/shared/i18n'
import { fmt } from '../lib'
import Info from './Info'

const dayFmt = dateFormat({ weekday: 'short', day: 'numeric', month: 'short' })
const weekFmt = dateFormat({ day: 'numeric', month: 'long' })
const shortFmt = dateFormat({ day: 'numeric', month: 'short' })
const TREND = { up: '↑', down: '↓', same: '=', new: '•' }
const sign = (n) => (n > 0 ? '+' : '')
const points = (txt) => (txt ?? '').split('\n').map((l) => l.replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean)

const weekStartFor = (offset) => {
  const d = startOfWeek(new Date())
  d.setDate(d.getDate() - offset * 7)
  return d
}

// Groei per week: kiezer met de laatste weken, samenvatting, kracht per spiergroep, coach en workouts
export default function WeekView({ sessions, weeks, readOnly = false }) {
  const { user, profile } = useAuth()
  const [offset, setOffset] = useState(0)
  const [review, setReview] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const asked = useRef(new Set())

  // Alle weken in de periode, oudste eerst, met echte werksets
  const all = useMemo(() => Array.from({ length: weeks }, (_, i) => {
    const off = weeks - 1 - i
    const rep = weekReport(sessions, weekStartFor(off))
    return { off, start: rep.from, sets: rep.totals.sets, workouts: rep.workouts.length }
  }), [sessions, weeks])
  useEffect(() => { if (offset > weeks - 1) setOffset(0) }, [weeks, offset])

  const weekStart = useMemo(() => weekStartFor(offset), [offset])
  const rep = useMemo(() => weekReport(sessions, weekStart), [sessions, weekStart])
  const past = all.filter((w) => w.off > 0 && w.workouts)
  const avgSets = past.length ? past.reduce((a, w) => a + w.sets, 0) / past.length : null
  const maxSets = Math.max(1, ...all.map((w) => w.sets))
  const maxAbs = Math.max(5, ...rep.groups.map((g) => Math.abs(g.pct)))
  const hasNeg = rep.groups.some((g) => g.pct < 0)

  const label = offset === 0 ? t('deze week') : offset === 1 ? t('vorige week') : ''

  const run = async () => {
    setBusy(true); setError('')
    try { setReview(await reviewWeek(user.id, rep, coachContext(sessions, profile))) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  useEffect(() => {
    let alive = true
    setReview(undefined); setError('')
    if (readOnly) return
    getWeekReview(user.id, weekStart).then((r) => {
      if (!alive) return
      setReview(r ?? null)
      const k = weekStart.toISOString()
      if (!r && rep.done && rep.workouts.length && !asked.current.has(k)) { asked.current.add(k); run() }
    }).catch(() => alive && setReview(null))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, weekStart, readOnly])

  const diff = avgSets === null ? null : Math.round(rep.totals.sets - avgSets)
  const noteFor = (w) => review?.workouts?.find((x) => x.name?.toLowerCase() === w.name.toLowerCase())?.note

  return (
    <div className="wv">
      <div className="wv-picker">
        <div className="wv-step">
          <button type="button" className="btn btn-plain icon" aria-label={t('Vorige week')} disabled={offset >= weeks - 1} onClick={() => setOffset(offset + 1)}>‹</button>
          <h2>{t('Week van {d}', { d: weekFmt.format(weekStart) })}</h2>
          {label && <span className="faint">{label}</span>}
          <button type="button" className="btn btn-plain icon" aria-label={t('Volgende week')} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>›</button>
        </div>
        <div className="wv-strip" role="group" aria-label={t('Kies een week')}>
          {all.map((w) => (
            <button key={w.off} type="button" className={'wv-bar' + (w.off === offset ? ' on' : '')} onClick={() => setOffset(w.off)}
              title={`${shortFmt.format(w.start)}: ${t('{n} werksets', { n: w.sets })}`} aria-label={`${shortFmt.format(w.start)}, ${t('{n} werksets', { n: w.sets })}`}>
              <i style={{ height: `${Math.max(6, (w.sets / maxSets) * 100)}%` }} />
            </button>
          ))}
        </div>
      </div>

      <div className="kpis wv-kpis">
        <div className="kpi">
          <span className="kpi-label">{t('Workouts')}</span>
          <span className="kpi-value">{rep.workouts.length}</span>
          <span className="kpi-delta">{rep.done ? t('deze week') : t('{n} van 7 dagen voorbij', { n: rep.days })}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">{t('Werksets')}</span>
          <span className="kpi-value">{rep.totals.sets}</span>
          <span className="kpi-delta">{diff === null ? t('zonder opwarmsets') : diff === 0 ? t('zoals gemiddeld') : diff > 0 ? t('{n} meer dan gemiddeld', { n: diff }) : t('{n} minder dan gemiddeld', { n: -diff })}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">{t('Sterker')}</span>
          <span className={'kpi-value' + (rep.totals.up ? ' up' : '')}>{rep.totals.up}</span>
          <span className="kpi-delta">{t('oefeningen boven vorige keer')}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">{t('Lichter')}</span>
          <span className={'kpi-value' + (rep.totals.down ? ' down' : '')}>{rep.totals.down}</span>
          <span className="kpi-delta">{t('oefeningen onder vorige keer')}</span>
        </div>
      </div>

      {!rep.workouts.length ? (
        <p className="empty">{offset === 0 ? t('Nog geen workouts deze week.') : t('Geen workouts in deze week.')}</p>
      ) : (
        <div className="wv-grid">
          <section className="section wv-strength">
            <div className="section-head"><h2>{t('Kracht per spiergroep')} <Info>{t('Per oefening je beste set deze week (geschatte max) tegenover de vorige keer dat je die oefening deed. Per spiergroep het gemiddelde.')}</Info></h2></div>
            {rep.groups.length ? (
              <div className={'growth-bars' + (hasNeg ? ' split' : '')}>
                {rep.groups.map((g) => {
                  const neg = g.pct < 0
                  const w = (Math.abs(g.pct) / maxAbs) * (hasNeg ? 50 : 100)
                  return (
                    <div key={g.group} className="growth-row static">
                      <span className="growth-name">{MUSCLES[g.group] ?? g.group}<small className="faint">{g.top.name}: {fmt(g.top.prev.w, 1)} × {g.top.prev.r} → {fmt(g.top.best.w, 1)} × {g.top.best.r}</small></span>
                      <span className="growth-track" aria-hidden="true">
                        <i className={neg ? 'neg' : ''} style={hasNeg ? (neg ? { right: '50%', width: `${w}%` } : { left: '50%', width: `${w}%` }) : { left: 0, width: `${Math.max(1, w)}%` }} />
                      </span>
                      <span className={'growth-value' + (neg ? ' neg' : g.pct === 0 ? ' zero' : '')}>{sign(g.pct)}{fmt(g.pct, 1)}%</span>
                    </div>
                  )
                })}
              </div>
            ) : <p className="empty">{t('Deze week deed je alleen nieuwe oefeningen, dus er is nog niets om mee te vergelijken.')}</p>}
          </section>

          <div className="wv-side">
            {!readOnly && (
              <section className="section card-tight coach-week">
                <div className="coach-week-head">
                  <span className="kpi-label">{t('Beoordeling van de coach')}</span>
                  <button type="button" className="btn btn-plain" onClick={run} disabled={busy}>
                    {busy ? t('Beoordelen…') : review ? t('Opnieuw beoordelen') : rep.done ? t('Beoordeel deze week') : t('Beoordeel tot nu toe')}
                  </button>
                </div>
                {error && <p className="error">{error}</p>}
                {(busy && !review) && <div className="skeleton" style={{ height: 96 }} />}
                {review === undefined && !busy && <div className="skeleton" style={{ height: 56 }} />}
                {review && (
                  <div className={'coach-week-body' + (busy ? ' dim' : '')}>
                    <p className="coach-sum">{review.summary}</p>
                    <div className="coach-cols">
                      <div><h3>{t('Goed')}</h3><ul>{points(review.good).map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                      <div><h3>{t('Werkpunten')}</h3><ul>{points(review.improve).map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                    </div>
                  </div>
                )}
                {review === null && !busy && !error && <p className="muted small">{t('De coach kijkt naar je sets per spier en of je sterker werd, en zegt wat je volgende week anders doet.')}</p>}
              </section>
            )}

            <div className="wv-workouts">
              {rep.workouts.map((w) => (
                <article key={w.id} className="section card-tight wk">
                  <header>
                    <strong>{w.name}</strong>
                    <span className="muted small">{dayFmt.format(w.start)}</span>
                  </header>
                  <span className="wk-score">
                    {w.up > 0 && <span className="up">{t('{n} sterker', { n: w.up })}</span>}
                    {w.down > 0 && <span className="down">{t('{n} lichter', { n: w.down })}</span>}
                    {!w.up && !w.down && <span className="muted">{t('Gelijk aan de vorige keer')}</span>}
                  </span>
                  <ul>
                    {w.exercises.map((e) => (
                      <li key={e.id} className={'t-' + e.trend} title={e.prev ? t('Vorige keer: {w} kg × {r}', { w: fmt(e.prev.w, 1), r: e.prev.r }) : t('Eerste keer')}>
                        <span className="tr" aria-hidden="true">{TREND[e.trend]}</span>
                        <span className="nm">{e.name}</span>
                        <span className="bs">{fmt(e.best.w, 1)} × {e.best.r}</span>
                      </li>
                    ))}
                  </ul>
                  {noteFor(w) && <p className="wk-note">{noteFor(w)}</p>}
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
