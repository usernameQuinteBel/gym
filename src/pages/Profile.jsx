import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import AppButton from '../components/AppButton'

const GOALS = [
  { value: 'strength', label: 'Kracht', hint: '3–6 reps, zwaar' },
  { value: 'hypertrophy', label: 'Spiermassa', hint: '6–12 reps, volume' },
  { value: 'endurance', label: 'Uithouding', hint: '12–20 reps, licht' },
]

const LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Gevorderd' },
  { value: 'advanced', label: 'Expert' },
]

export default function Profile() {
  const { profile, user, updateProfile, signOut } = useAuth()
  const [bio, setBio] = useState('')
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setBio(profile?.bio ?? '')
  }, [profile])

  async function save(changes) {
    setError('')
    try {
      await updateProfile(changes)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    } catch (err) {
      setError(err.message)
    }
  }

  if (!profile) return <div className="center-screen"><div className="spinner" /></div>

  return (
    <>
      <header className="page-header">
        <h1>@{profile.username}</h1>
        <p className="muted">{user?.email}</p>
      </header>

      <section className="section">
        <h2>Doel</h2>
        <p className="muted">Hierop baseren we later de voorgestelde gewichten en reps.</p>
        <div className="choice-grid">
          {GOALS.map((g) => (
            <button key={g.value} type="button"
              className={'choice' + (profile.goal === g.value ? ' selected' : '')}
              onClick={() => save({ goal: g.value })}>
              <strong>{g.label}</strong>
              <small>{g.hint}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Ervaring</h2>
        <div className="segmented">
          {LEVELS.map((l) => (
            <button key={l.value} type="button"
              className={profile.experience === l.value ? 'selected' : ''}
              onClick={() => save({ experience: l.value })}>
              {l.label}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Bio</h2>
        <textarea className="input" rows={3} maxLength={300} value={bio}
          onChange={(e) => setBio(e.target.value)} placeholder="Wat train je, sinds wanneer?" />
        <AppButton variant="secondary" onClick={() => save({ bio: bio.trim() || null })}>Bio opslaan</AppButton>
      </section>

      {saved && <p className="toast">Opgeslagen</p>}
      {error && <p className="error">{error}</p>}

      <AppButton variant="danger" onClick={signOut}>Uitloggen</AppButton>
    </>
  )
}
