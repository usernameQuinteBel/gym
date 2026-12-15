import { useEffect, useState } from 'react'
import { GOAL_LABELS, parseRepRange, repRanges } from './api.js'

// Bewerkbare rep-bereiken per doel. Bewaart per rij wanneer je het veld verlaat.
// renderRow(goal, label, minInput, maxInput, error) laat elke app zijn eigen opmaak kiezen.
export default function RepRangeEditor({ profile, onSave, renderRow }) {
  const [draft, setDraft] = useState({})
  const [errors, setErrors] = useState({})

  useEffect(() => {
    const r = repRanges(profile)
    setDraft(Object.fromEntries(Object.entries(r).map(([g, [a, b]]) => [g, [String(a), String(b)]])))
  }, [profile])

  async function commit(goal) {
    const [a, b] = draft[goal]
    const { range, error } = parseRepRange(a, b)
    setErrors((e) => ({ ...e, [goal]: error ?? '' }))
    if (error) return
    const current = repRanges(profile)[goal]
    if (current[0] === range[0] && current[1] === range[1]) return
    try {
      await onSave({ rep_ranges: { ...repRanges(profile), [goal]: range } })
    } catch (err) {
      setErrors((e) => ({ ...e, [goal]: err.message }))
    }
  }

  return Object.keys(GOAL_LABELS).map((goal) => {
    if (!draft[goal]) return null
    const input = (i, label) => (
      <input inputMode="numeric" aria-label={`${GOAL_LABELS[goal]}, ${label}`} value={draft[goal][i]}
        onChange={(e) => setDraft((d) => ({ ...d, [goal]: i === 0 ? [e.target.value, d[goal][1]] : [d[goal][0], e.target.value] }))}
        onBlur={() => commit(goal)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    )
    return renderRow(goal, GOAL_LABELS[goal], input(0, 'minimum'), input(1, 'maximum'), errors[goal])
  })
}
