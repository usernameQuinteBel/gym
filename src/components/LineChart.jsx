import { useMemo, useRef, useState } from 'react'

const W = 340
const H = 180
const PAD = { top: 12, right: 12, bottom: 24, left: 36 }
const dayFmt = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'short' })

function niceTicks(min, max, count = 4) {
  if (min === max) { min = min * 0.9; max = max * 1.1 || 1 }
  const span = max - min
  const step0 = span / count
  const mag = 10 ** Math.floor(Math.log10(step0))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0)
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const ticks = []
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100)
  return ticks
}

// Eén lijn, één as. Aanraken of hoveren toont een kruisdraad met de waarde.
export default function LineChart({ points, unit, format = (v) => v }) {
  const svgRef = useRef(null)
  const [active, setActive] = useState(null)

  const geo = useMemo(() => {
    if (!points.length) return null
    const ys = points.map((p) => p.y)
    const ticks = niceTicks(Math.min(...ys), Math.max(...ys))
    const yMin = ticks[0]
    const yMax = ticks[ticks.length - 1]
    const iw = W - PAD.left - PAD.right
    const ih = H - PAD.top - PAD.bottom
    const x = (i) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw)
    const y = (v) => PAD.top + ih - ((v - yMin) / (yMax - yMin || 1)) * ih
    const xy = points.map((p, i) => [x(i), y(p.y)])
    const path = xy.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)},${b.toFixed(1)}`).join('')
    const area = `${path}L${xy[xy.length - 1][0].toFixed(1)},${PAD.top + ih}L${xy[0][0].toFixed(1)},${PAD.top + ih}Z`
    const labelIdx = points.length <= 1 ? [0] : [0, points.length - 1]
    return { ticks, y, xy, path, area, labelIdx, ih }
  }, [points])

  if (!geo) return <p className="chart-empty">Nog geen gegevens. Log deze oefening om je progressie te zien.</p>

  function pick(clientX) {
    const rect = svgRef.current.getBoundingClientRect()
    const px = ((clientX - rect.left) / rect.width) * W
    let best = 0
    geo.xy.forEach(([gx], i) => { if (Math.abs(gx - px) < Math.abs(geo.xy[best][0] - px)) best = i })
    setActive(best)
  }

  const shown = active ?? points.length - 1
  const p = points[shown]

  return (
    <div className="chart">
      <p className="chart-tip">
        {dayFmt.format(p.date)}: <b>{format(p.y)} {unit}</b>{active == null && points.length > 1 ? ' (laatste)' : ''}
      </p>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Progressie in ${unit}, ${points.length} sessies, van ${format(points[0].y)} tot ${format(points[points.length - 1].y)}`}
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setActive(null)}>
        <g className="grid">
          {geo.ticks.map((t) => <line key={t} x1={PAD.left} x2={W - PAD.right} y1={geo.y(t)} y2={geo.y(t)} />)}
        </g>
        <g className="axis">
          {geo.ticks.map((t) => <text key={t} x={PAD.left - 6} y={geo.y(t) + 4} textAnchor="end">{format(t)}</text>)}
          {geo.labelIdx.map((i) => (
            <text key={i} x={geo.xy[i][0]} y={H - 6} textAnchor={i === 0 && points.length > 1 ? 'start' : i === points.length - 1 && points.length > 1 ? 'end' : 'middle'}>
              {dayFmt.format(points[i].date)}
            </text>
          ))}
        </g>
        <path className="area" d={geo.area} />
        <path className="line" d={geo.path} />
        {points.length <= 24 && geo.xy.map(([cx, cy], i) => <circle key={i} className="dot" cx={cx} cy={cy} r={4} />)}
        {active != null && (
          <>
            <line className="cross" x1={geo.xy[active][0]} x2={geo.xy[active][0]} y1={PAD.top} y2={PAD.top + geo.ih} />
            <circle className="dot-active" cx={geo.xy[active][0]} cy={geo.xy[active][1]} r={6} />
          </>
        )}
      </svg>
    </div>
  )
}
