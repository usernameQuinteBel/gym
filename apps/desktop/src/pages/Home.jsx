import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { estimate1RM, listSupplementLogs, localDay, setSupplementTaken } from '@gym/shared'
import { fineLoad, sessionsBetween, startOfWeek } from '@gym/shared/stats'
import { applyWeekPlan, detectRoutine, routineKey } from '@gym/shared/routine'
import { DAY, fmt, levelsFor, useTraining } from '../lib'
import MuscleViewer from '../components/MuscleViewer'
import { t } from '@gym/shared/i18n'

const LEGEND = ['0', '1–2', '3–5', '6–9', '10–14', '15+']
const STEP = 2.5

function greeting(h = new Date().getHours()) {
  return t(h < 6 ? 'Goedenacht' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond')
}
const work = (l) => l.sets.filter((x) => x.set_type !== 'warmup')
const best = (l) => {
  let b = null
  for (const x of work(l)) { const e = estimate1RM(x.weight_kg, x.reps); if (e && (!b || e > b.e)) b = { w: Number(x.weight_kg) || 0, r: x.reps, e } }
  return b
}
const short = (n) => n.replace(/\s*\(.*\)\s*$/, '')
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

// Per oefening de laatste keer in deze periode tegenover de keer daarvoor
function trends(sessions, from, to) {
  const out = new Map()
  sessions.forEach((s, idx) => {
    if (s.start < from || s.start >= to) return
    for (const log of s.exercise_logs) {
      const b = best(log)
      if (!b) continue
      let prev = null
      for (let i = idx - 1; i >= 0 && !prev; i--) {
        const pl = sessions[i].exercise_logs.find((l) => (l.key ?? l.exercise_id) === (log.key ?? log.exercise_id))
        if (pl) prev = best(pl)
      }
      if (prev) out.set(log.exercise_id, { id: log.exercise_id, name: log.exercises.name, prev, now: b, pct: (b.e / prev.e - 1) * 100 })
    }
  })
  const all = [...out.values()]
  return {
    up: all.filter((x) => x.pct > 0.5).sort((a, b) => b.pct - a.pct),
    down: all.filter((x) => x.pct < -0.5).sort((a, b) => a.pct - b.pct),
  }
}

export default function Home() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { sessions, error } = useTraining(180)
  const [taken, setTaken] = useState(null)
  const supps = profile?.supplements_enabled ? (profile?.supplements ?? []) : []
  const today = localDay()

  useEffect(() => {
    if (!supps.length) return
    listSupplementLogs(user.id, 1).then((rows) => setTaken(new Set(rows.filter((r) => r.day === today).map((r) => r.kind)))).catch(() => setTaken(new Set()))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, supps.length, today])
  const toggle = async (kind) => {
    const on = !taken?.has(kind)
    setTaken((s) => { const n = new Set(s); on ? n.add(kind) : n.delete(kind); return n })
    try { await setSupplementTaken(user.id, kind, today, on) } catch { setTaken((s) => { const n = new Set(s); on ? n.delete(kind) : n.add(kind); return n }) }
  }

  // Model: sets van deze week (maandag tot nu)
  const weekStart = startOfWeek(new Date())
  const levels = useMemo(() => (sessions ? levelsFor(fineLoad(sessionsBetween(sessions, weekStart, new Date(Date.now() + DAY))), 1) : {}), [sessions]) // eslint-disable-line react-hooks/exhaustive-deps
  const weekLoad = useMemo(() => (sessions ? fineLoad(sessionsBetween(sessions, weekStart, new Date(Date.now() + DAY))) : null), [sessions]) // eslint-disable-line react-hooks/exhaustive-deps
  const describe = (m) => weekLoad ? t('{n} sets deze week', { n: fmt(weekLoad[m]?.sets ?? 0, 1) }) : null

  // Vandaag volgens je schema
  const todayPlan = useMemo(() => {
    if (!sessions) return null
    const plan = detectRoutine(sessions)
    if (!plan) return null
    const byKey = Object.fromEntries(plan.routines.map((r) => [r.key, r]))
    const days = applyWeekPlan(plan, profile?.week_plan ?? null)
    const wd = (new Date().getDay() + 6) % 7
    const r = byKey[days[wd]?.key]
    const done = sessions.find((s) => sameDay(s.start, new Date()) && (!r || routineKey(s.name) === r.key))
    let next = null
    for (let i = 1; i <= 7 && !next; i++) { const k = days[(wd + i) % 7]?.key; if (k) next = { r: byKey[k], inDays: i } }
    const goals = (r ?? next?.r)?.exercises.slice(0, 2).map((e) => {
      let last = null
      for (let i = sessions.length - 1; i >= 0 && !last; i--) { const l = sessions[i].exercise_logs.find((x) => (x.key ?? x.exercise_id) === (e.key ?? e.exercise.id)); if (l) last = best(l) }
      if (!last) return { name: short(e.exercise.name), text: t('nieuw, kies een gewicht dat je {n} keer haalt', { n: e.repMin ?? 8 }) }
      const top = e.repMax ?? last.r
      return last.r >= top
        ? { name: short(e.exercise.name), up: true, text: t('naar {w} kg, vorige keer {a} × {b}', { w: fmt(last.w + STEP, 1), a: fmt(last.w, 1), b: last.r }) }
        : { name: short(e.exercise.name), text: t('haal {r} reps op {w} kg', { r: last.r + 1, w: fmt(last.w, 1) }) }
    }) ?? []
    return { r, done, next, goals }
  }, [sessions, profile?.week_plan])

  // Deze week sterker of zwakker; zonder workouts deze week: vorige week
  const week = useMemo(() => {
    if (!sessions) return null
    const now = trends(sessions, weekStart, new Date(Date.now() + DAY))
    if (now.up.length || now.down.length) return { ...now, label: t('Deze week') }
    const prev = new Date(weekStart); prev.setDate(prev.getDate() - 7)
    return { ...trends(sessions, prev, weekStart), label: t('Vorige week') }
  }, [sessions]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (x) => `${fmt(x.w, 1)} × ${x.r}`
  const tp = todayPlan

  return (
    <div className="page home-page">
      <header className="page-head"><h1>{greeting()}{profile?.username ? `, ${profile.username}` : ''}</h1></header>
      {error && <p className="error">{error}</p>}
      <div className="hm">
        <section className="section hm-model">
          <h2 className="hm-h">{t('Spieren deze week')}</h2>
          <MuscleViewer levels={levels} onSelect={(m) => navigate(`/spieren/${m}`)} describe={describe} height="100%" />
          <div className="hm-legend" aria-label={t('Sets per week')}>
            <span className="muted small">{t('Sets per week')}</span>
            <span className="mg-scale">{LEGEND.map((l, i) => <i key={i} className={'lvl-' + i} title={l} />)}</span>
            <span className="faint small">{t('Klik op een spier voor details')}</span>
          </div>
        </section>

        <div className="hm-side">
          <section className="section card-tight hm-today">
            <div className="hm-row"><span className="kpi-label">{t('Vandaag')}</span>{tp?.done && <span className="sd-badge b-done">{t('✓ Gedaan')}</span>}</div>
            {!sessions ? <div className="skeleton" style={{ height: 70 }} /> : (
              <>
                <div className="hm-row">
                  <strong className="hm-title">{tp?.r?.name ?? tp?.done?.name ?? t('Rust')}</strong>
                  {tp?.r ? <span className="muted small">{t('{n} oefeningen', { n: tp.r.exercises.length })}</span>
                    : tp?.next && <span className="muted small">{tp.next.inDays === 1 ? t('Morgen: {w}', { w: tp.next.r.name }) : t('Volgende: {w}', { w: tp.next.r.name })}</span>}
                </div>
                {!tp?.done && tp?.goals.map((g) => (
                  <p key={g.name} className={'hm-goal' + (g.up ? ' up' : '')}><strong>{g.name}</strong> {g.text}</p>
                ))}
              </>
            )}
            {!!supps.length && (
              <div className="hm-supps">
                {supps.map((s) => (
                  <button key={s} type="button" className={'hm-supp' + (taken?.has(s) ? ' on' : '')} aria-pressed={!!taken?.has(s)} disabled={!taken} onClick={() => toggle(s)}>
                    {taken?.has(s) ? '✓' : '○'} {s}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="section card-tight hm-week">
            <div className="hm-row"><h2 className="hm-h">{week?.label ?? t('Deze week')}</h2><span className="faint small">{t('tegenover de vorige keer')}</span></div>
            {!week ? <div className="skeleton" style={{ height: 200 }} /> : (!week.up.length && !week.down.length) ? (
              <p className="muted small">{t('Nog niets om te vergelijken. Na je volgende workout zie je hier wat sterker en zwakker werd.')}</p>
            ) : (
              <>
                {[['up', 'Sterker', '↑'], ['down', 'Zwakker', '↓']].map(([k, title, ic]) => (
                  <div key={k} className={'hm-block k-' + k}>
                    <div className="hm-bhead"><span className="sd-stripe" /><strong>{t(title)}</strong><span className="faint">{week[k].length}</span></div>
                    {week[k].length ? (
                      <ul>
                        {week[k].slice(0, 6).map((x) => (
                          <li key={x.id}>
                            <button type="button" onClick={() => navigate(`/oefeningen/${x.id}`)}>
                              <span className="hm-ic">{ic}</span>
                              <span className="hm-name">{short(x.name)}</span>
                              <span className="hm-sets">{set(x.prev)} <span className="faint">→</span> {set(x.now)}</span>
                            </button>
                          </li>
                        ))}
                        {week[k].length > 6 && <li className="faint small hm-more">+{week[k].length - 6} {t('meer')}</li>}
                      </ul>
                    ) : <p className="muted small hm-none">{k === 'down' ? t('Niets lichter dan de vorige keer.') : t('Nog niets sterker.')}</p>}
                  </div>
                ))}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

