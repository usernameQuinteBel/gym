import { useState } from 'react'
import { useTraining } from '../lib'
import Segmented from '../components/Segmented'
import WeekView from '../components/WeekView'
import MonthView from '../components/MonthView'
import { t } from '@gym/shared/i18n'

// Groei per week of per maand, van jezelf of van een vriend (userId + friend, zonder coach)
export default function Growth({ userId, friend, title, subtitle, back, after }) {
  const [span, setSpan] = useState('week')
  // Genoeg geschiedenis voor 12 weken of 12 maanden, plus de periode ervoor om mee te vergelijken
  const { sessions, error } = useTraining(span === 'week' ? 12 * 7 + 56 : 13 * 31 + 31, userId)

  return (
    <div className="page growth-page">
      {back}
      <header className="page-head">
        <div><h1>{title ?? t('Groei')}</h1>{subtitle && <p className="muted">{subtitle}</p>}</div>
        <Segmented label={t('Periode')} value={span} onChange={setSpan} options={[{ value: 'week', label: t('1 week') }, { value: 'month', label: t('1 maand') }]} />
      </header>
      {error && <p className="error">{error}</p>}
      {!sessions && !error && <div className="loading"><div className="spinner" /></div>}
      {sessions && (span === 'week' ? <WeekView sessions={sessions} weeks={12} readOnly={!!friend} /> : <MonthView sessions={sessions} />)}
      {after}
    </div>
  )
}
