import { useEffect, useRef, useState } from 'react'
import { MUSCLE_LIST } from '@gym/shared/muscles'
import MuscleViewer from './MuscleViewer'

// Voorbeeldweken: per spiergroep een niveau van 0 (niets) tot 5 (veel)
const PRESETS = [
  { id: 'push', label: 'Na een pushdag', note: 'Borst, voorste schouders en triceps', groups: { chest: 5, shoulders: 3, triceps: 4 }, muscles: { delt_front: 5, delt_side: 3, delt_rear: 0, serratus: 2 } },
  { id: 'pull', label: 'Na een pulldag', note: 'Rug, biceps en achterste schouders', groups: { back: 5, biceps: 4, forearms: 2 }, muscles: { delt_rear: 4, erectors: 2 } },
  { id: 'legs', label: 'Na een benendag', note: 'Quadriceps, hamstrings, bilspieren en kuiten', groups: { quads: 5, hamstrings: 4, glutes: 4, calves: 3, adductors: 2, abs: 1 } },
  { id: 'week', label: 'Een volle week', note: 'Push, pull en benen samen: zie wat achterblijft', groups: { chest: 4, back: 5, shoulders: 3, biceps: 4, triceps: 3, quads: 4, hamstrings: 3, glutes: 3, calves: 1, abs: 1, forearms: 1 }, muscles: { delt_rear: 1, serratus: 1 } },
]

function levelsOf(p) {
  const out = {}
  for (const m of MUSCLE_LIST) out[m.id] = p.muscles?.[m.id] ?? p.groups[m.group] ?? 0
  return out
}
const WORDS = ['niets', 'heel weinig', 'weinig', 'goed', 'veel', 'heel veel']

export default function BodyDemo() {
  const [pi, setPi] = useState(3)
  const [auto, setAuto] = useState(true)
  const p = PRESETS[pi]
  const levels = levelsOf(p)
  const timer = useRef(0)

  // Zolang je niets kiest, wisselt het voorbeeld vanzelf
  useEffect(() => {
    if (!auto || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    timer.current = setInterval(() => setPi((i) => (i + 1) % PRESETS.length), 4200)
    return () => clearInterval(timer.current)
  }, [auto])

  return (
    <div className="demo">
      <div className="demo-viewer">
        <MuscleViewer levels={levels} autoRotate zoom={false} height="100%" describe={(m) => `Dit voorbeeld: ${WORDS[levels[m] ?? 0]}`} />
        <span className="demo-hint">Sleep om te draaien · wijs een spier aan</span>
      </div>
      <div className="demo-side">
        <div className="demo-presets" role="tablist" aria-label="Voorbeelden">
          {PRESETS.map((x, i) => (
            <button key={x.id} type="button" role="tab" aria-selected={i === pi} className={'demo-preset' + (i === pi ? ' on' : '') + (i === pi && auto ? ' auto' : '')}
              onClick={() => { setAuto(false); setPi(i) }}>
              <strong>{x.label}</strong>
              <span>{x.note}</span>
              <i aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="demo-legend" aria-hidden="true">
          <span>Minder</span>
          {[0, 1, 2, 3, 4, 5].map((i) => <b key={i} style={{ background: `var(--lvl-${i})` }} />)}
          <span>Meer sets</span>
        </div>
      </div>
    </div>
  )
}
