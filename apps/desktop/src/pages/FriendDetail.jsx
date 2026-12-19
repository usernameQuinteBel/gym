import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { friendName, getBody, getFriendProfile, listFriendships } from '@gym/shared/friends'
import { fmt } from '../lib'
import { listProgressPhotos, progressPhotoUrl } from '@gym/shared/coach'
import { dateFormat, t } from '@gym/shared/i18n'
import BackLink from '../components/BackLink'
import Growth from './Growth'

const dayFmt = dateFormat({ day: 'numeric', month: 'short', year: 'numeric' })

function Thumb({ photo }) {
  const [url, setUrl] = useState(null)
  useEffect(() => { progressPhotoUrl(photo.image_path).then(setUrl).catch(() => {}) }, [photo.image_path])
  return (
    <figure className="friend-photo">
      {url ? <img src={url} alt="" loading="lazy" /> : <div className="skeleton" />}
      <figcaption className="muted small">{dayFmt.format(new Date(photo.taken_on))}</figcaption>
    </figure>
  )
}

export default function FriendDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [state, setState] = useState({ loading: true })
  const [photos, setPhotos] = useState(null)
  const [body, setBody] = useState(null)

  useEffect(() => {
    let alive = true
    setState({ loading: true }); setPhotos(null); setBody(null)
    Promise.all([getFriendProfile(id), listFriendships(user.id)]).then(([p, list]) => {
      if (!alive) return
      const friends = list.byUser.get(id)?.kind === 'friends'
      setState({ p, friends })
      if (friends && p?.share_body) getBody(id).then((b) => alive && setBody(b)).catch(() => {})
      if (friends && p?.share_photos) listProgressPhotos(id).then((x) => alive && setPhotos(x.slice(0, 12))).catch(() => alive && setPhotos([]))
    }).catch((e) => alive && setState({ error: e.message }))
    return () => { alive = false }
  }, [id, user.id])

  if (state.loading) return <div className="loading"><div className="spinner" /></div>
  const { p, friends, error } = state
  const name = friendName(p)

  const blocked = error || !p || !friends || p.share_training === false
  if (blocked) {
    return (
      <div className="page">
        <BackLink fallback="/vrienden" />
        <header className="page-head"><h1>{name || t('Vrienden')}</h1></header>
        <p className="empty">
          {error ?? (!p ? t('Deze gebruiker bestaat niet meer.')
            : !friends ? t('Jullie zijn (nog) geen vrienden. Pas na een aanvaard verzoek zie je trainingen.')
            : t('{n} deelt geen trainingen.', { n: name }))}
        </p>
      </div>
    )
  }

  const photoSection = p.share_photos && (
    <section className="section friend-photos-section">
      <div className="section-head"><h2>{t("Voortgangsfoto's")}</h2></div>
      {!photos && <div className="skeleton" style={{ height: 160 }} />}
      {photos && (photos.length
        ? <div className="friend-photos">{photos.map((ph) => <Thumb key={ph.id} photo={ph} />)}</div>
        : <p className="empty">{t('Nog geen foto’s.')}</p>)}
    </section>
  )

  const sub = [body?.height_cm && `${fmt(body.height_cm, 0)} cm`, body?.body_weight_kg && `${fmt(body.body_weight_kg, 1)} kg`].filter(Boolean).join(' · ')
  return <Growth userId={id} friend={p} title={name} subtitle={sub || null} back={<BackLink fallback="/vrienden" />} after={photoSection} />
}
