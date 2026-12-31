# Ada Khata — Implementation Plan

See also: [PRD](PRD.md) · [TRD](TRD.md)

**Implementation Plan · Plan Only — No Code Yet**

Personal Android truck-ada ledger for Rind — offline-first, Google sign-in, Supabase sync, everything exportable.

> **Gate:** No app code will be built until the owner approves this plan. Work then starts phase by phase, each phase ending in something demoable on a phone.

## 1. Overview

Ada Khata replaces the paper register at the truck ada. It records which trucks are at the ada (name, gaari number, phone, CNIC), each truck's full lena-dena hisab, and the owner's own kharcha and daily cash book (roznamcha). It is a personal, single-owner app — not a shop system, not multi-staff, not public.

The defining requirement is offline-first: every screen, entry, and export works with no internet. Local SQLite on the phone is the source of truth. Changes queue in an outbox and sync automatically to Supabase when internet returns, so the same Google account on a second Android phone sees the same data.

### Confirmed stack

- App: React Native + Expo (Expo Router, TypeScript), Android only.
- Backend: Supabase — Postgres with Row Level Security (RLS), so only the owner's account can read or write his rows.
- Login: Google sign-in via Supabase Auth; data is tied to his Google account in Supabase (not stored in Google Drive).
- Money: Cash only. Entries are amount + note + date. PKR in whole rupees (integers, no paisa).
- Languages: English / Urdu (RTL) / Roman Urdu, selectable in Settings.
- Theme & lock: Light + dark mode on every screen; PIN/fingerprint lock; CNIC masked by default.

### Assumptions & defaults (confirm or correct)

| Assumption | What it means |
|---|---|
| Hisab is per gaari record | If one person has two trucks, each truck has its own ledger and baqaya. |
| Ada fee is manual in MVP | Fee is entered like any Paisay Liye/Diye entry with a note; no auto daily calculation yet. |
| Fixed kharcha categories | Khana, Diesel, Mazdoor, Repair, Chai Pani, Bijli, Other — plus a free note. |
| First Google login needs internet | After that, the app opens and works fully offline; login session is cached. |
| Same-record clash = last sync wins | New entries from two phones both survive; only editing the same record offline on both phones resolves to the later sync. |

## 2. Scope — screens & exports

### Screens (8 + login)

- Login — Google sign-in, session restore.
- Home — trucks at ada, total lena/dena, aaj ka kharcha, aaj cash in/out, sync status.
- Gaariyan — one simple list of all trucks (no Ada Pe Hai / Chali Gayi filter tabs), search by name, gaari number, phone, add-truck button, per-row baqaya.
- Gaari Add/Edit — name, gaari number, phone, CNIC, status, arrival/departure date-time.
- Hisab detail — masked phone/CNIC, big baqaya (Lena Hai / Dena Hai), Paisay Diye / Paisay Liye, running balance history, edit/delete.
- Entry Add/Edit — amount, note, date; cash only.
- Roznamcha — daily cash book: all liye/diye + kharcha, day & month totals.
- Kharcha Add/Edit — amount, category, note, date.
- Settings — language, theme, PIN/fingerprint, sync status + Sync Now, export center, sign out.

### Exports — everything, offline

- Truck list — PDF + CSV (all trucks, no status filter; search text applied if exporting from a search; status column included).
- Per-truck ledger statement — PDF + CSV, date range, running balance, closing baqaya.
- Kharcha statement — PDF + CSV, category summary.
- Roznamcha — PDF + CSV, daily/monthly.
- Baqaya list — every truck with balance outstanding.
- Full backup — JSON + CSV set, with restore.
- Share via WhatsApp / Android share sheet.
- All exports generated on-device from SQLite; no internet needed.

### Out of scope (MVP)

WhatsApp auto-reminders, auto ada fee, truck photos, Google Drive backup, charts, stock, staff accounts, iOS/web. See Phase 2 list, page 10.

### How offline sync works (design in one paragraph)

