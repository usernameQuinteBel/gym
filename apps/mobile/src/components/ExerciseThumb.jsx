import { useEffect, useState } from 'react'
import { exerciseImageUrl, signedImageUrl } from '@gym/shared'

// Miniatuur van een oefening. Met onClick wordt het een knop (bv. om de uitleg te openen).
export default function ExerciseThumb({ exercise, onClick }) {
  const [url, setUrl] = useState(() => exerciseImageUrl(exercise, 1))
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    let alive = true
    setBroken(false)
    if (exercise?.media_slug) setUrl(exerciseImageUrl(exercise, 1))
    else if (exercise?.image_path) signedImageUrl(exercise.image_path).then((u) => alive && setUrl(u)).catch(() => {})
    else setUrl(null)
    return () => { alive = false }
  }, [exercise?.media_slug, exercise?.image_path])

  const img = url && !broken
    ? <img className="thumb" src={url} alt="" loading="lazy" onError={() => setBroken(true)} />
    : <span className="thumb placeholder" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" /></svg>
      </span>

  if (!onClick) return img
  return (
    <button type="button" className="thumb-btn" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(exercise) }}
      aria-label={`Uitleg over ${exercise?.name}`}>
      {img}
      <span className="thumb-info" aria-hidden="true">i</span>
    </button>
  )
}
