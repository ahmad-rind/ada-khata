# Ada Khata — Requirements Traceability

Maps PRD functional requirements (FR-1…FR-20) and exports (E1…E6) in
`docs/source/PRD.md` to implementation modules and test coverage.
"Manual/device" = verified by hand on a device/emulator or after owner
Supabase setup; no automated test exists for that row yet.

## Functional requirements

| ID | Requirement (short) | Implementation | Tests |
|---|---|---|---|
| FR-1 | Google sign-in via Supabase Auth, session persists, sign out | `src/supabase.ts` (`signInWithGoogle`, PKCE code exchange, `adakhata://auth/callback`), `src/app/index.tsx`, `src/store.tsx` (session restore, `signOut`), Settings sign-out row | Manual/device — needs owner's Supabase + Google OAuth config; unconfigured state shows "Configure Supabase" and never fakes login |
| FR-2 | Fully offline, auto-sync on reconnect, no entry blocked/lost | `src/db.ts` (SQLite source of truth, outbox in same transaction), `src/store.tsx` (NetInfo + foreground triggers), `src/supabase.ts` (`syncNow` push/pull) | Manual/device (airplane-mode tour, `docs/TESTING_GUEST_MODE.md`); sync needs live Supabase |
| FR-3 | Sync status visible (Offline/Syncing/Synced + pending count), LWW conflicts, deletions propagate | `src/components.tsx` (`SyncBadge`), Home + Settings, `src/store.tsx` (`syncState`), tombstones (`deleted_at`) in `src/db.ts` + migration trigger/cursor in `src/supabase.ts` | Manual/device; conflict rule documented in `docs/OPEN_DECISIONS.md` |
| FR-4 | Add/edit truck: name + gaari number required, phone, CNIC, status, note | `src/app/truck-form.tsx`, `src/db.ts` (`upsertTruck`), validation in `src/domain.ts` | `__tests__/domain.test.ts` (phone/CNIC validation); form flow manual/device |
| FR-5 | Status Ada Pe Hai / Chali Gayi, stamps arrival/departure, history kept, can return | `src/app/truck-form.tsx`, `src/app/hisab/[id].tsx` (status toggle), `arrived_at`/`departed_at` columns | Manual/device |
| FR-6 | Gaariyan: one simple list, **no status filter tabs**, search name/number/phone, sort name or baqaya-highest | `src/app/(tabs)/gaariyan.tsx`, `searchTrucks` in `src/domain.ts` | `__tests__/domain.test.ts` (search by name/plate/phone); no-tabs by inspection |
| FR-7 | Duplicate gaari number warns, naming existing record, save still allowed | `duplicatePlate` in `src/domain.ts`, warning UI in `src/app/truck-form.tsx` | `__tests__/domain.test.ts` (duplicate plate) |
| FR-8 | Delete truck: confirmation + warning, soft delete | `src/app/hisab/[id].tsx` (`Confirm`), `deletedAt` tombstone via `upsertTruck` | Manual/device; deleted-row exclusion unit-tested in domain tests |
| FR-9 | Two entry types only (Diye/Liye), whole PKR > 0, note, date, cash only | `src/app/entry-form.tsx`, `validAmount` in `src/domain.ts`, DB `CHECK (amount > 0)` | `__tests__/domain.test.ts` (sign convention) |
| FR-10 | Baqaya = Diye − Liye; Lena/Dena/Hisab Barabar everywhere | `truckBalance`, `balanceLabel` in `src/domain.ts`; `BalanceText` in `src/components.tsx`; same functions in `src/report.ts` | `__tests__/domain.test.ts`, `__tests__/report.test.ts` (closing = screen baqaya) |
| FR-11 | History newest first + running balance; edit/delete recalculates incl. back-dated | `ledgerRows` in `src/domain.ts`, `src/app/hisab/[id].tsx`, `src/app/entry-form.tsx` | `__tests__/domain.test.ts` (backdated running balance, deleted excluded, ranged opening) |
| FR-12 | Optional opening balance when truck first added, as one entry | `src/app/truck-form.tsx` (opening field → `isOpening` ledger entry) | Manual/device; included in balance math by construction |
| FR-13 | Add/edit/delete expense, fixed categories, note, date | `src/app/kharcha-form.tsx`, `CATEGORIES` in `src/domain.ts`, `upsertExpense` | Manual/device |
| FR-14 | Kharcha today/week/month totals + category-wise totals | `kharchaSummary` in `src/domain.ts`, summary section inside `src/app/(tabs)/roznamcha.tsx` (no extra screen) | Manual/device (summary math shares `kharchaSummary` with E3) |
| FR-15 | Roznamcha: merged day movements, cash aaya/gaya/net, month totals, any past date | `movements` + `roznamcha` in `src/domain.ts`, `src/app/(tabs)/roznamcha.tsx` (date prev/next) | `__tests__/domain.test.ts` (roznamcha aaya/gaya/net) |
| FR-16 | Home: trucks at ada, total Lena, total Dena, today's kharcha, cash in/out, tap-through | `dashboard` in `src/domain.ts`, `src/app/(tabs)/index.tsx` | `__tests__/domain.test.ts` (dashboard aggregation) |
| FR-17 | English / Urdu (RTL) / Roman Urdu, applies to screens + exports, persists | `src/i18n.ts` (3 locales), `src/store.tsx` (persisted setting, `rtl` flag), export language in `src/report.ts`/`src/exports.ts` | Manual/device (visual RTL check); see gap note below |
| FR-18 | Light / dark / follow-system on all screens | `src/theme.ts` (DESIGN.md v2 tokens), `src/store.tsx` (`themePref`), Settings segmented control | Manual/device (visual) |
| FR-19 | Optional 4-digit PIN + fingerprint, auto-lock, lock before CNIC reveal | `src/store.tsx` (salted SHA-256 PIN in SecureStore), lock screen in `src/app/_layout.tsx`, reveal gate in `src/app/hisab/[id].tsx`, `expo-local-authentication` | Manual/device (biometric hardware dependent) |
| FR-20 | Validation: PK mobile, 13-digit CNIC, positive whole amount, required fields, localized messages | `validPhone`/`validCnic`/`validAmount` in `src/domain.ts`, inline errors in forms, messages in `src/i18n.ts` | `__tests__/domain.test.ts` (validation + masking) |