Every create/edit/delete writes to SQLite first and appends an operation to an outbox queue in the same transaction, so the UI never waits for the network and nothing is lost if the phone dies. A sync engine runs on app open, on network reconnect, and on Sync Now: it pushes outbox operations to Supabase in order, then pulls remote changes newer than the last sync cursor. Deletes are soft-deletes (tombstones) so they propagate. The UI always shows Offline / Syncing / Synced plus the pending count.

> **Data safety rule:** SQLite is never wiped on sign-out without warning; unsynced outbox rows block sign-out until synced or explicitly discarded by the owner.

## 3. Milestones & rough effort

Estimate only, single developer, focused days. Real time depends on account setup, device testing, and owner feedback rounds. Phases are in build order; each ends demoable.

| Phase | Milestone | Estimate | Demoable outcome |
|---|---|---|---|
| 0 | Setup & accounts | 0.5–1 day | Dev build installs on phone; Supabase + Google OAuth wired. |
| 1 | Data layer & offline core | 2–3 days | Offline write → reconnect → row appears in Supabase. |
| 2 | Auth flow | 1 day | Google login, offline reopen, sign out. |
| 3 | Trucks module | 1–2 days | Add/search trucks in one simple list; status on each record. |
| 4 | Ledger / hisab | 1–2 days | Paisay Diye/Liye with correct running baqaya. |
| 5 | Kharcha + Roznamcha + Home | 1–2 days | Daily cash book and dashboard totals correct. |
| 6 | Exports & backup/restore | 2 days | Ledger PDF shared to WhatsApp, offline. |
| 7 | i18n + theme + lock + polish | 1–2 days | Urdu RTL, dark mode, fingerprint lock. |
| 8 | Testing & QA | 1–2 days | Two-device sync + offline checklist passed. |
| 9 | Release | 0.5–1 day | Signed APK/AAB installed on owner's phones. |
| | **Total MVP** | **~12–18 days** | |

### Critical path

Phase 0 → 1 → 2 → 3 → 4 → 6 → 8 → 9. The sync engine (Phase 1) gates everything: screens built before it would need rework. Exports (Phase 6) depend on the ledger math (Phase 4) being final.

### Riskiest parts — tackled early on purpose

- **Offline sync engine** — ordering, retries, tombstones, two-device pulls. Mitigation: build it first (Phase 1) with a throwaway test screen before any real UI; test airplane-mode scenarios from day one.
- **Google OAuth in Expo** — Google sign-in does not work in Expo Go; it needs a development build and correct redirect URIs in Google Cloud + Supabase. Mitigation: prove login on a real phone in Phase 0/2 before building features on top.
- **Urdu PDF rendering** — RTL text and Nastaliq shaping in generated PDFs can break. Mitigation: spike one Urdu ledger PDF in Phase 6 start; fallback is Roman Urdu/English labels with Urdu names rendered via embedded font.

## 4. Phase-by-phase plan

### Phase 0 · Setup & accounts

**Goal:** Empty app running on a real Android phone, backend reachable, no feature code yet.

- [ ] Owner creates/confirms Supabase project + Google account to own it (owner-owned, not developer-owned).
- [ ] Google Cloud OAuth client (Android + web for Supabase), redirect URIs configured in Supabase Auth.
- [ ] Expo project scaffold: TypeScript, Expo Router, app name/package id (e.g. `com.rind.adakhata` — confirm).
- [ ] Package-install approval step: list of packages presented to owner before installing anything.
- [ ] Env config: Supabase URL + anon key via Expo env; no secrets in repo.
- [ ] EAS development build created and installed on owner's phone (Expo Go is not enough for Google auth).

**Deliverable:** Dev build opens on phone showing a placeholder Home. **Depends on:** owner accounts. **Acceptance:** app installs, opens, and can reach Supabase (health check) on mobile data and Wi-Fi.

### Phase 1 · Data layer & offline core

**Goal:** The sync foundation every screen will use. Highest-risk phase, done first.

- [ ] SQLite schema: `trucks`, `ledger_entries`, `expenses`, `outbox`, `sync_state`; UUID primary keys, `updated_at`, soft-delete `deleted_at`.
- [ ] Supabase SQL: same tables + `user_id`, RLS policies (owner-only select/insert/update/delete), indexes.
- [ ] Repository layer: all reads/writes go through repositories; UI never touches SQL or Supabase directly.
- [ ] Outbox: every mutation enqueues an operation in the same SQLite transaction.
- [ ] Sync engine: push outbox in order with retry/backoff, pull by `updated_at` cursor, last-sync-wins per record, network listener + Sync Now trigger.
- [ ] Sync status state (Offline / Syncing / Synced / pending count) exposed for UI.

