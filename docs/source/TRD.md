# Ada Khata — Technical Requirements Document

See also: [PRD](PRD.md) · [Implementation Plan](IMPLEMENTATION_PLAN.md)

**Technical Requirements Document · v1.0 · 31 Dec 2026**

Personal Android ledger for a truck ada: trucks on site, each party's lena/dena, daily cash book and own kharcha — offline-capable, synced to the owner's Google account, fully exportable.

- Android only
- Single owner
- Cash only · PKR

## Confirmed scope this TRD implements

- One user, multiple Android devices. Data tied to his Google account; app works offline at the ada and syncs when network returns.
- Entries are minimal: amount + note + date. Cash only — no bank/JazzCash/EasyPaisa tracking, no itemised billing.
- Money is whole rupees (PKR), stored as integers, never floats.
- Three selectable languages: English, Urdu (full RTL), Roman Urdu. Light and dark mode on all 8 screens: Home, Gaariyan, Gaari Add Karo, Hisab, Entry Add Karo, Roznamcha, Kharcha Add Karo, Settings.
- Per truck party: name, gaari number, phone, CNIC. Everything exportable: truck list, each truck's ledger statement, own kharcha statement, roznamcha, baqaya list, full backup.
- App lock: PIN + fingerprint. CNIC masked by default everywhere.

## Stack decision (owner-directed)

| Layer | Decision |
|---|---|
| App | React Native + Expo, TypeScript, Expo Router (file-based navigation). Android-only build via EAS. |
| Backend | Supabase — Postgres database, Row Level Security on every table, Supabase Auth. |
| Identity | Google sign-in through Supabase Auth (OAuth). All rows carry `user_id` = the Google-backed Supabase user UUID. |
| Client SDK | `@supabase/supabase-js`; session persisted in AsyncStorage/SecureStore. |
| Local data | SQLite (`expo-sqlite`) cache + outbox queue for offline writes (Section 1). |
| Exports | `expo-print` (PDF from HTML), `expo-file-system` + `expo-sharing` for PDF/CSV/XLSX/JSON and WhatsApp share. |

Single-user volume (hundreds of trucks, thousands of entries) sits comfortably inside Supabase's free tier — expected cost Rs 0. Postgres also means the data is plain SQL: full backup/export is trivial and there is no proprietary lock-in.

## 1 · Architecture & offline strategy

### Layers

| Layer | Responsibility |
|---|---|
| UI (Expo Router) | 8 screens as routes under `app/`; theme + language aware; renders store state only. |
| State | Zustand (or Context + reducers) stores per feature; derived totals via shared calc functions in `lib/calc.ts`. |
| Repositories | `lib/repo/` (trucks, ledger, expenses) + `lib/export/`. All Supabase + SQLite access here; screens never query directly. |
| Data | Supabase Postgres (source of truth when online) + on-device SQLite mirror for offline reads/writes. |

### Offline — addressed honestly

Supabase has no built-in offline sync (unlike Firestore), so offline is an explicit subsystem the app owns — a hard requirement: fully usable offline, auto-sync when internet returns.

- Local mirror is the on-device source of truth: SQLite tables mirroring the three Supabase tables; each row has client UUID, `updated_at`, `deleted_at` tombstone, `sync_state` (`synced` / `pending`). All reads/writes/exports hit SQLite only. On reconnect, pull since last `updated_at` watermark and merge.
- Outbox queue: every write applies to SQLite immediately and appends an operation to a persistent outbox table. Sync worker flushes in order on reconnect (NetInfo + foreground), retry with backoff; UUID upserts make retries idempotent.
- Sync status UI on Home/Settings: Offline / Syncing… / Synced + pending count + Sync Now button; pending rows show a dot. Normal sync is automatic — no owner action needed.
- Persisted session: after first Google login (needs internet), session is stored locally and refreshed when online; app opens fully offline thereafter, PIN-gated. Only sign-out/revocation forces online re-login.
- Honest limit: same record edited offline on two devices → last-write-wins keeps later `updated_at`, other edit lost. New entries never collide (separate UUID rows).
- Conflicts: last-write-wins per row by `updated_at`. Entries are separate rows, so two devices adding entries never overwrite each other. Soft deletes (`deleted_at`) propagate instead of rows resurrecting on pull.
- Realtime (optional): Supabase Realtime makes a second online device update live; foreground pull is the fallback, not required for correctness.

