# Gym

Twee apps op dezelfde Supabase-database:

- **apps/mobile**: webapp voor de gsm. Routines, sets loggen in de gym, rusttimer, oefeningen met uitleg.
- **apps/desktop**: dashboard voor de pc. Weekoverzicht, lichaamskaart met sets per spiergroep, krachtgroei per spiergroep. Later in te pakken als Windows-app met Tauri.
- **packages/shared**: Supabase-client, login, database-calls en berekeningen (1RM, sets per spier), zodat beide apps dezelfde cijfers tonen.

## Starten

```bash
npm install
npm run dev:mobile    # http://localhost:5173 (ook bereikbaar op je gsm via het netwerkadres)
npm run dev:desktop   # http://localhost:5174
```

De `.env` staat in de root van de repo en geldt voor beide apps:

| Naam | Waar te vinden |
|---|---|
| `VITE_SUPABASE_URL` | Supabase → Project Settings → Data API |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys (publishable) |

## Database

De SQL-scripts staan in `supabase/`, in volgorde uitgevoerd:

1. `01_schema.sql` – tabellen, enums, triggers
2. `02_rls_seed.sql` – RLS-policies en gedeelde oefeningen
3. `03_sessions.sql` – aanpassingen voor sessies loggen
4. `04_exercise_media.sql` – uitleg, beelden en privé eigen oefeningen

Oefenbeelden: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (public domain), zwart-wit gemaakt.
