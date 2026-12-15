import { useEffect, useMemo, useState } from 'react'
import { listSupplementLogs, localDay, setSupplementTaken } from '@gym/shared'
import { CheckIcon } from './Icons'

const KINDS = [
  { kind: 'creatine', label: 'Creatine', flag: 'creatine_enabled' },
  { kind: 'protein', label: 'Proteïnepoeder', flag: 'protein_enabled' },
]
const dayName = new Intl.DateTimeFormat('nl-BE', { weekday: 'long' })

// Dagelijkse vinkjes voor creatine en proteïne, met de laatste 7 dagen
export default function SupplementChecks({ userId, profile }) {
  const kinds = KINDS.filter((k) => profile?.supplements_enabled && profile[k.flag])
  const [taken, setTaken] = useState(null) // Set van 'kind|dag'
  const [error, setError] = useState('')
  const today = localDay()

  useEffect(() => {
    if (!kinds.length) return
    listSupplementLogs(userId, 60)
      .then((rows) => setTaken(new Set(rows.map((r) => `${r.kind}|${r.day}`))))
      .catch((e) => setError(e.message))
  }, [userId, kinds.length])

  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return { day: localDay(d), label: dayName.format(d) }
  }), [today])

  if (!kinds.length) return null

  function streak(kind) {
    let n = 0
    const d = new Date()
    if (!taken.has(`${kind}|${localDay(d)}`)) d.setDate(d.getDate() - 1) // vandaag nog niet = reeks loopt nog
    while (taken.has(`${kind}|${localDay(d)}`)) { n++; d.setDate(d.getDate() - 1) }
    return n
  }

  async function toggle(kind) {
    const k = `${kind}|${today}`
    const on = !taken.has(k)
    setTaken((s) => { const n = new Set(s); on ? n.add(k) : n.delete(k); return n })
    try {
      await setSupplementTaken(userId, kind, today, on)
    } catch (e) {
      setError(e.message)
      setTaken((s) => { const n = new Set(s); on ? n.delete(k) : n.add(k); return n })
    }
  }

  return (
    <div className="group-block">
      <p className="group-header big">Vandaag</p>
      {error && <p className="group-footer" style={{ color: 'var(--destructive)' }}>{error}</p>}
      <ul className="group">
        {kinds.map(({ kind, label }) => {
          const done = taken?.has(`${kind}|${today}`)
          const n = taken ? streak(kind) : 0
          return (
            <li key={kind}>
              <button type="button" className="row" onClick={() => taken && toggle(kind)} aria-pressed={!!done}>
                <span className="row-main">
                  <span className="row-title">{label}</span>
                  <span className="supp-week" aria-label={`${n} ${n === 1 ? 'dag' : 'dagen'} op rij`}>
                    {week.map((w) => (
                      <span key={w.day} title={w.label} className={`supp-day${taken?.has(`${kind}|${w.day}`) ? ' on' : ''}${w.day === today ? ' today' : ''}`} />
                    ))}
                    <span className="row-sub">{n} {n === 1 ? 'dag' : 'dagen'} op rij</span>
                  </span>
                </span>
                <span className={`supp-check${done ? ' on' : ''}`}>{done && <CheckIcon />}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