### First sign-in on a second device

1. Install → Google sign-in → full dataset for that `user_id` pulls into SQLite.
2. PIN/fingerprint and language/theme are per-device (never synced): set fresh PIN after first sign-in. Thereafter both devices converge via outbox push + watermark pull.

> **Design rule:** network is only for sync and first sign-in. The outbox/sync worker is the highest-risk module — build and test it early (M2).

## 2 · Database schema (Supabase Postgres)

Three tables. Every table carries `user_id uuid references auth.users` — the Google-backed Supabase identity — plus client-generated UUID primary keys (required for offline creation) and soft-delete/timestamp columns. Entry/expense dates are `date` type (Asia/Karachi calendar day) so backdated entries never shift across timezones.

```sql
create table public.trucks (
   id uuid primary key,
   user_id uuid not null references auth.users(id) default auth.uid(),
   name text not null,
   name_normalized text not null,
   gaari_number text not null,
   gaari_number_normalized text not null,
   phone text not null,
   cnic text not null,               -- 13 digits, unformatted
   status text not null default 'at_ada'
     check (status in ('at_ada','left')),
   arrived_at timestamptz, left_at timestamptz,
   balance_cached integer not null default 0,      -- signed Rs
   total_diye_cached integer not null default 0,
   total_liye_cached integer not null default 0,
   created_at timestamptz not null default now(),
   updated_at timestamptz not null default now(),
   deleted_at timestamptz
);
```

- `balance_cached`: positive = lena hai (party owes owner), negative = dena hai. Cache only — truth is derived from entries (next page).
- Normalized columns (`name_normalized` lowercased; gaari number uppercase, spaces/hyphens stripped, e.g. `LEA1234`) power search and the duplicate-number warning.
- Hisab is per gaari record (default decision, Section 9): one person with two gaariyan = two records, two baqayas. Same phone/CNIC on multiple records is allowed; same normalized gaari number warns, never hard-blocks (plates get reused).

> **Money rule:** every amount — columns, math, exports — is an integer number of rupees (`integer`, `check > 0` on entries/expenses). No floats, no paisa, anywhere. Lakh-style grouping (`Rs 1,25,000`) happens only at display time.

```sql
create table public.ledger_entries (
   id uuid primary key,
   user_id uuid not null references auth.users(id) default auth.uid(),
   truck_id uuid not null references public.trucks(id),
   type text not null check (type in ('diye','liye')),
   amount integer not null check (amount > 0),    -- whole Rs
   note text not null default '',
   entry_date date not null,
   created_at timestamptz not null default now(),
   updated_at timestamptz not null default now(),
   deleted_at timestamptz
);
create table public.expenses (
   id uuid primary key,
   user_id uuid not null references auth.users(id) default auth.uid(),
   amount integer not null check (amount > 0),
   category text not null check (category in
     ('khana','diesel','mazdoor','repair',
      'chai_pani','bijli','other')),
   note text not null default '',
   expense_date date not null,
   created_at timestamptz not null default now(),
   updated_at timestamptz not null default now(),
   deleted_at timestamptz
);
create index on public.trucks (user_id, status, name_normalized);
create index on public.ledger_entries (user_id, truck_id, entry_date, created_at);
create index on public.ledger_entries (user_id, entry_date);
create index on public.expenses (user_id, expense_date);
create index on public.trucks (user_id, updated_at);
-- + updated_at indexes on entries/expenses for sync watermark pulls
```

### Balance derivation — entries are truth, cache is convenience

