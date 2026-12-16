// Workouts uit een Hevy-export (workouts.csv) importeren via de edge function hevy-import
import { supabase } from './supabase.js'

export const HEVY_IMPORT_URL = `${import.meta.env.VITE_SUPABASE_URL ?? 'https://xpkynswqnxibbdgtowbw.supabase.co'}/functions/v1/hevy-import?format=text`

// Link voor de iPhone-opdracht, met de sleutel erin
export const hevyShortcutUrl = (key) => `${HEVY_IMPORT_URL}&key=${encodeURIComponent(key)}`

export async function importHevyFile(file) {
  if (!file) throw new Error('Geen bestand gekozen')
  if (file.size > 15 * 1024 * 1024) throw new Error('Bestand is te groot')
  const csv = await file.text()
  const { data, error } = await supabase.functions.invoke('hevy-import', { body: { csv } })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error ?? msg } catch { /* geen json */ }
    throw new Error(msg)
  }
  return data // { message, imported, skipped, new_exercises }
}

// Maakt een nieuwe importsleutel voor de iPhone-opdracht (de vorige werkt daarna niet meer)
export async function newImportKey() {
  const { data, error } = await supabase.rpc('new_import_key')
  if (error) throw new Error(error.message)
  return data
}

export async function hasImportKey(userId) {
  const { data } = await supabase.from('import_keys').select('created_at').eq('user_id', userId).maybeSingle()
  return data?.created_at ?? null
}
