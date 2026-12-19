import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { localDay } from '@gym/shared'
import {
  assessPhoto, buildSnapshot, coachContext, createProgressPhoto, deleteProgressPhoto, listProgressPhotos,
  progressPhotoUrl, updateProgressPhoto, uploadProgressPhoto,
} from '@gym/shared/coach'
import { fmt, useTraining } from '../lib'
import { sessionsBetween, strengthChange } from '@gym/shared/stats'
import { dateFormat, t } from '@gym/shared/i18n'

const longDate = dateFormat({ day: 'numeric', month: 'long', year: 'numeric' })
const asDate = (day) => new Date(`${day}T12:00:00`)

export default function Photos() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const { sessions } = useTraining(365)
  const [photos, setPhotos] = useState(null)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(null) // nieuwe foto: { file, preview, taken_on, note, good, improve }
  const [openId, setOpenId] = useState(null)
  const [beforeId, setBeforeId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [assessing, setAssessing] = useState(null) // id van foto die beoordeeld wordt
  const fileRef = useRef(null)

  useEffect(() => {
    listProgressPhotos(user.id).then(setPhotos).catch((e) => setError(e.message))
  }, [user.id])

  const pick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setDraft({ file, preview: URL.createObjectURL(file), taken_on: localDay(), note: '', otherDate: false })
  }

  // Gemini beoordeelt de foto; resultaat komt in goede punten en werkpunten
  const assess = async (photo, list = photos) => {
    setAssessing(photo.id)
    setError('')
    try {
      const prev = (list ?? []).filter((p) => p.id !== photo.id && p.taken_on <= photo.taken_on && (p.good || p.improve))[0]
      const res = await assessPhoto({
        imagePath: photo.image_path,
        note: photo.note ?? '',
        context: sessions ? coachContext(sessions, profile) : '',
        previous: prev ? { good: prev.good, improve: prev.improve, date: prev.taken_on } : null,
      })
      const fields = { good: res.good || null, improve: res.improve || null }
      await updateProgressPhoto(photo.id, fields)
      setPhotos((ps) => ps.map((p) => (p.id === photo.id ? { ...p, ...fields } : p)))
    } catch (e) {
      setError(`Beoordeling mislukt: ${e.message}`)
    } finally {
      setAssessing(null)
    }
  }

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const path = await uploadProgressPhoto(user.id, draft.file)
      const snapshot = sessions ? buildSnapshot(sessions, profile, asDate(draft.taken_on)) : {}
      const row = await createProgressPhoto(user.id, { taken_on: draft.taken_on, image_path: path, snapshot, note: draft.note.trim() || null })
      const next = [row, ...photos].sort((a, b) => b.taken_on.localeCompare(a.taken_on))
      setPhotos(next)
      URL.revokeObjectURL(draft.preview)
      setDraft(null)
      setOpenId(row.id)
      assess(row, next)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // Tijdlijn oud naar nieuw; voor en na kies je in de tijdlijn
  const line = [...(photos ?? [])].sort((a, b) => a.taken_on.localeCompare(b.taken_on) || a.created_at.localeCompare(b.created_at))
  const after = line.find((p) => p.id === openId) ?? line.at(-1)
  const before = line.find((p) => p.id === beforeId && p !== after) ?? (line.length > 1 ? line[0] === after ? null : line[0] : null)
  const choose = (p) => {
    setDraft(null)
    if (after && p.taken_on < after.taken_on) setBeforeId(p.id)
    else if (p !== after) { if (after && before == null) setBeforeId(after.id); setOpenId(p.id) }
  }
  // Gemiddelde tijd tussen foto's, voor de volgende
  const gaps = line.slice(1).map((p, i) => asDate(p.taken_on) - asDate(line[i].taken_on))
  const avgGap = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null
  const nextAt = avgGap && line.length ? new Date(asDate(line.at(-1).taken_on).getTime() + avgGap) : null

  const diff = useMemo(() => {
    if (!before || !after || !sessions) return null
    const a = asDate(before.taken_on), b = asDate(after.taken_on)
    const between = sessionsBetween(sessions, a, new Date(b.getTime() + 864e5))
    const weeks = Math.max(1, (b - a) / (7 * 864e5))
    const sets = between.reduce((n, s) => n + s.exercise_logs.reduce((m, l) => m + l.sets.filter((x) => x.set_type !== 'warmup').length, 0), 0)
    const ch = strengthChange(between)
    const vals = Object.values(ch).map((c) => c.pct)
    return { weeks: Math.round(weeks), workouts: between.length, perWeek: between.length / weeks, sets: sets / weeks, strength: vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : null }
  }, [before, after, sessions])

  return (
    <div className="page photos-page">
      <header className="page-head page-head-row">
        <h1>{t("Foto's")}</h1>
        <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()} disabled={!!draft}>{t('Foto toevoegen')}</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      </header>

      {error && <p className="error">{error}</p>}
      {!photos && !error && <div className="loading"><div className="spinner" /></div>}
      {photos && !photos.length && !draft && <p className="empty">{t("Nog geen foto's. Voeg er een toe; de coach beoordeelt ze en houdt je vooruitgang bij.")}</p>}

      {(!!photos?.length || draft) && (
        <div className="ph">
          {!!line.length && (
            <section className="section ph-line">
              <div className="ph-line-head"><strong>{t('Tijdlijn')}</strong><span className="faint small">{t('Klik een foto als voor of na')}</span></div>
              <div className="ph-strip">
                {line.map((p) => {
                  const tag = p === before ? t('Voor') : p === after ? t('Na') : null
                  return (
                    <button key={p.id} type="button" className={'ph-thumb' + (tag ? ' on' : '')} onClick={() => choose(p)}>
                      <span className="ph-img"><SignedImg path={p.image_path} />{tag && <span className="ph-tag">{tag}</span>}</span>
                      <span className="ph-date">{dayMonth.format(asDate(p.taken_on))}</span>
                    </button>
                  )
                })}
                <button type="button" className="ph-thumb ph-add" onClick={() => fileRef.current?.click()} disabled={!!draft}><span className="ph-img">+ {t('foto')}</span></button>
                {nextAt && <p className="ph-next muted small">{t('Volgende foto rond {d}.', { d: dayMonth.format(nextAt) })}</p>}
              </div>
            </section>
          )}

          <div className="ph-grid">
            {draft ? (
              <section className="section ph-pair">
                <div className="ph-one"><img src={draft.preview} alt="" /></div>
                <div className="ph-draft">
                  <h2>{t('Nieuwe foto')}</h2>
                  <div className="field">
                    <span>{t('Datum')}</span>
                    {draft.otherDate
                      ? <input type="date" className="input" value={draft.taken_on} max={localDay()} onChange={(e) => setDraft({ ...draft, taken_on: e.target.value || localDay() })} />
                      : <p className="date-line">{t('Vandaag')} <button type="button" className="link-btn" onClick={() => setDraft({ ...draft, otherDate: true })}>{t('Andere datum')}</button></p>}
                  </div>
                  <label className="field"><span>{t('Notitie')}</span>
                    <textarea className="input" rows={3} maxLength={1000} value={draft.note} placeholder={t('Optioneel, bv. wat je vandaag getraind hebt')}
                      onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
                  </label>
                  <div className="head-actions">
                    <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>{busy ? t('Uploaden…') : t('Opslaan en beoordelen')}</button>
                    <button type="button" className="btn btn-plain" onClick={() => { URL.revokeObjectURL(draft.preview); setDraft(null) }}>{t('Annuleren')}</button>
                  </div>
                </div>
              </section>
            ) : (
              <section className="section ph-pair">
                {before && <figure className="ph-fig"><SignedImg path={before.image_path} /><figcaption><strong>{longDate.format(asDate(before.taken_on))}</strong><span className="faint">{t('voor')}</span></figcaption></figure>}
                {after && <figure className="ph-fig"><SignedImg path={after.image_path} /><figcaption><strong>{longDate.format(asDate(after.taken_on))}</strong><span className="faint">{before ? t('na') : ''}</span></figcaption></figure>}
                {!before && <p className="ph-hint muted small">{t('Voeg nog een foto toe om te vergelijken.')}</p>}
              </section>
            )}

            <div className="ph-side">
              {diff && (
                <section className="section card-tight">
                  <h2 className="ph-h">{t('Verschil in {n} weken', { n: diff.weeks })}</h2>
                  <div className="ph-tiles">
                    <div><span className="kpi-label">{t('Kracht')}</span><b className={diff.strength > 0 ? 'up' : diff.strength < 0 ? 'down' : ''}>{diff.strength == null ? '–' : `${diff.strength > 0 ? '+' : ''}${fmt(diff.strength, 1)}%`}</b></div>
                    <div><span className="kpi-label">{t('Workouts')}</span><b>{diff.workouts}</b><small>{t('{n} per week', { n: fmt(diff.perWeek, 1) })}</small></div>
                    <div><span className="kpi-label">{t('Werksets per week')}</span><b>{fmt(diff.sets, 0)}</b><small>{t('gemiddeld')}</small></div>
                    <div><span className="kpi-label">{t("Foto's")}</span><b>{line.filter((p) => p.taken_on >= before.taken_on && p.taken_on <= after.taken_on).length}</b><small>{t('in die periode')}</small></div>
                  </div>
                </section>
              )}
              {after && !draft && (
                <PhotoCoach
                  key={after.id}
                  photo={after}
                  assessing={assessing === after.id}
                  onAssess={() => assess(after)}
                  onChange={(fields) => setPhotos((list) => list.map((p) => (p.id === after.id ? { ...p, ...fields } : p)))}
                  onDelete={async () => {
                    await deleteProgressPhoto(after)
                    setPhotos((list) => list.filter((p) => p.id !== after.id))
                    setOpenId(null)
                  }}
                  onAsk={() => navigate('/coach', { state: { photo: after } })}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const dayMonth = dateFormat({ day: 'numeric', month: 'short' })
const points = (txt) => (txt ?? '').split('\n').map((l) => l.replace(/^\s*[-•·]\s*/, '').trim()).filter(Boolean)

function PhotoCoach({ photo, assessing, onAssess, onChange, onDelete, onAsk }) {
  const [note, setNote] = useState(photo.note ?? '')
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { setNote(photo.note ?? '') }, [photo.note])
  const saveNote = async () => {
    const value = note.trim() || null
    if (value === (photo.note ?? null)) return
    try { await updateProgressPhoto(photo.id, { note: value }); onChange({ note: value }) } catch (e) { setError(e.message) }
  }
  return (
    <section className="section card-tight ph-coach">
      <div className="coach-week-head">
        <h2 className="ph-h">{t('Wat de coach ziet')}</h2>
        <button type="button" className="btn btn-plain" onClick={onAssess} disabled={assessing}>{assessing ? t('Beoordelen…') : t('Opnieuw')}</button>
      </div>
      {assessing ? <div className="skeleton" style={{ height: 140 }} /> : (photo.good || photo.improve) ? (
        <>
          <div className="ph-pts good"><span className="dot s-good" /><strong>{t('Goed')}</strong><ul>{points(photo.good).map((p, i) => <li key={i}>{p}</li>)}</ul></div>
          <div className="ph-pts improve"><span className="dot s-low" /><strong>{t('Werkpunten')}</strong><ul>{points(photo.improve).map((p, i) => <li key={i}>{p}</li>)}</ul></div>
        </>
      ) : <p className="muted small">{t('Nog geen beoordeling')}</p>}
      <label className="note-line"><span className="kpi-label">{t('Notitie')}</span>
        <input className="bare-text" maxLength={1000} value={note} placeholder={t('Optioneel')} onChange={(e) => setNote(e.target.value)} onBlur={saveNote} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="head-actions wrap">
        <button type="button" className="btn btn-plain" onClick={onAsk}>{t('Vraag de coach')}</button>
        {confirm
          ? <button type="button" className="btn btn-danger" onClick={onDelete}>{t('Zeker verwijderen')}</button>
          : <button type="button" className="btn btn-plain" onClick={() => setConfirm(true)}>{t('Verwijderen')}</button>}
      </div>
    </section>
  )
}

export function SignedImg({ path, className = '' }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let alive = true
    progressPhotoUrl(path).then((u) => alive && setUrl(u)).catch(() => {})
    return () => { alive = false }
  }, [path])
  return url ? <img src={url} alt="" className={className} /> : <span className={`img-wait ${className}`} />
}
