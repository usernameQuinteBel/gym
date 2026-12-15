import { useState } from 'react'
import Sheet from './Sheet'
import { CheckIcon, ChevronUpDownIcon } from './Icons'

// Vervangt een dropdown: een rij met de huidige waarde, die een lijst met vinkjes opent.
// options: [{ value, label, sub }]
export default function PickerRow({ label, value, options, onChange, placeholder = 'Kies' }) {
  const [open, setOpen] = useState(false)
  const current = options.find((o) => o.value === value)

  return (
    <>
      <button type="button" className="row" onClick={() => setOpen(true)}>
        <span className="row-main"><span className="row-title">{label}</span></span>
        <span className="row-value">{current?.label ?? placeholder}</span>
        <ChevronUpDownIcon className="row-chevron" />
      </button>

      <Sheet open={open} title={label} onClose={() => setOpen(false)} compact>
        <ul className="group">
          {options.map((o) => (
            <li key={String(o.value)}>
              <button type="button" className="row" onClick={() => { onChange(o.value); setOpen(false) }}>
                <span className="row-main">
                  <span className="row-title">{o.label}</span>
                  {o.sub && <span className="row-sub">{o.sub}</span>}
                </span>
                {o.value === value && <CheckIcon className="row-check" />}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  )
}
