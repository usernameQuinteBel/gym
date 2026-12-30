import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MUSCLES, estimate1RM } from '@gym/shared'
import { MAP_MUSCLES, muscleLoad, sessionsBetween, startOfWeek } from '@gym/shared/stats'
import { applyWeekPlan, detectRoutine, routineKey } from '@gym/shared/routine'
import { useAuth } from '@gym/shared/auth'
import { fmt, useTraining } from '../lib'
import { dateFormat, t } from '@gym/shared/i18n'

// Schema per week: wat er per dag gepland staat, wat je echt deed, en welke spieren uit je schema je haalde.
// Je plan komt uit je Hevy-workouts; per dag kan je zelf een workout of rust kiezen (in je profiel bewaard).
const WEEKS_BACK = 8
const SHORT = () => ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => t(d))
const LONG = () => ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'].map((d) => t(d))
const weekFmt = dateFormat({ day: 'numeric', month: 'long' })
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const work = (l) => l.sets.filter((x) => x.set_type !== 'warmup')
const best = (l) => {
  let b = null
  for (const x of work(l)) { const e = estimate1RM(x.weight_kg, x.reps); if (e && (!b || e > b.e)) b = { w: Number(x.weight_kg) || 0, r: x.reps, e } }
  return b
}
// oefeningen met alleen tijd of afstand (plank, lopen)
const durText = (l) => {
  const sec = Math.max(0, ...work(l).map((x) => x.duration_seconds ?? 0))
  const m = Math.max(0, ...work(l).map((x) => Number(x.distance_m) || 0))
  if (m) return m >= 1000 ? `${fmt(m / 1000, 1)} km` : `${Math.round(m)} m`
  if (sec) return sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : `${sec} s`
  return ''
}
const reps = (e) => (e.repMin == null ? '' : e.repMin === e.repMax ? `${e.repMin}` : `${e.repMin}–${e.repMax}`)
const TR = { up: '↑', down: '↓', same: '=', new: '•' }
const BADGE = { done: '✓ Gedaan', missed: '✕ Gemist', today: 'Vandaag', planned: 'Gepland', rest: 'Rust', extra: '✓ Extra' }
const weekStartFor = (off) => { const d = startOfWeek(new Date()); d.setDate(d.getDate() - off * 7); return d }