**Deliverable:** Test screen creates a dummy truck offline; on reconnect it appears in Supabase, and a second device pulls it. **Depends on:** Phase 0. **Acceptance:** airplane-mode write survives app kill + phone restart, then syncs; RLS blocks another account's rows.

### Phase 2 · Auth flow

**Goal:** Google login tied to all data; app usable offline after first login.

- [ ] Login screen: Google sign-in via Supabase Auth (dev build, real device).
- [ ] Session persisted securely; token refresh when online; expired-but-offline session still opens local data.
- [ ] First-login bootstrap: create local DB, initial pull of owner's existing cloud data.
- [ ] Sign out: warns if outbox has unsynced rows; clears session, keeps or wipes local data per owner choice.
- [ ] Route guard: no session → Login; session → Home.

**Deliverable:** Login → Home; kill app, airplane mode, reopen → still in. **Depends on:** Phases 0–1. **Acceptance:** second phone, same Google account, sees same data after sync; wrong account sees empty data.

### Phase 3 · Trucks module

**Goal:** Gaariyan list and truck records, fully offline.

- [ ] Gaariyan screen: one simple list of all trucks (no Ada Pe Hai / Chali Gayi tabs, filter, or per-tab counts), search (name / gaari number / phone), add-truck button.
- [ ] Gaari Add/Edit form: name, gaari number, phone, CNIC, status, arrival/departure date-time; validation (phone/CNIC format, required fields).
- [ ] CNIC masked in lists (e.g. 35202-*******-1); full CNIC only on detail after lock.
- [ ] Mark Chali Gayi / wapas Ada Pe Hai; edit; soft-delete with confirm.
- [ ] Each list row shows current baqaya badge (Lena/Dena) from ledger.

**Deliverable:** Add 3 trucks offline, search them, flip status, sync. **Depends on:** Phases 1–2. **Acceptance:** all trucks appear in one simple list regardless of status; search finds by partial gaari number; masked CNIC never shows full in list or exports unless owner opts in.

### Phase 4 · Ledger / hisab

**Goal:** Per-truck lena-dena with trustworthy running balance.

- [ ] Hisab detail: truck/person info, big baqaya with Lena Hai / Dena Hai label and color.
- [ ] Paisay Diye / Paisay Liye entry: amount (PKR integer), note, date (default today, editable).
- [ ] History list with running balance per entry; edit/delete entry recalculates balances.
- [ ] Balance math in one tested function; sign convention documented (positive = lena hai).
- [ ] Empty state, large-amount formatting (Rs 1,25,000 style grouping — confirm format).

**Deliverable:** Full hisab flow on one truck, offline. **Depends on:** Phase 3. **Acceptance:** hand-checked sequence (diye/liye/edit/delete/backdated entry) matches baqaya exactly.

### Phase 5 · Kharcha + Roznamcha + Home

**Goal:** Owner's own expenses, daily cash book, and dashboard.

- [ ] Kharcha Add/Edit: amount, category (Khana/Diesel/Mazdoor/Repair/Chai Pani/Bijli/Other), note, date.
- [ ] Roznamcha: date picker, day view merging ledger entries + kharcha, cash in/out/net for day; month summary.
- [ ] Home dashboard: trucks at ada count, total lena, total dena, aaj ka kharcha, aaj cash in/out, sync status chip, quick-add buttons.
- [ ] All totals computed from SQLite (offline-correct), one shared totals module.

**Deliverable:** A full day's ada activity visible in Roznamcha and Home. **Depends on:** Phases 3–4. **Acceptance:** Home totals = Roznamcha totals = sum of ledgers, checked against manual calculation.

### Phase 6 · Exports & backup / restore

**Goal:** Everything exportable, generated offline, shareable.