## Exports (all on-device, offline, CNIC masked by default, totals from same domain functions)

| ID | Export | Implementation | Tests |
|---|---|---|---|
| E1 | Truck list PDF/XLSX/CSV, all trucks, search text applied, status column | `truckListReport` in `src/report.ts`, `exportReport` in `src/exports.ts`, ExportSheet in `src/components.tsx`, launched from Gaariyan + Settings | `__tests__/report.test.ts` (CNIC masking/opt-in, CSV BOM + escaping); file open/share manual/device |
| E2 | Per-truck ledger statement, all-time/month/custom, opening + running + closing | `ledgerReport` in `src/report.ts` (uses `ledgerRows`), Hisab screen export | `__tests__/report.test.ts` (closing 12,000 Lena Hai = screen) |
| E3 | Kharcha statement, date range, category summary + itemized | `kharchaReport` in `src/report.ts` (uses `kharchaSummary`), Roznamcha + Settings | Manual/device. **Gap:** PRD's single-category filter is not offered; report always includes category summary + all categories |
| E4 | Roznamcha day/month/custom, aaya/gaya/net | `roznamchaReport` in `src/report.ts` (uses `movements`), Roznamcha + Settings | Manual/device; underlying math unit-tested via FR-15 |
| E5 | Baqaya list, non-zero only, Lena/Dena totals | `baqayaReport` in `src/report.ts`, Settings export centre | `__tests__/report.test.ts` (zero balances excluded). **Gap:** PRD's Lena-only/Dena-only filter is not offered; both are listed with separate totals |
| E6 | Full backup XLSX workbook + JSON restore file; restore preview + confirm | `makeBackup`/`parseBackup` in `src/report.ts`, `exportBackupFiles` in `src/exports.ts`, restore merge in Settings | `__tests__/report.test.ts` (backup round-trip + invalid-file rejection); restore flow manual/device |

## Known gaps / not yet implemented (honest list)

1. **Account deletion** (PRD §7 "account deletion removes cloud data"): strings exist
   (`deleteAccount` in `src/i18n.ts`) but no UI action or Supabase deletion call yet.
   Needs owner Supabase setup + a server-side path (deleting an auth user requires
   privileged access; cannot be done safely with the anon key alone).
2. **E3 category filter** and **E5 Lena/Dena filter**: not in the export sheet (see above).
3. **Save-to-device via Storage Access Framework**: exports go through the Android
   share sheet only (`expo-sharing`); direct SAF save is not implemented.
4. **Urdu PDF font**: PDF HTML uses system sans with `dir="rtl"`; no bundled
   Noto Nastaliq Urdu font is embedded yet, so Urdu PDF shaping depends on device fonts.
5. **Urdu RTL** is implemented via an `rtl` flag + row-reverse/text-align in components,
   not `I18nManager.forceRTL`; needs visual device verification on every screen.
6. **Live Supabase auth/sync and RLS** are code-complete but untested end-to-end until
   the owner configures a project (see `supabase/README.md`, `supabase/tests/rls_checks.sql`).
7. No automated UI/integration tests (guest journey, CRUD flows) — domain/report unit
   tests only; device smoke test still required.
