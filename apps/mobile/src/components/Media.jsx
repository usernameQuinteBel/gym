import { useEffect, useRef } from 'react'

// Video van de app in een vensterrand. Speelt alleen als hij in beeld is.
export function AppVideo({ src, poster, label }) {
  const ref = useRef(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }, { threshold: 0.35 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return (
    <figure className="window">
      <div className="window-bar" aria-hidden="true">
        <span className="window-title">Gym</span>
        <span className="window-ctrl"><i /><i /><i /></span>
      </div>
      <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" aria-label={label} width="1360" height="840" />
    </figure>
  )
}

export function AppShot({ src, alt }) {
  return (
    <figure className="window">
      <div className="window-bar" aria-hidden="true">
        <span className="window-title">Gym</span>
        <span className="window-ctrl"><i /><i /><i /></span>
      </div>
      <img src={src} alt={alt} loading="lazy" width="1360" height="840" />
    </figure>
  )
}

// Laat blokken zacht binnenkomen bij het scrollen
export function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
}

export const WindowsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 2.2 6.5 1.3v6.2H0zM7.3 1.2 16 0v7.5H7.3zM0 8.3h6.5v6.3L0 13.7zM7.3 8.3H16V16l-8.7-1.2z" /></svg>
)
export const ArrowIcon = () => (
  <svg className="arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
