import { useEffect, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import RepRangeEditor from '@gym/shared/rep-ranges'
import { repRanges } from '@gym/shared'
import { getThemePreference, setThemePreference } from '@gym/shared/theme'
import PickerRow from '../components/Picker'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/Banner'
import Toast from '../components/Toast'
import { CheckIcon } from '../components/Icons'

const GOALS = [
  { value: 'strength', label: 'Kracht' },
  { value: 'hypertrophy', label: 'Spiermassa' },
  { value: 'endurance', label: 'Uithouding' },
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
                <small>{repRanges(profile)[g.value].join('–')} reps</small>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="group-block">
        <p className="group-header">Rep-bereik</p>
        <div className="group">
          <RepRangeEditor profile={profile} onSave={save} renderRow={(goal, label, min, max, err) => (
            <div key={goal} className="row">
              <span className="row-main">
                <span className="row-title">{label}</span>
                {err && <span className="row-sub" style={{ color: 'var(--destructive)' }}>{err}</span>}
              </span>
              <span className="range-inputs">{min}<span className="secondary">–</span>{max}</span>
            </div>
          )} />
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
