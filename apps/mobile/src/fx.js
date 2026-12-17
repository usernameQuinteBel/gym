import { useEffect } from 'react'
import { flushSync } from 'react-dom'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Interne links wisselen met een zachte overgang (View Transitions, als de browser het kan)
export function usePageTransitions(navigate) {
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest('a[href]')
      if (!a || a.target || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return
      if (!document.startViewTransition || calm()) return
      e.preventDefault()
      document.startViewTransition(() => flushSync(() => navigate(url.pathname + url.search + url.hash)))
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [navigate])
}

// Knoppen die een beetje naar de muis toe trekken, en een golf bij klikken
export function useButtonFx() {
  useEffect(() => {
    if (calm()) return
    let cur = null
    const move = (e) => {
      const b = e.target.closest?.('.btn')
      if (cur && cur !== b) { cur.style.removeProperty('--bx'); cur.style.removeProperty('--by') }
      cur = b
      if (!b || b.disabled) return
      const r = b.getBoundingClientRect()
      const x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2)
      b.style.setProperty('--bx', `${(x * 4).toFixed(2)}px`)
      b.style.setProperty('--by', `${(y * 3).toFixed(2)}px`)
    }
    const down = (e) => {
      const b = e.target.closest?.('.btn, .demo-preset, .story-dots button')
      if (!b) return
      const r = b.getBoundingClientRect()
      const s = document.createElement('span')
      s.className = 'ripple'
      const d = Math.max(r.width, r.height) * 2.2
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`
      b.appendChild(s)
      setTimeout(() => s.remove(), 650)
    }
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerdown', down)
    return () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerdown', down) }
  }, [])
}

// Balk bovenaan die toont hoe ver je op de pagina bent
export function useScrollProgress(ref) {
  useEffect(() => {
    let raf = 0
    const run = () => {
      raf = 0
      const h = document.documentElement.scrollHeight - innerHeight
      ref.current?.style.setProperty('--sp', h > 0 ? (scrollY / h).toFixed(4) : 0)
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [ref])
}
