# FinanceOS

Persönlicher Finanz-Tracker für Konten, Ausgaben, Depot und Sparziele, gebaut als Referenzprojekt mit Next.js, Supabase und TypeScript.

![Dashboard](docs/screenshots/dashboard.png)

<sub>Alle Screenshots zeigen erfundene Demo-Daten. Die Börsenkurse, Charts und Dividenden stammen live von Yahoo Finance.</sub>

## Funktionen

- **Dashboard:** Gesamtvermögen, monatlicher Cashflow, Finanz-Health-Score und Vermögensentwicklung
- **Transaktionen:** erfassen, kategorisieren (auch per Regeln) oder als Freitext eingeben („45 € bei Aldi“)
- **Investments:** Portfolio mit Benchmark-Vergleich, Dividendenübersicht und -kalender, Trading-212-Sync und CSV-Import
- **Budgets und Sparziele:** Monatslimits je Kategorie, Ziele mit Fortschritt und Frist
- **Abos:** wiederkehrende Zahlungen erkennen und verwalten
- **Berichte, Versicherungen, Steuern:** Zeitraumauswertungen, Policen und realisierte Gewinne
- **Mehrere Währungen:** Anzeige in der Währung des Profils

| Portfolio | Dividenden |
| --- | --- |
| ![Portfolio](docs/screenshots/portfolio.png) | ![Dividenden](docs/screenshots/dividends.png) |

| Berichte | Budgets |
| --- | --- |
| ![Berichte](docs/screenshots/reports.png) | ![Budgets](docs/screenshots/budgets.png) |

![Abos](docs/screenshots/subscriptions.png)

## Technik

| Bereich | Eingesetzt |
| --- | --- |
| Frontend und API | Next.js 15 (App Router), React 19, Tailwind CSS, Recharts |
| Daten und Login | Supabase (Postgres, Auth, Row Level Security) |
| KI | DeepSeek (Freitext-Eingabe, Policen-Analyse, Marktstimmung) |
| Marktdaten | `yahoo-finance2` |
| Desktop | Tauri 2 |
| Monorepo und Qualität | pnpm, Turborepo, Zod, Vitest, GitHub Actions |

```
apps/web         Next.js-App inklusive API-Routen und Tauri-Hülle
packages/core    Berechnungen: Budgets, Risiko, wiederkehrende Zahlungen
packages/ai      Anbindung an das Sprachmodell
packages/db      Datenbank-Typen
packages/ui      Gemeinsame UI-Bausteine
supabase         Migrationen und Datenbank-Tests
```

## Einrichtung

Voraussetzungen: Node.js ab Version 20, pnpm 10, ein Supabase-Projekt und die [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
pnpm install

# Datenbankschema in das eigene Supabase-Projekt einspielen
supabase init
supabase link --project-ref <projekt-ref>
supabase db push

# Umgebungsvariablen anlegen und ausfüllen
cp apps/web/.env.local.example apps/web/.env.local

pnpm dev
```

Danach läuft die App unter <http://localhost:3000>. Das eigene Konto wird unter `/auth/signup` angelegt.

> Wer die App öffentlich erreichbar betreibt, sollte nach der eigenen Registrierung in Supabase neue Anmeldungen deaktivieren.

| Variable | Zweck |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL des Supabase-Projekts |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Öffentlicher Schlüssel des Projekts |
| `SUPABASE_SERVICE_ROLE_KEY` | Serverseitiger Schlüssel, niemals veröffentlichen |
| `DEEPSEEK_API_KEY` | Nur für die KI-Funktionen |
| `BROKER_ENCRYPTION_KEY` | Verschlüsselt gespeicherte Broker-API-Keys, z. B. `openssl rand -hex 32` |

Als Desktop-Fenster lässt sich die App mit `pnpm --filter @financeos/web tauri:dev` starten. Ein fertiges Desktop-Paket (Release-Build) ist nicht eingerichtet.

## Tests

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm test:db   # wendet alle Migrationen auf ein Wegwerf-Postgres an (benötigt Docker)

# Browser-Tests für Login, Registrierung und Zugriffsschutz (ohne echtes Supabase)
pnpm --filter @financeos/web exec playwright install chromium   # einmalig
pnpm --filter @financeos/web test:e2e
```

## Bekannte Einschränkungen

- Beim CSV-Import werden Beträge in Fremdwährung nicht umgerechnet.
- Manuell angelegte Wertpapiere speichern keine Währung. Ein Wechsel der Profilwährung rechnet ihre Werte deshalb nicht um.
- Der CSV-Import versteht nur das Format von Trading 212.