- True balance = Σ diye − Σ liye over non-deleted entries. Positive → Lena Hai; negative → Dena Hai (display absolute value).
- Entry create/edit/delete adjusts the truck's cached fields in the same local transaction, and the outbox carries both changes. Opening Hisab recomputes from entries and silently repairs cache drift (heals two-device races). Exports always recompute, never trust cache.
- Running balance: sort by (`entry_date`, `created_at`), accumulate signed amounts. Backdated insert/edit/delete just re-runs this — no stored running values to go stale.

### Roznamcha is a derived view, not a table

For a day/month: Cash Aaya = Σ liye; Cash Gaya = Σ diye + Σ expenses; Net = Aaya − Gaya. Rows merge entries (truck name/number) and expenses (category). No duplicate storage, so roznamcha can never disagree with ledgers. Search (name/number/phone) filters the local SQLite mirror using normalized fields — instant and offline at this scale.

## 3 · Auth & security

### Google sign-in via Supabase Auth

- Flow: `expo-auth-session` + `expo-web-browser` open Supabase's Google OAuth URL; Google returns to Supabase, which redirects to the app deep link `adakhata://auth/callback`; app extracts tokens and calls `supabase.auth.setSession()`. Session auto-refreshes and persists locally.
- Expo Go limitation: custom-scheme OAuth redirects do not work reliably in Expo Go. Development and testing use an Expo development build (and the EAS standalone build for release) from day one — plan for this in M1, not as a surprise later.
- Supabase dashboard setup: enable Google provider (Google Cloud OAuth client ID/secret), add redirect URLs `adakhata://auth/callback` (and the Expo dev redirect if used) to Auth → URL Configuration.
- No passwords in the app at all; account recovery is Google's. Sign-out in Settings behind PIN confirmation.

### Row Level Security — the actual security boundary

```sql
alter table public.trucks enable row level security;
-- repeat for ledger_entries, expenses
create policy "owner select" on public.trucks
  for select using (auth.uid() = user_id);
create policy "owner insert" on public.trucks
  for insert with check (auth.uid() = user_id);
create policy "owner update" on public.trucks
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "owner delete" on public.trucks
  for delete using (auth.uid() = user_id);
```

Same four policies on all three tables. Schema, RLS and indexes live as SQL migrations in the repo so the backend is reproducible from scratch.

### Keys & secrets

- App env: `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. The anon/publishable key is safe to ship — RLS is what protects data.
- The `service_role` key never enters the app or repo. It bypasses RLS entirely; it exists only in the Supabase dashboard / owner's password manager.

### App lock & CNIC

- 4–6 digit PIN stored as salted hash in `expo-secure-store` (Android Keystore); fingerprint via `expo-local-authentication`; auto-lock after 2 min background (configurable). Lock screen shows no names/balances.
- CNIC masked in all lists (`35202-*******-1`); full value only on Hisab after unlock, tap-to-reveal. Exports mask by default; full CNIC is an explicit per-export opt-in with warning.
- No analytics/ads SDKs; crash logs must scrub name/CNIC/phone.

## 4 · Languages, theming & screens

### i18n — English / Urdu / Roman Urdu

- `i18next` + `react-i18next` with locale files `en.json`, `ur.json`, `roman-ur.json` (custom code; Roman Urdu is not a standard locale). Every user-visible string — including export headers — goes through i18n; no hardcoded labels.
- Urdu = full RTL: `I18nManager.forceRTL(true)` when Urdu is selected (requires app reload — handle with a clean restart prompt/flow), styles use start/end semantics, never left/right. Numbers, gaari numbers, phone and CNIC stay LTR-embedded. Test mirroring on every screen, especially Hisab and Roznamcha rows.
- Font: bundle Noto Nastaliq Urdu via `expo-font` for Urdu UI and PDF export; Latin UI uses the brand sans. Nastaliq line-height is tall — test list rows/buttons at large font scale.
- Dates `dd MMM yyyy` with localized months; amounts lakh-grouped (`1,25,000`) in all languages.
- Language/theme persisted per device (AsyncStorage).

### Theme tokens (light + dark, all 8 screens)

| Token | Light | Dark |
|---|---|---|
| Primary (deep green) | `#0D4D33` | `#2E7D5B` on charcoal-green |
| Accent (amber) | `#E8A33D` | `#E8A33D` |
| Background | Warm off-white `#FAF6EE` | Charcoal-green `#10201A` |
| Lena / Dena semantics | Green = lena hai, red/amber = dena hai in both modes, always paired with a text label, never colour alone. | Green = lena hai, red/amber = dena hai in both modes, always paired with a text label, never colour alone. |

