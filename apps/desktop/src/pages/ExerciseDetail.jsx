import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { MUSCLE_NAMES, muscleWeights } from '@gym/shared/muscles'
import { MUSCLES, estimate1RM, exerciseImageUrl, exerciseStats, getExercise, getExerciseHistory } from '@gym/shared'
import { dateFmt, fmt } from '../lib'
import LineChart from '../components/LineChart'
import Segmented from '../components/Segmented'
import { ChevronLeftIcon } from '../components/Icons'
import BackLink from '../components/BackLink'
import { t } from '@gym/shared/i18n'

const METRICS = [
  { value: 'oneRM', label: 'Geschatte 1RM' },
  { value: 'heaviest', label: 'Zwaarste set' },
  { value: 'volume', label: 'Volume' },
]

export default function ExerciseDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [ex, setEx] = useState(null)
  const [history, setHistory] = useState(null)
  const [metric, setMetric] = useState('oneRM')
  const [error, setError] = useState('')

  useEffect(() => {
    getExercise(id).then(setEx).catch((e) => setError(e.message))
    getExerciseHistory(user.id, id).then(setHistory).catch((e) => setError(e.message))
  }, [id, user.id])

  const stats = useMemo(() => (history ? exerciseStats(history) : null), [history])
  const points = useMemo(() => (stats ? stats.perSession.map((p) => ({ date: p.date, y: Math.round(p[metric] * 10) / 10 })) : []), [stats, metric])

  return (
    <div className="page">
      <BackLink fallback="/spieren" />
      {error && <p className="error">{error}</p>}
      {ex && (
        <header className="page-head">
          <div>
            <h1>{ex.name}</h1>
            <p>{Object.entries(muscleWeights(ex)).sort((a, b) => b[1] - a[1]).map(([m]) => MUSCLE_NAMES[m]).filter(Boolean).join(', ') || MUSCLES[ex.muscle_group]}</p>
          </div>
        </header>
      )}

      {stats && (
        <div className="detail">
          <div className="side-stack" style={{ gap: 32 }}>
            <div className="stat-row">
              <div><span>{t('Geschatte 1RM')}</span><b>{fmt(stats.oneRM, 1)}<small>kg</small></b></div>
              <div><span>{t('Zwaarste set')}</span><b>{fmt(stats.heaviest, 1)}<small>kg</small></b></div>
              <div><span>{t('Sessies')}</span><b>{stats.sessions}</b></div>
            </div>
            <section className="section">
              <div className="section-head"><h2>{t('Verloop')}</h2><Segmented label={t('Maat')} value={metric} onChange={setMetric} options={METRICS.map((m) => ({ ...m, label: t(m.label) }))} /></div>
              <LineChart points={points} unit="kg" />
            </section>
            {ex?.media_slug && (
              <section className="section">
                <div className="section-head"><h2>{t('Uitvoering')}</h2></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <img src={exerciseImageUrl(ex, 0)} alt={t('Beginpositie')} className="ex-img" style={{ width: '100%', borderRadius: 8 }} onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  <img src={exerciseImageUrl(ex, 1)} alt={t('Eindpositie')} className="ex-img" style={{ width: '100%', borderRadius: 8 }} onError={(e) => { e.currentTarget.style.display = 'none' }} />
                </div>
                {!!ex.instructions?.length && <ol style={{ margin: 0, paddingLeft: 20, color: 'var(--muted)' }}>{ex.instructions.map((s, i) => <li key={i} style={{ padding: '4px 0' }}>{s}</li>)}</ol>}
              </section>
            )}
          </div>

          <section className="section">
            <div className="section-head"><h2>{t('Geschiedenis')}</h2></div>
            {history.length ? (
              <table className="table">
                <thead><tr><th>{t('Datum')}</th><th>Sets</th><th className="right">{t('Beste 1RM')}</th></tr></thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.sessionId}>
                      <td>{dateFmt.format(h.date)}</td>
                      <td className="muted">{h.sets.map((x) => `${fmt(x.weight_kg, 1)}×${x.reps}`).join('  ')}</td>
                      <td className="right">{fmt(Math.max(...h.sets.map((x) => estimate1RM(x.weight_kg, x.reps))), 1)} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="empty">{t('Nog niet gelogd.')}</p>}
          </section>
        </div>
      )}
    </div>
  )
}
