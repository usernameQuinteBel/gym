import { useMemo, useRef, useState } from 'react'
import { dateFormat, locale, t } from '@gym/shared/i18n'

const W = 640
const H = 220
const PAD = { top: 8, right: 8, bottom: 24, left: 40 }
const dayFmt = dateFormat({ day: 'numeric', month: 'short' })
const fmt = (n) => n.toLocaleString(locale(), { maximumFractionDigits: 1 })

function ticksFor(min, max) {
  if (min === max) { min -= 5; max += 5 }
  const raw = (max - min) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)
  const lo = Math.floor(min / step) * step
  const out = []
  for (let v = lo; v <= Math.ceil(max / step) * step + step / 2; v += step) out.push(Math.round(v * 100) / 100)
  return out
}

// Eén lijn met kruisdraad. points: [{ date, y }]
export default function LineChart({ points, unit }) {
  const ref = useRef(null)
  const [active, setActive] = useState(null)
  const g = useMemo(() => {
    if (!points.length) return null
    const ticks = ticksFor(Math.min(...points.map((p) => p.y)), Math.max(...points.map((p) => p.y)))
    const lo = ticks[0]
    const hi = ticks[ticks.length - 1]
    const iw = W - PAD.left - PAD.right
    const ih = H - PAD.top - PAD.bottom
    const x = (i) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw)
    const y = (v) => PAD.top + ih - ((v - lo) / (hi - lo || 1)) * ih
    const xy = points.map((p, i) => [x(i), y(p.y)])
    return { ticks, y, xy, ih, d: xy.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('') }
  }, [points])

  if (!g) return <p className="empty">{t('Nog geen gegevens.')}</p>
  const shown = points[active ?? points.length - 1]

  function onMove(e) {
    const r = ref.current.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    let best = 0
    g.xy.forEach(([gx], i) => { if (Math.abs(gx - px) < Math.abs(g.xy[best][0] - px)) best = i })
    setActive(best)
  }

  return (
    <div className="chart">
      <p className="chart-tip">{dayFmt.format(shown.date)}: <b>{fmt(shown.y)} {unit}</b></p>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${t('Verloop in')} ${unit}, ${points.length} ${t('metingen')}`} onMouseMove={onMove} onMouseLeave={() => setActive(null)}>
        {g.ticks.map((t) => (
          <g key={t}>
            <line className="gridline" x1={PAD.left} x2={W - PAD.right} y1={g.y(t)} y2={g.y(t)} />
            <text className="tick" x={PAD.left - 8} y={g.y(t) + 4} textAnchor="end">{fmt(t)}</text>
          </g>
        ))}
        {[0, points.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
          <text key={i} className="tick" x={g.xy[i][0]} y={H - 6} textAnchor={points.length === 1 ? 'middle' : i === 0 ? 'start' : 'end'}>{dayFmt.format(points[i].date)}</text>
        ))}
        <path className="line" d={g.d} />
        {points.length <= 30 && g.xy.map(([cx, cy], i) => <circle key={i} className="dot" cx={cx} cy={cy} r={4} />)}
        {active != null && <>
          <line className="cross" x1={g.xy[active][0]} x2={g.xy[active][0]} y1={PAD.top} y2={PAD.top + g.ih} />
          <circle className="dot" cx={g.xy[active][0]} cy={g.xy[active][1]} r={6} />
        </>}
      </svg>
    </div>
  )
}
