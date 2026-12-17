import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MUSCLES } from '@gym/shared'
import { MUSCLE_LIST } from '@gym/shared/muscles'
import { fineLoad, fineStrengthChange } from '@gym/shared/stats'
import { RANGES, fmt, levelsFor, useTraining } from '../lib'
import Segmented from '../components/Segmented'
import MuscleViewer from '../components/MuscleViewer'
import { t } from '@gym/shared/i18n'

// Drie kolommen zoals in Figma (02 Spieren); kaarten zo hoog als hun inhoud
const COLUMNS = [
  ['chest', 'shoulders', 'back'],
  ['biceps', 'triceps', 'forearms', 'abs', 'glutes'],
  ['quads', 'adductors', 'hamstrings', 'calves', 'neck'],
]

export default function Muscles() {
  const navigate = useNavigate()
  const [days, setDays] = useState(7)
  const [hover, setHover] = useState(null)
  const { sessions, error } = useTraining(days)
  const weeks = days / 7

  const d = useMemo(() => {
    if (!sessions) return null
    const load = fineLoad(sessions)
    const change = fineStrengthChange(sessions)
    const rows = MUSCLE_LIST.map((m) => ({ ...m, perWeek: load[m.id].sets / weeks, change: change[m.id]?.pct }))
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]))
    const max = Math.max(1, ...rows.map((r) => r.perWeek))
    return { rows, byId, max, levels: levelsFor(load, weeks) }
  }, [sessions, weeks])

  const open = (id) => navigate(`/spieren/${id}`)
  const describe = (id) => {
    const r = d?.byId[id]
    if (!r) return null
    const sets = t('{n} sets per week', { n: fmt(r.perWeek, 1) })
    return r.change == null ? sets : `${sets} · ${t('kracht')} ${r.change > 0 ? '+' : ''}${fmt(r.change, 1)}%`
  }

  return (
    <div className="page">
      <header className="page-head page-head-row">
        <h1>{t('Spieren')}</h1>
        <Segmented label={t('Periode')} value={days} onChange={setDays} options={RANGES.filter((r) => r.days <= 30).map((r) => ({ value: r.days, label: t(r.label) }))} />
      </header>

      {error && <p className="error">{error}</p>}
      {!d && !error && <div className="loading"><div className="spinner" /></div>}

      {d && (
        <div className="muscles-layout">
          <MuscleViewer levels={d.levels} highlight={hover} onHover={setHover} onSelect={open} describe={describe} height="calc(100vh - 160px)" />
          <div className="muscle-groups">
            {COLUMNS.map((col, i) => (
              <div key={i} className="muscle-col">
                {col.map((g) => {
                  const rows = d.rows.filter((r) => r.group === g)
                  if (!rows.length) return null
                  return (
                    <section key={g} className="muscle-group">
                      <h2>{MUSCLES[g]}</h2>
                      {rows.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className={`muscle-row${hover === r.id ? ' active' : ''}`}
                          onClick={() => open(r.id)}
                          onMouseEnter={() => setHover(r.id)}
                          onMouseLeave={() => setHover(null)}
                          onFocus={() => setHover(r.id)}
                          onBlur={() => setHover(null)}
                        >
                          <span className="nm" title={r.name}>{r.name}</span>
                          <span className="meter"><i style={{ width: `${(r.perWeek / d.max) * 100}%` }} /></span>
                          <span className="val">{fmt(r.perWeek, 1)}</span>
                        </button>
                      ))}
                    </section>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
