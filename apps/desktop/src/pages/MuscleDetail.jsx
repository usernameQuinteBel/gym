import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { MUSCLE_GROUP_OF, MUSCLE_NAMES, MUSCLES_IN_GROUP, muscleWeights } from '@gym/shared/muscles'
import { estimate1RM } from '@gym/shared'
import { fineLoad, fineStrengthChange, sessionsBetween, startOfWeek } from '@gym/shared/stats'
import { dateFormat, t } from '@gym/shared/i18n'
import { exerciseSummary, fmt, useTraining } from '../lib'
import MuscleViewer from '../components/MuscleViewer'
import BackLink from '../components/BackLink'

const WEEKS = 12
const GOOD = 10
const OK = 6
const weekFmt = dateFormat({ day: 'numeric', month: 'long' })
const shortFmt = dateFormat({ day: 'numeric', month: 'short' })
const dayFmt = dateFormat({ weekday: 'short', day: 'numeric', month: 'short' })
const STATUS = { good: 'Goed getraind', ok: 'Op weg', low: 'Te weinig', none: 'Niet getraind' }
const statusOf = (v) => (v >= GOOD ? 'good' : v >= OK ? 'ok' : v > 0 ? 'low' : 'none')
const round = (v) => Math.round(v * 2) / 2
const weekStartFor = (offset) => { const d = startOfWeek(new Date()); d.setDate(d.getDate() - offset * 7); return d }
const weekEnd = (d) => { const e = new Date(d); e.setDate(e.getDate() + 7); return e }
const work = (log) => log.sets.filter((x) => x.set_type !== 'warmup')
const best = (log) => {
  let b = null
  for (const x of work(log)) { const e = estimate1RM(x.weight_kg, x.reps); if (e && (!b || e > b.e)) b = { w: Number(x.weight_kg) || 0, r: x.reps, e } }
  return b
}

