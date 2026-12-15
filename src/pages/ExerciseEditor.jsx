import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { EQUIPMENT, MUSCLES, createExercise, getExercise, signedImageUrl, updateExercise, uploadExerciseImage } from '../lib/api'
import NavBar from '../components/NavBar'
import PickerRow from '../components/Picker'
import ErrorBanner from '../components/Banner'
import { CameraIcon, PlusIcon, TrashIcon } from '../components/Icons'

const muscleOptions = Object.entries(MUSCLES).map(([value, label]) => ({ value, label }))
const equipmentOptions = [{ value: '', label: 'Geen of ander' }, ...Object.entries(EQUIPMENT).filter(([v]) => v !== 'other').map(([value, label]) => ({ value, label }))]

export default function ExerciseEditor() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [form, setForm] = useState({ name: '', muscle_group: 'chest', equipment: '', instructions: [''], image_path: null })
  const [preview, setPreview] = useState(null)
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return
    getExercise(id)
      .then(async (ex) => {
        if (ex.is_common || ex.created_by !== user.id) return navigate(`/exercises/${id}`, { replace: true })
        setForm({ name: ex.name, muscle_group: ex.muscle_group, equipment: ex.equipment ?? '', instructions: ex.instructions?.length ? ex.instructions : [''], image_path: ex.image_path })
        if (ex.image_path) setPreview(await signedImageUrl(ex.image_path))
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isEdit, user.id, navigate])

  function pickFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) return setError('Kies een afbeelding.')
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const setStep = (i, v) => setForm((f) => ({ ...f, instructions: f.instructions.map((s, j) => (j === i ? v : s)) }))

  async function handleSave() {
    setError('')
    if (!form.name.trim()) return setError('Geef de oefening een naam.')
    setSaving(true)
    try {
      let image_path = form.image_path
      if (file) image_path = await uploadExerciseImage(user.id, file)
      if (!preview) image_path = null
      const payload = {
        name: form.name.trim(),
        muscle_group: form.muscle_group,
        equipment: form.equipment || null,
        instructions: form.instructions.map((s) => s.trim()).filter(Boolean),
        image_path,
      }
      const ex = isEdit ? await updateExercise(id, payload) : await createExercise(user.id, payload)
      navigate(`/exercises/${ex.id}`, { replace: true })
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <>
      <NavBar backLabel="Annuleer" title={isEdit ? 'Bewerk oefening' : 'Nieuwe oefening'}
        right={<button type="button" className="text-btn strong" disabled={saving || loading} onClick={handleSave}>{saving ? 'Bewaren…' : 'Bewaar'}</button>} />

      {loading ? <div className="center-screen"><div className="spinner" /></div> : (
        <>
          <div className="group-block" style={{ marginTop: 12 }}>
            <button type="button" className="media" style={{ cursor: 'pointer', padding: 0 }} onClick={() => fileRef.current?.click()} aria-label="Kies een foto">
              {preview ? <img src={preview} alt="" style={{ objectFit: 'cover' }} /> : (
                <span className="stack" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', color: 'var(--tint)', background: 'var(--cell)' }}>
                  <CameraIcon size={30} /> Voeg foto toe
                </span>
              )}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickFile} />
            {preview && (
              <div className="ex-card-foot" style={{ padding: 0 }}>
                <button type="button" className="text-btn" onClick={() => fileRef.current?.click()}>Andere foto</button>
                <button type="button" className="text-btn destructive" onClick={() => { setPreview(null); setFile(null) }}>Verwijder foto</button>
              </div>
            )}
          </div>

          <div className="group-block">
            <div className="group">
              <label className="row">
                <span className="row-label">Naam</span>
                <input className="row-input left" value={form.name} maxLength={80} placeholder="Bv. Cable Lateral Raise"
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <PickerRow label="Spiergroep" value={form.muscle_group} options={muscleOptions} onChange={(v) => setForm({ ...form, muscle_group: v })} />
              <PickerRow label="Materiaal" value={form.equipment} options={equipmentOptions} onChange={(v) => setForm({ ...form, equipment: v })} />
            </div>
            <p className="group-footer">Eigen oefeningen zijn privé: alleen jij ziet en kiest ze.</p>
          </div>

          <div className="group-block">
            <p className="group-header">Uitleg in stappen</p>
            <ul className="group">
              {form.instructions.map((step, i) => (
                <li key={i}>
                  <div className="row">
                    <span className="footnote" style={{ width: 18 }}>{i + 1}</span>
                    <input className="row-input left" value={step} placeholder="Beschrijf deze stap" onChange={(e) => setStep(i, e.target.value)} />
                    {form.instructions.length > 1 && (
                      <button type="button" className="icon-btn muted" onClick={() => setForm((f) => ({ ...f, instructions: f.instructions.filter((_, j) => j !== i) }))} aria-label={`Stap ${i + 1} verwijderen`}>
                        <TrashIcon size={18} />
                      </button>
                    )}
                  </div>
                </li>
              ))}
              <li><button type="button" className="row action" onClick={() => setForm((f) => ({ ...f, instructions: [...f.instructions, ''] }))}><PlusIcon /> Voeg stap toe</button></li>
            </ul>
          </div>

          <ErrorBanner>{error}</ErrorBanner>
        </>
      )}
    </>
  )
}
