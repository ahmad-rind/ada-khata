# Ada Khata — Architecture

React Native + Expo (TypeScript, Expo Router), Android-first, offline-first.
Supabase Postgres + Auth for cloud; local SQLite is the on-device source of truth.

## Module boundaries

| Module | Responsibility | Must not |
|---|---|---|
| `src/domain.ts` | Pure domain logic: types, balance/running-balance, dashboard, Roznamcha, kharcha summary, lakh formatting, validation, masking, search, Karachi dates | Import React Native or storage |
| `src/db.ts` | SQLite schema, typed row mapping, repositories (`loadSnapshot`, `upsertTruck/Entry/Expense`, `applyRemote`), outbox, meta, guest seed | Know about UI or network |
| `src/supabase.ts` | Config detection (placeholder-safe), Supabase client, Google OAuth, push/pull sync, camelCase↔snake_case mapping | Be required for app startup or Guest mode |
| `src/report.ts` | Pure report builders (E1–E6 data), CSV rendering, backup make/parse | Touch the filesystem |
| `src/exports.ts` | PDF (HTML→`expo-print`), XLSX (SheetJS), CSV file generation + Android share sheet | Contain its own arithmetic |
| `src/store.tsx` | App state: scope (guest/user), settings, theme/language, sync state + triggers, PIN lock state | Execute SQL directly (goes through `db.ts`) |
| `src/i18n.ts` / `src/theme.ts` | Locale strings (en/ru/ur), DESIGN.md v2 design tokens (light/dark) | Hard-code strings/colours in screens |
| `src/components.tsx` | Shared UI primitives: Screen, Card, Btn, Field, Chips, Segmented, BalanceText, SyncBadge, Confirm, ExportSheet | Calculate balances independently |
| `src/app/**` | Expo Router screens: entry, 4 tabs (Home, Gaariyan, Roznamcha, Settings), truck form, Hisab, entry form, kharcha form | Query SQLite/Supabase directly |

## Data flow

```
Screen ──reads──▶ store snapshot (loadSnapshot(scope))
Screen ──writes─▶ db.upsert*() ──▶ SQLite row + outbox row (one transaction, user scope only)
                                     │
NetInfo/foreground ──▶ store.runSync() ──▶ supabase.syncNow(userId)
                                             ├─ push outbox in order (upsert, idempotent by UUID)
                                             └─ pull per table with (updated_at, id) cursor → applyRemote()
Exports ──read──▶ report builders (domain functions) ──▶ exports.ts ──▶ share sheet (offline)
```

Every create/edit/delete writes SQLite first and updates the UI from local data;
the network is never on the critical path. Guest and authenticated modes use the
exact same screens, domain functions, repositories and export engine — only the
scope differs.

## Local SQLite schema (`adakhata.db`, WAL)

- `trucks(id, scope, name, gaari_number, phone, cnic, status, note, arrived_at, departed_at, created_at, updated_at, deleted_at)`
- `entries(id, scope, truck_id, direction, amount>0, note, date, is_opening, created_at, updated_at, deleted_at)`
- `expenses(id, scope, amount>0, category, note, date, created_at, updated_at, deleted_at)`
- `outbox(id, scope, entity, record_id, payload JSON, created_at, attempts, last_error)`
- `meta(key, value)` — guest-seeded flag, per-user/per-table pull cursors
- Indexes on `(scope, deleted_at)`, `(scope, truck_id, date)`, `(scope, date)`, `(scope, created_at)`
- Client-generated UUIDs (`expo-crypto`) so offline inserts never collide.
- Soft deletes only (`deleted_at` tombstones); balances are always derived from
  non-deleted entries — there is no editable balance column or cache to drift.

## Scope isolation

Every row carries `scope`: the literal `guest` or the Supabase user UUID.
Queries always filter by the active scope. Guest mutations never enqueue outbox
rows, so guest data cannot sync. Signing in/out switches scope; another
account's local rows are never loaded. Guest data is never auto-migrated.

## Outbox & sync design

- Mutation + outbox insert happen in **one SQLite transaction** (authenticated scope).
- Push: deterministic order (`created_at, id`), upsert by UUID (idempotent —
  retrying after a crash cannot duplicate), row removed on success, `attempts`
  incremented with `last_error` on failure; sync aborts on first error and the
  badge shows Offline/error with pending count. `backoffMs` bounds retry delay.
- Pull: per table, composite cursor `(updated_at, id)` stored in `meta`,
  paginated at 500, applied via `applyRemote` (no outbox echo).
- Conflict rule: **last accepted by server wins** — a Postgres trigger stamps
  `updated_at`, removing device-clock-skew from ordering. Distinct new entries
  from two devices both survive. Tombstones propagate both ways.
- Triggers: NetInfo reconnect, app foreground, sign-in, secondary Sync Now in Settings.
- Sync state shown truthfully: Guest · Local only / Offline (+pending) / Syncing… / Synced.

## Cloud schema & security

`supabase/migrations/20261231000001_init.sql`: `trucks`, `ledger_entries`,
`expenses` mirroring local tables with `user_id` FK to `auth.users`, integer
amount checks, category/status checks, indexes, `updated_at` trigger, RLS
enabled with owner-only policies, and a **composite foreign key**
`(truck_id, user_id) → trucks(id, user_id)` so an entry can never attach to
another user's truck. Only the anon/publishable key ever ships in the app;
the service-role key must never be added (see `supabase/README.md`).

## Calculations & exports

All money math lives in `src/domain.ts` as pure functions
(`truckBalance`, `ledgerRows`, `dashboard`, `roznamcha`, `movements`,
`kharchaSummary`). Screens and report builders call the same functions, so
export totals match the UI by construction. `src/report.ts` builds
title/headers/rows/totals once; `src/exports.ts` renders that single structure
to PDF, XLSX or CSV. CNIC/phone masking is applied in the builders; full CNIC
requires the per-export opt-in flag.

## Auth & lock

- Google sign-in: Supabase OAuth with PKCE, deep link `adakhata://auth/callback`,
  session persisted via AsyncStorage; missing/placeholder env = explicit
  "Configure Supabase" state, app still fully usable as Guest.
- App lock: optional 4-digit PIN (salted SHA-256 in SecureStore), optional
  biometric unlock (`expo-local-authentication`, real capability checks),
  auto-lock after configurable background time, CNIC reveal gated by unlock.
- Local SQLite is **not encrypted at rest** in this build (no SQLCipher);
  protection relies on Android app sandbox + PIN lock. Documented honestly —
  do not claim encryption that is not implemented.
