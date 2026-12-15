import { useState } from 'react'
import { exerciseImageUrl } from '@gym/shared'

// Foto van een oefening in grijstinten; zonder foto de eerste letter
export default function ExImg({ exercise, size = 44, radius = 10, className = '' }) {
  const [broken, setBroken] = useState(false)
  const url = exercise?.media_slug && !broken ? exerciseImageUrl(exercise, 1) : null
  const style = { width: size, height: size, borderRadius: radius }
  if (!url) return <span className={'ex-thumb empty ' + className} style={style} aria-hidden="true">{exercise?.name?.[0]?.toUpperCase()}</span>
  return <img className={'ex-thumb ex-img ' + className} style={style} src={url} alt="" loading="lazy" onError={() => setBroken(true)} />
}
