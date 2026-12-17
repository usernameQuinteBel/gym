import Lenis from 'lenis'

// Zacht scrollen over de hele site. Uit voor wie minder beweging wil.
let lenis = null
export function startSmooth() {
  if (lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return lenis
  lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true, wheelMultiplier: 0.9 })
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf) }
  requestAnimationFrame(raf)
  return lenis
}
export function scrollToEl(el, offset = 0) {
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.2 })
  else el.scrollIntoView({ block: 'center' })
}
export function scrollTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0)
}
export const getLenis = () => lenis