- [ ] Urdu PDF spike first: one sample ledger PDF with Urdu labels/names; confirm shaping before building all templates.
- [ ] PDF templates: truck list, per-truck ledger statement, kharcha statement, roznamcha, baqaya list — header (ada/owner name, date range), running balance, closing baqaya, page numbers.
- [ ] CSV for each of the above; full backup JSON + CSV set.
- [ ] Export center in Settings + per-truck export on Hisab screen; date-range filters where applicable; truck list exports all trucks (or current search results), with no status filter.
- [ ] Share sheet / WhatsApp share; save to device files.
- [ ] Restore: import backup file into empty/fresh install, then sync up; guard against duplicate restore.

**Deliverable:** Ledger PDF shared to WhatsApp in airplane mode. **Depends on:** Phases 3–5. **Acceptance:** PDF totals match screen totals; restore on a second phone reproduces data; CSV opens cleanly in Excel.

### Phase 7 · i18n + theme + lock + polish

**Goal:** Three languages, light/dark everywhere, app lock.

- [ ] String tables: English / Urdu / Roman Urdu for every label; language switch in Settings, persisted.
- [ ] Urdu RTL layout pass on all 8 screens (mirroring, alignment, numbers/dates stay readable).
- [ ] Light + dark theme tokens applied to all screens; follow system or manual toggle.
- [ ] PIN setup + fingerprint unlock; lock on app resume after timeout; CNIC reveal only when unlocked.
- [ ] Polish: empty states, loading/sync indicators, error toasts, large touch targets for counter use.

**Deliverable:** Same flow in Urdu RTL + dark mode, locked by fingerprint. **Depends on:** Phases 3–6 (strings extracted as screens were built). **Acceptance:** no hard-coded English left in Urdu mode; lock cannot be bypassed via back button.

### Phase 8 · Testing & QA

**Goal:** Prove offline, sync, money math, and PDFs before real data goes in.

- [ ] Offline scenarios: airplane-mode CRUD on every screen, app kill mid-entry, phone restart with pending outbox.
- [ ] Two-device sync: entries on both phones, same-record edit clash, delete propagation, long offline gap.
- [ ] Money math: backdated entries, edit/delete recalculation, zero/large amounts, baqaya sign flips.
- [ ] Urdu RTL + dark mode visual pass on all screens; PDF checks in all three languages.
- [ ] Auth edge cases: session expiry, sign-out with pending sync, wrong-account isolation (RLS).
- [ ] Owner UAT: Rind uses it with dummy data for 1–2 days; fix list before release.

**Deliverable:** Signed-off QA checklist (page 8). **Depends on:** Phases 1–7. **Acceptance:** zero data-loss bugs open; all checklist items pass on owner's actual phone.

### Phase 9 · Release

**Goal:** Signed build on owner's phones, data safe.

- [ ] EAS production Android build; signing key generated and custody agreed (owner keeps backup — losing it blocks updates).
- [ ] Distribution decision: direct APK install vs Play Store (see open decisions).
- [ ] Install on owner's phones, Google login, verify sync + first real backup export.
- [ ] Handover notes: how sync status works, how to export/backup, what to do if phone is lost (login on new phone, data pulls from Supabase).

**Deliverable:** Ada Khata in daily use. **Depends on:** Phase 8 sign-off. **Acceptance:** owner completes a full day (truck in, entries, kharcha, PDF share) unaided.

## 5. Dependencies & parallel work

| Work | Must wait for | Can run in parallel with |
|---|---|---|
| Sync engine + schema (1) | Accounts + dev build (0) | UI design refinement, string tables drafting |
| Auth (2) | OAuth config (0), data layer (1) | Trucks UI mock data |
| Trucks (3) → Ledger (4) | Auth + repositories | Kharcha form (5) after repositories exist |
| Exports (6) | Ledger math final (4), totals (5) | Theme/lock (7) |
| i18n/theme/lock (7) | Screens exist (3–6) | QA test-case writing (8) |
| Release (9) | QA sign-off (8) | — |

Single-developer reality: parallelism is limited. The safe overlaps are design/strings while Phase 1 is built, and QA preparation while Phase 7 finishes. Everything else is sequential by design — that is what keeps sync bugs out of the screens.

## 6. Testing plan

