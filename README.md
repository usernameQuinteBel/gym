# Gym

Workout-tracker voor vrienden: workouts maken, sessies loggen, vrienden volgen en (later) AI-suggesties voor gewicht en reps.

**Stack:** React + Vite (frontend, gehost op Netlify) · Supabase (auth, PostgreSQL met RLS, storage)

## Lokaal starten

```bash
npm install
cp .env.example .env   # vul je publishable key in
npm run dev
```

## Omgevingsvariabelen

| Naam | Waar te vinden |
|---|---|
| `VITE_SUPABASE_URL` | Supabase → Project Settings → Data API |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys (publishable) |

Zet dezelfde variabelen in Netlify bij **Site configuration → Environment variables**.

## Database

De SQL-scripts staan in `supabase/`:
1. `01_schema.sql` – tabellen, enums, triggers
2. `02_rls_seed.sql` – RLS-policies en gedeelde oefeningen
