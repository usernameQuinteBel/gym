import { Fragment, useEffect, useRef, useState } from 'react'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Zet --p (0 tot 1) op elk [data-scroll] element, volgens zijn plaats in beeld.
// data-scroll="enter": 0 als de onderkant van het scherm de bovenkant raakt, 1 als het midden bereikt is.
// data-scroll="leave": 0 bovenaan, 1 als het element voor de helft weggescrold is.
export function useScrollVars() {
  useEffect(() => {
    if (reduced()) return
    let raf = 0
    const run = () => {
      raf = 0
      const vh = window.innerHeight
      document.querySelectorAll('[data-scroll]').forEach((el) => {
        const r = el.getBoundingClientRect()
        let p
        if (el.dataset.scroll === 'leave') p = -r.top / (r.height * 0.6)
        else if (el.dataset.scroll === 'through') p = (vh * 0.75 - r.top) / (r.height)
        else p = (vh - r.top) / (vh * 0.55)
        el.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3))
      })
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])
}

// Telt op van 0 naar het getal zodra het in beeld komt
export function CountUp({ to, suffix = '' }) {
  const ref = useRef(null)
  const [n, setN] = useState(reduced() ? to : 0)
  useEffect(() => {
    if (reduced()) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now(), d = 1100
      const step = (t) => { const k = Math.min(1, (t - t0) / d); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step) }
      requestAnimationFrame(step)
    }, { threshold: 0.6 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [to])
  return <strong ref={ref}>{n}{suffix}</strong>
}

// Kaart die meekantelt met de muis
export function Tilt({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null)
  const move = (e) => {
    if (reduced()) return
    const r = ref.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    ref.current.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`)
    ref.current.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`)
    ref.current.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
    ref.current.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
  }
  const leave = () => { ref.current.style.setProperty('--rx', '0deg'); ref.current.style.setProperty('--ry', '0deg') }
  return <Tag ref={ref} className={'tilt ' + className} onMouseMove={move} onMouseLeave={leave} {...rest}>{children}</Tag>
}

// Woorden van een titel die één voor één binnenkomen
export function Words({ text }) {
  const words = text.split(' ')
  return words.map((w, i) => (
    <Fragment key={i}><span className="word" style={{ '--i': i }}>{w}</span>{i < words.length - 1 ? ' ' : ''}</Fragment>
  ))
}
