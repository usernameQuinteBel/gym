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
5. `05_rep_ranges.sql` – eigen rep-bereiken per doel
6. `06a_enum.sql`, daarna de bestanden in `06b/` op volgorde – fijne spieren en 887 oefeningen
7. `07_splits.sql` – schema's (splits) en soort oefening
8. `08_supplements.sql` – supplementen en dagelijkse vinkjes

3D-model: [Z-Anatomy](https://github.com/LluisV/Z-Anatomy) – The open source atlas of anatomy – CC BY-SA 4.0, gebaseerd op [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/) – The Database Center for Life Science – CC BY-SA 2.1 Japan. Spieren, botten en ogen uit Z-Anatomy, huid van hoofd, handen en voeten uit BodyParts3D (FMA7163), vereenvoudigd en per spiergroep samengevoegd met `tools/build_model_za.py`. Het model (`apps/desktop/public/models/muscles.glb`) valt onder CC BY-SA 4.0.

Oefenbeelden: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (public domain), zwart-wit gemaakt.
