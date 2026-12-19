import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MUSCLES, estimate1RM } from '@gym/shared'
import { sessionsBetween } from '@gym/shared/stats'
import { dateFormat, t } from '@gym/shared/i18n'
import { fmt } from '../lib'
import Info from './Info'

const MONTHS = 12
const monthFmt = dateFormat({ month: 'long', year: 'numeric' })
const shortFmt = dateFormat({ month: 'short' })
const sign = (n) => (n > 0 ? '+' : '')
const short = (n) => n.replace(/\s*\(.*\)\s*$/, '')
const work = (l) => l.sets.filter((x) => x.set_type !== 'warmup')
const best = (l) => {
  let b = null
  for (const x of work(l)) { const e = estimate1RM(x.weight_kg, x.reps); if (e && (!b || e > b.e)) b = { w: Number(x.weight_kg) || 0, r: x.reps, e } }
  return b
}
const monthStart = (off) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() - off, 1) }

// Per maand: beste set per oefening in die maand tegenover je beste van de maand ervoor
function monthReport(sessions, from) {
  const to = new Date(from.getFullYear(), from.getMonth() + 1, 1)
  const prevFrom = new Date(from.getFullYear(), from.getMonth() - 1, 1)
  const inMonth = sessionsBetween(sessions, from, to)
  const before = sessionsBetween(sessions, prevFrom, from)
  const bestIn = (list) => {
    const m = new Map()
    for (const s of list) for (const l of s.exercise_logs) {
      const b = best(l)
      if (b && (!m.get(l.exercise_id) || b.e > m.get(l.exercise_id).b.e)) m.set(l.exercise_id, { b, name: l.exercises.name, group: l.exercises.muscle_group })
    }
    return m
  }
  const now = bestIn(inMonth)
  const prev = bestIn(before)
  const ex = []
  for (const [id, x] of now) { const p = prev.get(id); if (p) ex.push({ id, name: x.name, group: x.group, prev: p.b, now: x.b, pct: (x.b.e / p.b.e - 1) * 100 }) }
  const byGroup = new Map()
  for (const e of ex) { if (!e.group) continue; const g = byGroup.get(e.group) ?? []; g.push(e); byGroup.set(e.group, g) }
  const groups = [...byGroup].map(([group, items]) => ({ group, pct: items.reduce((a, x) => a + x.pct, 0) / items.length, top: [...items].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))[0] })).sort((a, b) => b.pct - a.pct)
  const sets = inMonth.reduce((n, s) => n + s.exercise_logs.reduce((m, l) => m + work(l).length, 0), 0)
  return {
    from, inMonth, groups, sets,
    up: ex.filter((e) => e.pct > 0.5).sort((a, b) => b.pct - a.pct),
    down: ex.filter((e) => e.pct < -0.5).sort((a, b) => a.pct - b.pct),
    done: to <= new Date(),
  }
}

