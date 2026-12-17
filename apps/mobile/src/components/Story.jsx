import { useEffect, useRef, useState } from 'react'
import { scrollToEl } from '../smooth'
import { themed, useDark } from './Media'
import { L, locale } from '@gym/shared/i18n'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function WindowBar() {
  return (
    <div className="window-bar" aria-hidden="true">
      <span className="window-title">Gym</span>
      <span className="window-ctrl"><i /><i /><i /></span>
    </div>
  )
}

// Sectie die vastblijft terwijl het venster vanzelf uitgroeit tot de volle breedte
export function Showcase({ src: src0, poster: poster0, label, title, text }) {
  const dark = useDark()
  const src = themed(src0, dark), poster = themed(poster0, dark)
  const sec = useRef(null)
  const vid = useRef(null)
  useEffect(() => {
    const el = sec.current
    if (reduced()) { el.style.setProperty('--p', 1); return }
    let raf = 0
    const run = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const span = r.height - window.innerHeight
      const p = Math.max(0, Math.min(1, -r.top / Math.max(1, span * 0.7)))
      el.style.setProperty('--p', p.toFixed(3))
      const v = vid.current
      if (v) { const vis = r.top < window.innerHeight && r.bottom > 0; if (vis && v.paused) v.play().catch(() => {}); if (!vis && !v.paused) v.pause() }
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])
  return (
    <section ref={sec} className="showcase">
      <div className="showcase-pin">
        <div className="showcase-head">
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <figure className="window showcase-win">
          <WindowBar />
          <video ref={vid} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} width="1360" height="840" />
        </figure>
      </div>
    </section>
  )
}

// Tekststappen links, één groot venster rechts dat vanzelf van video wisselt
export function Story({ steps: steps0 }) {
  const dark = useDark()
  const steps = steps0.map((s) => ({ ...s, video: themed(s.video, dark), poster: themed(s.poster, dark) }))
  const [active, setActive] = useState(0)
  const items = useRef([])
  const vids = useRef([])
  const wrap = useRef(null)
  const inline = useRef([])

  // Op smalle schermen staat elke video onder zijn tekst; die speelt alleen als hij in beeld is
  useEffect(() => {
    if (reduced()) return
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause()
    }), { threshold: 0.4 })
    inline.current.forEach((v) => v && io.observe(v))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(Number(e.target.dataset.i)) })
    }, { rootMargin: '-45% 0px -45% 0px' })
    items.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (reduced()) return
    const io = new IntersectionObserver(([e]) => {
      vids.current.forEach((v, i) => {
        if (!v) return
        if (e.isIntersecting && i === active) v.play().catch(() => {}); else v.pause()
      })
    }, { threshold: 0.1 })
    io.observe(wrap.current)
    return () => io.disconnect()
  }, [active])

  useEffect(() => {
    const v = vids.current[active]
    if (!v) return
    const s = steps[active].start ?? 0
    try { v.currentTime = s } catch { /* nog niet geladen */ }
    if (!reduced()) v.play().catch(() => {})
  }, [active, dark])

  const go = (i) => { const el = items.current[i]; if (el) scrollToEl(el, -(window.innerHeight / 2 - el.offsetHeight / 2)) }

  return (
    <section ref={wrap} className="story">
      <div className="story-steps">
        {steps.map((s, i) => (
          <article key={s.title} ref={(el) => (items.current[i] = el)} data-i={i} className={'story-step' + (i === active ? ' on' : '')}>
            <span className="story-num">{String(i + 1).padStart(2, '0')}</span>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <figure className="window story-inline">
              <WindowBar />
              <video ref={(el) => (inline.current[i] = el)} src={s.video} poster={s.poster} muted loop playsInline preload="none" aria-label={s.label} width="1360" height="840" />
            </figure>
          </article>
        ))}
      </div>
      <div className="story-media">
        <div className="story-sticky">
          <figure className="window story-win">
            <WindowBar />
            <div className="story-stage">
              {steps.map((s, i) => (
                <video key={s.title} ref={(el) => (vids.current[i] = el)} className={i === active ? 'on' : ''}
                  src={s.video} poster={s.poster} muted loop playsInline preload="auto" aria-label={s.label} width="1360" height="840" />
              ))}
            </div>
          </figure>
          <div className="story-dots" role="tablist" aria-label={L('Onderdelen', 'Parts')}>
            {steps.map((s, i) => (
              <button key={s.title} type="button" role="tab" aria-selected={i === active} className={i === active ? 'on' : ''} onClick={() => go(i)}>
                <span>{s.short}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
