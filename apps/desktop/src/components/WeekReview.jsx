import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { startOfWeek } from '@gym/shared/stats'
import { coachContext } from '@gym/shared/coach'
import { getWeekReview, reviewWeek, weekReport } from '@gym/shared/week'
import { dateFormat, t } from '@gym/shared/i18n'
import { fmt } from '../lib'
import Info from './Info'

const dayFmt = dateFormat({ weekday: 'short', day: 'numeric', month: 'short' })
const weekFmt = dateFormat({ day: 'numeric', month: 'long' })
const TREND = { up: '↑', down: '↓', same: '=', new: '•' }

// Lijstjes van de coach ("- punt") als losse regels
const points = (txt) => (txt ?? '').split('\n').map((l) => l.replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean)

function Chip({ m, cls, link }) {
  const inner = <>{m.name}<b>{fmt(m.sets, 1)}</b></>
  return link ? <Link to={`/spieren/${m.id}`} className={'mchip ' + cls}>{inner}</Link> : <span className={'mchip static ' + cls}>{inner}</span>
}

export default function WeekReview({ sessions, readOnly = false }) {
  const { user, profile } = useAuth()
  const [offset, setOffset] = useState(0)
  const [review, setReview] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const asked = useRef(new Set())

  const weekStart = useMemo(() => {
    const d = startOfWeek(new Date())
    d.setDate(d.getDate() - offset * 7)
    return d
  }, [offset])
  const rep = useMemo(() => weekReport(sessions, weekStart), [sessions, weekStart])
  const label = offset === 0 ? t('Deze week') : offset === 1 ? t('Vorige week') : t('Week van {d}', { d: weekFmt.format(weekStart) })

  const run = async () => {
    setBusy(true); setError('')
    try { setReview(await reviewWeek(user.id, rep, coachContext(sessions, profile))) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  // Bewaarde beoordeling ophalen; een afgelopen week zonder beoordeling wordt één keer vanzelf beoordeeld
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
  }, [user.id, weekStart])

  const good = rep.muscles.filter((m) => m.status === 'good').sort((a, b) => b.sets - a.sets)
  const low = rep.muscles.filter((m) => m.status === 'low' || m.status === 'none').sort((a, b) => a.sets - b.sets)
  const noteFor = (w) => review?.workouts?.find((x) => x.name?.toLowerCase() === w.name.toLowerCase())?.note
  const maxIdx = Math.ceil((Date.now() - (sessions[0]?.start ?? Date.now())) / (7 * 864e5))

  return (
    <section className="week-review">
      <div className="section-head week-head">
        <h2>{readOnly ? t('Week') : t('Je week')} <Info>{t('Goed getraind: minstens 10 werksets in de week. Te weinig: minder dan 6. Per workout zie je per oefening of je beste set zwaarder (↑), gelijk (=) of lichter (↓) was dan de vorige keer.')}</Info></h2>
        <div className="week-step">
          <button type="button" className="btn btn-plain icon" aria-label={t('Vorige week')} disabled={offset >= maxIdx} onClick={() => setOffset(offset + 1)}>‹</button>
          <span>{label}</span>
          <button type="button" className="btn btn-plain icon" aria-label={t('Volgende week')} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>›</button>
        </div>
      </div>

      {!rep.workouts.length ? (
        <p className="empty">{offset === 0 ? t('Nog geen workouts deze week.') : t('Geen workouts in deze week.')}</p>
      ) : (
        <>
          <div className="week-cols">
            <div className="section card-tight">
              <span className="kpi-label">{t('Goed getraind')}</span>
              {good.length ? (
                <div className="mchips">{good.map((m) => <Chip key={m.id} m={m} cls="good" link={!readOnly} />)}</div>
              ) : <p className="muted small">{t('Nog geen spier met 10 werksets.')}</p>}
            </div>
            <div className="section card-tight">
              <span className="kpi-label">{rep.done ? t('Te weinig') : t('Nog te weinig')}</span>
              <div className="mchips">{low.slice(0, 12).map((m) => <Chip key={m.id} m={m} cls={m.status} link={!readOnly} />)}</div>
            </div>
          </div>

          {!readOnly && <div className="section card-tight coach-week">
            <div className="coach-week-head">
              <span className="kpi-label">{t('Beoordeling van de coach')}</span>
              <button type="button" className="btn btn-plain" onClick={run} disabled={busy}>
                {busy ? t('Beoordelen…') : review ? t('Opnieuw beoordelen') : rep.done ? t('Beoordeel deze week') : t('Beoordeel tot nu toe')}
              </button>
            </div>
            {error && <p className="error">{error}</p>}
            {busy && !review && <div className="skeleton" style={{ height: 110 }} />}
            {review === undefined && !busy && <div className="skeleton" style={{ height: 60 }} />}
            {review && (
              <div className={'coach-week-body' + (busy ? ' dim' : '')}>
                <p className="coach-sum">{review.summary}</p>
                <div className="coach-cols">
                  <div><h3>{t('Goed')}</h3><ul>{points(review.good).map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                  <div><h3>{t('Werkpunten')}</h3><ul>{points(review.improve).map((p, i) => <li key={i}>{p}</li>)}</ul></div>
                </div>
                {!review.complete && rep.done && <p className="muted small">{t('Beoordeeld voor de week voorbij was.')}</p>}
              </div>
            )}
            {review === null && !busy && !error && <p className="muted small">{t('De coach kijkt naar je sets per spier en of je sterker werd, en zegt wat je volgende week anders doet.')}</p>}
          </div>}

          <div className="week-workouts">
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
        </>
      )}
    </section>
  )
}
