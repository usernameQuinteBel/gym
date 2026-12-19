// Coach-chat: stuurt je vraag (en eventueel een voortgangsfoto) met je
// trainingsdata naar Gemini. De API-sleutel staat als secret GEMINI_API_KEY
// in Supabase en komt nooit in de app.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { encodeBase64 } from 'jsr:@std/encoding@1/base64'

// Modellen in volgorde; bij een limiet (429) of onbekend model (404) proberen we het volgende.
// Met het secret GEMINI_MODEL zet je een eigen model vooraan.
// De 'latest'-aliassen bestaan altijd en wijzen naar het nieuwste model.
const MODELS = [
  ...(Deno.env.get('GEMINI_MODEL') ? [Deno.env.get('GEMINI_MODEL')!] : []),
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
]

// Supabase stopt een functie na 150 seconden; hou zelf ruim marge.
const DEADLINE_MS = 110_000
const PER_MODEL_MS = 50_000

async function gemini(apiKey: string, payload: Record<string, unknown>) {
  const start = Date.now()
  let last = { status: 504, body: { error: { message: 'Gemini antwoordde niet op tijd' } } as any, model: '' }
  for (const model of MODELS) {
    const left = DEADLINE_MS - (Date.now() - start)
    if (left < 8000) break
    const t0 = Date.now()
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(Math.min(PER_MODEL_MS, left)),
      })
      const body = await res.json().catch(() => ({}))
      if (res.ok) {
        console.log(`Gemini ${model} ok in ${Date.now() - t0} ms`)
        return { ok: true, status: 200, body, model }
      }
      console.error(`Gemini ${model} ${res.status} na ${Date.now() - t0} ms: ${body?.error?.message ?? ''}`)
      last = { status: res.status, body, model }
      // Alleen bij limiet, onbekend model, overbelasting of ongeldige instelling het volgende proberen
      if (![400, 404, 429, 500, 503].includes(res.status)) break
    } catch (e) {
      console.error(`Gemini ${model} gaf geen antwoord na ${Date.now() - t0} ms: ${e}`)
      last = { status: 504, body: { error: { message: 'Gemini antwoordde niet op tijd' } }, model }
    }
  }
  return { ok: false, ...last }
}

// Tekst uit een antwoord, zonder de 'gedachten' van denkende modellen
const textOf = (o: any) => (o?.candidates?.[0]?.content?.parts ?? [])
  .filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? '').join('').trim()