Setting: System / Light / Dark. One token set in `lib/theme.ts` consumed via context — no per-screen colour literals.

### Screen → data mapping (Expo Router routes)

| Screen | Reads / writes |
|---|---|
| Home | At-ada count, total lena/dena, today's aaya/gaya/kharcha, sync status. |
| Gaariyan | One simple list of all trucks (no `at_ada` / `left` tabs or filter), search, per-row baqaya, add-truck button. Status stays on the record/detail, not as a list filter. |
| Gaari Add Karo | Create/edit truck; duplicate warning; validation (Section 6). |
| Hisab | Truck detail, masked CNIC/phone, entries + running balance, Diye/Liye, statement export. |
| Entry Add Karo | Create/edit entry: type, amount, note, date. |
| Roznamcha | Derived day/month view over entries + expenses; export. |
| Kharcha Add Karo | Create/edit expense: amount, category chips, note, date. |
| Settings | Google account, language, theme, PIN/fingerprint, sync status, backup/export centre. |

## 5 · Export engine — everything is exportable

Exports are a first-class subsystem (`lib/export/`), not per-screen afterthoughts. Every list, ledger and statement has an export action; Settings holds the full backup. All exports generate on-device from the SQLite mirror — offline-safe, free, and no data passes through third-party converters.

| Export | Formats | Contents & options |
|---|---|---|
| Truck list | PDF · XLSX · CSV | All trucks, no status filter (search text applied if exporting from a search). Name, gaari number, phone, CNIC (masked default, opt-in full), status, arrived/left dates, baqaya with lena/dena label. Footer: count + total lena + total dena. |
| Per-truck ledger statement | PDF · XLSX · CSV | Date range (all / month / custom). Header: party, gaari, phone, masked CNIC. Rows: date, note, diye, liye, running balance. Opening balance row when range excludes older entries; closing baqaya highlighted. The WhatsApp-shareable hisab. |
| Own kharcha statement | PDF · XLSX · CSV | Date range. Category summary (khana/diesel/mazdoor/repair/chai-pani/bijli/other) + itemised rows (date, category, note, amount) + grand total. |
| Roznamcha | PDF · XLSX · CSV | Daily or monthly. Merged cash rows (party entries + kharcha), aaya / gaya / net per day and for the period. |
| Baqaya list (all balances) | PDF · XLSX · CSV | Every party with non-zero balance, largest lena first, then dena. The "kis se kitna lena hai" sheet. |
| Full backup | XLSX + JSON | Workbook with Trucks / Entries / Expenses sheets for humans; JSON dump of all three tables (IDs, timestamps) for machine restore. Next page. |

### Shared rules for every export

- One math path: exports call the same `lib/calc.ts` functions as the UI. Duplicated arithmetic in export code is a defect — export totals must reconcile with on-screen totals to the rupee.
- Soft-deleted rows excluded (except JSON backup, which includes them flagged, so restore is faithful).
- Language follows the app's current language; amounts lakh-grouped; every PDF carries app name, export date/time, filter/range used, page numbers.
- CNIC masked unless the owner explicitly toggles "full CNIC" for that export.

### Generation & delivery

