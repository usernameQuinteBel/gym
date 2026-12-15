import { useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { GOAL_LABELS } from '@gym/shared'
import { getThemePreference, setThemePreference } from '@gym/shared/theme'
import RepRangeEditor from '@gym/shared/rep-ranges'
import Segmented from '../components/Segmented'

export default function Settings() {
  const { profile, user, signOut, updateProfile } = useAuth()
  const [theme, setTheme] = useState(getThemePreference)
  const [error, setError] = useState('')

  async function save(changes) {
    setError('')
    try { await updateProfile(changes) } catch (e) { setError(e.message); throw e }
  }

  if (!profile) return <div className="loading"><div className="spinner" /></div>

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <header className="page-head"><h1>Instellingen</h1></header>

      <section className="section">
        <div className="section-head"><h2>Doel</h2></div>
        <div>
          <Segmented label="Doel" value={profile.goal} onChange={(v) => save({ goal: v }).catch(() => {})}
            options={Object.entries(GOAL_LABELS).map(([value, label]) => ({ value, label }))} />
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Rep-bereik</h2></div>
        <ul className="rows">
          <RepRangeEditor profile={profile} onSave={save} renderRow={(goal, label, min, max, err) => (
            <li key={goal}>
              <span className="grow">
                <span className="title">{label}</span>
                {err && <span className="error" style={{ marginLeft: 12 }}>{err}</span>}
              </span>
              <span className="range-inputs">{min}<span className="muted">–</span>{max}</span>
            </li>
          )} />
        </ul>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="section">
        <div className="section-head"><h2>Weergave</h2></div>
        <div>
          <Segmented label="Thema" value={theme} onChange={(v) => { setTheme(v); setThemePreference(v) }}
            options={[{ value: 'system', label: 'Systeem' }, { value: 'light', label: 'Licht' }, { value: 'dark', label: 'Donker' }]} />
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Account</h2></div>
        <ul className="rows">
          <li><span className="grow title">Gebruikersnaam</span><span className="value">{profile.username}</span></li>
          <li><span className="grow title">E-mail</span><span className="value">{user?.email}</span></li>
        </ul>
        <div><button className="btn" onClick={signOut}>Log uit</button></div>
      </section>

      <p className="viewer-credit">
        3D-model: <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">BodyParts3D</a>, © The Database Center for Life Science, CC BY 4.0, vereenvoudigd en per spiergroep samengevoegd.
        Oefenbeelden: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a>, public domain.
      </p>
    </div>
  )
}
