# Known Limitations

Honest status of this build. Anything not listed as verified here should be treated
as unverified until tested on a real device with real configuration.

## Not live-tested (needs owner configuration / hardware)

- **Supabase + Google sign-in are not live-tested.** The code, SQL migrations, RLS
  policies and OAuth flow are implemented, but `.env` ships with placeholders only.
  Until the owner creates a Supabase project, runs the migration, enables the Google
  provider and fills `.env`, the Google button shows "Configure Supabase to enable"
  and cloud sync does not run. Guest mode is the fully testable path today.
- **No Android device/emulator verification in the build environment** (no JDK/adb
  there). Typecheck, unit tests, lint, Expo Doctor and the Android JS bundle export
  were run; on-device behaviour (native modules, share sheet, biometrics, PDF
  rendering) still needs a smoke test via `npx expo run:android` — see
  [TESTING_GUEST_MODE.md](TESTING_GUEST_MODE.md).
- **Biometric unlock** depends on device hardware/enrolment and a development build.
  If unavailable, PIN unlock is the fallback; biometrics are never simulated.
- **RLS policies** ship with manual check queries (`supabase/tests/rls_checks.sql`)
  but have not been executed against a live Supabase project yet.

## Deliberate design decisions

- **Sync conflict rule:** last write *accepted by the server* wins (server trigger
  stamps `updated_at`), which is deterministic under device clock skew. Two phones
  editing the *same record* offline: the later sync wins. Separate ledger entries
  from two devices both survive (client-generated UUIDs).
- **Guest data never auto-migrates** to a cloud account. Guest and authenticated
  scopes are separate; signing in later starts with that account's own data.
  Importing guest data into an account would be a future explicit feature.
- **Phone and CNIC are optional** (name + gaari number required), resolving the
  PRD/TRD inconsistency in favour of the form semantics.
- **PIN is 4 digits** (PRD), not 4–6 (TRD).
- **Manual Sync Now** exists only as a secondary action in Settings; normal sync is
  automatic on reconnect/foreground.
- **Restore is merge-by-ID only** — it never deletes existing rows. There is no
  destructive "replace" restore mode.
- **Money display** uses Pakistan lakh grouping (`Rs 1,25,000`) everywhere.

## Technical limitations

- **SQLite is not encrypted at rest.** The PIN is stored as a salted hash in
  SecureStore (Android Keystore), and phone/CNIC are masked in UI/exports, but the
  local database file itself relies on Android app sandboxing + device lock.
  SQLCipher-style encryption would need a native-build change and is not claimed.
- **Urdu PDF rendering** uses the system font fallback; a Nastaliq font is not
  bundled, so Urdu PDFs may render in a default Arabic-script font depending on
  the device. Urdu UI layout is RTL-mirrored manually (logical row direction),
  not via a full `I18nManager` restart, so some native components may not mirror.
- **Date entry** is a `YYYY-MM-DD` text field rather than a native date picker.
- **Account deletion** of cloud data is handled by deleting the Supabase Auth user
  (foreign keys cascade); there is no in-app self-service deletion flow yet.
- **Performance targets** (2,000 trucks / 50,000 entries) are design goals from the
  PRD, not benchmarked on a low-end device yet.
