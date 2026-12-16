import { useEffect, useMemo, useRef, useState } from 'react'
import { HEVY_IMPORT_URL, hasImportKey, importHevyFile, newImportKey } from '@gym/shared/hevy'
import { accentColor, applyAccent } from '@gym/shared/accent'
import { fetchTrainingData, recentRecords, startOfWeek, summarize, weeklySets } from '@gym/shared/stats'
import { formatKg } from '@gym/shared'
import { useAuth } from '@gym/shared/auth'
import GoalEditor from '@gym/shared/goal'
import { getThemePreference, setThemePreference } from '@gym/shared/theme'
import PickerRow from '../components/Picker'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/Banner'
import Toast from '../components/Toast'
import Switch from '../components/Switch'
import DownloadCard from '../components/DownloadCard'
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
  const [tab, setTab] = useState('activity')
  const [newSupp, setNewSupp] = useState('')
  const [sessions, setSessions] = useState(null)

  useEffect(() => { fetchTrainingData(user.id, new Date(0)).then(setSessions).catch((e) => setError(e.message)) }, [user.id])

  const stats = useMemo(() => {
    if (!sessions) return null
    const sum = summarize(sessions)
    const weeks = weeklySets(sessions, null, 8)
    // Weken op rij met minstens één workout (deze week telt mee zodra er een is)
    const trained = new Set(sessions.map((x) => startOfWeek(x.start).getTime()))
    const d = startOfWeek(new Date())
    if (!trained.has(d.getTime())) d.setDate(d.getDate() - 7)
    let streak = 0
    while (trained.has(d.getTime())) { streak++; d.setDate(d.getDate() - 7) }
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)
    const records = recentRecords(sessions, 20).filter((r) => r.date >= monthStart).slice(0, 5)
    return { ...sum, weeks, streak, records }
  }, [sessions])
  const maxWeek = Math.max(1, ...(stats?.weeks ?? []).map((w) => w.sets))
  const shortDate = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'short' })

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
      <section className="profile-card">
        <span className="avatar big">{profile.username[0]?.toUpperCase()}</span>
        <h1 className="profile-name">{profile.username}</h1>
        {profile.bio && <p className="profile-bio">{profile.bio}</p>}
        <div className="profile-stats">
          <span><strong>{stats ? stats.workouts : '–'}</strong>workouts</span>
          <span><strong>{stats ? (stats.volume >= 1000 ? `${formatKg(Math.round(stats.volume / 1000))} t` : `${formatKg(Math.round(stats.volume))} kg`) : '–'}</strong>volume</span>
          <span><strong>{stats ? `${stats.streak} wk` : '–'}</strong>op rij</span>
        </div>
      </section>

      <div className="segmented" role="tablist">
        {[['activity', 'Activiteit'], ['settings', 'Instellingen']].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'selected' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      <ErrorBanner>{error}</ErrorBanner>

      {tab === 'activity' && (
        <>
          <div className="group-block">
            <p className="group-header">Werksets per week</p>
            <div className="week-chart">
              {(stats?.weeks ?? Array.from({ length: 8 }, () => ({ sets: 0 }))).map((w, i, arr) => (
                <span key={i} className={'bar' + (i === arr.length - 1 ? ' now' : '')} style={{ height: `${Math.max(4, (w.sets / maxWeek) * 100)}%` }} title={`${w.sets} sets`} />
              ))}
            </div>
          </div>
          <div className="group-block">
            <p className="group-header">Records deze maand</p>
            {stats?.records.length ? (
              <ul className="group">
                {stats.records.map((r) => (
                  <li key={r.exerciseId} className="row">
                    <span className="row-main">
                      <span className="row-title headline">{r.name}</span>
                      <span className="row-sub">{formatKg(r.weight)} kg × {r.reps} · {shortDate.format(r.date)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="group-footer">{stats ? 'Nog geen nieuwe records deze maand.' : ''}</p>}
          </div>
        </>
      )}

      {tab === 'settings' && (
        <>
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
                {(profile.supplements ?? []).map((name) => (
                  <div key={name} className="row">
                    <span className="row-main"><span className="row-title">{name}</span></span>
                    <button type="button" className="text-btn danger-text" onClick={() => save({ supplements: profile.supplements.filter((x) => x !== name) })}>Verwijder</button>
                  </div>
                ))}
                <form className="row" onSubmit={(e) => {
                  e.preventDefault()
                  const v = newSupp.trim()
                  const list = profile.supplements ?? []
                  if (!v || list.some((x) => x.toLowerCase() === v.toLowerCase())) return
                  save({ supplements: [...list, v] })
                  setNewSupp('')
                }}>
                  <input className="row-input left" value={newSupp} maxLength={40} placeholder="Supplement toevoegen, bv. Creatine"
                    onChange={(e) => setNewSupp(e.target.value)} aria-label="Nieuw supplement" />
                  <button type="submit" className="text-btn strong" disabled={!newSupp.trim()}>Voeg toe</button>
                </form>
              </>
            )}
          </div>
        </div>

        <HevyGroup userId={user.id} onDone={setToast} />

        <div className="group-block">
          <p className="group-header">App</p>
          <div className="group">
            <PickerRow label="Weergave" value={theme} options={THEMES} onChange={(v) => { setTheme(v); setThemePreference(v) }} />
            <div className="row accent-row">
              <span className="row-main"><span className="row-title">Accentkleur</span></span>
              <span className="accent-pick">
                {accentColor(profile.accent_color ?? 'grafiet') && <button type="button" className="accent-reset" onClick={() => { applyAccent('grafiet'); save({ accent_color: 'grafiet' }) }}>Standaard</button>}
                <label className={'color-dot' + (accentColor(profile.accent_color ?? 'grafiet') ? '' : ' ink')} style={accentColor(profile.accent_color ?? 'grafiet') ? { background: accentColor(profile.accent_color) } : undefined}>
                  <input type="color" value={accentColor(profile.accent_color ?? 'grafiet') ?? '#7c5cff'} aria-label="Accentkleur kiezen"
                    onChange={(e) => { const c = e.target.value; applyAccent(c); clearTimeout(window.__accentT); window.__accentT = setTimeout(() => save({ accent_color: c }), 500) }} />
                </label>
              </span>
            </div>
          </div>
        </div>

        <DownloadCard />

        <ul className="group">
          <li><button type="button" className="row destructive" onClick={() => setConfirmOut(true)}>Log uit</button></li>
        </ul>

        </>
      )}

      <ConfirmDialog open={confirmOut} title="Uitloggen?" danger confirmLabel="Log uit"
        onConfirm={signOut} onCancel={() => setConfirmOut(false)} />
      <Toast text={toast} />
    </>
  )
}

// Hevy: export importeren en de sleutel voor de opdracht "Naar Gym"
function HevyGroup({ userId, onDone }) {
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [keyDate, setKeyDate] = useState(null)
  const [key, setKey] = useState('')
  const [steps, setSteps] = useState(false)

  useEffect(() => { hasImportKey(userId).then(setKeyDate) }, [userId])

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); setErr('')
    try { onDone((await importHevyFile(file)).message) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  async function makeKey() {
    setErr('')
    try { const k = await newImportKey(); setKey(k); setKeyDate(new Date().toISOString()); setSteps(true) } catch (x) { setErr(x.message) }
  }
  const copy = async (text) => { await navigator.clipboard.writeText(text); onDone('Gekopieerd') }

  return (
    <div className="group-block">
      <p className="group-header">Hevy</p>
      <div className="group">
        <button type="button" className="row" disabled={busy} onClick={() => fileRef.current?.click()}>
          <span className="row-main"><span className="row-title">{busy ? 'Importeren…' : 'Hevy-export importeren'}</span><span className="row-sub">Bestand uit Hevy › Workouts exporteren</span></span>
        </button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={pick} />
        <button type="button" className="row" onClick={makeKey}>
          <span className="row-main"><span className="row-title">{keyDate ? 'Nieuwe sleutel voor opdracht' : 'Sleutel voor opdracht maken'}</span><span className="row-sub">{keyDate ? 'Een nieuwe zet de oude uit' : 'Voor de opdracht “Naar Gym”'}</span></span>
        </button>
        {key && (
          <button type="button" className="row hevy-key-row" onClick={() => copy(key)}>
            <span className="row-main"><span className="row-title hevy-code">{key}</span><span className="row-sub">Tik om te kopiëren. Je ziet hem maar één keer.</span></span>
          </button>
        )}
        <button type="button" className="row" onClick={() => setSteps((v) => !v)} aria-expanded={steps}>
          <span className="row-main"><span className="row-title">Zo maak je de opdracht</span></span>
        </button>
        {steps && (
          <div className="row hevy-steps">
            <ol>
              <li>Opdrachten › + › noem hem “Naar Gym”.</li>
              <li>ⓘ › zet <b>Toon in deelpaneel</b> aan, kies alleen <b>Bestanden</b>.</li>
              <li>Actie <b>Haal inhoud van URL op</b> met URL: <button type="button" className="text-btn strong" onClick={() => copy(HEVY_IMPORT_URL)}>kopieer URL</button></li>
              <li>In die actie: <b>Methode</b> POST, <b>Headers</b>: <code>x-import-key</code> met je sleutel, <b>Hoofdtekst verzoek</b>: Bestand › <b>Invoer opdracht</b>.</li>
              <li>Actie <b>Toon melding</b> met <b>Inhoud van URL</b>.</li>
            </ol>
            <span className="row-sub">Daarna in Hevy: Workouts exporteren › deel › “Naar Gym”.</span>
          </div>
        )}
      </div>
      {err && <p className="hevy-err">{err}</p>}
    </div>
  )
}
