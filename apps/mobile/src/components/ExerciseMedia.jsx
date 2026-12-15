import { useEffect, useState } from 'react'
import { exerciseImageUrl, signedImageUrl } from '@gym/shared'
import { CameraIcon, PauseIcon, PlayIcon } from './Icons'

// Gedeelde oefening: begin- en eindpositie wisselen elkaar af, zoals een korte animatie.
// Eigen oefening: je eigen foto.
export default function ExerciseMedia({ exercise }) {
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [ownUrl, setOwnUrl] = useState(null)
  const animated = Boolean(exercise.media_slug)

  useEffect(() => {
    if (!animated || !playing) return
    const id = setInterval(() => setFrame((f) => 1 - f), 1200)
    return () => clearInterval(id)
  }, [animated, playing])

  useEffect(() => {
    if (exercise.image_path) signedImageUrl(exercise.image_path).then(setOwnUrl).catch(() => setOwnUrl(null))
  }, [exercise.image_path])

  if (animated) {
    return (
      <div className="media">
        <img src={exerciseImageUrl(exercise, 0)} alt={`${exercise.name}, beginpositie`} className={frame === 0 ? '' : 'hidden'} />
        <img src={exerciseImageUrl(exercise, 1)} alt={`${exercise.name}, eindpositie`} className={frame === 1 ? '' : 'hidden'} />
        <button type="button" className="media-badge" onClick={() => setPlaying((p) => !p)}>
          {playing ? <><PauseIcon /> Pauzeer</> : <><PlayIcon /> Speel af</>}
        </button>
      </div>
    )
  }

  if (ownUrl) return <div className="media"><img src={ownUrl} alt={exercise.name} /></div>

  return (
    <div className="media empty">
      <span className="stack" style={{ alignItems: 'center' }}><CameraIcon size={28} /> Geen foto</span>
    </div>
  )
}
