import { useEffect, useState } from 'react'
import { parseRepRange } from './api.js'
import { t } from './i18n.js'

// Eigen doel: vrije naam en rep-bereik. Bewaart als je een veld verlaat.
// render({ nameInput, minInput, maxInput, error }) bepaalt de opmaak per app.
export default function GoalEditor({ profile, onSave, render }) {
  const [name, setName] = useState('')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setName(profile?.goal_name ?? '')
    setMin(String(profile?.goal_rep_min ?? ''))
    setMax(String(profile?.goal_rep_max ?? ''))
  }, [profile])

  async function save(changes) {
    setError('')
    try { await onSave(changes) } catch (e) { setError(e.message) }
  }

  function commitName() {
    const v = name.trim()
    if (!v) return setError(t('Geef je doel een naam.'))
    if (v !== profile.goal_name) save({ goal_name: v.slice(0, 40) })
  }

  function commitRange() {
    const { range, error: err } = parseRepRange(min, max)
    if (err) return setError(err)
    if (range[0] !== profile.goal_rep_min || range[1] !== profile.goal_rep_max) save({ goal_rep_min: range[0], goal_rep_max: range[1] })
  }

  const enter = (e) => e.key === 'Enter' && e.currentTarget.blur()
  return render({
    nameInput: <input value={name} maxLength={40} placeholder={t('Bv. Kracht en spiermassa')} aria-label={t('Doel')} onChange={(e) => setName(e.target.value)} onBlur={commitName} onKeyDown={enter} />,
    minInput: <input inputMode="numeric" value={min} aria-label="Minimum reps" onChange={(e) => setMin(e.target.value)} onBlur={commitRange} onKeyDown={enter} />,
    maxInput: <input inputMode="numeric" value={max} aria-label="Maximum reps" onChange={(e) => setMax(e.target.value)} onBlur={commitRange} onKeyDown={enter} />,
    error,
  })
}
