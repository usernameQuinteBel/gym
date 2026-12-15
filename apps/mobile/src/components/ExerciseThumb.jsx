import { useEffect, useState } from 'react'
import { exerciseImageUrl, signedImageUrl } from '@gym/shared'

export default function ExerciseThumb({ exercise }) {
  const [url, setUrl] = useState(() => exerciseImageUrl(exercise, 1))

  useEffect(() => {
    let alive = true
    if (exercise?.media_slug) setUrl(exerciseImageUrl(exercise, 1))
    else if (exercise?.image_path) signedImageUrl(exercise.image_path).then((u) => alive && setUrl(u)).catch(() => {})
    else setUrl(null)
    return () => { alive = false }
  }, [exercise?.media_slug, exercise?.image_path])

  if (!url) return <span className="thumb placeholder" aria-hidden="true">{exercise?.name?.[0]?.toUpperCase()}</span>
  return <img className="thumb" src={url} alt="" loading="lazy" />
}
