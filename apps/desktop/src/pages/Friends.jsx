import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@gym/shared/auth'
import { acceptFriendRequest, friendName, listFriendships, removeFriendship, searchProfiles, sendFriendRequest } from '@gym/shared/friends'
import { dateFormat, t } from '@gym/shared/i18n'
import Switch from '../components/Switch'
import Info from '../components/Info'

const sinceFmt = dateFormat({ day: 'numeric', month: 'short', year: 'numeric' })

function Person({ p, children, to }) {
  const name = friendName(p)
  const body = (
    <>
      <span className="avatar">{name[0]?.toUpperCase()}</span>
      <span className="person-name"><strong>{name}</strong>{p.display_name && <span className="faint small">@{p.username}</span>}</span>
    </>
  )
  return (
    <li className="person">
      {to ? <Link to={to} className="person-main">{body}</Link> : <span className="person-main">{body}</span>}
      <span className="person-actions">{children}</span>
    </li>
  )
}

export default function Friends() {
  const { user, profile, updateProfile } = useAuth()
  const [list, setList] = useState(null)
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => listFriendships(user.id).then(setList).catch((e) => setError(e.message)), [user.id])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    const id = setTimeout(() => {
      if (q.trim().length < 2) { setResults([]); return }
      searchProfiles(q, user.id).then(setResults).catch((e) => setError(e.message))
    }, 250)
    return () => clearTimeout(id)
  }, [q, user.id])

  const act = async (key, fn) => {
    setBusy(key); setError('')
    try { await fn(); await load() } catch (e) { setError(e.message) } finally { setBusy(null) }
  }
  const share = (changes) => updateProfile(changes).catch((e) => setError(e.message))

  const status = (id) => list?.byUser.get(id)?.kind

  return (
    <div className="page friends-page">
      <header className="page-head"><h1>{t('Vrienden')}</h1></header>
      {error && <p className="error">{error}</p>}

      <div className="friends-layout">
        <div className="friends-main">
          <section className="section">
            <div className="section-head"><h2>{t('Vriend toevoegen')}</h2></div>
            <input className="input friends-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Zoek op gebruikersnaam')} aria-label={t('Zoek op gebruikersnaam')} />
            {q.trim().length >= 2 && (
              results.length ? (
                <ul className="people">
                  {results.map((p) => {
                    const s = status(p.id)
                    const rel = list?.byUser.get(p.id)
                    return (
                      <Person key={p.id} p={p} to={s === 'friends' ? `/vrienden/${p.id}` : undefined}>
                        {s === 'friends' && <span className="muted small">{t('Vriend')}</span>}
                        {s === 'outgoing' && <span className="muted small">{t('Verstuurd')}</span>}
                        {s === 'incoming' && <button className="btn btn-primary" disabled={busy === rel.id} onClick={() => act(rel.id, () => acceptFriendRequest(rel.id))}>{t('Aanvaarden')}</button>}
                        {!s && <button className="btn" disabled={busy === p.id} onClick={() => act(p.id, () => sendFriendRequest(user.id, p.id))}>{t('Verzoek sturen')}</button>}
                      </Person>
                    )
                  })}
                </ul>
              ) : <p className="empty">{t('Niemand gevonden.')}</p>
            )}
          </section>

          {!!list?.incoming.length && (
            <section className="section">
              <div className="section-head"><h2>{t('Verzoeken')} <Info>{t('Als je aanvaardt, zien jullie elkaars trainingen volgens wat ieder deelt. Je kan dat rechts altijd aanpassen of de vriend later verwijderen.')}</Info></h2></div>
              <ul className="people">
                {list.incoming.map((r) => (
                  <Person key={r.id} p={r.profile}>
                    <button className="btn btn-primary" disabled={busy === r.id} onClick={() => act(r.id, () => acceptFriendRequest(r.id))}>{t('Aanvaarden')}</button>
                    <button className="btn btn-plain" disabled={busy === r.id} onClick={() => act(r.id, () => removeFriendship(r.id))}>{t('Weigeren')}</button>
                  </Person>
                ))}
              </ul>
            </section>
          )}

          <section className="section">
            <div className="section-head"><h2>{t('Je vrienden')}</h2></div>
            {!list && <div className="skeleton" style={{ height: 64 }} />}
            {list && (list.friends.length ? (
              <ul className="people">
                {list.friends.map((r) => (
                  <Person key={r.id} p={r.profile} to={`/vrienden/${r.profile.id}`}>
                    <span className="faint small">{t('sinds {d}', { d: sinceFmt.format(r.since) })}</span>
                    <button className="btn btn-plain" disabled={busy === r.id} onClick={() => { if (window.confirm(t('{n} verwijderen als vriend?', { n: friendName(r.profile) }))) act(r.id, () => removeFriendship(r.id)) }}>{t('Verwijder')}</button>
                  </Person>
                ))}
              </ul>
            ) : <p className="empty">{t('Nog geen vrienden. Zoek iemand op gebruikersnaam en stuur een verzoek.')}</p>)}
          </section>

          {!!list?.outgoing.length && (
            <section className="section">
              <div className="section-head"><h2>{t('Wacht op antwoord')}</h2></div>
              <ul className="people">
                {list.outgoing.map((r) => (
                  <Person key={r.id} p={r.profile}>
                    <button className="btn btn-plain" disabled={busy === r.id} onClick={() => act(r.id, () => removeFriendship(r.id))}>{t('Intrekken')}</button>
                  </Person>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="section friends-share">
          <div><h2 className="panel-title">{t('Wat vrienden zien')}</h2><p className="muted small">{t('Alleen vrienden die je verzoek aanvaardden of wiens verzoek jij aanvaardde.')}</p></div>
          {profile && (
            <>
              <div className="set-row">
                <div><strong>{t('Trainingen en groei')}</strong><span className="muted small">{t('Workouts, sets, records en je week')}</span></div>
                <Switch label={t('Trainingen en groei')} checked={profile.share_training !== false} onChange={(v) => share({ share_training: v })} />
              </div>
              <div className="set-row">
                <div><strong>{t("Voortgangsfoto's")}</strong><span className="muted small">{t('Je foto’s met de notities erbij')}</span></div>
                <Switch label={t("Voortgangsfoto's")} checked={!!profile.share_photos} onChange={(v) => share({ share_photos: v })} />
              </div>
              <div className="set-row">
                <div><strong>{t('Lengte en gewicht')}</strong><span className="muted small">{t('Vul ze in bij Instellingen, Account')}</span></div>
                <Switch label={t('Lengte en gewicht')} checked={!!profile.share_body} onChange={(v) => share({ share_body: v })} />
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
