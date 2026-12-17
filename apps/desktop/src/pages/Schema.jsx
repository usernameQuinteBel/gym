import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listExercises } from '@gym/shared'
import { fineLoad, fineStrengthChange } from '@gym/shared/stats'
import { muscleNeeds, reasonFor, suggestExercises } from '@gym/shared/splits'
import { detectRoutine } from '@gym/shared/routine'
import { useTraining } from '../lib'
import ExImg from '../components/ExImg'
import Info from '../components/Info'
import { dateFormat, t, locale } from '@gym/shared/i18n'

// Het schema komt uit wat je echt doet in Hevy: je workouts (als lege sjablonen)
// en op welke dagen je ze doet. Aanpassen doe je in Hevy.
const WEEKDAYS = () => ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'].map((d) => t(d))
const SHORT = () => ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => t(d))
const GROUPS = [['Borst', ['chest']], ['Rug', ['back']], ['Schouders', ['shoulders']], ['Armen', ['biceps', 'triceps', 'forearms']], ['Benen', ['quads', 'hamstrings', 'glutes', 'calves', 'adductors']], ['Buik', ['abs']]]
const dateFmt = dateFormat({ day: 'numeric', month: 'long' })
const kg = (v) => `${(Math.round(v * 10) / 10).toLocaleString(locale())} kg`
const reps = (e) => (e.repMin == null ? '' : e.repMin === e.repMax ? `${e.repMin}` : `${e.repMin}–${e.repMax}`)