export default function MuscleDetail() {
  const { muscle } = useParams()
  const navigate = useNavigate()
  const [offset, setOffset] = useState(0)
  const { sessions, error } = useTraining(WEEKS * 7 + 14)
  const valid = Boolean(MUSCLE_NAMES[muscle])
  useEffect(() => { setOffset(0) }, [muscle])

  const base = useMemo(() => {
    if (!sessions || !valid) return null
    const weeks = Array.from({ length: WEEKS + 1 }, (_, i) => {
      const off = WEEKS - i
      const from = weekStartFor(off)
      return { off, from, sets: round(fineLoad(sessionsBetween(sessions, from, weekEnd(from)))[muscle].sets) }
    })
    const ex = exerciseSummary(sessions).map((e) => ({ ...e, w: muscleWeights(e.exercise)[muscle] ?? 0 })).filter((e) => e.w >= 0.5)
    const change = fineStrengthChange(sessions)[muscle]
    const top = [...ex].filter((e) => e.change != null).sort((a, b) => b.change - a.change)[0]
    // Laatste set waarmee je op een oefening voor deze spier je beste max verbeterde
    let record = null
    const bestSoFar = new Map()
    for (const s of sessions) for (const log of s.exercise_logs) {
      if ((muscleWeights(log.exercises)[muscle] ?? 0) < 0.5) continue
      const b = best(log)
      if (!b) continue
      const prev = bestSoFar.get(log.exercise_id)
      if (prev !== undefined && b.e > prev) record = { ...b, name: log.exercises.name, date: s.start }
      if (prev === undefined || b.e > prev) bestSoFar.set(log.exercise_id, b.e)
    }
    return { weeks, ex, change, top, record }
  }, [sessions, muscle, valid])

  const wk = useMemo(() => {
    if (!sessions || !base) return null
    const from = weekStartFor(offset)
    const inWeek = sessionsBetween(sessions, from, weekEnd(from))
    const sets = base.weeks.find((w) => w.off === offset)?.sets ?? 0
    const prevSets = base.weeks.find((w) => w.off === offset + 1)?.sets ?? 0
    // Oefeningen deze week die deze spier trainen
    const rows = []
    for (const s of inWeek) for (const log of s.exercise_logs) {
      const w = muscleWeights(log.exercises)[muscle] ?? 0
      if (w < 0.25 || !work(log).length) continue
      const b = best(log)
      let prev = null
      for (let i = sessions.indexOf(s) - 1; i >= 0 && !prev; i--) {
        const pl = sessions[i].exercise_logs.find((l) => (l.key ?? l.exercise_id) === (log.key ?? log.exercise_id))
        if (pl) prev = best(pl)
      }
      const trend = !prev || !b ? 'new' : b.e > prev.e * 1.005 ? 'up' : b.e < prev.e * 0.995 ? 'down' : 'same'
      rows.push({ key: s.id + log.exercise_id, id: log.exercise_id, name: log.exercises.name, date: s.start, sets: work(log).length, w, b, trend })
    }
    const doneIds = new Set(rows.map((r) => r.id))
    const tips = base.ex.filter((e) => !doneIds.has(e.id)).sort((a, b) => b.sets - a.sets).slice(0, 2)
    const load = fineLoad(inWeek)
    const siblings = (MUSCLES_IN_GROUP[MUSCLE_GROUP_OF[muscle]] ?? []).filter((m) => m !== muscle).map((m) => ({ m, sets: round(load[m].sets) }))
    return { from, sets, prevSets, rows, tips, siblings }
  }, [sessions, base, offset, muscle])

  if (!valid) return <Navigate to="/" replace />
  const status = wk ? statusOf(wk.sets) : null
  const strip = base?.weeks.filter((w) => w.off < WEEKS) ?? []
  const maxSets = Math.max(1, ...strip.map((w) => w.sets))
  const diff = wk ? round(wk.sets - wk.prevSets) : 0
  const label = offset === 0 ? t('deze week') : offset === 1 ? t('vorige week') : ''
  const TR = { up: '↑', down: '↓', same: '=', new: '•' }
  const short = (n) => n.replace(/\s*\(.*\)\s*$/, '')

  return (
    <div className="page">
      <BackLink fallback="/spieren" />
      <header className="page-head">
        <div>
          <h1 className="md-title">{MUSCLE_NAMES[muscle]}{status && <span className="md-status"><span className={'dot s-' + status} />{t(STATUS[status])}</span>}</h1>
          <p>{MUSCLES[MUSCLE_GROUP_OF[muscle]]}</p>
        </div>
      </header>

      {error && <p className="error">{error}</p>}
      {!wk && !error && <div className="loading"><div className="spinner" /></div>}

      {wk && (
        <div className="wv">
          <div className="wv-picker">
            <div className="wv-step">
              <button type="button" className="btn btn-plain icon" aria-label={t('Vorige week')} disabled={offset >= WEEKS - 1} onClick={() => setOffset(offset + 1)}>‹</button>
              <h2>{t('Week van {d}', { d: weekFmt.format(wk.from) })}</h2>
              {label && <span className="faint">{label}</span>}
              <button type="button" className="btn btn-plain icon" aria-label={t('Volgende week')} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>›</button>
            </div>
            <div className="wv-strip" role="group" aria-label={t('Kies een week')}>
              {strip.map((w) => (
                <button key={w.off} type="button" className={'wv-bar' + (w.off === offset ? ' on' : '')} onClick={() => setOffset(w.off)}
                  title={`${shortFmt.format(w.from)}: ${t('{n} sets', { n: fmt(w.sets, 1) })}`} aria-label={`${shortFmt.format(w.from)}, ${t('{n} sets', { n: fmt(w.sets, 1) })}`}>
                  <i style={{ height: `${Math.max(6, (w.sets / maxSets) * 100)}%` }} />
                </button>
              ))}
            </div>
          </div>

          <div className="kpis">
            <div className="kpi">
              <span className="kpi-label md-kl"><span className={'dot s-' + status} />{offset === 0 ? t('Deze week') : t('Die week')}</span>
              <span className="kpi-value">{t('{n} sets', { n: fmt(wk.sets, 1) })}</span>
              <span className="kpi-delta">{wk.sets >= GOOD ? t('doel gehaald') : t('{n} sets tot 10', { n: fmt(GOOD - wk.sets, 1) })}</span>
            </div>
            <div className="kpi">
              <span className="kpi-label">{t('Tegenover vorige week')}</span>
              <span className={'kpi-value' + (diff > 0 ? ' up' : diff < 0 ? ' down' : '')}>{diff > 0 ? `↑ ${fmt(diff, 1)}` : diff < 0 ? `↓ ${fmt(-diff, 1)}` : '='}</span>
              <span className="kpi-delta">{t('{n} sets vorige week', { n: fmt(wk.prevSets, 1) })}</span>
            </div>
            <div className="kpi">
              <span className="kpi-label">{t('Kracht, 12 weken')}</span>
              <span className={'kpi-value' + (base.change?.pct > 0 ? ' up' : base.change?.pct < 0 ? ' down' : '')}>{base.change ? `${base.change.pct > 0 ? '+' : ''}${fmt(base.change.pct, 1)}%` : '–'}</span>
              <span className="kpi-delta">{base.top ? `${short(base.top.name)}: ${fmt(base.top.first1RM, 0)} → ${fmt(base.top.last1RM, 0)} kg` : t('Te weinig gegevens')}</span>
            </div>
            <div className="kpi">
              <span className="kpi-label">{t('Laatste record')}</span>
              <span className="kpi-value">{base.record ? `${fmt(base.record.w, 1)} × ${base.record.r}` : '–'}</span>
              <span className="kpi-delta">{base.record ? `${short(base.record.name)}, ${shortFmt.format(base.record.date)}` : t('Nog geen record')}</span>
            </div>
          </div>

          <div className="md-grid">
            <section className="section mg-body md-model">
              <MuscleViewer focus={muscle} height="100%" onSelect={(m) => navigate(`/spieren/${m}`)} />
            </section>

            <section className="section mg-col md-week">
              <div className="mg-head"><span className={'dot s-' + status} />{offset === 0 ? t('Deze week') : t('Die week')}<span className="faint">{t('{n} oefeningen', { n: new Set(wk.rows.map((r) => r.id)).size })}</span></div>
              {wk.rows.length ? wk.rows.map((r) => (
                <button key={r.key} type="button" className="mg-row md-ex" onClick={() => navigate(`/oefeningen/${r.id}`)}>
                  <span className="mg-top">
                    <span className={'md-tr t-' + r.trend}>{TR[r.trend]}</span>
                    <span className="mg-name">{r.name}</span>
                    <span className="faint small">{dayFmt.format(r.date)}</span>
                  </span>
                  <span className="mg-sub">{t('{n} sets', { n: r.sets })}{r.b ? ` · ${t('beste')} ${fmt(r.b.w, 1)} × ${r.b.r}` : ''}{r.w < 1 ? ` · ${t('telt half')}` : ''}</span>
                </button>
              )) : <p className="muted small mg-empty">{t('Geen oefeningen voor deze spier in deze week.')}</p>}

              <div className="mg-block sub">
                <div className="mg-head md-sub">{t('Vorige weken')}</div>
                {[1, 2, 3].map((k) => base.weeks.find((w) => w.off === offset + k)).filter(Boolean).map((w) => (
                  <div key={w.off} className="mg-row static">
                    <span className="mg-top"><span className="mg-name">{t('Week van {d}', { d: shortFmt.format(w.from) })}</span><span className="mg-sets">{t('{n} sets', { n: fmt(w.sets, 1) })}</span></span>
                    <span className="mg-bar"><i className={'s-' + statusOf(w.sets)} style={{ width: `${Math.max(2, Math.min(w.sets, 20) / 20 * 100)}%` }} /></span>
                  </div>
                ))}
              </div>
            </section>

            <section className="section mg-col md-next">
              <div className="mg-head"><span className="dot s-low" />{t('Volgende keer')}</div>
              <p className="md-advice">{wk.sets >= GOOD ? t('Je zit aan 10 sets. Hou het zo, of ga naar 15 voor meer groei.') : t('Nog {n} sets om aan 10 te komen.', { n: fmt(GOOD - wk.sets, 1) })}</p>
              {wk.tips.map((e) => (
                <button key={e.id} type="button" className="md-tip" onClick={() => navigate(`/oefeningen/${e.id}`)}>
                  <strong>{e.name}</strong>
                  <span className="muted small">{e.bestSet ? t('Beste set: {w} × {r}', { w: fmt(e.bestSet.weight, 1), r: e.bestSet.reps }) : t('Deed je eerder')}</span>
                </button>
              ))}
              {!!wk.siblings.length && (
                <div className="mg-block sub">
                  <div className="mg-head md-sub">{t('Rest van {g}', { g: MUSCLES[MUSCLE_GROUP_OF[muscle]].toLowerCase() })}</div>
                  {wk.siblings.map((s) => (
                    <button key={s.m} type="button" className="md-sib" onClick={() => navigate(`/spieren/${s.m}`)}>
                      <span>{MUSCLE_NAMES[s.m]}</span><span className="muted small">{t('{n} sets', { n: fmt(s.sets, 1) })}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
