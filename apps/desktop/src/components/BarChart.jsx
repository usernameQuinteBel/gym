import { useState } from 'react'
import { dateFormat, locale, t } from '@gym/shared/i18n'

const PAD = { top: 8, right: 0, bottom: 24, left: 32 }
const weekFmt = dateFormat({ day: 'numeric', month: 'short' })

// Eén reeks staven per week. Wijs een staaf aan voor de exacte waarde.
export default function BarChart({ data, valueLabel = 'sets', height = 200, width = 640 }) {
  const H = height
  const W = width
  const [active, setActive] = useState(null)
  const max = Math.max(4, ...data.map((d) => d.value))
  const step = max <= 8 ? 2 : max <= 20 ? 5 : 10
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step)
  const iw = W - PAD.left - PAD.right
  const ih = H - PAD.top - PAD.bottom
  const slot = iw / data.length
  const bw = Math.min(28, slot - 6)
  const y = (v) => PAD.top + ih - (v / top) * ih
  const fmt = (n) => n.toLocaleString(locale(), { maximumFractionDigits: 1 })
  const shown = data[active ?? data.length - 1]

  // Staaf met afgeronde bovenkant, vlak op de basislijn
  const barPath = (x, v) => {
    const h = Math.max(0, (v / top) * ih)
    if (h < 1) return ''
    const r = Math.min(4, h, bw / 2)
    const yt = PAD.top + ih - h
    const yb = PAD.top + ih
    return `M${x} ${yb}V${yt + r}Q${x} ${yt} ${x + r} ${yt}H${x + bw - r}Q${x + bw} ${yt} ${x + bw} ${yt + r}V${yb}Z`
  }

  return (
    <div className="chart">
      <p className="chart-tip">
        {t('Week van')} {weekFmt.format(shown.week)}: <b>{fmt(shown.value)} {valueLabel}</b>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${valueLabel} ${t('per week')}, ${data.length} ${t('weken')}`} onMouseLeave={() => setActive(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="gridline" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="tick" x={PAD.left - 8} y={y(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD.left + i * slot + (slot - bw) / 2
          return (
            <g key={i}>
              <path className={'bar' + (active != null && active !== i ? ' dim' : '')} d={barPath(x, d.value)} />
              <rect className="hit" x={PAD.left + i * slot} y={PAD.top} width={slot} height={ih} onMouseEnter={() => setActive(i)} />
              {(i === 0 || i === data.length - 1 || i % 4 === 0) && (
                <text className="tick" x={x + bw / 2} y={H - 6} textAnchor="middle">{weekFmt.format(d.week)}</text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
