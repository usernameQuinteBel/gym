import { useMemo, useState } from 'react'
import { dateFormat, t, getLang } from '@gym/shared/i18n'

const monthFmt = dateFormat({ month: 'long', year: 'numeric' })
const DAYS = () => (getLang() === 'en' ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'])
const key = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

// Maandkalender; dagen met een workout zijn gevuld
export default function Calendar({ sessions }) {
  const [offset, setOffset] = useState(0)
  const [picked, setPicked] = useState(null)

  const byDay = useMemo(() => {
    const m = new Map()
    for (const s of sessions ?? []) {
      const k = key(s.start)
      m.set(k, [...(m.get(k) ?? []), s])
    }
    return m
  }, [sessions])

  const today = new Date()
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))]
  const count = cells.filter((d) => d && byDay.has(key(d))).length
  const pickedSessions = picked ? byDay.get(picked) : null

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button type="button" className="btn btn-plain icon" onClick={() => { setOffset((o) => o - 1); setPicked(null) }} aria-label={t('Vorige maand')}>‹</button>
        <span className="calendar-title">{monthFmt.format(first)} <span className="muted">· {count}</span></span>
        <button type="button" className="btn btn-plain icon" onClick={() => { setOffset((o) => o + 1); setPicked(null) }} disabled={offset >= 0} aria-label={t('Volgende maand')}>›</button>
      </div>
      <div className="calendar-grid" role="grid">
        {DAYS().map((d) => <span key={d} className="calendar-dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const k = key(d)
          const list = byDay.get(k)
          const isToday = k === key(today)
          return (
            <button key={i} type="button" disabled={!list}
              className={'calendar-day' + (list ? ' trained' : '') + (isToday ? ' today' : '') + (picked === k ? ' picked' : '')}
              title={list?.map((s) => s.name).join(', ')}
              onClick={() => setPicked(picked === k ? null : k)}>
              {d.getDate()}
            </button>
          )
        })}
      </div>
      {pickedSessions && (
        <ul className="calendar-list">
          {pickedSessions.map((s) => <li key={s.id}><b>{s.name}</b> <span className="muted">{s.exercise_logs.map((l) => l.exercises.name).join(', ')}</span></li>)}
        </ul>
      )}
    </div>
  )
}
