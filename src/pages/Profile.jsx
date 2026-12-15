import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getThemePreference, setThemePreference } from '../lib/theme'
import PickerRow from '../components/Picker'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/Banner'
import Toast from '../components/Toast'
import { CheckIcon } from '../components/Icons'

const GOALS = [
  { value: 'strength', label: 'Kracht', hint: '3–6 reps, zwaar' },
  { value: 'hypertrophy', label: 'Spiermassa', hint: '6–12 reps' },
  { value: 'endurance', label: 'Uithouding', hint: '12–20 reps' },
]
const LEVELS = [
  { value: 'beginner', label: 'Beginner', sub: 'Minder dan een jaar' },
  { value: 'intermediate', label: 'Gevorderd', sub: '1 tot 3 jaar' },
  { value: 'advanced', label: 'Expert', sub: 'Meer dan 3 jaar' },
]
const THEMES = [
  { value: 'system', label: 'Zoals toestel' },
  { value: 'light', label: 'Licht' },
  { value: 'dark', label: 'Donker' },
]

export default function Profile() {
  const { profile, user, updateProfile, signOut } = useAuth()
  const [bio, setBio] = useState('')
  const [theme, setTheme] = useState(getThemePreference)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [confirmOut, setConfirmOut] = useState(false)

  useEffect(() => { setBio(profile?.bio ?? '') }, [profile])

  function flash(text) {
    setToast(text)
    setTimeout(() => setToast(''), 1600)
  }

  async function save(changes) {
    setError('')
    try {
      await updateProfile(changes)
      flash('Bewaard')
    } catch (err) {
      setError(err.message)
    }
  }

  if (!profile) return <div className="center-screen"><div className="spinner" /></div>

  return (
    <>
      <header className="page-head">
        <h1 className="large-title">Profiel</h1>
      </header>

      <ul className="group">
        <li>
          <div className="row">
            <span className="thumb placeholder" style={{ width: 56, height: 56, borderRadius: '50%', fontSize: 22 }}>{profile.username[0]?.toUpperCase()}</span>
            <span className="row-main">
              <span className="row-title title-2">{profile.username}</span>
              <span className="row-sub">{user?.email}</span>
            </span>
          </div>
        </li>
      </ul>

      <ErrorBanner>{error}</ErrorBanner>

      <div className="group-block">
        <p className="group-header">Doel</p>
        <div className="choice-grid" role="radiogroup" aria-label="Doel">
          {GOALS.map((g) => (
            <button key={g.value} type="button" role="radio" aria-checked={profile.goal === g.value}
              className={'choice' + (profile.goal === g.value ? ' selected' : '')}
              onClick={() => profile.goal !== g.value && save({ goal: g.value })}>
              <CheckIcon className="choice-check" />
              <span className="stack" style={{ gap: 2 }}>
                <strong>{g.label}</strong>
                <small>{g.hint}</small>
              </span>
            </button>
          ))}
        </div>
        <p className="group-footer">Hierop baseren we later de voorgestelde gewichten en reps.</p>
      </div>

      <div className="group-block">
        <p className="group-header">Training</p>
        <div className="group">
          <PickerRow label="Ervaring" value={profile.experience} options={LEVELS} onChange={(v) => save({ experience: v })} />
        </div>
      </div>

      <div className="group-block">
        <p className="group-header">Bio</p>
        <div className="group">
          <label className="row">
            <textarea className="row-input left" rows={3} maxLength={300} value={bio} placeholder="Wat train je, sinds wanneer?"
              onChange={(e) => setBio(e.target.value)}
              onBlur={() => (bio.trim() || null) !== (profile.bio ?? null) && save({ bio: bio.trim() || null })} />
          </label>
        </div>
        <p className="group-footer">Wordt bewaard als je het veld verlaat. Je vrienden zien dit op je profiel.</p>
      </div>

      <div className="group-block">
        <p className="group-header">App</p>
        <div className="group">
          <PickerRow label="Weergave" value={theme} options={THEMES} onChange={(v) => { setTheme(v); setThemePreference(v) }} />
        </div>
      </div>

      <ul className="group">
        <li><button type="button" className="row destructive" onClick={() => setConfirmOut(true)}>Log uit</button></li>
      </ul>

      <ConfirmDialog open={confirmOut} title="Uitloggen?" danger confirmLabel="Log uit"
        onConfirm={signOut} onCancel={() => setConfirmOut(false)} />
      <Toast text={toast} />
    </>
  )
}
