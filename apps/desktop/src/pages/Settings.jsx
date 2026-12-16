import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { getThemePreference, setThemePreference } from '@gym/shared/theme'
import { clearCoachMessages } from '@gym/shared/coach'
import GoalEditor from '@gym/shared/goal'
import Segmented from '../components/Segmented'
import { accentColor, applyAccent } from '@gym/shared/accent'
import { getGlassWindow, setGlassWindow } from '../native'
import { HEVY_IMPORT_URL, hasImportKey, importHevyFile, newImportKey } from '@gym/shared/hevy'

const CATS = [
  ['weergave', 'Weergave', 'Licht, donker of zoals Windows.'],
  ['workout', 'Workout', 'Je doel en het aantal herhalingen waar voorstellen op mikken.'],
  ['supplementen', 'Supplementen', 'Vinkjes op Home en een herinnering tijdens je workout.'],
  ['coach', 'Coach', 'De AI-coach gebruikt je trainingen en foto’s.'],
  ['hevy', 'Hevy', 'Workouts die je in de Hevy-app logt, overnemen.'],
  ['account', 'Account', 'Je gegevens en afmelden.'],
]
const MINUTES = [10, 15, 20, 25, 30, 45, 60]

function Switch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={'switch' + (checked ? ' on' : '')} onClick={() => onChange(!checked)}>
      <span />
    </button>
  )
}

