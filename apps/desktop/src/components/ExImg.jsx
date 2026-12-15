import { useState } from 'react'
import { exerciseImageUrl } from '@gym/shared'

// Foto van een oefening in grijstinten; zonder foto een rustig dumbbell-icoon in het midden
export default function ExImg({ exercise, size = 44, radius = 10, className = '' }) {
  const [broken, setBroken] = useState(false)
  const url = exercise?.media_slug && !broken ? exerciseImageUrl(exercise, 1) : null
  const style = { width: size, height: size, borderRadius: radius }
  if (!url) {
    return (
      <span className={'ex-thumb empty ' + className} style={style} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="45%" height="45%" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" />
        </svg>
      </span>
    )
  }
  return <img className={'ex-thumb ex-img ' + className} style={style} src={url} alt="" loading="lazy" onError={() => setBroken(true)} />
}
