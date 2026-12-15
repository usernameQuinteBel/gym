import { useState } from 'react'
import { MUSCLES } from '@gym/shared'
import { LEVEL_LABELS } from '@gym/shared/stats'

// Eigen, vereenvoudigde figuur (viewBox 200 × 420). Elke vorm staat één keer
// voor de linkerhelft en wordt gespiegeld voor rechts.
const FRONT = [
  { m: 'shoulders', d: 'M84 70C70 67 58 74 54 88C52 98 54 106 58 111C62 101 68 93 78 88C82 82 84 76 84 70Z' },
  { m: 'chest', d: 'M98 74L86 72C80 80 76 88 69 94C66 104 70 116 80 120C88 122 96 120 98 116Z' },
  { m: 'biceps', d: 'M56 114C50 126 48 140 50 154C54 158 60 158 62 154C66 140 68 126 66 112C62 109 58 110 56 114Z' },
  { m: 'forearms', d: 'M48 162C42 179 40 196 42 213C46 217 50 217 52 213C58 196 62 179 62 162C58 159 52 159 48 162Z' },
  { m: 'abs', d: 'M98 126L87 126L86 204C90 210 95 212 98 212Z' },
  { m: 'abs', d: 'M84 128C76 131 70 141 70 157C70 176 74 192 82 204L84 204Z' },
  { m: 'quads', d: 'M82 216C72 224 68 246 68 270C68 293 72 312 78 326C84 330 92 330 96 324C98 300 100 270 99 238C98 226 92 218 82 216Z' },
  { m: 'calves', d: 'M76 344C72 361 72 381 76 400C80 404 86 404 88 400C92 381 94 361 92 344C88 340 80 340 76 344Z' },
]
const FRONT_NEUTRAL = [
  'M100 13C90 13 83 21 83 33C83 46 90 55 100 55C110 55 117 46 117 33C117 21 110 13 100 13Z',
  'M92 56L108 56L109 68L91 68Z',
  'M40 220C38 228 40 236 46 238C52 238 54 230 52 220Z',
  'M84 207C90 213 96 215 100 215L100 214L82 214Z',
  'M80 330C84 334 92 334 96 330L94 340C88 337 82 337 78 340Z',
  'M76 404C72 410 74 416 82 416L90 416C92 412 90 406 88 404Z',
]
const BACK = [
  { m: 'back', d: 'M92 56L100 56L100 96C95 82 87 77 78 72C83 66 88 60 92 56Z' },
  { m: 'shoulders', d: 'M78 72C67 70 58 76 54 88C52 98 54 106 58 111C62 101 68 93 76 89C78 83 79 77 78 72Z' },
  { m: 'back', d: 'M98 100C92 86 85 80 79 78C73 88 71 102 73 119C77 140 85 156 95 164L98 164Z' },
  { m: 'back', d: 'M98 168L89 168L86 200L98 200Z' },
  { m: 'triceps', d: 'M56 114C50 126 48 140 50 154C54 158 60 158 62 154C66 140 68 126 66 112C62 109 58 110 56 114Z' },
  { m: 'forearms', d: 'M48 162C42 179 40 196 42 213C46 217 50 217 52 213C58 196 62 179 62 162C58 159 52 159 48 162Z' },
  { m: 'glutes', d: 'M99 204L87 203C77 209 73 222 75 236C79 248 90 252 99 248Z' },
  { m: 'hamstrings', d: 'M77 254C71 276 71 300 77 324C83 328 92 328 96 322C99 298 99 274 98 254C92 256 83 256 77 254Z' },
  { m: 'calves', d: 'M75 336C69 350 69 372 75 392C81 396 88 396 90 390C94 372 94 352 90 336C86 332 79 332 75 336Z' },
]
const BACK_NEUTRAL = [
  'M100 13C90 13 83 21 83 33C83 46 90 55 100 55C110 55 117 46 117 33C117 21 110 13 100 13Z',
  'M40 220C38 228 40 236 46 238C52 238 54 230 52 220Z',
  'M78 326C84 330 92 330 96 326L94 334C88 331 82 331 78 334Z',
  'M74 396C70 404 72 414 80 416L90 416C92 410 91 402 89 396Z',
]
const MIRROR = 'translate(200 0) scale(-1 1)'

function Figure({ parts, neutral, label, levelOf, hover, setHover, tooltipFor }) {
  return (
    <figure className="body-figure">
      <svg viewBox="0 0 200 420" role="img" aria-label={`Lichaam ${label}`}>
        {[null, MIRROR].map((t) => (
          <g key={t ?? 'l'} transform={t ?? undefined}>
            {neutral.map((d, i) => <path key={i} d={d} className="body-neutral" />)}
            {parts.map((p, i) => (
              <path key={i} d={p.d} className={'body-muscle' + (hover === p.m ? ' hovered' : '')}
                data-level={levelOf(p.m)}
                onMouseEnter={() => setHover(p.m)} onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(p.m)} onBlur={() => setHover(null)}
                tabIndex={t ? -1 : 0} aria-label={tooltipFor(p.m)} />
            ))}
          </g>
        ))}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

// load: { muscle: { sets, ... } }, weeks: aantal weken in de periode
export default function BodyMap({ load, weeks, compact = false, onSelect }) {
  const [hover, setHover] = useState(null)
  const perWeek = (m) => (load[m]?.sets ?? 0) / weeks
  const levelOf = (m) => {
    const v = perWeek(m)
    if (v <= 0) return 0
    if (v < 3) return 1
    if (v < 6) return 2
    if (v < 10) return 3
    if (v < 15) return 4
    return 5
  }
  const fmt = (n) => n.toLocaleString('nl-BE', { maximumFractionDigits: 1 })
  const tooltipFor = (m) => `${MUSCLES[m]}: ${fmt(perWeek(m))} sets per week`

  return (
    <div className={'body-map' + (compact ? ' compact' : '')} onClick={() => hover && onSelect?.(hover)}>
      <div className="body-figures">
        <Figure parts={FRONT} neutral={FRONT_NEUTRAL} label="Voorkant" levelOf={levelOf} hover={hover} setHover={setHover} tooltipFor={tooltipFor} />
        <Figure parts={BACK} neutral={BACK_NEUTRAL} label="Achterkant" levelOf={levelOf} hover={hover} setHover={setHover} tooltipFor={tooltipFor} />
      </div>
      <p className="body-readout" aria-live="polite">
        {hover ? <><strong>{MUSCLES[hover]}</strong> {fmt(perWeek(hover))} sets per week · {fmt(load[hover]?.sets ?? 0)} in totaal</> : 'Wijs een spier aan voor details'}
      </p>
      {!compact && (
        <div className="legend" aria-label="Legende">
          {LEVEL_LABELS.map((l, i) => (
            <span key={i} className="legend-item"><i data-level={i} />{l}</span>
          ))}
          <span className="legend-note">per week</span>
        </div>
      )}
    </div>
  )
}
