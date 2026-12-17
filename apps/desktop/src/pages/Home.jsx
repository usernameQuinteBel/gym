import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { formatDuration } from '@gym/shared'
import { fineLoad, recentRecords, sessionsBetween, startOfWeek, summarize } from '@gym/shared/stats'
import { DAY, fmt, levelsFor, useTraining } from '../lib'
import MuscleViewer from '../components/MuscleViewer'
import Calendar from '../components/Calendar'
import Segmented from '../components/Segmented'
import { dateFormat, t } from '@gym/shared/i18n'

const LEGEND = ['0', '1–2', '3–5', '6–9', '10–14', '15+']
const longDate = dateFormat({ weekday: 'long', day: 'numeric', month: 'long' })

function greeting(h = new Date().getHours()) {
  return t(h < 6 ? 'Goedenacht' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond')
}

export default function Home() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [range, setRange] = useState(7)
  const { sessions, error } = useTraining(365)

  const levels = useMemo(() => {
    if (!sessions) return {}
    const part = sessionsBetween(sessions, new Date(Date.now() - range * DAY), new Date(Date.now() + DAY))
    return levelsFor(fineLoad(part), range / 7)
  }, [sessions, range])

  const week = useMemo(() => (sessions ? summarize(sessionsBetween(sessions, startOfWeek(new Date()), new Date(Date.now() + DAY))) : null), [sessions])
  const last = sessions?.at(-1)
  const lastInfo = useMemo(() => {
    if (!last) return null
    const sum = summarize([last])
    const rec = recentRecords(sessions).find((r) => r.date.getTime() === last.start.getTime())
    return { sum, rec }
  }, [last, sessions])

  return (
    <div className="page home-page">
      <header className="page-head page-head-row">
        <h1>{greeting()}{profile?.username ? `, ${profile.username}` : ''}</h1>
        <Segmented label={t('Periode')} value={range} onChange={setRange} options={[{ value: 7, label: t('7 dagen') }, { value: 30, label: t('30 dagen') }]} />
      </header>
      {error && <p className="error">{error}</p>}
      <div className="home">
        <div className="home-model">
          <MuscleViewer levels={levels} onSelect={(m) => navigate(`/spieren/${m}`)} height="calc(100vh - 150px)" autoRotate />
          <div className="viewer-legend" aria-label={t('Werksets per week, laatste {n} dagen', { n: range })}>
            <span className="legend-title">{t('Sets per week')}</span>
            {LEGEND.map((l, i) => <span key={i} className="legend-item"><i data-level={i} />{l}</span>)}
          </div>
        </div>
        <aside className="side-stack">
          <Calendar sessions={sessions} />
          <section className="section card-tight">
            <h2>{t('Deze week')}</h2>
            <div className="mini-kpis">
              <div><span className="kpi-label">Workouts</span><span className="kpi-value">{week ? week.workouts : '–'}</span></div>
              <div><span className="kpi-label">{t('Werksets')}</span><span className="kpi-value">{week ? week.sets : '–'}</span></div>
              <div><span className="kpi-label">Volume</span><span className="kpi-value">{week ? (week.volume >= 1000 ? `${fmt(week.volume / 1000, 1)} t` : `${fmt(week.volume)} kg`) : '–'}</span></div>
            </div>
          </section>
          {last && lastInfo && (
            <button type="button" className="section card-tight card-link last-card" onClick={() => navigate(`/workouts?id=${last.id}`)}>
              <h2>{t('Laatste workout')}</h2>
              <strong>{last.name} · {longDate.format(last.start)}</strong>
              <span className="muted">
                {formatDuration(last.end - last.start)} · {lastInfo.sum.sets} {t('werksets')}
                {lastInfo.rec ? ` · ${t('nieuw record')} ${lastInfo.rec.name}` : ''}
              </span>
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