export default function Schema() {
  const { sessions, error } = useTraining(120)
  const [exercises, setExercises] = useState(null)
  const [focusKey, setFocusKey] = useState(null)
  useEffect(() => { listExercises().then(setExercises).catch(() => setExercises([])) }, [])

  const plan = useMemo(() => (sessions ? detectRoutine(sessions) : null), [sessions])
  const recent = useMemo(() => (plan ? sessions.filter((s) => s.start >= plan.from) : []), [plan, sessions])
  const needs = useMemo(() => (plan ? muscleNeeds(fineLoad(recent), fineStrengthChange(sessions), plan.weeks) : null), [plan, recent, sessions])
  const used = useMemo(() => new Set((sessions ?? []).flatMap((s) => s.exercise_logs.map((l) => l.exercise_id))), [sessions])
  const byKey = useMemo(() => Object.fromEntries((plan?.routines ?? []).map((r) => [r.key, r])), [plan])
  const focus = byKey[focusKey] ?? plan?.routines[0]

  // Voorstellen voor de gekozen workout: spieren die achterblijven, binnen de spiergroepen van die workout
  const suggestions = useMemo(() => {
    if (!focus || !needs || !exercises?.length) return []
    const groups = [...new Set(focus.exercises.map((e) => e.exercise.muscle_group))]
    const exclude = new Set(focus.exercises.map((e) => e.exercise.id))
    return suggestExercises({ groups, exercises, needs, used, exclude, count: 4 })
  }, [focus, needs, exercises, used])

  // Werksets per spiergroep per week, uit wat je echt deed
  const volume = useMemo(() => {
    const sets = Object.fromEntries(GROUPS.map(([l]) => [l, 0]))
    for (const s of recent) for (const l of s.exercise_logs) {
      const g = GROUPS.find(([, m]) => m.includes(l.exercises.muscle_group))
      if (g) sets[g[0]] += l.sets.filter((x) => x.set_type !== 'warmup').length
    }
    return GROUPS.map(([l]) => ({ l, v: Math.round(sets[l] / (plan?.weeks || 1)) }))
  }, [recent, plan])

  return (
    <div className="page">
      <header className="page-head page-head-row">
        <div className="title-line">
          <h1>{t('Schema')}</h1>
          {plan && <span className="muted">{t('Uit je workouts van {a} tot {b}', { a: dateFmt.format(plan.from), b: dateFmt.format(plan.to) })}</span>}
        </div>
      </header>

      {error && <p className="error">{error}</p>}
      {!sessions && !error && <div className="loading"><div className="spinner" /></div>}

      {sessions && !plan && (
        <section className="section empty-card">
          <h2>{t('Nog geen workouts')}</h2>
          <p className="muted">{t('Je schema verschijnt hier zodra je workouts uit Hevy binnenkomen.')} <Link to="/instellingen">{t('Hevy koppelen')}</Link></p>
        </section>
      )}

      {plan && (
        <div className="schema-layout">
          <div className="schema-main">
            <div className="week-grid">
              {WEEKDAYS().map((wd, d) => {
                const r = byKey[plan.week[d]]
                return (
                  <button key={wd} type="button" className={'week-col section' + (r && r.key === focus?.key ? ' selected' : '') + (r ? '' : ' rest')}
                    onClick={() => r && setFocusKey(r.key)} disabled={!r}>
                    <span className="kpi-label">{wd}</span>
                    <strong className="week-name">{r ? r.name : t('Rust')}</strong>
                    {r && <span className="muted small wk-count" title={t('{a} keer in {b} weken', { a: r.days[d], b: plan.weeks })}>{t('{a} van {b} wk', { a: r.days[d], b: plan.weeks })}</span>}
                    {r && (
                      <ul className="week-items">
                        {r.exercises.slice(0, 5).map((e) => (
                          <li key={e.exercise.id} title={e.exercise.name}><ExImg exercise={e.exercise} size="100%" radius={10} className="week-img" /><span>{e.exercise.name}</span></li>
                        ))}
                        {r.exercises.length > 5 && <li className="faint small">+{r.exercises.length - 5} {t('meer')}</li>}
                      </ul>
                    )}
                  </button>
                )
              })}
            </div>

            <section className="section">
              <div className="section-head"><h2>{t('Je workouts')}</h2><span className="muted small">{t('Zoals je ze de laatste keren deed')}</span></div>
              <div className="tpl-grid">
                {plan.routines.map((r) => (
                  <article key={r.key} className={'tpl' + (r.key === focus?.key ? ' on' : '')} onClick={() => setFocusKey(r.key)}>
                    <div className="tpl-head">
                      <strong>{r.name}</strong>
                      <span className="muted small">{r.count}× · {r.days.map((n, d) => (n ? SHORT()[d] : null)).filter(Boolean).join(', ')}</span>
                    </div>
                    <ol className="tpl-list">
                      {r.exercises.map((e) => (
                        <li key={e.exercise.id}>
                          <ExImg exercise={e.exercise} size={36} radius={8} />
                          <span className="tpl-name">{e.exercise.name}</span>
                          <span className="tpl-sets">{e.sets} × {reps(e) || '–'}</span>
                          <span className="muted small tpl-kg">{e.weight ? kg(e.weight) : ''}</span>
                        </li>
                      ))}
                    </ol>
                  </article>
                ))}
              </div>
            </section>

            <section className="section volume-card">
              <h2>{t('Werksets per spiergroep per week')}</h2>
              <div className="volume-row">
                {volume.map(({ l, v }) => (
                  <div key={l}>
                    <span className="kpi-label">{t(l)}</span>
                    <span className="kpi-value">{v}</span>
                    <span className="meter"><i style={{ width: `${Math.min(1, v / 20) * 100}%` }} /></span>
                    <span className="muted small">{t(v < 10 ? 'te weinig' : v > 22 ? 'veel' : 'goed')}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="section sugg-panel">
            <h2>{t('Toevoegen aan')} {focus?.name} <Info>{t('Oefeningen voor spieren die in deze workout weinig sets krijgen. Zet ze in Hevy in je routine.')}</Info></h2>
            <div className="day-tabs">
              {plan.routines.map((r) => <button key={r.key} type="button" className={'chip' + (r.key === focus?.key ? ' on' : '')} onClick={() => setFocusKey(r.key)}>{r.name}</button>)}
            </div>
            {!exercises && <div className="skeleton" style={{ height: 120 }} />}
            {exercises && !suggestions.length && <p className="muted small">{t('Deze workout dekt zijn spieren al goed.')}</p>}
            <ul className="plain-list">
              {suggestions.map((sg) => (
                <li key={sg.exercise.id}>
                  <Link to={`/oefeningen/${sg.exercise.id}`} className="sugg">
                    <ExImg exercise={sg.exercise} size={48} />
                    <span className="sugg-text"><strong>{sg.exercise.name}</strong><span className="muted small">{reasonFor(sg.muscle, needs)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  )
}