export default function Schema() {
  const { sessions, error } = useTraining(120 + WEEKS_BACK * 7)
  const { profile, updateProfile } = useAuth()
  const [offset, setOffset] = useState(0)
  const [pick, setPick] = useState(null)
  const [saveErr, setSaveErr] = useState('')
  const manual = profile?.week_plan ?? null

  const plan = useMemo(() => (sessions ? detectRoutine(sessions) : null), [sessions])
  const byKey = useMemo(() => Object.fromEntries((plan?.routines ?? []).map((r) => [r.key, r])), [plan])
  const days = useMemo(() => (plan ? applyWeekPlan(plan, manual) : []), [plan, manual])
  const hasManual = !!manual?.some((x) => x)

  const setDay = async (d, value) => {
    const next = Array.from({ length: 7 }, (_, i) => manual?.[i] ?? null)
    next[d] = value
    setPick(null); setSaveErr('')
    try { await updateProfile({ week_plan: next.some((x) => x) ? next : null }) } catch (e) { setSaveErr(e.message) }
  }
  useEffect(() => {
    if (pick == null) return
    const close = (e) => { if (!e.target.closest('.day-menu, .day-edit, .sd-add')) setPick(null) }
    const key = (e) => e.key === 'Escape' && setPick(null)
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', key) }
  }, [pick])

  const week = useMemo(() => {
    if (!plan) return null
    const from = weekStartFor(offset)
    const to = new Date(from); to.setDate(to.getDate() + 7)
    const today = new Date()
    const inWeek = sessionsBetween(sessions, from, to)
    const cols = Array.from({ length: 7 }, (_, d) => {
      const date = new Date(from); date.setDate(from.getDate() + d)
      const r = byKey[days[d]?.key]
      const onDay = inWeek.filter((s) => sameDay(s.start, date))
      const s = (r && onDay.find((x) => routineKey(x.name) === r.key)) ?? onDay[0] ?? null
      const past = date < new Date(today.getFullYear(), today.getMonth(), today.getDate())
      const status = s ? (r ? 'done' : 'extra') : !r ? 'rest' : sameDay(date, today) ? 'today' : past ? 'missed' : 'planned'
      // Plan per oefening, met wat je die dag deed en of het beter was dan de vorige keer
      const idx = s ? sessions.indexOf(s) : -1
      const keyOf = (l) => l.key ?? l.exercise_id
      const result = (k) => {
        const log = s?.exercise_logs.find((l) => keyOf(l) === k)
        if (!log || !work(log).length) return null
        const b = best(log)
        let prev = null
        for (let i = idx - 1; i >= 0 && !prev; i--) { const pl = sessions[i].exercise_logs.find((l) => keyOf(l) === k); if (pl) prev = best(pl) }
        const other = b ? '' : durText(log)
        return { b, other, trend: !prev || !b ? 'new' : b.e > prev.e * 1.005 ? 'up' : b.e < prev.e * 0.995 ? 'down' : 'same' }
      }
      const planned = (r?.exercises ?? []).map((e) => { const k = e.key ?? e.exercise.id; return { k, id: e.exercise.id, name: e.exercise.name, plan: e.repMin == null ? `${e.sets} ${t('sets')}` : `${e.sets} × ${reps(e)}`, res: result(k) } })
      const extra = s ? s.exercise_logs.filter((l) => work(l).length && !planned.some((p) => p.k === keyOf(l))).map((l) => ({ k: keyOf(l), id: l.exercise_id, name: l.exercises.name, plan: t('extra'), res: result(keyOf(l)) })) : []
      return { d, date, r, s, status, items: [...planned, ...extra] }
    })

    // Spieren uit je schema: geplande sets (hoofdspier telt 1, meewerkend 0,5) tegenover wat je deed
    const planSets = Object.fromEntries(MAP_MUSCLES.map((m) => [m, 0]))
    const planDays = Object.fromEntries(MAP_MUSCLES.map((m) => [m, new Set()]))
    // Alleen dagen die al voorbij zijn (of gedaan) tellen mee, anders lijkt een lopende week gemist
    for (const c of cols.filter((x) => x.status !== 'planned' && x.status !== 'today')) for (const e of c.r?.exercises ?? []) {
      const g = e.exercise.muscle_group
      if (planSets[g] !== undefined) { planSets[g] += e.sets; planDays[g].add(c.d) }
      for (const m of e.exercise.secondary_muscles ?? []) if (planSets[m] !== undefined && m !== g) planSets[m] += e.sets * 0.5
    }
    const done = muscleLoad(inWeek)
    const trainedOn = (g) => cols.filter((c) => c.s?.exercise_logs.some((l) => l.exercises.muscle_group === g && work(l).length)).map((c) => c.s.name)
    const groups = { hit: [], near: [], miss: [] }
    const outside = []
    for (const g of MAP_MUSCLES) {
      if (g === 'neck') continue
      const p = Math.round(planSets[g] * 2) / 2
      const v = Math.round(done[g].sets * 2) / 2
      if (p < 1) { outside.push(g); continue }
      const missedDays = cols.filter((c) => (c.status === 'missed') && planDays[g].has(c.d)).map((c) => LONG()[c.d])
      const k = v >= p * 0.9 ? 'hit' : v >= p * 0.5 ? 'near' : 'miss'
      const why = k === 'hit' ? [...new Set(trainedOn(g))].join(', ') || t('{n} sets', { n: fmt(v, 1) })
        : k === 'miss' && missedDays.length ? missedDays.join(', ')
        : t('{a} van {b} sets', { a: fmt(v, 1), b: fmt(p, 1) })
      groups[k].push({ g, why })
    }
    const plannedDays = cols.filter((c) => c.r)
    const missed = cols.filter((c) => c.status === 'missed')
    return { from, cols, groups, outside, plannedCount: plannedDays.length, doneCount: plannedDays.filter((c) => c.status === 'done').length, missed, isPast: offset > 0 }
  }, [plan, sessions, byKey, days, offset])

  const splitName = [...new Set(days.map((x) => x.key).filter(Boolean))].map((k) => byKey[k]?.name).filter(Boolean).join(' / ')
  const label = offset === 0 ? t('deze week') : offset === 1 ? t('vorige week') : ''
  const missWhy = week?.missed.length ? t('Door de gemiste {d}', { d: week.missed.map((c) => LONG()[c.d]).join(' en ') }) : t('Minder dan de helft gedaan')

  return (
    <div className="page schema-page">
      <header className="page-head page-head-row">
        <div className="title-line">
          <h1>{t('Schema')}</h1>
          {splitName && <span className="muted">{splitName}</span>}
        </div>
        {hasManual && <button type="button" className="btn" onClick={async () => { setSaveErr(''); try { await updateProfile({ week_plan: null }) } catch (e) { setSaveErr(e.message) } }}>{t('Alles automatisch')}</button>}
      </header>

      {error && <p className="error">{error}</p>}
      {saveErr && <p className="error">{saveErr}</p>}
      {!sessions && !error && <div className="loading"><div className="spinner" /></div>}

      {sessions && !plan && (
        <section className="section empty-card">
          <h2>{t('Nog geen workouts')}</h2>
          <p className="muted">{t('Je schema verschijnt hier zodra je workouts uit Hevy binnenkomen.')} <Link to="/instellingen">{t('Hevy koppelen')}</Link></p>
        </section>
      )}

      {week && (
        <div className="wv">
          <div className="wv-picker">
            <div className="wv-step">
              <button type="button" className="btn btn-plain icon" aria-label={t('Vorige week')} disabled={offset >= WEEKS_BACK} onClick={() => setOffset(offset + 1)}>‹</button>
              <h2>{t('Week van {d}', { d: weekFmt.format(week.from) })}</h2>
              {label && <span className="faint">{label}</span>}
              <button type="button" className="btn btn-plain icon" aria-label={t('Volgende week')} disabled={offset === 0} onClick={() => setOffset(offset - 1)}>›</button>
            </div>
            {!!week.plannedCount && (
              <div className="sd-progress" aria-label={t('{a} van {b} workouts gedaan', { a: week.doneCount, b: week.plannedCount })}>
                <span className="muted small">{t('{a} van {b} workouts gedaan', { a: week.doneCount, b: week.plannedCount })}</span>
                <span className="sd-segs">{week.cols.filter((c) => c.r).map((c) => <i key={c.d} className={'s-' + c.status} />)}</span>
              </div>
            )}
          </div>

          <div className="sd-week">
            {week.cols.map((c) => (
              <div key={c.d} className={'section sd-day st-' + c.status}>
                <div className="sd-head">
                  <span className="kpi-label">{SHORT()[c.d]} {c.date.getDate()}</span>
                  {offset === 0 && (
                    <button type="button" className="day-edit" aria-label={t('Dag aanpassen')} aria-expanded={pick === c.d} onClick={() => setPick(pick === c.d ? null : c.d)}>
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3l7.5-7.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                    </button>
                  )}
                </div>
                <strong className="sd-name">{c.r?.name ?? c.s?.name ?? t('Rust')}</strong>
                <span className={'sd-badge b-' + c.status}>{t(BADGE[c.status])}</span>
                {pick === c.d && (
                  <div className="day-menu" role="menu">
                    {plan.routines.map((x) => (
                      <button key={x.key} type="button" role="menuitemradio" aria-checked={x.key === days[c.d]?.key} className={x.key === days[c.d]?.key ? 'on' : ''} onClick={() => setDay(c.d, x.key)}>
                        <span>{x.name}</span><small className="faint">{x.count}×</small>
                      </button>
                    ))}
                    <button type="button" role="menuitemradio" aria-checked={!days[c.d]?.key} className={!days[c.d]?.key ? 'on' : ''} onClick={() => setDay(c.d, 'rest')}><span>{t('Rust')}</span></button>
                    {days[c.d]?.manual && <button type="button" className="auto" onClick={() => setDay(c.d, null)}><span>{t('Automatisch')}</span><small className="faint">{byKey[plan.week[c.d]]?.name ?? t('Rust')}</small></button>}
                  </div>
                )}
                {c.status === 'rest' ? (
                  offset === 0 && <button type="button" className="sd-add" onClick={() => setPick(c.d)}>+ {t('workout')}</button>
                ) : (
                  <ul className="sd-items">
                    {c.items.map((e) => (
                      <li key={e.k} className={e.res ? '' : 'not'}>
                        <span className="sd-ex" title={e.name}>{e.name.replace(/\s*\(.*\)\s*$/, '')}</span>
                        <span className="sd-plan">{e.plan}</span>
                        {e.res ? (
                          <span className="sd-did"><b className={'t-' + e.res.trend}>{TR[e.res.trend]}</b>{e.res.b ? `${fmt(e.res.b.w, 1)} × ${e.res.b.r}` : e.res.other}</span>
                        ) : (c.status === 'done' || c.status === 'missed') ? <span className="sd-did faint">{t('niet gedaan')}</span> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          <section className="section sd-muscles">
            <div className="section-head"><h2>{t('Spieren uit je schema')}</h2><span className="faint small">{t('Nek telt niet mee')}{week.outside.length ? ` · ${t('niet in je schema: {m}', { m: week.outside.map((g) => MUSCLES[g].toLowerCase()).join(', ') })}` : ''}</span></div>
            <div className="sd-boxes">
              {[['hit', 'Gehaald', week.isPast ? 'Zoals gepland' : 'Zoals gepland tot nu toe', '✓'], ['near', 'Bijna', 'Meer dan de helft', '~'], ['miss', 'Gemist', missWhy, '✕']].map(([k, title, sub, ic]) => (
                <div key={k} className={'sd-box k-' + k}>
                  <div className="sd-box-head">
                    <span className="sd-stripe" />
                    <div><strong>{t(title)}</strong><span className="muted small">{sub === missWhy ? sub : t(sub)}</span></div>
                    <b className="sd-count">{week.groups[k].length}</b>
                  </div>
                  <ul>
                    {week.groups[k].map(({ g, why }) => (
                      <li key={g}><span className="sd-ic">{ic}</span><span><strong>{MUSCLES[g]}</strong><small>{why}</small></span></li>
                    ))}
                    {!week.groups[k].length && <li className="faint small">{t('Geen')}</li>}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
