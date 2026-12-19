import { useState } from 'react'
import { useTraining } from '../lib'
import Segmented from '../components/Segmented'
import WeekView from '../components/WeekView'
import { t } from '@gym/shared/i18n'

const PERIODS = [
  { value: 56, label: '8 weken' },
  { value: 84, label: '12 weken' },
  { value: 182, label: '6 maanden' },
]

// Groei per week, van jezelf of van een vriend (userId + friend, zonder coach)
export default function Growth({ userId, friend, title, subtitle, back, after }) {
  const [days, setDays] = useState(84)
  // Een week extra laden zodat de oudste week ook een "vorige keer" heeft
  const { sessions, error } = useTraining(days + 56, userId)
  const weeks = Math.round(days / 7)

  return (
    <div className="page growth-page">
      {back}
      <header className="page-head">
        <div><h1>{title ?? t('Groei')}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>
        <Segmented label={t('Periode')} value={days} onChange={setDays} options={PERIODS.map((p) => ({ ...p, label: t(p.label) }))} />
      </header>
      {error && <p className="error">{error}</p>}
      {!sessions && !error && <div className="loading"><div className="spinner" /></div>}
      {sessions && <WeekView sessions={sessions} weeks={weeks} readOnly={!!friend} />}
      {after}
    </div>
  )
}
