import { useLayoutEffect, useRef, useState } from 'react'

// Gesegmenteerde knop met een keuzeblokje dat naar de gekozen optie glijdt
export default function Segmented({ options, value, onChange, label }) {
  const ref = useRef(null)
  const [pill, setPill] = useState(null)

  useLayoutEffect(() => {
    const el = ref.current?.querySelector('button.selected')
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth })
  }, [value, options.length])

  return (
    <div className="segmented" role="radiogroup" aria-label={label} ref={ref}>
      {pill && <span className="segmented-pill" style={{ transform: `translateX(${pill.left}px)`, width: pill.width }} aria-hidden="true" />}
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          className={value === o.value ? 'selected' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