function geminiError(r: { status: number; body: any; model: string }) {
  const msg = r.body?.error?.message ?? `status ${r.status}`
  if (r.status === 429) return { error: `Gemini-limiet bereikt (${r.model}): ${msg}`, status: 429 }
  return { error: `Gemini gaf een fout (${r.model}): ${msg}`, status: 502 }
}
const DAILY_LIMIT = 60

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const SYSTEM = `Je bent een ervaren krachttrainingscoach in een fitness-app. Je antwoordt in het Nederlands (Belgisch), kort en concreet.
Je krijgt de trainingsdata van de gebruiker: doel, rep-bereik, werksets per week per spier, krachtverandering en beste sets. Gebruik die cijfers in je antwoord in plaats van algemene tips.
Bij een foto van het lichaam: benoem eerst wat goed ontwikkeld is, daarna de werkpunten, en koppel werkpunten aan spieren die in de data weinig sets krijgen. Geef dan 1 tot 3 concrete aanpassingen (oefening, sets per week).
Vraagt de gebruiker welk gewicht hij bij een oefening moet nemen, kijk dan bij "Laatste keer per oefening" en het rep-bereik. Haalde hij in alle werksets de bovenkant van het rep-bereik, stel dan iets zwaarder voor (ongeveer +2,5 kg voor bovenlichaam, +5 kg voor benen). Zo niet, hetzelfde gewicht en proberen één herhaling meer te doen. Noem het gewicht en de reps van de laatste keer.
Vragen over oefeningen (uitvoering, alternatieven, welke spieren ze trainen) beantwoord je kort en praktisch.
Wees eerlijk maar respectvol. Geen opmerkingen over lichaamsvet of gewicht tenzij de gebruiker ernaar vraagt. Geen medische diagnoses: bij pijn of blessures raad je aan een arts of kinesist te raadplegen.
Als data ontbreekt, zeg dat en vraag wat je nodig hebt. Gebruik geen emoji.
Staat bij "Doel" of "Rep-bereik" "niet ingesteld", vraag dan eerst kort wat het doel is (bijvoorbeeld spiermassa, kracht of uithouding) en welk rep-bereik de gebruiker wil, en zeg dat dit ook kan bij Instellingen › Workout. Geef daarna pas advies.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Alleen POST' }, 405)

  const apiKey = Deno.env.get('GEMINI_API_KEY')
  if (!apiKey) return json({ error: 'GEMINI_API_KEY ontbreekt in de Supabase-secrets.' }, 500)

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, (Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY'))!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return json({ error: 'Niet ingelogd' }, 401)

  let body: { lang?: string; week?: string; message?: string; image_path?: string | null; context?: string; mode?: string; note?: string; previous?: { good?: string; improve?: string; date?: string } }
  try { body = await req.json() } catch { return json({ error: 'Ongeldige aanvraag' }, 400) }
  const context = (body.context ?? '').slice(0, 6000)
  // Engels gekozen in de app: antwoorden in het Engels
  const LANG = body.lang === 'en' ? '\n\nIMPORTANT: the user chose English. Write every answer, and every value in your JSON output, in English.' : ''

  // Weekbeoordeling voor de Groei-pagina
  if (body.mode === 'week') {
    const week = (body.week ?? '').slice(0, 12000)
    if (!week) return json({ error: 'Geen weekgegevens' }, 400)
    const prompt = [
      'Beoordeel deze trainingsweek. Kijk naar het aantal werksets per spier (10 tot 20 per week is goed voor groei, onder 6 is te weinig) en per workout of de gebruiker sterker werd dan de vorige keer.',
      'Geef:',
      '- summary: één of twee zinnen over de week als geheel, met cijfers.',
      '- good: 2 tot 4 korte punten over wat goed ging (spieren die genoeg sets kregen, oefeningen waarin hij sterker werd). Elk punt op een nieuwe regel, beginnend met "- ".',
      '- improve: 2 tot 4 korte, concrete werkpunten (welke spier te weinig sets kreeg en in welke workout je een oefening of sets toevoegt, of een oefening die achteruitging). Elk punt op een nieuwe regel, beginnend met "- ".',
      '- workouts: per workout één zin met een oordeel en één concreet advies voor de volgende keer, met de naam precies zoals in de data.',
      'Is de week nog bezig, beoordeel dan wat er al gedaan is en zeg wat er de rest van de week nog kan.',
      '',
      week,
    ].join('\n')
    const r = await gemini(apiKey, {
      system_instruction: { parts: [{ text: `${SYSTEM}${LANG}\n\nTrainingsdata:\n${context || 'geen data meegegeven'}` }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            summary: { type: 'STRING' }, good: { type: 'STRING' }, improve: { type: 'STRING' },
            workouts: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, note: { type: 'STRING' } }, required: ['name', 'note'] } },
          },
          required: ['summary', 'good', 'improve', 'workouts'],
        },
      },
    })
    if (!r.ok) { const e = geminiError(r); return json({ error: e.error }, e.status) }
    try {
      const out = JSON.parse(textOf(r.body).replace(/^```(?:json)?\s*|\s*```$/g, ''))
      return json({
        summary: String(out.summary ?? '').slice(0, 600),
        good: String(out.good ?? '').slice(0, 1200),
        improve: String(out.improve ?? '').slice(0, 1200),
        workouts: (Array.isArray(out.workouts) ? out.workouts : []).slice(0, 14).map((w: { name?: string; note?: string }) => ({ name: String(w.name ?? '').slice(0, 80), note: String(w.note ?? '').slice(0, 400) })),
      })
    } catch {
      return json({ error: 'Gemini gaf geen bruikbare beoordeling. Probeer opnieuw.' }, 502)
    }
  }

  const message = (body.message ?? '').trim().slice(0, 2000)
  const imagePath = body.image_path || null
  if (!message && !imagePath) return json({ error: 'Leeg bericht' }, 400)
  if (imagePath && !imagePath.startsWith(`${user.id}/`)) return json({ error: 'Foto hoort niet bij jou' }, 403)

  if (body.mode === 'assess') {
    if (!imagePath) return json({ error: 'Geen foto' }, 400)
    const { data: file, error } = await supabase.storage.from('progress-photos').download(imagePath)
    if (error || !file) return json({ error: 'Foto kon niet geladen worden' }, 400)
    const note = (body.note ?? '').slice(0, 1000)
    const prev = body.previous
    const prompt = [
      'Beoordeel deze voortgangsfoto op wat je aan het lichaam ziet: welke spiergroepen goed ontwikkeld en zichtbaar zijn, verhoudingen tussen boven- en onderlichaam en tussen links en rechts, symmetrie, houding en definitie.',
      'Geef de goede punten en de werkpunten, elk als 2 tot 4 korte punten van één zin, gescheiden door een nieuwe regel en beginnend met "- ".',
      'De punten gaan alleen over het lichaam op de foto, niet over de training: geen sets, oefeningen, schema of trainingsadvies in deze punten. Schrijf bijvoorbeeld "Schouders zijn breed en rond" of "Bovenborst is minder ontwikkeld dan de onderborst".',
      note ? `Notitie van de gebruiker: ${note}` : '',
      prev ? `Vorige beoordeling (${prev.date ?? 'eerder'}):\nGoed: ${prev.good ?? '-'}\nWerkpunten: ${prev.improve ?? '-'}\nVergelijk waar dat zinvol is.` : '',
      'Is er geen lichaam te zien, zeg dat dan in beide velden.',
    ].filter(Boolean).join('\n\n')
    const r = await gemini(apiKey, {
      system_instruction: { parts: [{ text: `${SYSTEM}${LANG}\n\nTrainingsdata:\n${context || 'geen data meegegeven'}` }] },
      contents: [{ role: 'user', parts: [
        { inline_data: { mime_type: file.type || 'image/jpeg', data: encodeBase64(new Uint8Array(await file.arrayBuffer())) } },
        { text: prompt },
      ] }],
      generationConfig: {
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
        responseSchema: { type: 'OBJECT', properties: { good: { type: 'STRING' }, improve: { type: 'STRING' } }, required: ['good', 'improve'] },
      },
    })
    if (!r.ok) { const e = geminiError(r); return json({ error: e.error }, e.status) }
    const o = r.body
    try {
      const raw = textOf(o).replace(/^```(?:json)?\s*|\s*```$/g, '')
      const out = JSON.parse(raw)
      return json({ good: String(out.good ?? '').slice(0, 1000), improve: String(out.improve ?? '').slice(0, 1000) })
    } catch {
      console.error('Onbruikbare beoordeling', JSON.stringify(o?.candidates?.[0] ?? o).slice(0, 500))
      return json({ error: 'Gemini gaf geen bruikbare beoordeling. Probeer opnieuw.' }, 502)
    }
  }

  // Daglimiet zodat de gratis Gemini-quota niet opraakt
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { count } = await supabase.from('coach_messages').select('id', { count: 'exact', head: true })
    .eq('user_id', user.id).eq('role', 'user').gte('created_at', since)
  if ((count ?? 0) >= DAILY_LIMIT) return json({ error: `Je zit aan ${DAILY_LIMIT} vragen vandaag. Probeer morgen opnieuw.` }, 429)

  // Eerdere berichten als geheugen (laatste 12)
  const { data: history } = await supabase.from('coach_messages')
    .select('role, content, image_path').eq('user_id', user.id).order('created_at', { ascending: false }).limit(12)

  const parts: Record<string, unknown>[] = []
  // Bij een vervolgvraag de laatst gestuurde foto opnieuw meegeven, zodat de coach ze nog 'ziet'
  const lastPhoto = imagePath ?? (history ?? []).slice(0, 6).find((m) => m.image_path)?.image_path ?? null
  if (lastPhoto && lastPhoto.startsWith(`${user.id}/`)) {
    const { data: file, error } = await supabase.storage.from('progress-photos').download(lastPhoto)
    if ((error || !file) && imagePath) return json({ error: 'Foto kon niet geladen worden' }, 400)
    if (file) parts.push({ inline_data: { mime_type: file.type || 'image/jpeg', data: encodeBase64(new Uint8Array(await file.arrayBuffer())) } })
  }
  parts.push({ text: message || 'Wat zie je op deze foto? Wat is goed en wat zijn werkpunten?' })

  const contents = [
    ...(history ?? []).reverse().map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    { role: 'user', parts },
  ]

  // Vraag eerst bewaren, zodat ze vóór het antwoord staat
  const { data: asked, error: askErr } = await supabase.from('coach_messages')
    .insert({ user_id: user.id, role: 'user', content: message || 'Wat zie je op deze foto?', image_path: imagePath })
    .select('id').single()
  if (askErr) return json({ error: askErr.message }, 500)
  const undo = () => supabase.from('coach_messages').delete().eq('id', asked.id)

  const r = await gemini(apiKey, {
    system_instruction: { parts: [{ text: `${SYSTEM}${LANG}\n\nTrainingsdata van vandaag:\n${context || 'geen data meegegeven'}` }] },
    contents,
    generationConfig: { maxOutputTokens: 4096 },
  })
  if (!r.ok) {
    await undo()
    const e = geminiError(r)
    return json({ error: e.error }, e.status)
  }
  const out = r.body
  const reply = textOf(out)
  if (!reply) {
    await undo()
    return json({ error: 'Geen antwoord van Gemini (mogelijk geblokkeerd).' }, 502)
  }

  const { error: insErr } = await supabase.from('coach_messages')
    .insert({ user_id: user.id, role: 'assistant', content: reply.slice(0, 8000) })
  if (insErr) return json({ error: insErr.message }, 500)

  return json({ reply })
})
