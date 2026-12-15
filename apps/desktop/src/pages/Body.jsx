import { useMemo, useState } from 'react'
import { MUSCLES } from '@gym/shared'
import { MAP_MUSCLES, balance, muscleLoad } from '@gym/shared/stats'
import { RANGES, fmt, useTraining } from '../lib'
import BodyMap from '../components/BodyMap'
import Segmented from '../components/Segmented'

// Richtwaarde: 10 tot 20 werksets per spier per week is een gangbare vuistregel voor spiergroei
const LOW = 6

export default function Body() {
  const [days, setDays] = useState(30)
  const [selected, setSelected] = useState(null)
  const { sessions, error } = useTraining(days)
  const weeks = days / 7

  const data = useMemo(() => {
    if (!sessions) return null
    const load = muscleLoad(sessions)
    const ranked = MAP_MUSCLES.map((m) => ({ m, perWeek: load[m].sets / weeks, ...load[m] })).sort((a, b) => b.perWeek - a.perWeek)
    return { load, ranked, max: Math.max(1, ...ranked.map((r) => r.perWeek)), balance: balance(load) }
  }, [sessions, weeks])

  const sel = selected && data?.ranked.find((r) => r.m === selected)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Lichaam</h1>
          <p>Werksets per spiergroep. Een oefening telt volledig voor de hoofdspier en half voor de spieren die meewerken.</p>
        </div>
        <Segmented label="Periode" value={days} onChange={setDays} options={RANGES.map((r) => ({ value: r.days, label: r.label }))} />
      </header>

      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="loading"><div className="spinner" /></div>}

      {data && (
        <div className="grid-main">
          <section className="section">
            <div className="panel panel-pad">
              <BodyMap load={data.load} weeks={weeks} onSelect={setSelected} />
            </div>
          </section>

          <div className="stack-lg" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            <section className="section">
              <div className="section-head"><h2>Per spiergroep</h2><span className="muted">sets per week</span></div>
              <ul className="rows">
                {data.ranked.map((r) => (
                  <li key={r.m} className={'clickable' + (selected === r.m ? ' selected' : '')} onClick={() => setSelected(r.m === selected ? null : r.m)}>
                    <span className="grow title">{MUSCLES[r.m]}</span>
                    <span className="meter" aria-hidden="true"><i style={{ width: `${(r.perWeek / data.max) * 100}%` }} /></span>
                    <span className="value" style={{ width: 40, textAlign: 'right' }}>{fmt(r.perWeek, 1)}</span>
                  </li>
                ))}
              </ul>
              {sel && (
                <p className="muted">
                  <strong style={{ color: 'var(--text)' }}>{MUSCLES[sel.m]}</strong>: {fmt(sel.sets, 1)} sets en {fmt(sel.volume)} kg volume in {days} dagen.
                  {sel.exercises.size ? ` Oefeningen: ${[...sel.exercises].join(', ')}.` : ' Geen oefening met deze spier als hoofdspier.'}
                </p>
              )}
            </section>

            <section className="section">
              <div className="section-head"><h2>Sterk en zwak</h2></div>
              {data.ranked[0].perWeek > 0 ? (
                <dl className="facts">
                  <dt>Meest getraind</dt>
                  <dd>{data.ranked.slice(0, 3).filter((r) => r.perWeek > 0).map((r) => MUSCLES[r.m]).join(', ')}</dd>
                  <dt>Minder dan {LOW} sets per week</dt>
                  <dd>{data.ranked.filter((r) => r.perWeek < LOW).map((r) => MUSCLES[r.m]).join(', ') || 'Geen'}</dd>
                </dl>
              ) : <p className="empty">Nog geen sets in deze periode.</p>}
            </section>

            <section className="section">
              <div className="section-head"><h2>Verhoudingen</h2></div>
              {data.balance.map((b) => {
                const total = b.av + b.bv
                const pa = total ? Math.round((b.av / total) * 100) : 50
                return (
                  <div key={b.label} className="ratio">
                    <span>{b.label}</span>
                    <div className="ratio-bar" aria-hidden="true">
                      <i style={{ flex: total ? b.av : 1 }} /><i style={{ flex: total ? b.bv : 1 }} />
                    </div>
                    <div className="ratio-labels">
                      <span><b>{b.a}</b> {total ? `${pa}%` : '—'}</span>
                      <span>{total ? `${100 - pa}%` : '—'} <b>{b.b}</b></span>
                    </div>
                  </div>
                )
              })}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
