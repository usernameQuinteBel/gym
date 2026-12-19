import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { L, locale } from '@gym/shared/i18n'

// Donkere versie van een video of screenshot als de site donker staat
const HAS_DARK = new Set(['tour', 'spieren', 'schema', 'workouts', 'groei', 'app-home', 'app-spieren', 'app-groei', 'app-schema', 'app-workouts', 'app-coach', 'app-instellingen', 'app-vrienden'])
const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')
export function useDark() {
  const [dark, setDark] = useState(() => darkQuery().matches)
  useEffect(() => {
    const q = darkQuery(); const on = () => setDark(q.matches)
    q.addEventListener('change', on); return () => q.removeEventListener('change', on)
  }, [])
  return dark
}
export function themed(path, dark) {
  if (!dark || !path) return path
  const m = path.match(/^(.*\/)([^/]+)\.(mp4|webp)$/)
  return m && HAS_DARK.has(m[2]) ? `${m[1]}${m[2]}-dark.${m[3]}` : path
}

// Video van de app in een vensterrand. Speelt alleen als hij in beeld is.
// Klik erop en hij groeit uit tot bijna het hele scherm.
export function AppVideo({ src: src0, poster: poster0, label }) {
  const dark = useDark()
  const src = themed(src0, dark), poster = themed(poster0, dark)
  const ref = useRef(null)
  const fig = useRef(null)
  const [big, setBig] = useState(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }, { threshold: 0.35 })
    io.observe(v)
    return () => io.disconnect()
  }, [])
  const open = () => setBig({ rect: fig.current.getBoundingClientRect(), time: ref.current?.currentTime ?? 0 })
  return (
    <>
      <figure ref={fig} className="window zoomable" onClick={open} role="button" tabIndex={0} aria-label={`${label}, ${L('groter bekijken', 'view larger')}`}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}>
        <WindowBar />
        <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} width="1360" height="840" />
        <span className="zoom-hint" aria-hidden="true"><ExpandIcon /> {L('Groter', 'Enlarge')}</span>
      </figure>
      {big && <Lightbox src={src} poster={poster} label={label} from={big.rect} time={big.time} onClose={() => setBig(null)} />}
    </>
  )
}

function Lightbox({ src, poster, label, from, time, onClose }) {
  const box = useRef(null)
  const vid = useRef(null)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    const el = box.current
    const to = el.getBoundingClientRect()
    const anim = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (anim) el.animate([
      { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` },
      { transform: 'none' },
    ], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' })
    if (vid.current) { vid.current.currentTime = time; vid.current.play().catch(() => {}) }
    const key = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = '' }
  }, [])
  const close = () => {
    const el = box.current
    if (!el || closing) return
    setClosing(true)
    const to = el.getBoundingClientRect()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onClose()
    el.animate([
      { transform: 'none' },
      { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` },
    ], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = onClose
  }
  return createPortal(
    <div className={'lightbox' + (closing ? ' out' : '')} onClick={close} role="dialog" aria-modal="true" aria-label={label}>
      <figure ref={box} className="window lightbox-win" onClick={(e) => e.stopPropagation()}>
        <WindowBar onClose={close} />
        <video ref={vid} src={src} poster={poster} muted loop playsInline controls={false} width="1360" height="840" />
      </figure>
    </div>,
    document.body,
  )
}

function WindowBar({ onClose }) {
  return (
    <div className="window-bar">
      <span className="window-title">Gym</span>
      <span className="window-ctrl" aria-hidden={!onClose}>
        <i /><i />
        {onClose ? <button type="button" className="window-close" onClick={onClose} aria-label={L('Sluiten', 'Close')}>×</button> : <i />}
      </span>
    </div>
  )
}

const ExpandIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

export function AppShot({ src: src0, alt }) {
  const src = themed(src0, useDark())
  return (
    <figure className="window">
      <WindowBar />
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

export const LinuxIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.5c-1.6 0-2.6 1.3-2.6 3.1 0 1 .2 1.6-.4 2.6-.7 1.1-1.9 2.4-1.9 4.1 0 .6.2 1 .5 1.3-.5.3-.8.7-.6 1.1.3.6 1.4.4 2.3.6.8.2 1.5.7 2.2.7s1.3-.5 2.1-.7c.9-.2 2 0 2.3-.6.2-.4-.1-.8-.6-1.1.3-.3.5-.7.5-1.3 0-1.7-1.2-3-1.9-4.1-.6-1-.4-1.6-.4-2.6 0-1.8-1-3.1-2.5-3.1Z" fill="currentColor" /><circle cx="6.9" cy="4.6" r=".55" fill="var(--bg, #fff)" /><circle cx="9.1" cy="4.6" r=".55" fill="var(--bg, #fff)" /></svg>
)
export const WindowsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 2.2 6.5 1.3v6.2H0zM7.3 1.2 16 0v7.5H7.3zM0 8.3h6.5v6.3L0 13.7zM7.3 8.3H16V16l-8.7-1.2z" /></svg>
)
export const ArrowIcon = () => (
  <svg className="arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