export default function MonthView({ sessions }) {
  const navigate = useNavigate()
  const [offset, setOffset] = useState(0)
  const strip = useMemo(() => Array.from({ length: MONTHS }, (_, i) => {
    const off = MONTHS - 1 - i
    const from = monthStart(off)
    const list = sessionsBetween(sessions, from, new Date(from.getFullYear(), from.getMonth() + 1, 1))
    return { off, from, sets: list.reduce((n, s) => n + s.exercise_logs.reduce((m, l) => m + work(l).length, 0), 0) }
  }), [sessions])
  const rep = useMemo(() => monthReport(sessions, monthStart(offset)), [sessions, offset])
  const prevRep = useMemo(() => monthReport(sessions, monthStart(offset + 1)), [sessions, offset])
  const maxSets = Math.max(1, ...strip.map((w) => w.sets))
  const maxAbs = Math.max(5, ...rep.groups.map((g) => Math.abs(g.pct)))
  const hasNeg = rep.groups.some((g) => g.pct < 0)
  const diff = rep.sets - prevRep.sets
  const set = (x) => `${fmt(x.w, 1)} × ${x.r}`
  const label = offset === 0 ? t('deze maand') : offset === 1 ? t('vorige maand') : ''

  return (
    <div className="wv">
      <div className="wv-picker">
        <div className="wv-step">
          <button type="button" className="btn btn-plain icon" aria-label={t('Vorige maand')} disabled={offset >= MONTHS - 1} onClick={() => setOffset(offset + 1)}>‹</button>
          <h2 className="wo-month">{monthFmt.format(rep.from)}</h2>
          {label && <span className="faint">{label}</span>}
          <button type="button" className="btn btn-plain icon" aria-label={t('Volgende maand')} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>›</button>
        </div>
        <div className="wv-strip" role="group" aria-label={t('Kies een maand')}>
          {strip.map((w) => (
            <button key={w.off} type="button" className={'wv-bar' + (w.off === offset ? ' on' : '')} onClick={() => setOffset(w.off)}
              title={`${shortFmt.format(w.from)}: ${t('{n} werksets', { n: w.sets })}`} aria-label={`${monthFmt.format(w.from)}, ${t('{n} werksets', { n: w.sets })}`}>
              <i style={{ height: `${Math.max(6, (w.sets / maxSets) * 100)}%` }} />
            </button>
          ))}
        </div>
      </div>

      <div className="kpis wv-kpis">
        <div className="kpi"><span className="kpi-label">{t('Workouts')}</span><span className="kpi-value">{rep.inMonth.length}</span><span className="kpi-delta">{t('{n} vorige maand', { n: prevRep.inMonth.length })}</span></div>
        <div className="kpi"><span className="kpi-label">{t('Werksets')}</span><span className="kpi-value">{rep.sets}</span><span className="kpi-delta">{diff === 0 ? t('zoals vorige maand') : diff > 0 ? t('{n} meer dan vorige maand', { n: diff }) : t('{n} minder dan vorige maand', { n: -diff })}</span></div>
        <div className="kpi"><span className="kpi-label">{t('Sterker')}</span><span className={'kpi-value' + (rep.up.length ? ' up' : '')}>{rep.up.length}</span><span className="kpi-delta">{t('oefeningen boven vorige maand')}</span></div>
        <div className="kpi"><span className="kpi-label">{t('Lichter')}</span><span className={'kpi-value' + (rep.down.length ? ' down' : '')}>{rep.down.length}</span><span className="kpi-delta">{t('oefeningen onder vorige maand')}</span></div>
      </div>

      {!rep.inMonth.length ? <p className="empty">{t('Geen workouts in deze maand.')}</p> : (
        <div className="wv-grid">
          <section className="section wv-strength">
            <div className="section-head"><h2>{t('Kracht per spiergroep')} <Info>{t('Per oefening je beste set van de maand (geschatte max) tegenover je beste in de maand ervoor. Per spiergroep het gemiddelde.')}</Info></h2></div>
            {rep.groups.length ? (
              <div className={'growth-bars' + (hasNeg ? ' split' : '')}>
                {rep.groups.map((g) => {
                  const neg = g.pct < 0
                  const w = (Math.abs(g.pct) / maxAbs) * (hasNeg ? 50 : 100)
                  return (
                    <div key={g.group} className="growth-row static">
                      <span className="growth-name">{MUSCLES[g.group] ?? g.group}<small className="faint">{short(g.top.name)}: {set(g.top.prev)} → {set(g.top.now)}</small></span>
                      <span className="growth-track" aria-hidden="true"><i className={neg ? 'neg' : ''} style={hasNeg ? (neg ? { right: '50%', width: `${w}%` } : { left: '50%', width: `${w}%` }) : { left: 0, width: `${Math.max(1, w)}%` }} /></span>
                      <span className={'growth-value' + (neg ? ' neg' : g.pct === 0 ? ' zero' : '')}>{sign(g.pct)}{fmt(g.pct, 1)}%</span>
                    </div>
                  )
                })}
              </div>
            ) : <p className="empty">{t('Nog niets om mee te vergelijken uit de maand ervoor.')}</p>}
          </section>

          <section className="section card-tight hm-week mv-ex">
            <div className="hm-row"><h2 className="hm-h">{t('Oefeningen')}</h2><span className="faint small">{t('tegenover vorige maand')}</span></div>
            {[['up', 'Sterker', '↑'], ['down', 'Zwakker', '↓']].map(([k, title, ic]) => (
              <div key={k} className={'hm-block k-' + k}>
                <div className="hm-bhead"><span className="sd-stripe" /><strong>{t(title)}</strong><span className="faint">{rep[k].length}</span></div>
                {rep[k].length ? (
                  <ul>
                    {rep[k].slice(0, 10).map((x) => (
                      <li key={x.id}><button type="button" onClick={() => navigate(`/oefeningen/${x.id}`)}>
                        <span className="hm-ic">{ic}</span><span className="hm-name">{short(x.name)}</span>
                        <span className="hm-sets">{set(x.prev)} <span className="faint">→</span> {set(x.now)}</span>
                      </button></li>
                    ))}
                    {rep[k].length > 10 && <li className="faint small hm-more">+{rep[k].length - 10} {t('meer')}</li>}
                  </ul>
                ) : <p className="muted small hm-none">{t('Geen')}</p>}
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  )
}
