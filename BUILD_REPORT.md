# Ada Khata — Build Report (31 Dec 2026)

## Status
Complete local-first Android app source, rebuilt clean from scratch (old partial
implementation archived at `~/workspace/AdaKhata-legacy-archive-2026-12-31.zip`).
Guest mode is fully usable offline with sample data; Supabase/Google are
code-complete behind placeholders and were **not** live-tested (no owner credentials).

## What was built
- Expo SDK 58 + React Native + TypeScript + Expo Router, Android package `com.adakhata.app`, scheme `adakhata`.
- 9 screens: Google Sign-In + Continue as Guest, Home, Gaariyan (**one simple list, no status tabs/filter**),
  Gaari Add/Edit, Hisab, Entry Add/Edit, Roznamcha (with kharcha summary inside), Kharcha Add/Edit, Settings.
- SQLite local source of truth, guest/user scope isolation (composite `(scope,id)` PK),
  persistent outbox, auto sync push/pull with composite `(updated_at,id)` cursor,
  server-stamped `updated_at` (last-accepted-by-server wins), tombstones.
- Supabase SQL migration with RLS on all tables and composite FK preventing
  cross-user ledger attachment; Google OAuth via Supabase Auth (PKCE), disabled
  with a clear message while `.env` placeholders are unfilled — never fakes login.
- Exports E1–E6 on-device/offline: truck list, ledger statement, kharcha statement,
  roznamcha, baqaya list (PDF/XLSX/CSV), full backup XLSX + versioned JSON,
  safe merge-by-ID restore with preview. CNIC masked by default, per-export opt-in.
- English / Roman Urdu / Urdu, light/dark/system themes per design.md v2.0
  (warm ivory, forest green, warm orange, hero cards, tinted icon wells).
- 4-digit PIN (salted hash in SecureStore), fingerprint unlock, auto-lock,
  CNIC reveal gated, PIN removal requires verification, lock attempt cooldown.

## Verification (this environment: Node 24, npm 10; no JDK/adb/Android device)
| Check | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 errors, 0 warnings; eslint pinned to 9.x for Expo 58 plugins) |
| `npm test -- --runInBand` | PASS — 14/14 (domain + report/backup) |
| `npx expo install --check` | PASS — dependencies up to date |
| `npx expo-doctor` | PASS — 20/20 (after adding missing `expo-font` peer) |
| `npx expo export --platform android` | PASS — Android Hermes bundle produced (5.2 MB) |
| Android native build / device run | NOT RUN — no JDK/Android SDK in build environment |
| Supabase auth/sync/RLS live | NOT RUN — placeholder credentials only |

An independent security/correctness review found 2 Critical + 6 High issues
(PKCE flow type, outbox ordering/poison row, scope PK collisions, restore
validation, backup CNIC masking, sync mutex, PIN removal auth, export period);
all were fixed and checks re-run green afterwards.

## Run locally (Windows)
```powershell
npm install
npx expo start          # Metro; Guest mode needs no .env
npx expo run:android    # development build on emulator/device (recommended;
                        # native modules may exceed Expo Go)
```
See `SETUP_WINDOWS.md`, `docs/TESTING_GUEST_MODE.md`, `supabase/README.md`.

## Owner configuration still required
1. Create Supabase project, run `supabase/migrations/20261231000001_init.sql`.
2. Enable Google provider in Supabase + Google Cloud OAuth clients;
   redirect URL `adakhata://auth/callback`.
3. Copy `.env.example` to `.env`, fill Supabase URL + publishable/anon key
   (never the service_role key).
4. Verify RLS with `supabase/tests/rls_checks.sql` using two test users.

## Known limitations
See `docs/KNOWN_LIMITATIONS.md`. Headlines: no device verification yet,
Urdu PDF uses system-font fallback (no bundled Nastaliq), manual RTL mirroring,
SQLite not encrypted at rest, guest data never auto-migrates to cloud,
account deletion needs a server-side path (not in MVP build).