- PDF: build an HTML string per export → `expo-print` `printToFileAsync` renders A4 PDF (also gives system print/preview). Shared HTML template + CSS for all statements: repeating header, totals block, footer with page context.
- XLSX: SheetJS (`xlsx`) — real numeric cells for amounts, frozen header row, column widths, totals row; written via `expo-file-system` (base64). CSV: UTF-8 with BOM so Excel renders Urdu/Roman text correctly.
- Delivery: `expo-sharing` opens the Android share sheet (WhatsApp, Gmail, Drive…); "Save to device" via Storage Access Framework (`expo-file-system` SAF) into Downloads. No broad storage permission.
- Naming: `AdaKhata_<Type>_<IdOrRange>_<yyyy-MM-dd>.<ext>` — e.g. `AdaKhata_Statement_LEA1234_2026-12-31.pdf`, `AdaKhata_Kharcha_2026-12.pdf`, `AdaKhata_Backup_2026-12-31.json`.

> **Urdu in PDF — mostly solved by HTML:** because `expo-print` renders through a WebView/print engine, Urdu letter shaping and RTL ordering are handled by the browser engine, unlike native PDF libraries. Requirements remain: embed the bundled Nastaliq font as base64 `@font-face` in the export HTML, set `dir="rtl"` for Urdu templates, keep numbers/gaari/CNIC LTR-embedded, and eyeball real party names/notes in all three languages before calling exports done.

### Backup & restore procedure

1. Backup: Settings → Backup → XLSX workbook + JSON in one action; share/save both (in-app hint: keep a monthly copy in Drive or WhatsApp-to-self).
2. Restore/import: Settings → Restore → pick JSON (document picker) → preview counts + backup date → confirm → import into SQLite + outbox upserts to Supabase.
3. Duplicate handling: original UUIDs preserved; merge-by-ID — existing row updated only if backup `updated_at` is newer, missing row inserted, import never deletes. Re-running a restore is safe (idempotent).
4. After import, recompute all cached balances from entries, then normal sync resumes.

Cloud sync already protects against phone loss. Backup is insurance for account loss, accidental mass-delete, or leaving Supabase — plain Postgres + JSON means no lock-in.

## 6 · Validation & edge cases

| Case | Required behaviour |
|---|---|
| CNIC format | Exactly 13 digits (5-7-1); auto-format while typing; invalid length blocks save. Stored digits-only. DB check constraint as backstop. |
| Phone | Accept 03xx… / +92… / spaces / hyphens; normalize to +92 form for storage and search. |
| Duplicate gaari number | Same normalized number on another active record → warning naming the existing party; owner may still save. Never a silent duplicate. |
| Amount | Integer rupees, > 0; zero/negative/decimal/empty rejected in UI and by DB check. Numeric keyboard. |
| Backdated entry | Allowed, not future-dated. Running balances/roznamcha recompute — derived, never stored. |
| Edit / delete entry or expense | Cache adjusted by delta locally; outbox syncs both changes; Home/list/Hisab/roznamcha/exports reflect it. Delete confirms; soft delete is recoverable. |
| Truck status change | `at_ada` → `left` stamps `left_at`; returning stamps fresh `arrived_at`, clears `left_at`. Ledger/baqaya untouched. |
| Deleting a truck with balance | Warn with outstanding baqaya first; hidden from lists/totals, data retained for restore. |
| Offline writes / app killed | SQLite + outbox persist; nothing lost; sync resumes on next launch/reconnect. Session expiry while offline: keep working locally, re-auth prompt only when syncing. |

## 7 · Testing

- Unit (Jest): balance + running balance across backdate/edit/delete sequences, roznamcha math, opening-balance for ranged statements, lakh formatting, CNIC/phone/gaari normalization, export totals = UI totals on fixtures, outbox ordering/idempotent retry.
- Component (React Native Testing Library): add truck → diye/liye → baqaya updates; kharcha → roznamcha; Urdu switch mirrors layout; dark mode on all 8 screens.
- RLS tests: with two test users, user B cannot select/update/delete user A's rows via the anon key; unauthenticated access denied. Run against a Supabase branch/local stack.
- Manual QA: Google sign-in on dev build; offline entry → reconnect → second device; fresh install restores all; every export × PDF/XLSX/CSV × 3 languages (Urdu shaping eyeballed); WhatsApp share; PIN/fingerprint/auto-lock; backup → wipe → restore → totals match.

## 8 · Build, release & phased plan

### Project setup checklist

