import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getThemePreference, setThemePreference } from '../lib/theme'
import AppButton from '../components/AppButton'

const GOALS = [
  { value: 'strength', label: 'Kracht', hint: '3–6 reps, zwaar' },
  { value: 'hypertrophy', label: 'Spiermassa', hint: '6–12 reps' },
  { value: 'endurance', label: 'Uithouding', hint: '12–20 reps' },
]

const LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Gevorderd' },
  { value: 'advanced', label: 'Expert' },
]

const THEMES = [
  { value: 'system', label: 'Systeem' },
  { value: 'light', label: 'Licht' },
  { value: 'dark', label: 'Donker' },
]

export default function Profile() {
  const { profile, user, updateProfile, signOut } = useAuth()
  const [bio, setBio] = useState('')
  const [theme, setTheme] = useState(getThemePreference)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setBio(profile?.bio ?? '')
  }, [profile])

  function showToast(text) {
    setToast(text)
    setTimeout(() => setToast(''), 1500)
  }

  async function save(changes) {
    setError('')
    try {
      await updateProfile(changes)
      showToast('Opgeslagen')
    } catch (err) {
      setError(err.message)
    }
  }

  function changeTheme(value) {
    setTheme(value)
    setThemePreference(value)
  }

  if (!profile) return <div className="center-screen"><div className="spinner" /></div>

  return (
    <>
      <header className="page-header">
        <h1 className="title">{profile.username}</h1>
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
              {g.label}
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

      <section className="section">
        <h2>Weergave</h2>
        <div className="segmented">
          {THEMES.map((t) => (
            <button key={t.value} type="button"
              className={theme === t.value ? 'selected' : ''}
              onClick={() => changeTheme(t.value)}>
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {error && <p className="error">{error}</p>}

      <section className="section">
        <AppButton variant="danger" onClick={signOut}>Uitloggen</AppButton>
      </section>

      {toast && <p className="toast" role="status">{toast}</p>}
    </>
  )
}
