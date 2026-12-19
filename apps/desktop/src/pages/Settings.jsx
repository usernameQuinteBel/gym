import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@gym/shared/auth'
import { getThemePreference, setThemePreference } from '@gym/shared/theme'
import { clearCoachMessages } from '@gym/shared/coach'
import GoalEditor from '@gym/shared/goal'
import Segmented from '../components/Segmented'
import { accentColor, applyAccent } from '@gym/shared/accent'
import { getGlassWindow, isLinux, setGlassWindow } from '../native'
import { hasImportKey, hevyShortcutUrl, importHevyFile, newImportKey } from '@gym/shared/hevy'
import Info from '../components/Info'
import Switch from '../components/Switch'
import { getBody, saveBody } from '@gym/shared/friends'
import { locale, t, getLang, setLang } from '@gym/shared/i18n'

const CATS = [
  ['weergave', 'Weergave', 'Licht, donker of zoals Windows.'],
  ['workout', 'Workout', 'Je doel en het aantal herhalingen waar voorstellen op mikken.'],
  ['supplementen', 'Supplementen', 'Vinkjes op Home en een herinnering tijdens je workout.'],
  ['coach', 'Coach', 'De AI-coach gebruikt je trainingen en foto’s.'],
  ['hevy', 'Hevy', 'Workouts die je in de Hevy-app logt, overnemen.'],
  ['account', 'Account', 'Je gegevens en afmelden.'],
]
const MINUTES = [10, 15, 20, 25, 30, 45, 60]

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
  const [body, setBody] = useState({ height_cm: '', body_weight_kg: '' })
  const bodySaved = useRef({})
  useEffect(() => {
    getBody(user.id).then((b) => { const v = { height_cm: b?.height_cm ?? '', body_weight_kg: b?.body_weight_kg ?? '' }; bodySaved.current = v; setBody(v) }).catch(() => {})
  }, [user.id])
  const saveBodyField = (k) => {
    const raw = String(body[k]).replace(',', '.').trim()
    const n = raw === '' ? null : Number(raw)
    if (n !== null && !(n > 0 && n < 400)) { setError(t('Vul een geldig getal in.')); return }
    if (String(bodySaved.current[k] ?? '') === String(n ?? '')) return
    setError('')
    saveBody(user.id, { [k]: n }).then(() => { bodySaved.current = { ...bodySaved.current, [k]: n ?? '' } }).catch((e) => setError(e.message))
  }

  async function save(changes) {
    setError('')
    try { await updateProfile(changes) } catch (e) { setError(e.message); throw e }
  }
  const set = (changes) => save(changes).catch(() => {})

  if (!profile) return <div className="loading"><div className="spinner" /></div>
  const [, title, sub] = CATS.find(([k]) => k === cat)
  const row = (label, hint, control, key = label) => (
    <div className="set-row" key={key}>
      <div><strong>{t(label)}</strong>{hint && <span className="muted small">{t(hint)}</span>}</div>
      {control}
    </div>
  )

  return (
    <div className="page">
      <header className="page-head"><h1>{t('Instellingen')}</h1></header>
      {error && <p className="error">{error}</p>}

      <div className="settings-layout">
        <nav className="section cats" aria-label={t('Categorieën')}>
          {CATS.map(([k, l]) => (
            <button key={k} type="button" className={'cat-item' + (cat === k ? ' selected' : '')} onClick={() => setCat(k)}>{t(l)}</button>
          ))}
        </nav>

        <section className="section settings-panel" key={cat}>
          <div><h2 className="panel-title">{t(title)}</h2><p className="muted small">{t(sub)}</p></div>

          {cat === 'weergave' && (
            <>
              {row('Taal', null,
                <Segmented label={t('Taal')} value={getLang()} onChange={(v) => setLang(v)}
                  options={[{ value: 'nl', label: 'Nederlands' }, { value: 'en', label: 'English' }]} />)}
              {row('Thema', null,
                <Segmented label={t('Thema')} value={theme} onChange={(v) => { setTheme(v); setThemePreference(v) }}
                  options={[{ value: 'system', label: t('Systeem') }, { value: 'light', label: t('Licht') }, { value: 'dark', label: t('Donker') }]} />)}
              {row('Accentkleur', 'Voor knoppen, keuzes en getrainde spieren',
                <div className="accent-pick">
                  {accent && <button type="button" className="btn btn-plain" onClick={() => pickAccent(null)}>{t('Standaard')}</button>}
                  <label className={'color-dot' + (accent ? '' : ' ink')} style={accent ? { background: accent } : undefined} title={t('Kies een kleur')}>
                    <input type="color" value={accent ?? '#7c5cff'} aria-label={t('Accentkleur kiezen')} onChange={(e) => pickAccent(e.target.value)} />
                  </label>
                </div>)}
              {native && !isLinux && row('Doorschijnend venster', 'Windows vervaagt je bureaublad achter de app',
                <Switch label={t('Doorschijnend venster')} checked={glass} onChange={(v) => { setGlass(v); setGlassWindow(v) }} />)}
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
              {row('Supplementen bijhouden', null, <Switch label={t('Supplementen bijhouden')} checked={!!profile.supplements_enabled} onChange={(v) => set({ supplements_enabled: v })} />)}
              {profile.supplements_enabled && (
                <>
                  {row('Drank tijdens workout', profile.drink_name ?? 'Yanga', <Switch label={t('Drank tijdens workout')} checked={!!profile.drink_enabled} onChange={(v) => set({ drink_enabled: v })} />)}
                  {profile.drink_enabled && row('Naam drank', null,
                    <input className="input small-input" value={drink} maxLength={30} onChange={(e) => setDrink(e.target.value)}
                      onBlur={() => { const v = drink.trim() || 'Yanga'; setDrink(v); if (v !== profile.drink_name) set({ drink_name: v }) }} />)}
                  {profile.drink_enabled && row('Bijvullen om de', null,
                    <select className="input small-input" value={profile.drink_minutes ?? 20} onChange={(e) => set({ drink_minutes: Number(e.target.value) })}>
                      {MINUTES.map((m) => <option key={m} value={m}>{m} {t('minuten')}</option>)}
                    </select>)}
                  {(profile.supplements ?? []).map((name) => row(name, 'Dagelijks vinkje op Home',
                    <button type="button" className="btn btn-plain" onClick={() => set({ supplements: profile.supplements.filter((x) => x !== name) })}>{t('Verwijder')}</button>, 's-' + name))}
                  <form className="set-row" onSubmit={(e) => {
                    e.preventDefault()
                    const v = newSupp.trim()
                    const list = profile.supplements ?? []
                    if (!v || list.some((x) => x.toLowerCase() === v.toLowerCase())) return
                    set({ supplements: [...list, v] })
                    setNewSupp('')
                  }}>
                    <input className="input" style={{ flex: 1 }} value={newSupp} maxLength={40} placeholder={t('Supplement toevoegen, bv. Creatine of magnesium')} onChange={(e) => setNewSupp(e.target.value)} aria-label={t('Nieuw supplement')} />
                    <button type="submit" className="btn" disabled={!newSupp.trim()}>{t('Voeg toe')}</button>
                  </form>
                </>
              )}
            </>
          )}

          {cat === 'coach' && (
            <>
              {row('Vragen per dag', 'Gemini, gratis tot deze grens', <strong>60</strong>)}
              {row('Gesprek wissen', 'Alle berichten met de coach verwijderen',
                <button type="button" className="btn" disabled={cleared} onClick={async () => { await clearCoachMessages(user.id); setCleared(true) }}>{cleared ? t('Gewist') : t('Wis gesprek')}</button>)}
            </>
          )}

          {cat === 'hevy' && <HevySettings userId={user.id} />}

          {cat === 'account' && (
            <>
              {row('Gebruikersnaam', null, <span className="muted">{profile.username}</span>)}
              {row('E-mail', null, <span className="muted">{user?.email}</span>)}
              {row('Lengte', 'In cm. Vrienden zien dit alleen als je het deelt.',
                <input className="input small-input" inputMode="decimal" value={body.height_cm} placeholder="180" aria-label={t('Lengte')}
                  onChange={(e) => setBody({ ...body, height_cm: e.target.value })} onBlur={() => saveBodyField('height_cm')} />)}
              {row('Gewicht', 'In kg',
                <input className="input small-input" inputMode="decimal" value={body.body_weight_kg} placeholder="75" aria-label={t('Gewicht')}
                  onChange={(e) => setBody({ ...body, body_weight_kg: e.target.value })} onBlur={() => saveBodyField('body_weight_kg')} />)}
              {row('Lengte en gewicht delen', 'Met je vrienden', <Switch label={t('Lengte en gewicht delen')} checked={!!profile.share_body} onChange={(v) => set({ share_body: v })} />)}
              {row('Afmelden', null, <button type="button" className="btn" onClick={signOut}>{t('Log uit')}</button>)}
              <p className="viewer-credit">
                {t('3D-model')}: <a href="https://github.com/LluisV/Z-Anatomy" target="_blank" rel="noreferrer">Z-Anatomy</a>, CC BY-SA 4.0, {t('en')} <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noreferrer">BodyParts3D</a>, © The Database Center for Life Science, CC BY-SA 2.1 Japan, {t('vereenvoudigd en per spiergroep samengevoegd.')}
                {t('Oefenbeelden')}: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a>, public domain.
              </p>
            </>
          )}
        </section>

        {(cat === 'supplementen' || cat === 'weergave') && (
          <aside className="section preview" key={'p' + cat}>
            <span className="kpi-label">{t('Zo ziet het eruit')}</span>
            {cat === 'supplementen' ? (
              <>
                {profile.drink_enabled && <div className="preview-drink"><strong>{profile.drink_name ?? 'Yanga'}</strong><span className="muted small">{t('bijvullen over {n} min', { n: Math.min(4, profile.drink_minutes ?? 20) })}</span></div>}
                <div className="preview-chips">
                  {(profile.supplements ?? []).map((name, i) => <span key={name} className={'chip' + (i === 0 ? ' on' : '')}>{i === 0 ? t('{x} genomen', { x: name }) : name}</span>)}
                  {!profile.supplements_enabled && <span className="muted small">{t('Staat uit')}</span>}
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
        <div><strong>{t('Bestand importeren')} <Info>{t('In Hevy: Profiel › Instellingen › Exporteren en importeren › Workouts exporteren.')}</Info></strong></div>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? t('Importeren…') : t('Kies bestand')}</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={pick} />
      </div>
      {result && <p className="muted">{result}</p>}
      {err && <p className="error">{err}</p>}

      <div className="set-row">
        <div><strong>{t('Link voor je iPhone')} <Info>{t('Voor de opdracht “Naar Gym” in de app Opdrachten. Die stuurt je workouts vanuit Hevy door. Stappen op gym.quintedev.be/hevy. Een nieuwe link zet de oude uit.')}</Info></strong>{keyDate && <span className="muted small">{t('Gemaakt op {d}', { d: new Date(keyDate).toLocaleDateString(locale()) })}</span>}</div>
        <button type="button" className="btn" onClick={makeKey}>{keyDate ? t('Nieuwe link') : t('Maak link')}</button>
      </div>
      {key && (
        <div className="hevy-key">
          <code>{hevyShortcutUrl(key)}</code>
          <button type="button" className="btn btn-plain" onClick={() => copy(hevyShortcutUrl(key), 'key')}>{copied === 'key' ? t('Gekopieerd') : t('Kopieer')}</button>
          <span className="muted small">{t('Je ziet deze link maar één keer. Deel hem niet.')}</span>
        </div>
      )}
    </>
  )
}