1. Supabase: create project → run schema/RLS/index migrations → enable Google provider (Google Cloud OAuth client) → Auth URL config: add `adakhata://auth/callback` redirect → copy project URL + anon key into `.env` as `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
2. Expo: `app.json` scheme `adakhata`, Android package e.g. `com.rind.adakhata` (fixed forever once installed), EAS project linked.
3. Builds: EAS development build for daily testing (required for Google OAuth — not Expo Go); EAS APK for sideloading to own devices; AAB only if Play Store later. Let EAS manage the signing keystore, but export and back it up — losing it means the installed app can never be updated.
4. Versioning: semver in `app.json` + EAS auto-increment build number. Migrations, `eas.json` and env template (`.env.example`, no real keys) in git.

### Implementation order (MVP milestones)

| # | Milestone | Done when |
|---|---|---|
| M1 | Expo + Supabase + Google sign-in + app lock | Dev build signs in via Google; PIN gate works. |
| M2 | SQLite mirror + outbox sync engine | Offline write syncs on reconnect; two devices converge. |
| M3 | Trucks CRUD + Gaariyan + search | Add/edit/status/search; duplicate warning. |
| M4 | Ledger + Hisab + kharcha + roznamcha + Home | Balances and cash book reconcile. |
| M5 | 3 languages + light/dark, all screens | Urdu RTL pass; theme everywhere. |
| M6 | Export engine + backup/restore | Every export reconciles; Urdu PDF verified. |
| M7 | Hardening: tests, QA, release APK | Section 7 checklist green on two devices. |

### Phase 2 hooks (design for, do not build now)

- WhatsApp reminders: share-sheet statement covers manual sending; automation needs WhatsApp Business API — defer.
- Auto ada fee: `arrived_at`/`left_at` already stored; per-day fee can be added without migration. MVP fee = manual entry, note "ada fee".
- Photos: Supabase Storage bucket with owner-only policies mirroring RLS pattern.

## 9 · Risks, open decisions & acceptance

### Risks

| Risk | Mitigation in this TRD |
|---|---|
| Offline sync bugs (no built-in sync in Supabase) | Outbox + UUID upserts + soft deletes + last-write-wins; sync engine is M2 with dedicated tests, not an afterthought. |
| Google OAuth friction (Expo Go, redirect config) | Development build from M1; redirect URLs documented in setup checklist. |
| Urdu RTL layout breakage | Start/end styles only; RTL QA pass on all 8 screens; Nastaliq line-height tested at large font scale. |
| Urdu PDF rendering | HTML→PDF via `expo-print` (browser shaping) + embedded Nastaliq + `dir="rtl"`; verified with real names before M6 sign-off. |
| Keystore / account loss | EAS keystore exported + backed up; JSON/XLSX backup independent of Google/Supabase accounts. |
| Free-tier limits | Single-user scale is far below Supabase free limits; note free projects pause after long inactivity — daily ada use avoids this. |

### Open decisions (defaults assumed — owner can flip)

- Hisab per gaari record (default) vs per person combined across gaariyan.
- Ada fee manual in MVP (entry + note) vs auto per-day calculation.
- Kharcha categories fixed (7 values) vs owner-editable list.
- Realtime live updates on second device: optional, foreground pull may suffice.

### Acceptance checks

1. Sign in with Google on two Android devices; add truck + entries on one, see them on the other after sync.
2. Airplane-mode entry saves, shows pending, syncs on reconnect; nothing lost if app is killed offline.
3. Baqaya on Home, Gaariyan, Hisab, baqaya-list export and statement PDF all match to the rupee.
4. Truck list, per-truck statement, kharcha statement, roznamcha and full backup each export as PDF/XLSX/CSV (backup JSON) and share to WhatsApp.
5. Full app usable in English, Urdu (RTL) and Roman Urdu; light and dark on all 8 screens.
6. CNIC masked in lists/exports by default; PIN/fingerprint lock with auto-lock works.
7. Backup → fresh install → restore reproduces identical totals; RLS blocks a second Google account from seeing any data.