### Per phase

- Phase 1: scripted sync tests — offline write, kill, reconnect, duplicate-push safety, tombstone pull.
- Phase 4: unit tests for balance math (sign, backdating, edit/delete).
- Phase 6: golden-file PDF checks — totals, Urdu shaping, multi-page ledger.
- Every phase: airplane-mode smoke test of whatever was just built, on a real phone.

### Final QA checklist (Phase 8 gate)

- [ ] All screens work in airplane mode; sync drains queue on reconnect, pending count reaches zero.
- [ ] Two phones, same account: no lost entries after simultaneous offline use.
- [ ] Baqaya, Home totals, Roznamcha, and PDF totals all agree.
- [ ] Urdu RTL + dark mode correct on all 8 screens; PIN/fingerprint lock holds.
- [ ] Every export generated offline and shared via WhatsApp; backup restored on fresh install.
- [ ] CNIC masked in lists/exports; full CNIC only behind lock on detail.

## 7. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Sync data loss / duplication | Outbox in same transaction as writes; idempotent pushes (UUID keys); tested before UI; backup/restore as safety net. |
| Google OAuth config friction | Proven in Phase 0 on real device; owner-owned Google Cloud + Supabase accounts; redirect URIs documented. |
| Urdu PDF shaping breaks | Early spike in Phase 6; embedded Nastaliq font; Roman Urdu fallback for labels. |
| Phone lost / broken | Data in Supabase under Google account; new phone login pulls everything; periodic backup export habit. |
| Signing key lost | Key backed up with owner at release; documented custody. |
| Supabase free-tier limits/pausing | Personal-scale data is tiny; check project status in Settings sync panel; upgrade path exists if needed. |
| Scope creep (stock, staff, fees) | MVP boundary in this plan; new ideas go to Phase 2 list, not into the build. |

## 8. Open decisions for owner

- [ ] Confirm assumptions on page 1 (hisab per gaari, manual ada fee, fixed categories).
- [ ] Supabase + Google Cloud accounts: owner creates them (recommended) — needed at Phase 0.
- [ ] App/package name and ada name to print on PDF statements.
- [ ] Number format: Rs 125,000 (international) or Rs 1,25,000 (lakh style)?
- [ ] Distribution: direct APK on his phones (simplest, free) vs Play Store (account fee, review, easy updates).
- [ ] Approve package list before install (Phase 0 gate), per owner's standing rule.

> **Next step:** Owner approves this plan (with any corrections) → Phase 0 starts. Until then, no code.

## 9. Definition of done — MVP

The MVP is done when all of the following are true on the owner's own phone:

- [ ] Google login works; app reopens offline; second phone syncs the same data.
- [ ] Trucks added and searched in one simple Gaariyan list (no filter tabs), status flipped Ada Pe Hai ↔ Chali Gayi on the record, CNIC masked.
- [ ] Paisay Diye/Liye entries with correct running baqaya, editable and deletable.
- [ ] Kharcha + Roznamcha + Home totals agree with each other.
- [ ] All exports (truck list, ledger statement, kharcha, roznamcha, baqaya, backup) generate offline as PDF/CSV and share via WhatsApp; backup restores.
- [ ] English / Urdu (RTL) / Roman Urdu, light + dark, PIN/fingerprint lock — all screens.
- [ ] Phase 8 QA checklist passed; signed build installed; signing key backed up with owner.

## 10. Phase 2 — after MVP

| Feature | Notes |
|---|---|
| WhatsApp reminders | One-tap baqaya reminder message per truck; auto-send needs WhatsApp Business API — evaluate then. |
| Auto ada fee | Daily rate × days at ada, auto entry on departure; needs rate rules from owner. |
| Truck photo | Photo per truck record; storage + sync sizing to plan. |
| Google Drive backup | Scheduled backup file to owner's Drive, in addition to Supabase sync. |
| Charts / reports | Monthly kharcha by category, lena-dena trend, busiest trucks. |
| Combined person view | Optional roll-up when one person has multiple trucks (if owner wants it). |

> **Reminder:** This document is the plan only. No app code exists yet and none will be written until the owner approves this plan and gives the go-ahead for Phase 0.