export default function Settings() {
  const { profile, user, signOut, updateProfile } = useAuth()
  const [cat, setCat] = useState('weergave')
  const [theme, setTheme] = useState(getThemePreference)
  const [drink, setDrink] = useState('')
  const [error, setError] = useState('')
  const [cleared, setCleared] = useState(false)
  const [newSupp, setNewSupp] = useState('')
  const [glass, setGlass] = useState(getGlassWindow)
  const native = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
  const [accent, setAccent] = useState(() => accentColor(profile?.accent_color ?? 'grafiet'))
  const accentTimer = useRef(null)
  const pickAccent = (c) => {
    setAccent(c)
    applyAccent(c ?? 'grafiet')
    clearTimeout(accentTimer.current)
    accentTimer.current = setTimeout(() => set({ accent_color: c ?? 'grafiet' }), 400)
  }

  useEffect(() => { setDrink(profile?.drink_name ?? 'Yanga') }, [profile?.drink_name])

  async function save(changes) {
    setError('')
    try { await updateProfile(changes) } catch (e) { setError(e.message); throw e }
  }
  const set = (changes) => save(changes).catch(() => {})

  if (!profile) return <div className="loading"><div className="spinner" /></div>
  const [, title, sub] = CATS.find(([k]) => k === cat)
  const row = (label, hint, control, key = label) => (
    <div className="set-row" key={key}>
      <div><strong>{label}</strong>{hint && <span className="muted small">{hint}</span>}</div>
      {control}
    </div>
  )

  return (
    <div className="page">
      <header className="page-head"><h1>Instellingen</h1></header>
      {error && <p className="error">{error}</p>}

      <div className="settings-layout">
        <nav className="section cats" aria-label="Categorieën">
          {CATS.map(([k, l]) => (
            <button key={k} type="button" className={'cat-item' + (cat === k ? ' selected' : '')} onClick={() => setCat(k)}>{l}</button>
          ))}
        </nav>

        <section className="section settings-panel" key={cat}>
          <div><h2 className="panel-title">{title}</h2><p className="muted small">{sub}</p></div>

          {cat === 'weergave' && (
            <>
              {row('Thema', null,
                <Segmented label="Thema" value={theme} onChange={(v) => { setTheme(v); setThemePreference(v) }}
                  options={[{ value: 'system', label: 'Systeem' }, { value: 'light', label: 'Licht' }, { value: 'dark', label: 'Donker' }]} />)}
              {row('Accentkleur', 'Voor knoppen, keuzes en getrainde spieren',
                <div className="accent-pick">
                  {accent && <button type="button" className="btn btn-plain" onClick={() => pickAccent(null)}>Standaard</button>}
                  <label className={'color-dot' + (accent ? '' : ' ink')} style={accent ? { background: accent } : undefined} title="Kies een kleur">
                    <input type="color" value={accent ?? '#7c5cff'} aria-label="Accentkleur kiezen" onChange={(e) => pickAccent(e.target.value)} />
                  </label>
                </div>)}
              {native && row('Doorschijnend venster', 'Windows vervaagt je bureaublad achter de app',
                <Switch label="Doorschijnend venster" checked={glass} onChange={(v) => { setGlass(v); setGlassWindow(v) }} />)}
            </>
          )}

          {cat === 'workout' && (
            <GoalEditor profile={profile} onSave={save} render={({ nameInput, minInput, maxInput, error: err }) => (
              <>
                {row('Doel', 'Bv. kracht en spiermassa', <span className="text-input">{nameInput}</span>)}
                {row('Herhalingen', 'Bereik voor voorstellen', <span className="range-inputs">{minInput}<span className="muted">–</span>{maxInput}</span>)}
                {err && <p className="error">{err}</p>}
              </>
            )} />
          )}

          {cat === 'supplementen' && (
            <>
              {row('Supplementen bijhouden', null, <Switch label="Supplementen bijhouden" checked={!!profile.supplements_enabled} onChange={(v) => set({ supplements_enabled: v })} />)}
              {profile.supplements_enabled && (
                <>
                  {row('Drank tijdens workout', profile.drink_name ?? 'Yanga', <Switch label="Drank tijdens workout" checked={!!profile.drink_enabled} onChange={(v) => set({ drink_enabled: v })} />)}
                  {profile.drink_enabled && row('Naam drank', null,
                    <input className="input small-input" value={drink} maxLength={30} onChange={(e) => setDrink(e.target.value)}
                      onBlur={() => { const v = drink.trim() || 'Yanga'; setDrink(v); if (v !== profile.drink_name) set({ drink_name: v }) }} />)}
                  {profile.drink_enabled && row('Bijvullen om de', null,
                    <select className="input small-input" value={profile.drink_minutes ?? 20} onChange={(e) => set({ drink_minutes: Number(e.target.value) })}>
                      {MINUTES.map((m) => <option key={m} value={m}>{m} minuten</option>)}
                    </select>)}
                  {(profile.supplements ?? []).map((name) => row(name, 'Dagelijks vinkje op Home',
                    <button type="button" className="btn btn-plain" onClick={() => set({ supplements: profile.supplements.filter((x) => x !== name) })}>Verwijder</button>, 's-' + name))}
                  <form className="set-row" onSubmit={(e) => {
                    e.preventDefault()
                    const v = newSupp.trim()
                    const list = profile.supplements ?? []
                    if (!v || list.some((x) => x.toLowerCase() === v.toLowerCase())) return
                    set({ supplements: [...list, v] })
                    setNewSupp('')
                  }}>
                    <input className="input" style={{ flex: 1 }} value={newSupp} maxLength={40} placeholder="Supplement toevoegen, bv. Creatine of magnesium" onChange={(e) => setNewSupp(e.target.value)} aria-label="Nieuw supplement" />
                    <button type="submit" className="btn" disabled={!newSupp.trim()}>Voeg toe</button>
                  </form>
                </>
              )}
            </>
          )}

          {cat === 'coach' && (
            <>
              {row('Vragen per dag', 'Gemini, gratis tot deze grens', <strong>60</strong>)}
              {row('Gesprek wissen', 'Alle berichten met de coach verwijderen',
                <button type="button" className="btn" disabled={cleared} onClick={async () => { await clearCoachMessages(user.id); setCleared(true) }}>{cleared ? 'Gewist' : 'Wis gesprek'}</button>)}
            </>
          )}

          {cat === 'hevy' && <HevySettings userId={user.id} />}

          {cat === 'account' && (
            <>
              {row('Gebruikersnaam', null, <span className="muted">{profile.username}</span>)}
              {row('E-mail', null, <span className="muted">{user?.email}</span>)}
              {row('Afmelden', null, <button type="button" className="btn" onClick={signOut}>Log uit</button>)}
              <p className="viewer-credit">
                3D-model: <a href="https://github.com/LluisV/Z-Anatomy" target="_blank" rel="noreferrer">Z-Anatomy</a>, CC BY-SA 4.0, en <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">BodyParts3D</a>, © The Database Center for Life Science, CC BY-SA 2.1 Japan, vereenvoudigd en per spiergroep samengevoegd.
                Oefenbeelden: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a>, public domain.
              </p>
            </>
          )}
        </section>

        {(cat === 'supplementen' || cat === 'weergave') && (
          <aside className="section preview" key={'p' + cat}>
            <span className="kpi-label">Zo ziet het eruit</span>
            {cat === 'supplementen' ? (
              <>
                {profile.drink_enabled && <div className="preview-drink"><strong>{profile.drink_name ?? 'Yanga'}</strong><span className="muted small">bijvullen over {Math.min(4, profile.drink_minutes ?? 20)} min</span></div>}
                <div className="preview-chips">
                  {(profile.supplements ?? []).map((name, i) => <span key={name} className={'chip' + (i === 0 ? ' on' : '')}>{i === 0 ? `${name} genomen` : name}</span>)}
                  {!profile.supplements_enabled && <span className="muted small">Staat uit</span>}
                </div>
              </>
            ) : (
              <div className="preview-themes">
                <span className="swatch light"><i /><i /></span>
                <span className="swatch dark"><i /><i /></span>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}

// Hevy: een export importeren, en een sleutel voor de iPhone-opdracht "Naar Gym"
function HevySettings({ userId }) {
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [err, setErr] = useState('')
  const [keyDate, setKeyDate] = useState(null)
  const [key, setKey] = useState('')
  const [copied, setCopied] = useState('')

  useEffect(() => { hasImportKey(userId).then(setKeyDate) }, [userId])

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); setErr(''); setResult('')
    try { setResult((await importHevyFile(file)).message) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  async function makeKey() {
    setErr('')
    try { const k = await newImportKey(); setKey(k); setKeyDate(new Date().toISOString()) } catch (x) { setErr(x.message) }
  }
  const copy = async (text, what) => { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(''), 1500) }

  return (
    <>
      <div className="set-row">
        <div><strong>Bestand importeren</strong><span className="muted small">In Hevy: Profiel › Instellingen › Exporteren en importeren › Workouts exporteren</span></div>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? 'Importeren…' : 'Kies bestand'}</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={pick} />
      </div>
      {result && <p className="muted">{result}</p>}
      {err && <p className="error">{err}</p>}

      <div className="set-row">
        <div><strong>Sleutel voor je iPhone</strong><span className="muted small">{keyDate ? `Gemaakt op ${new Date(keyDate).toLocaleDateString('nl-BE')}. Een nieuwe maken zet de oude uit.` : 'Nodig voor de opdracht “Naar Gym”.'}</span></div>
        <button type="button" className="btn" onClick={makeKey}>{keyDate ? 'Nieuwe sleutel' : 'Maak sleutel'}</button>
      </div>
      {key && (
        <div className="hevy-key">
          <code>{key}</code>
          <button type="button" className="btn btn-plain" onClick={() => copy(key, 'key')}>{copied === 'key' ? 'Gekopieerd' : 'Kopieer'}</button>
          <span className="muted small">Je ziet deze sleutel maar één keer. Zet hem meteen in de opdracht.</span>
        </div>
      )}

      <div className="hevy-steps">
        <strong>Opdracht “Naar Gym” maken op je iPhone</strong>
        <ol>
          <li>Open de app Opdrachten en tik op + voor een nieuwe opdracht. Noem hem “Naar Gym”.</li>
          <li>Tik op ⓘ en zet <b>Toon in deelpaneel</b> aan. Kies bij de soorten alleen <b>Bestanden</b>.</li>
          <li>Voeg de actie <b>Haal inhoud van URL op</b> toe met deze URL:
            <span className="hevy-url"><code>{HEVY_IMPORT_URL}</code><button type="button" className="btn btn-plain" onClick={() => copy(HEVY_IMPORT_URL, 'url')}>{copied === 'url' ? 'Gekopieerd' : 'Kopieer'}</button></span>
          </li>
          <li>Tik in die actie op ▸ en zet: <b>Methode</b> POST, <b>Headers</b> een nieuwe header <code>x-import-key</code> met je sleutel, <b>Hoofdtekst verzoek</b> Bestand, en kies als bestand <b>Invoer opdracht</b>.</li>
          <li>Voeg de actie <b>Toon melding</b> toe met als tekst <b>Inhoud van URL</b>.</li>
        </ol>
        <span className="muted small">Daarna: in Hevy op Workouts exporteren tikken, in het deelmenu “Naar Gym” kiezen, en je krijgt een melding met hoeveel workouts er binnen zijn. Workouts die er al staan, worden overgeslagen.</span>
      </div>
    </>
  )
}
