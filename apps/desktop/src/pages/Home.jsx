import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { fineLoad, sessionsBetween } from '@gym/shared/stats'
import { DAY, levelsFor, useTraining } from '../lib'
import MuscleViewer from '../components/MuscleViewer'
import Calendar from '../components/Calendar'

const LEGEND = ['0', '1–2', '3–5', '6–9', '10–14', '15+']

export default function Home() {
  const navigate = useNavigate()
  const { sessions, error } = useTraining(365)

  const levels = useMemo(() => {
    if (!sessions) return {}
    const last30 = sessionsBetween(sessions, new Date(Date.now() - 30 * DAY), new Date(Date.now() + DAY))
    return levelsFor(fineLoad(last30), 30 / 7)
  }, [sessions])

  return (
    <div className="page" style={{ maxWidth: 1280 }}>
      {error && <p className="error">{error}</p>}
      <div className="home">
        <div style={{ position: 'relative' }}>
          <MuscleViewer levels={levels} onSelect={(m) => navigate(`/spieren/${m}`)} height="calc(100vh - 64px)" autoRotate />
          <div className="viewer-legend" aria-label="Werksets per week, laatste 30 dagen">
            <span className="legend-title">Sets per week</span>
            {LEGEND.map((l, i) => <span key={i} className="legend-item"><i data-level={i} />{l}</span>)}
          </div>
        </div>
        <aside className="side-stack">
          <Calendar sessions={sessions} />
        </aside>
      </div>
    </div>
  )
}
