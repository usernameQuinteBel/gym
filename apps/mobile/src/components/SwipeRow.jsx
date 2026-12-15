import { useEffect, useRef, useState } from 'react'

const ACTION = 88 // breedte van de Verwijder-knop

// Rij die je naar links veegt om Verwijder te tonen (zoals in Hevy).
// Ver doorvegen verwijdert meteen. Verticaal scrollen blijft gewoon werken.
export default function SwipeRow({ children, onDelete, label = 'Verwijder' }) {
  const [x, setX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [removing, setRemoving] = useState(false)
  const ref = useRef(null)
  const drag = useRef(null)
  const moved = useRef(false)

  // Tik buiten een open rij sluit die
  useEffect(() => {
    if (x === 0) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setX(0) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [x])

  function down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY, base: x, locked: false, id: e.pointerId }
    moved.current = false
  }

  function move(e) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.locked) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return } // scrollen
      if (Math.abs(dx) < 8) return
      d.locked = true
      moved.current = true
      setDragging(true)
      ref.current?.setPointerCapture?.(e.pointerId)
      document.activeElement?.blur?.()
    }
    const width = ref.current?.offsetWidth ?? 320
    setX(Math.min(0, Math.max(-width, d.base + dx)))
  }

  function up() {
    const d = drag.current
    drag.current = null
    if (!d?.locked) return
    setDragging(false)
    const width = ref.current?.offsetWidth ?? 320
    if (x < -width * 0.55) remove(width)
    else setX(x < -ACTION / 2 ? -ACTION : 0)
  }

  function remove(width = ref.current?.offsetWidth ?? 320) {
    setRemoving(true)
    setX(-width)
    navigator.vibrate?.(10)
    setTimeout(onDelete, 180)
  }

  return (
    <div ref={ref} className={`swipe${removing ? ' removing' : ''}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false } }}>
      <button type="button" className="swipe-action" tabIndex={x ? 0 : -1} aria-hidden={!x}
        style={{ width: Math.max(ACTION, -x), visibility: x ? 'visible' : 'hidden' }} onClick={() => remove()}>
        {label}
      </button>
      <div className={`swipe-content${dragging ? '' : ' animate'}`} style={{ transform: `translateX(${x}px)` }}>
        {children}
      </div>
    </div>
  )
}
