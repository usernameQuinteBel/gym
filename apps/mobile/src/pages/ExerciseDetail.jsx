import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { MUSCLE_NAMES, muscleWeights } from '@gym/shared/muscles'
import { EQUIPMENT, MUSCLES, deleteExercise, exerciseStats, formatKg, getExercise, getExerciseHistory } from '@gym/shared'
import NavBar from '../components/NavBar'
import ErrorBanner from '../components/Banner'
import ExerciseMedia from '../components/ExerciseMedia'
import LineChart from '../components/LineChart'
import ActionSheet from '../components/ActionSheet'
import ConfirmDialog from '../components/ConfirmDialog'
import { EllipsisIcon } from '../components/Icons'

const LEVEL = { beginner: 'Beginner', intermediate: 'Gevorderd', expert: 'Expert' }
const METRICS = [
  { key: 'oneRM', label: '1RM', unit: 'kg' },
  { key: 'heaviest', label: 'Zwaarste', unit: 'kg' },
  { key: 'volume', label: 'Volume', unit: 'kg' },
]
const dateFmt = new Intl.DateTimeFormat('nl-BE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const round = (n) => Math.round(n * 10) / 10

export default function ExerciseDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [exercise, setExercise] = useState(null)
  const [history, setHistory] = useState(null)
  const [tab, setTab] = useState('stats')
  const [metric, setMetric] = useState('oneRM')
  const [menu, setMenu] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getExercise(id).then(setExercise).catch((e) => setError(e.message))
    getExerciseHistory(user.id, id).then(setHistory).catch((e) => setError(e.message))
  }, [id, user.id])

  const stats = useMemo(() => (history ? exerciseStats(history) : null), [history])
  const m = METRICS.find((x) => x.key === metric)
  const points = useMemo(() => (stats ? stats.perSession.map((p) => ({ date: p.date, y: round(p[metric]) })) : []), [stats, metric])
  const own = exercise && !exercise.is_common && exercise.created_by === user.id

  async function handleDelete() {
    setBusy(true)
    try {
      await deleteExercise(id)
      navigate('/exercises', { replace: true })
    } catch (e) {
      setError(e.message)
      setBusy(false)
      setConfirmDelete(false)
    }
  }

  return (
    <>
      <NavBar backLabel="Terug"
        right={own && <button type="button" className="icon-btn" onClick={() => setMenu(true)} aria-label="Meer acties"><EllipsisIcon /></button>} />

      <ErrorBanner>{error}</ErrorBanner>
      {!exercise && !error && <div className="center-screen"><div className="spinner" /></div>}

      {exercise && (
        <>
          <header className="page-head">
            <h1 className="large-title" style={{ fontSize: 28 }}>{exercise.name}</h1>
            <p className="muscle-line">
              {(() => {
                const w = Object.entries(muscleWeights(exercise)).sort((a, b) => b[1] - a[1])
                const main = w.filter(([, v]) => v >= 0.5).map(([m]) => MUSCLE_NAMES[m])
                const help = w.filter(([, v]) => v < 0.5).map(([m]) => MUSCLE_NAMES[m]?.toLowerCase())
                return <>
                  <span><strong>{main.join(', ') || MUSCLES[exercise.muscle_group]}</strong></span>
                  {help.length > 0 && <span>ook {help.join(', ')}</span>}
                </>
              })()}
              <span className="meta-line">
                {exercise.equipment && <span>{EQUIPMENT[exercise.equipment] ?? exercise.equipment}</span>}
                {exercise.level && <span>{LEVEL[exercise.level]}</span>}
                {!exercise.is_common && <span>Alleen jij</span>}
              </span>
            </p>
          </header>

          <ExerciseMedia exercise={exercise} />

          <div className="segmented" role="tablist">
            {[['stats', 'Statistieken'], ['how', 'Uitleg'], ['history', 'Geschiedenis']].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'selected' : ''} onClick={() => setTab(key)}>
                {label}
              </button>
            ))}
          </div>

          {tab === 'stats' && stats && (
            <>
              <div className="chart-card">
                <div className="segmented">
                  {METRICS.map((x) => (
                    <button key={x.key} type="button" className={metric === x.key ? 'selected' : ''} onClick={() => setMetric(x.key)}>{x.label}</button>
                  ))}
                </div>
                <div className="chart-head">
                  <span className="chart-big">{formatKg(round(stats[metric === 'volume' ? 'bestVolume' : metric]))}<small>{m.unit}</small></span>
                  <span className="footnote">beste ooit</span>
                </div>
                <LineChart points={points} unit={m.unit} format={(v) => formatKg(v)} />
              </div>

              <div className="stat-grid">
                <div className="stat"><span className="stat-label">Zwaarste gewicht</span><span className="stat-value">{formatKg(stats.heaviest)}<small>kg</small></span></div>
                <div className="stat"><span className="stat-label">Geschatte 1RM</span><span className="stat-value">{formatKg(round(stats.oneRM))}<small>kg</small></span></div>
                <div className="stat">
                  <span className="stat-label">Beste set</span>
                  <span className="stat-value">{stats.bestSet ? <>{formatKg(stats.bestSet.weight_kg)}<small>kg × {stats.bestSet.reps}</small></> : '—'}</span>
                </div>
                <div className="stat"><span className="stat-label">Sessies</span><span className="stat-value">{stats.sessions}</span></div>
                <div className="stat"><span className="stat-label">Beste volume</span><span className="stat-value">{formatKg(Math.round(stats.bestVolume))}<small>kg</small></span></div>
                <div className="stat"><span className="stat-label">Totaal reps</span><span className="stat-value">{formatKg(stats.totalReps)}</span></div>
              </div>
              <p className="group-footer">1RM is een schatting op basis van je zwaarste sets (formule van Epley). Opwarmsets tellen niet mee.</p>
            </>
          )}

          {tab === 'how' && (
            <div className="group-block">
              {exercise.instructions?.length ? (
                <ol className="group steps">{exercise.instructions.map((step, i) => <li key={i}>{step}</li>)}</ol>
              ) : (
                <p className="group-footer">{own ? 'Nog geen uitleg. Tik op ··· en kies Bewerk om stappen toe te voegen.' : 'Nog geen uitleg voor deze oefening.'}</p>
              )}
              {exercise.is_common && <p className="group-footer">Beelden: Free Exercise DB (public domain).</p>}
            </div>
          )}

          {tab === 'history' && history && (
            history.length ? (
              history.map((h) => (
                <div className="group-block" key={h.sessionId}>
                  <p className="group-header">{h.name} · {dateFmt.format(h.date)}</p>
                  <ul className="group">
                    {h.sets.map((x, i) => (
                      <li key={i}>
                        <div className="row history-set">
                          <span className="n">{x.set_type === 'warmup' ? 'W' : x.set_type === 'failure' ? 'F' : x.set_type === 'drop' ? 'D' : i + 1}</span>
                          <span className="row-main">{formatKg(x.weight_kg)} kg × {x.reps}</span>
                          <span className="row-value">1RM {formatKg(round(Math.max(0, (Number(x.weight_kg) || 0) * (1 + Math.min(x.reps, 12) / 30))))}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            ) : <p className="row-empty">Je hebt deze oefening nog niet gelogd.</p>
          )}
        </>
      )}

      <ActionSheet open={menu} onCancel={() => setMenu(false)} actions={[
        { label: 'Bewerk oefening', onClick: () => navigate(`/exercises/${id}/edit`) },
        { label: 'Verwijder oefening', destructive: true, onClick: () => { setMenu(false); setConfirmDelete(true) } },
      ]} />
      <ConfirmDialog open={confirmDelete} title="Oefening verwijderen?" danger busy={busy}
        text="Dit kan alleen als ze niet meer in een routine of sessie zit." confirmLabel="Verwijder oefening"
        onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)} />
    </>
  )
}
