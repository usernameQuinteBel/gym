import { useMemo, useState } from 'react'
import { MUSCLES } from '@gym/shared'
import { MAP_MUSCLES, recentRecords, strengthChange, weeklySets } from '@gym/shared/stats'
import { dateFmt, exerciseSummary, fmt, useTraining } from '../lib'
import BarChart from '../components/BarChart'
import Segmented from '../components/Segmented'
import Info from '../components/Info'
import WeekReview from '../components/WeekReview'
import { t } from '@gym/shared/i18n'

const PERIODS = [
  { value: 56, label: '8 weken' },
  { value: 84, label: '12 weken' },
  { value: 182, label: '6 maanden' },
]

const sign = (n) => (n > 0 ? '+' : '')

// Groei van jezelf, of van een vriend (userId + friend) zonder coach
export default function Growth({ userId, friend, title, subtitle, back, after }) {
  const [days, setDays] = useState(84)
  const [muscle, setMuscle] = useState(null)
  const [tab, setTab] = useState('overzicht')
  const { sessions, error } = useTraining(days, userId)
  const weeks = Math.round(days / 7)
  const third = Math.round(weeks / 3)

  const data = useMemo(() => {
    if (!sessions) return null
    const change = strengthChange(sessions)
    const rows = MAP_MUSCLES.filter((m) => change[m]).map((m) => ({ m, ...change[m] })).sort((a, b) => b.pct - a.pct)
    const allRecords = recentRecords(sessions, 999)
    const gains = exerciseSummary(sessions).filter((e) => e.first1RM && e.last1RM && e.sessions > 1)
      .map((e) => ({ ...e, pct: (e.last1RM / e.first1RM - 1) * 100 })).sort((a, b) => b.pct - a.pct).slice(0, 6)
    const total = weeklySets(sessions, null, weeks)
    const avgSets = total.reduce((a, b) => a + b.sets, 0) / Math.max(1, total.length)
    const avgPct = rows.length ? rows.reduce((a, r) => a + r.pct, 0) / rows.length : null
    return {
      rows, gains, records: allRecords.slice(0, 6), recordCount: allRecords.length,
      avgSets, avgPct, perWeek: sessions.length / weeks,
      maxAbs: Math.max(5, ...rows.map((r) => Math.abs(r.pct))),
      hasNeg: rows.some((r) => r.pct < 0),
    }
  }, [sessions, weeks])

  const bars = useMemo(() => (sessions ? weeklySets(sessions, muscle, weeks).map((b) => ({ week: b.week, value: b.sets })) : []), [sessions, muscle, weeks])
  const barAvg = bars.reduce((a, b) => a + b.value, 0) / Math.max(1, bars.length)
  const sel = muscle && data?.rows.find((r) => r.m === muscle)
  const toggle = (m) => setMuscle(m === muscle ? null : m)

  return (
    <div className="page growth-page">
      {back}
      <header className="page-head">
        <div><h1>{title ?? t('Groei')}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>
        <Segmented label={t('Periode')} value={days} onChange={setDays} options={PERIODS.map((p) => ({ ...p, label: t(p.label) }))} />
      </header>

      <nav className="growth-tabs" aria-label={t('Onderdelen')}>
        {[['overzicht', 'Overzicht'], ['week', 'Week'], ['kracht', 'Kracht']].map(([k, l]) => (
          <button key={k} type="button" className={'growth-tab' + (tab === k ? ' on' : '')} aria-pressed={tab === k} onClick={() => setTab(k)}>{t(l)}</button>
        ))}
      </nav>

      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="loading"><div className="spinner" /></div>}

      {data && tab === 'overzicht' && (
        <div className="kpis growth-kpis">
          <div className="kpi">
            <span className="kpi-label">{t('Workouts')}</span>
            <span className="kpi-value">{sessions.length}</span>
            <span className="kpi-delta">{t('{n} per week', { n: fmt(data.perWeek, 1) })}</span>
          </div>
          <div className="kpi">
            <span className="kpi-label">{t('Werksets per week')}</span>
            <span className="kpi-value">{fmt(data.avgSets, 0)}</span>
            <span className="kpi-delta">{t('gemiddeld')}</span>
          </div>
          <div className="kpi">
            <span className="kpi-label">{t('Kracht')}</span>
            <span className="kpi-value">{data.avgPct === null ? '–' : `${sign(data.avgPct)}${fmt(data.avgPct, 1)}%`}</span>
            <span className={'kpi-delta' + (data.avgPct > 0 ? ' up' : data.avgPct < 0 ? ' down' : '')}>{t('gemiddeld per spiergroep')}</span>
          </div>
          <div className="kpi">
            <span className="kpi-label">{t('Records')}</span>
            <span className="kpi-value">{data.recordCount}</span>
            <span className="kpi-delta">{t('in {n} weken', { n: weeks })}</span>
          </div>
        </div>
      )}

      {data && tab === 'week' && <WeekReview sessions={sessions} readOnly={!!friend} />}

      {data && tab === 'overzicht' && (
        <>
          <section className="section growth-trend">
            <div className="section-head">
              <h2>{t('Werksets per week')}{muscle ? `, ${MUSCLES[muscle].toLowerCase()}` : ''} <Info>{muscle
                ? t('Sets zonder opwarmsets voor {m}. Tussen 10 en 20 per week groeit een spiergroep het best. Gemiddeld deed je er {n}.', { m: MUSCLES[muscle].toLowerCase(), n: fmt(barAvg, 1) })
                : t('Al je sets zonder opwarmsets, per week. Gemiddeld {n} per week. Kies een spiergroep om alleen die te zien.', { n: fmt(barAvg, 0) })}</Info></h2>
              {muscle && <button className="btn btn-plain" onClick={() => setMuscle(null)}>{t('Toon alles')}</button>}
            </div>
            <BarChart data={bars} width={1040} height={190} />
          </section>

            <div className="growth-grid growth-two">
              <section className="section">
                <div className="section-head"><h2>{t('Meeste groei, 1RM')} <Info>{t('Je geschatte max bij je eerste en laatste keer in deze periode. 1RM = gewicht × (1 + reps / 30): 80 kg × 8 is ongeveer 101 kg.')}</Info></h2></div>
                {data.gains.length ? (
                  <ul className="plain-list">
                    {data.gains.map((e) => (
                      <li key={e.id} className="fact-row"><strong>{e.name}</strong><span className="muted">{fmt(e.first1RM, 1)} → {fmt(e.last1RM, 1)} kg</span><span className={'pct-pill' + (e.pct < 0 ? ' neg' : '')}>{sign(e.pct)}{fmt(e.pct, 1)}%</span></li>
                    ))}
                  </ul>
                ) : <p className="empty">{t('Te weinig gegevens.')}</p>}
              </section>

              <section className="section">
                <div className="section-head"><h2>{t('Records')} <Info>{t('Sets waarmee je je beste geschatte max op een oefening verbeterde. Per oefening het laatste record.')}</Info></h2></div>
                {data.records.length ? (
                  <ul className="plain-list">
                    {data.records.map((r) => (
                      <li key={r.exerciseId} className="fact-row"><strong>{r.name}</strong><span className="muted">{fmt(r.weight, 1)} kg × {r.reps}</span><span className="faint">{dateFmt.format(r.date)}</span></li>
                    ))}
                  </ul>
                ) : <p className="empty">{t('Nog geen records in deze periode.')}</p>}
              </section>
            </div>
        </>
      )}

      {data && tab === 'kracht' && (
        <div className="growth-kracht">
            <section className="section">
              <div className="section-head"><h2>{t('Kracht per spiergroep')} <Info>{t('Beste geschatte max (1RM) per oefening: eerste {n} weken tegenover de laatste {n} weken. Het percentage is het gemiddelde. Klik op een spiergroep voor de oefeningen.', { n: third })}</Info></h2></div>
              {data.rows.length ? (
                <div className={'growth-bars' + (data.hasNeg ? ' split' : '')}>
                  {data.rows.map((r) => {
                    const neg = r.pct < 0
                    const w = (Math.abs(r.pct) / data.maxAbs) * (data.hasNeg ? 50 : 100)
                    const top = [...r.exercises].sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))[0]
                    return (
                      <div key={r.m} className={'growth-row' + (muscle === r.m ? ' selected' : '')} onClick={() => toggle(r.m)}
                        role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && toggle(r.m)}>
                        <span className="growth-name">{MUSCLES[r.m]}<small className="faint">{top ? `${top.name}: ${fmt(top.early, 0)} → ${fmt(top.late, 0)} kg` : ''}</small></span>
                        <span className="growth-track" aria-hidden="true">
                          <i className={neg ? 'neg' : ''} style={data.hasNeg ? (neg ? { right: '50%', width: `${w}%` } : { left: '50%', width: `${w}%` }) : { left: 0, width: `${w}%` }} />
                        </span>
                        <span className={'growth-value' + (neg ? ' neg' : '')}>{sign(r.pct)}{fmt(r.pct, 1)}%</span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="empty">{t('Te weinig gegevens. Doe dezelfde oefeningen minstens een week uit elkaar, dan verschijnt hier je groei.')}</p>
              )}

              {sel && (
                <table className="table" style={{ marginTop: 12 }}>
                  <thead><tr><th>{t('Oefening')}</th><th className="right">{t('1RM begin')}</th><th className="right">{t('1RM nu')}</th><th className="right">{t('Verschil')}</th></tr></thead>
                  <tbody>
                    {sel.exercises.map((e) => (
                      <tr key={e.name}>
                        <td>{e.name}</td>
                        <td className="right">{fmt(e.early, 1)} kg</td>
                        <td className="right">{fmt(e.late, 1)} kg</td>
                        <td className="right">{sign(e.pct)}{fmt(e.pct, 1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

        </div>
      )}
      {after}
    </div>
  )
}
