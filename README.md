# Ada Khata

A personal, offline-first Android khata (ledger) app for a truck ada (truck stand) owner.
One owner, cash only, PKR whole rupees. Built with React Native + Expo (SDK 58) + TypeScript.

**Guest mode works right now** — no account, no internet, no `.env` file needed. Google
sign-in and cloud sync are implemented against Supabase but stay disabled until you add
your own Supabase project values (see `supabase/README.md`).

## Features

- **Gaariyan (trucks):** one simple searchable list of all trucks (no status tabs).
  Name, gaari number, phone, CNIC (masked), status `Ada Pe Hai` / `Chali Gayi` with
  arrival/departure stamps, duplicate gaari-number warning.
- **Hisab (per-truck ledger):** `Paisay Diye` increases Lena Hai, `Paisay Liye` reduces it.
  Running baqaya, `Hisab Barabar` at zero, opening balance, edit/delete/backdate entries.
- **Kharcha (own expenses):** fixed categories Khana, Diesel, Mazdoor, Repair, Chai Pani,
  Bijli, Other. Today/week/month and category totals inside Roznamcha.
- **Roznamcha (daily cash book):** Cash Aaya / Cash Gaya / Net per day and month,
  merged chronological movements, any past date.
- **Home dashboard:** trucks at ada, total Lena Hai / Dena Hai, today's kharcha and cash.
- **Exports (everything, offline):** truck list, per-truck ledger statement, kharcha
  statement, roznamcha, baqaya list — each as PDF, XLSX and CSV — plus full backup
  (XLSX workbook + JSON restore file) and safe merge-by-ID restore. CNIC masked by
  default; full CNIC is a per-export opt-in.
- **Languages:** English, Roman Urdu, Urdu (RTL). **Themes:** System / Light / Dark.
- **Lock:** optional 4-digit PIN (salted hash in SecureStore) + fingerprint unlock,
  auto-lock timer, PIN/biometric required to reveal full phone/CNIC.
- **Offline-first:** local SQLite is the source of truth. In authenticated mode every
  write also goes to a persistent outbox and syncs to Supabase automatically when
  internet returns. Guest data is kept in a separate local scope and never uploads.

## Run it locally (Guest mode)

Prerequisites: Node 20+ and npm. For a physical device/emulator build you also need
JDK 17 + Android Studio — see [SETUP_WINDOWS.md](SETUP_WINDOWS.md).

```powershell
npm install
npx expo start
```

> **Expo Go note:** this app uses native modules (`expo-sqlite`, `expo-secure-store`,
> `expo-local-authentication`, `expo-print`, …). Expo Go may not include everything
> needed, so the reliable route is a **development build** on a device or emulator:
>
> ```powershell
> npx expo run:android
> ```
>
> That compiles and installs the app once; afterwards `npx expo start` serves JS updates
> to it. Guest mode needs **no `.env`** either way — just tap **Continue as Guest**.

Windows helper scripts (non-destructive, no admin rights):

```powershell
.\scripts\check-env.ps1     # check node/npm/java/adb/ANDROID_HOME
.\scripts\setup.ps1         # npm install + typecheck + tests
.\scripts\run-android.ps1   # checks, then npx expo run:android
```

## Enable Google sign-in + cloud sync (later)

1. Create your own Supabase project and run `supabase/migrations/20261231000001_init.sql`.
2. Enable the Google provider in Supabase Auth; add redirect URL `adakhata://auth/callback`.
3. Copy `.env.example` to `.env` and fill in **your** project URL and publishable/anon key.
   Never put the `service_role` key in the app.
4. Full steps: [supabase/README.md](supabase/README.md).

Until then the Google button explains that configuration is required — it never fakes a login.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start Metro / Expo dev server |
| `npm run android` | Start dev server targeting Android |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run lint` | ESLint |
| `npm test` | Jest unit tests (domain calculations, reports, backup) |
| `npm run doctor` | Expo Doctor diagnostics |
| `npm run export:android` | Bundle the Android JS (`expo export`) as a build sanity check |

## Project structure

```text
src/app/            Expo Router screens
  index.tsx         Entry: Google sign-in / Continue as Guest
  (tabs)/           Home, Gaariyan, Roznamcha, Settings (4 bottom tabs)
  truck-form.tsx    Gaari Add/Edit
  hisab/[id].tsx    Truck detail + ledger
  entry-form.tsx    Entry Add/Edit (Paisay Diye / Liye)
  kharcha-form.tsx  Kharcha Add/Edit
src/domain.ts       Pure calculations, validation, formatting (no RN imports)
src/db.ts           SQLite schema, repositories, outbox, guest seed data
src/report.ts       Pure report builders shared by PDF/XLSX/CSV
src/exports.ts      On-device PDF/XLSX/CSV generation + share sheet
src/supabase.ts     Supabase config guard, Google OAuth, push/pull sync
src/store.tsx       App state, settings, lock, sync status
src/i18n.ts         English / Roman Urdu / Urdu strings
src/theme.ts        Design tokens (light + dark)
src/components.tsx  Shared UI primitives
supabase/           SQL migrations, RLS policies, setup guide, RLS checks
docs/source/        PRD, TRD, implementation plan, design spec
__tests__/          Jest tests
scripts/            Windows PowerShell helpers
```

## More docs

- [SETUP_WINDOWS.md](SETUP_WINDOWS.md) — Windows environment setup
- [docs/TESTING_GUEST_MODE.md](docs/TESTING_GUEST_MODE.md) — full guest-mode test tour
- [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) — honest limitations
- [supabase/README.md](supabase/README.md) — cloud setup when you are ready
