// Vrienden: verzoek sturen, de ander aanvaardt, daarna zie je wat die ander deelt.
import { supabase } from './supabase.js'

const check = ({ data, error }) => { if (error) throw error; return data }
const FIELDS = 'id, username, display_name, avatar_url, share_training, share_photos, share_body'

export const friendName = (p) => p?.display_name || p?.username || ''

// Gebruikers zoeken op gebruikersnaam of naam
export async function searchProfiles(q, myId) {
  const clean = q.trim().replace(/[^\p{L}\p{N} ._-]/gu, '')
  if (clean.length < 2) return []
  return check(await supabase.from('profiles').select(FIELDS)
    .or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`)
    .neq('id', myId).limit(8))
}

export async function getFriendProfile(id) {
  return check(await supabase.from('profiles').select(FIELDS).eq('id', id).maybeSingle())
}

// Alle relaties van mij, opgesplitst in vrienden, binnenkomend en verstuurd
export async function listFriendships(myId) {
  const rows = check(await supabase.from('friendships').select('id, requester_id, addressee_id, status, created_at')
    .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`).order('created_at', { ascending: false }))
  const otherOf = (r) => (r.requester_id === myId ? r.addressee_id : r.requester_id)
  const ids = [...new Set(rows.map(otherOf))]
  const profiles = ids.length ? check(await supabase.from('profiles').select(FIELDS).in('id', ids)) : []
  const byId = new Map(profiles.map((p) => [p.id, p]))
  const out = { friends: [], incoming: [], outgoing: [], byUser: new Map() }
  for (const r of rows) {
    const item = { id: r.id, since: new Date(r.created_at), profile: byId.get(otherOf(r)) }
    if (!item.profile) continue
    const kind = r.status === 'accepted' ? 'friends' : r.addressee_id === myId ? 'incoming' : 'outgoing'
    out[kind].push(item)
    out.byUser.set(item.profile.id, { ...item, kind })
  }
  out.friends.sort((a, b) => friendName(a.profile).localeCompare(friendName(b.profile)))
  return out
}

export async function sendFriendRequest(myId, otherId) {
  check(await supabase.from('friendships').insert({ requester_id: myId, addressee_id: otherId }))
}

export async function acceptFriendRequest(id) {
  check(await supabase.from('friendships').update({ status: 'accepted' }).eq('id', id))
}

// Weigeren, intrekken of ontvrienden
export async function removeFriendship(id) {
  check(await supabase.from('friendships').delete().eq('id', id))
}

// Lengte en gewicht (eigen tabel: alleen jij, of vrienden als je het deelt)
export async function getBody(userId) {
  return check(await supabase.from('profile_body').select('height_cm, body_weight_kg').eq('user_id', userId).maybeSingle())
}

export async function saveBody(userId, fields) {
  check(await supabase.from('profile_body').upsert({ user_id: userId, ...fields, updated_at: new Date().toISOString() }))
}
