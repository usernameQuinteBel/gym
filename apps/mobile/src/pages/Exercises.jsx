import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listExercises, MUSCLES } from '@gym/shared'
import PickerRow from '../components/Picker'
import ErrorBanner from '../components/Banner'
import NavBar from '../components/NavBar'
import ExerciseThumb from '../components/ExerciseThumb'
import { ChevronRightIcon, PlusIcon, SearchIcon } from '../components/Icons'

const muscleOptions = [{ value: '', label: 'Alle spiergroepen' }, ...Object.entries(MUSCLES).map(([value, label]) => ({ value, label }))]

export default function Exercises() {
  const [exercises, setExercises] = useState(null)
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { listExercises().then(setExercises).catch((e) => setError(e.message)) }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (exercises ?? []).filter((e) => (!muscle || e.muscle_group === muscle) && (!q || e.name.toLowerCase().includes(q)))
  }, [exercises, query, muscle])

  const sections = [['Mijn oefeningen', filtered.filter((e) => !e.is_common)], ['Alle oefeningen', filtered.filter((e) => e.is_common)]]

  return (
    <>
      <NavBar back="/workouts" backLabel="Workouts"
        right={<Link to="/exercises/new" className="icon-btn" aria-label="Nieuwe oefening"><PlusIcon size={24} /></Link>} />

      <header className="page-head">
        <h1 className="large-title">Oefeningen</h1>
      </header>

      <div className="stack">
        <div className="search">
          <SearchIcon />
          <input type="search" placeholder="Zoek" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een oefening" />
        </div>
        <div className="group">
          <PickerRow label="Spiergroep" value={muscle} options={muscleOptions} onChange={setMuscle} />
        </div>
      </div>

      <ErrorBanner>{error}</ErrorBanner>
      {exercises === null && !error && <div className="spinner" />}

      {sections.map(([title, list]) => !!list.length && (
        <div className="group-block" key={title}>
          <p className="group-header">{title}</p>
          <ul className="group with-thumbs">
            {list.map((ex) => (
              <li key={ex.id}>
                <Link to={`/exercises/${ex.id}`} className="row">
                  <ExerciseThumb exercise={ex} />
                  <span className="row-main">
                    <span className="row-title">{ex.name}</span>
                    <span className="row-sub">{MUSCLES[ex.muscle_group]}{ex.is_common ? '' : ' · alleen jij'}</span>
                  </span>
                  <ChevronRightIcon className="row-chevron" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {exercises && !filtered.length && <p className="row-empty">Niets gevonden.</p>}
    </>
  )
}
