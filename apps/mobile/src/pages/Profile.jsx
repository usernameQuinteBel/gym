import { useEffect, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import GoalEditor from '@gym/shared/goal'
import { getThemePreference, setThemePreference } from '@gym/shared/theme'
import PickerRow from '../components/Picker'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/Banner'
import Toast from '../components/Toast'
import Switch from '../components/Switch'
import { DesktopIcon, ChevronRightIcon } from '../components/Icons'
import { WINDOWS_DOWNLOAD } from '../lib/downloads'
import { restTimerEnabled, setRestTimerEnabled } from '../lib/restTimer'

const MINUTES = [10, 15, 20, 25, 30, 45, 60].map((m) => ({ value: m, label: `${m} min` }))

const THEMES = [
  { value: 'system', label: 'Zoals toestel' },
  { value: 'light', label: 'Licht' },
  { value: 'dark', label: 'Donker' },
]

export default function Profile() {
  const { profile, user, updateProfile, signOut } = useAuth()
  const [bio, setBio] = useState('')
  const [drinkName, setDrinkName] = useState('')
  const [restTimer, setRestTimer] = useState(restTimerEnabled)
  const [theme, setTheme] = useState(getThemePreference)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [confirmOut, setConfirmOut] = useState(false)

  useEffect(() => { setBio(profile?.bio ?? ''); setDrinkName(profile?.drink_name ?? 'Yanga') }, [profile])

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

      <GoalEditor profile={profile} onSave={save} render={({ nameInput, minInput, maxInput, error: err }) => (
        <div className="group-block">
          <p className="group-header">Doel</p>
          <div className="group">
            <label className="row"><span className="row-label">Naam</span><span className="row-input-wrap">{nameInput}</span></label>
            <div className="row">
              <span className="row-main"><span className="row-title">Reps</span></span>
              <span className="range-inputs">{minInput}<span className="secondary">–</span>{maxInput}</span>
            </div>
          </div>
          {err && <p className="group-footer" style={{ color: 'var(--destructive)' }}>{err}</p>}
        </div>
      )} />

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
        <p className="group-header">Workout</p>
        <div className="group">
          <label className="row">
            <span className="row-main"><span className="row-title">Rusttimer na een set</span></span>
            <Switch label="Rusttimer na een set" checked={restTimer} onChange={(v) => { setRestTimer(v); setRestTimerEnabled(v) }} />
          </label>
        </div>
      </div>

      <div className="group-block">
        <p className="group-header">Supplementen</p>
        <div className="group">
          <label className="row">
            <span className="row-main"><span className="row-title">Supplementen bijhouden</span></span>
            <Switch label="Supplementen bijhouden" checked={!!profile.supplements_enabled} onChange={(v) => save({ supplements_enabled: v })} />
          </label>
          {profile.supplements_enabled && (
            <>
              <label className="row">
                <span className="row-main"><span className="row-title">Drank tijdens workout</span></span>
                <Switch label="Drank tijdens workout" checked={!!profile.drink_enabled} onChange={(v) => save({ drink_enabled: v })} />
              </label>
              {profile.drink_enabled && (
                <>
                  <label className="row">
                    <span className="row-label">Naam</span>
                    <span className="row-input-wrap">
                      <input value={drinkName} placeholder="Yanga" maxLength={30} onChange={(e) => setDrinkName(e.target.value)}
                        onBlur={() => { const v = drinkName.trim() || 'Yanga'; setDrinkName(v); if (v !== profile.drink_name) save({ drink_name: v }) }} />
                    </span>
                  </label>
                  <PickerRow label="Bijvullen om de" value={profile.drink_minutes ?? 20} options={MINUTES} onChange={(v) => save({ drink_minutes: v })} />
                </>
              )}
              <label className="row">
                <span className="row-main"><span className="row-title">Creatine</span></span>
                <Switch label="Creatine" checked={!!profile.creatine_enabled} onChange={(v) => save({ creatine_enabled: v })} />
              </label>
              <label className="row">
                <span className="row-main"><span className="row-title">Proteïnepoeder</span></span>
                <Switch label="Proteïnepoeder" checked={!!profile.protein_enabled} onChange={(v) => save({ protein_enabled: v })} />
              </label>
            </>
          )}
        </div>
      </div>

      <div className="group-block">
        <p className="group-header">App</p>
        <div className="group">
          <PickerRow label="Weergave" value={theme} options={THEMES} onChange={(v) => { setTheme(v); setThemePreference(v) }} />
          <a className="row" href={WINDOWS_DOWNLOAD} download>
            <DesktopIcon className="row-icon" />
            <span className="row-main">
              <span className="row-title">Pc-app voor Windows</span>
              <span className="row-sub">Statistieken, 3D-spieren en coach</span>
            </span>
            <ChevronRightIcon className="row-chevron" />
          </a>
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
