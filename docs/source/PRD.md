# Ada Khata — Product Requirements Document

See also: [TRD](TRD.md) · [Implementation Plan](IMPLEMENTATION_PLAN.md)

> Change (2026-12-31): Gaariyan page is a single simple list of all trucks — no Ada Pe Hai / Chali Gayi filter tabs.

**Product Requirements Document · v1.0 · 31 December 2026**

A personal Android khata for a truck ada owner: which trucks are at the ada, each truck's full lena / dena hisab, the owner's own kharcha, and a daily roznamcha — with everything exportable as PDF and Excel/CSV.

- Android only
- Single user
- Offline-first + cloud sync
- Cash only · PKR
- English / اردو / Roman Urdu
- Light + dark mode

| Item | Detail |
|---|---|
| Product | Ada Khata — truck ada ledger app |
| Owner / user | Rind, truck ada owner. Personal use only; no staff or customer logins. |
| Platform | Android phones (multiple devices, same account). Built with React Native + Expo; Supabase backend. No iOS or web in MVP. |
| Sign-in | Google sign-in via Supabase Auth — data is saved under the owner's Google account and available on his other Android devices. |
| Core records | Trucks (name, gaari number, phone, CNIC, status), per-truck ledger entries, own expenses, daily cash book. |
| Entry model | Amount + note + date only, e.g. "500 — chai saman". No item, quantity, or rate. |
| Companion doc | TRD (technical design) is a separate document. This PRD defines what to build and how it must behave. |

> **One-line test:** standing at the ada with no internet, the owner can add a truck, record paisay diye / liye in under 10 seconds, see the exact baqaya, and later send that truck's PDF statement on WhatsApp.

## Contents

1. Problem, user, goals and non-goals
2. Assumptions to confirm & user stories
3. Screens and flow (9 screens)
4. Functional requirements
5. Exports and reports — everything exportable
6. Language, theme and UX rules
7. Privacy, non-functional requirements, acceptance criteria
8. MVP scope, Phase 2, success criteria and risks

## 1. Problem, user, goals and non-goals

### Problem

The ada's record lives in a paper register and memory: which gaariyan are parked at the ada, who they belong to, how much each party has to give or take, and what the owner himself spent. Paper fails in four ways: a balance cannot be searched or totalled quickly, a mistake has no clean correction trail, a statement cannot be sent to a truck party without rewriting it by hand, and one lost or damaged register loses the whole hisab.

### Target user

One person: the ada owner. He uses the app himself, on his own Android phone(s), often outdoors at the ada, sometimes with no internet. He reads English, Urdu, or Roman Urdu and must be able to switch. There are no other roles — drivers and truck owners never log in; they only receive statements the owner shares.

### Goals

- Know at a glance which trucks are at the ada right now.
- Exact lena / dena baqaya for every truck, always up to date.
- Own kharcha and daily cash recorded in the same place.
- Every list and statement exportable and shareable.
- Works fully offline; syncs across his phones when online.

### Non-goals (MVP)

- No inventory, items, quantity, or rate billing.
- No multi-user, staff roles, or customer accounts.
- No bank, JazzCash, or EasyPaisa tracking — cash only.
- No iOS, web, or desktop app.
- No auto ada-fee calculation or auto reminders (Phase 2).

## 2. Assumptions to confirm & user stories

These defaults are used throughout this PRD so development is not blocked. Each is marked ASSUMPTION and can be changed by the owner before build.

| # | Assumption | What it means in the app |
|---|---|---|
| A1 | Hisab is per gaari record. | One person with 2 trucks has 2 records, each with its own ledger and baqaya. Both are findable by searching the same phone number. |
| A2 | Arrival / departure is recorded. | When status changes to Ada Pe Hai or Chali Gayi, date and time are saved and shown on the truck detail. |
| A3 | Ada fee is a manual entry. | No per-day auto-calculation in MVP. The owner adds it as a normal entry, e.g. "2,000 — ada fee 4 din". |
| A4 | Fixed kharcha categories. | Khana, Diesel, Mazdoor, Repair, Chai Pani, Bijli, Other — plus a free note on every expense. |
| A5 | Whole rupees only. | PKR amounts are integers; no paisa. Display uses thousand separators, e.g. Rs 12,500. |

### User stories

| ID | Story |
|---|---|
| US-1 | As the owner, I add a truck when it arrives — name, gaari number, phone, CNIC — so I always know who is at the ada. |
| US-2 | As the owner, I record "Paisay Diye" or "Paisay Liye" with amount and note, so the baqaya updates itself. |
| US-3 | As the owner, I search by name, gaari number, or phone and open the hisab in seconds when a driver asks "kitna baqaya hai?" |
| US-4 | As the owner, I mark a truck Chali Gayi when it leaves, without deleting its hisab history. |
| US-5 | As the owner, I record my own kharcha by category and see today / this month totals. |
| US-6 | As the owner, I open the roznamcha to see today's cash aaya, cash gaya, and net. |
| US-7 | As the owner, I export any truck's PDF statement and send it on WhatsApp. |
| US-8 | As the owner, I export the truck list, kharcha statement, and full backup, so my data is never locked inside the app. |
| US-9 | As the owner, I use the app offline at the ada and it syncs to my other phone later. |
| US-10 | As the owner, I lock the app with PIN / fingerprint because it holds CNICs and hisab. |

## 3. Screens and flow

Bottom navigation has four tabs — Home, Gaariyan, Roznamcha, Settings. The remaining four screens open from these. The approved UI concept (light and dark) is the visual reference for the 8 core screens; Google sign-in is added as the entry screen.

| Screen | What it shows / does | Main actions |
|---|---|---|
| 0. Google Sign-In | Shown only when signed out: app name, one "Sign in with Google" button, short privacy line. Only this first login needs internet; the session then persists, so daily use goes straight to unlock / Home, fully offline. | Sign in with Google. |
| 1. Home | Dashboard: trucks at ada count, total Lena Hai, total Dena Hai, today's kharcha, today's cash in / out. Sync status indicator. | Tap any figure to open its list; quick-add entry or kharcha. |
| 2. Gaariyan | One simple list of all trucks — no Ada Pe Hai / Chali Gayi filter tabs. Search by name, gaari number, phone. Each row: name, number, baqaya with Lena / Dena label. CNIC never shown in list. | Add gaari; open hisab; export truck list. |
| 3. Gaari Add Karo | Form: name, gaari number, phone, CNIC, status, optional note. Inline validation and duplicate-number warning. | Save; save and add entry. |
| 4. Hisab (truck detail) | Person + gaari header, masked phone / CNIC (tap to reveal), arrival / departure, large baqaya, full entry history with running balance, or "Hisab Barabar" when zero. | Paisay Diye; Paisay Liye; edit truck; change status; export statement. |
| 5. Entry Add Karo | Direction pre-selected (Diye / Liye), amount keypad, note, date (today default, editable). Cash only — no payment-method field. | Save entry. |
| 6. Roznamcha | Daily cash book: every cash movement of the day in time order — ledger diye / liye and kharcha — with cash aaya, cash gaya, net. Day and month totals; date picker. | Add kharcha; export roznamcha. |
| 7. Kharcha Add Karo | Amount, category chips, note, date. | Save kharcha. |
| 8. Settings | Language (English / اردو / Roman Urdu), light / dark / system theme, PIN and fingerprint lock, Google account (email shown), sync status, export and backup centre, restore, sign out. | Change settings; export all; backup / restore; sign out. |

> **Core flow:** Open app → Google sign-in (first time only; session persists) → unlock → Home → Gaariyan → tap truck → Hisab → Paisay Diye / Liye → amount + note → Save → baqaya updates → optional PDF statement to WhatsApp. Adding a truck or kharcha is never more than two taps from Home.

## 4. Functional requirements

### 4.1 Account, sync and offline

| ID | Requirement |
|---|---|
| FR-1 | Google sign-in via Supabase Auth (React Native + Expo app, Supabase backend). The same Google account on another Android device shows the same data. Session persists; sign out in Settings returns to the sign-in screen. |
| FR-2 | Fully offline, auto-sync on reconnect (core requirement). Every screen, entry, search, and export works with no internet. Changes save on-device and sync automatically to Supabase when connectivity returns — no manual sync button. The only step that ever needs internet is the first Google sign-in. No entry is ever blocked or lost for lack of network. |
| FR-3 | Sync status is always visible on Home and Settings: Offline, Syncing…, or Synced, plus a pending-changes count (e.g. "Offline — 3 changes pending"). Conflicts resolve last-write-wins per record; deleted records sync as deletions, not resurrections. |

### 4.2 Trucks (gaariyan)

| ID | Requirement |
|---|---|
| FR-4 | Add / edit a truck: driver or owner name (required), gaari number (required), phone, CNIC, status, optional note. |
| FR-5 | Status is Ada Pe Hai or Chali Gayi; changing it records date and time (A2) and never deletes ledger history. A departed truck can return to Ada Pe Hai. |
| FR-6 | Gaariyan shows all trucks in one simple list, with no Ada Pe Hai / Chali Gayi filter tabs. Search matches name, gaari number, or phone digits as the owner types. The list sorts by name by default, with baqaya-highest-first as an option. |
| FR-7 | Duplicate gaari number shows a warning naming the existing record; the owner may still save (same number can return later). |
| FR-8 | Deleting a truck requires confirmation and warns when it has ledger entries; Chali Gayi is the normal archive path. |

### 4.3 Per-truck ledger (hisab)

| ID | Requirement |
|---|---|
| FR-9 | Two entry types only: Paisay Diye (I gave — increases Lena Hai) and Paisay Liye (I received / jama — reduces it). Each entry: amount (whole PKR, > 0), note, date. Cash only. |
| FR-10 | Baqaya = total Diye − total Liye. Positive shows Lena Hai, negative Dena Hai, zero Hisab Barabar. The same sign rule is used on every screen and export. |
| FR-11 | History lists entries newest first with running balance. Edit / delete (with confirmation) recalculates baqaya immediately, including back-dated entries. |
| FR-12 | An optional opening balance can be set when a truck is first added, so an existing paper hisab can be carried in as one entry. |

### 4.4 Own kharcha and roznamcha

| ID | Requirement |
|---|---|
| FR-13 | Add / edit / delete own expense: amount, category (Khana, Diesel, Mazdoor, Repair, Chai Pani, Bijli, Other — A4), note, date. |
| FR-14 | Kharcha view shows today, this week, and this month totals, plus category-wise totals for the selected period. |
| FR-15 | Roznamcha combines all cash movements for a day: Paisay Liye = cash aaya; Paisay Diye and kharcha = cash gaya. It shows day totals, net, and month totals, and any past date can be opened. |

### 4.5 Dashboard

| ID | Requirement |
|---|---|
| FR-16 | Home shows: trucks currently at ada, total Lena Hai (sum of positive baqaya), total Dena Hai (sum of negative baqaya, shown as a positive figure), today's kharcha, today's cash in / out. Every figure taps through to its underlying list. |

### 4.6 Settings, language, theme and lock

| ID | Requirement |
|---|---|
| FR-17 | Language selectable at any time: English, Urdu (full RTL layout), Roman Urdu. The choice applies to all screens and exports and persists per device. |
| FR-18 | Light mode, dark mode, and follow-system options on all screens. |
| FR-19 | Optional 4-digit PIN lock with fingerprint unlock; auto-lock after a chosen idle time; lock is required before revealing a full CNIC. |
| FR-20 | Validation: phone accepts Pakistani mobile format (03xx-xxxxxxx, spaces/dashes ignored); CNIC accepts 13 digits displayed as 00000-0000000-0; amount must be a positive whole number; required fields block save with a clear message in the selected language. |

> **Balance integrity rule:** totals are always computed from entries, never typed or stored as editable numbers. If the entries are right, every screen and export is right.

## 5. Exports and reports — everything exportable

Exports are a first-class feature, not an afterthought. Every list the owner can see can be taken out of the app as a file he owns, printed, or sent on WhatsApp. There is an Export action on Gaariyan, on each Hisab, on Roznamcha / Kharcha, and an Export & Backup centre in Settings.

| Export | Formats | Filters | Share / save |
|---|---|---|---|
| E1. Truck list | PDF, Excel/CSV | All trucks (no status filter); search text applied if exporting from a search | Share sheet, WhatsApp, save to device |
| E2. Truck ledger statement | PDF, Excel/CSV | One truck; All time / This month / Custom range | WhatsApp (primary), share sheet |
| E3. Kharcha statement | PDF, Excel/CSV | Date range; category (one or all) | Share sheet, save |
| E4. Roznamcha | PDF, Excel/CSV | Single day / month / custom range | Share sheet, save |
| E5. Baqaya list (all balances) | PDF, Excel/CSV | Lena only / Dena only / both; non-zero only | Share sheet, save |
| E6. Full backup | Excel workbook + restore file | Everything, no filter | Save / share; restore in Settings |

### Export rules (apply to E1–E6)

- Generated on-device, works offline from local data — no internet needed to make or share a file.
- Totals match the screen exactly. An export is computed from the same entries as the in-app totals; any mismatch is a defect.
- CNIC masked by default in every export (e.g. 35202-•••••••-1). Including the full CNIC requires an explicit opt-in toggle on the export sheet, every time.
- Language follows the app: headings and labels export in the selected language (English / Urdu / Roman Urdu); names and notes export exactly as typed.
- File naming: `AdaKhata_Ledger_LES-4821_2026-12-31.pdf`, `AdaKhata_TruckList_2026-12-31.xlsx`, `AdaKhata_Kharcha_2026-12.pdf` — type, identifier where relevant, date.
- Every PDF carries a header (Ada Khata, export title, generated date) and a totals / closing section.
- Empty results export as a valid file stating "No records" rather than failing.

### Export specifications

| Export | Columns and totals |
|---|---|
| E1 Truck list | Name, gaari number, phone, CNIC (masked default), status, arrival / departure date, baqaya with Lena / Dena label. Totals row: truck count, total Lena Hai, total Dena Hai. |
| E2 Ledger statement | Header: name, gaari number, phone, masked CNIC, status, period. Opening balance, then each entry — date, note, Paisay Diye, Paisay Liye, running baqaya — then total diye, total liye, and closing baqaya stated in words as Lena Hai / Dena Hai / Hisab Barabar. This is the statement sent to the truck party. |
| E3 Kharcha statement | Category summary first (each category total + share of period), then itemized list: date, category, note, amount. Grand total for the period. |
| E4 Roznamcha | Date, description (truck name / kharcha category + note), cash aaya, cash gaya, running day net. Per-day subtotals and period totals: total in, total out, net. |
| E5 Baqaya list | Every truck with non-zero baqaya, sorted by amount descending: name, gaari number, phone, baqaya, Lena / Dena. Totals for Lena and Dena separately. |
| E6 Full backup | Excel workbook with sheets Trucks, Ledger Entries, Expenses, Roznamcha containing every field, plus a restore-able backup file. Restore (Settings) previews record counts and asks for confirmation before replacing or merging data; a restore never silently overwrites. |

### Export sheet flow

Tap Export → choose format (PDF / Excel) → choose period where applicable (truck list has no status filter) → CNIC toggle (off by default) → Generate → preview → Share / Save. Defaults remember the last-used format.

### Acceptance checks

- Gaariyan shows every truck in one simple list with no Ada Pe Hai / Chali Gayi tabs; search finds a truck by name, gaari number, or phone.
- Ledger PDF closing baqaya equals the Hisab screen.
- Truck-list totals equal Home Lena / Dena.
- Kharcha grand total equals the period total on screen.
- All exports succeed in airplane mode.

## 6. Language, theme and UX rules

Minimal, tactile UI: deep green and amber on warm off-white in light mode; charcoal-green in dark mode. Large numbers, large tap targets, no emojis, no cluttered gradients. The approved 8-screen concept in light and dark is the visual target.

| Concept | English | Roman Urdu | Urdu |
|---|---|---|---|
| Trucks | Trucks | Gaariyan | گاڑیاں |
| At the ada / Left | At Ada / Left | Ada Pe Hai / Chali Gayi | اڈے پر ہے / چلی گئی |
| I gave / I received | Paid Out / Received | Paisay Diye / Paisay Liye | پیسے دیے / پیسے لیے |
| Balance | Balance | Baqaya | بقایا |
| Receivable / Payable | To Receive / To Pay | Lena Hai / Dena Hai | لینا ہے / دینا ہے |
| Settled | Settled | Hisab Barabar | حساب برابر |
| Expenses / Cash book | Expenses / Cash Book | Kharcha / Roznamcha | خرچہ / روزنامچہ |

- Urdu is full RTL: layout mirrors, navigation and back behaviour flip correctly, and numbers remain readable. Switching language never loses an in-progress entry.
- Money is unambiguous: Lena Hai and Dena Hai always appear as words next to amounts — colour alone never carries the meaning.
- Fast at the counter: amount entry uses a large numeric keypad; common actions are reachable with one thumb; destructive actions always confirm.
- Empty states teach: a fresh install shows how to add the first gaari, not a blank screen.
- Accessibility: minimum 48dp tap targets, scalable text, and contrast that holds in bright sunlight and in dark mode at night.

## 7. Privacy, non-functional requirements, acceptance

### Privacy and safety of data

- CNIC and phone are sensitive: masked in lists and exports by default, revealed only by deliberate tap (with lock check when PIN is on), and never included in a WhatsApp statement unless the owner opts in.
- Data belongs to the owner: full backup export (E6) is always available, and account deletion removes cloud data.
- No ads, no analytics on financial content, no third-party sharing.

### Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | App opens to Home in under 2 seconds on a mid-range Android; search and baqaya feel instant with up to 2,000 trucks and 50,000 entries. |
| Offline | 100% of core jobs (US-1 to US-8) work with no network. Sync is background and automatic. |
| Reliability | An entry confirmed on screen is never lost — it persists on-device before any sync attempt. |
| Compatibility | Android 10 and above; works on low-storage phones; exports open in WhatsApp, Excel, and standard PDF readers. |
| Data integrity | Balances computed from entries only (FR-10); edits and back-dated entries recalculate running balances everywhere, including exports. |

### Acceptance criteria (MVP done when…)

- In airplane mode the owner can use every screen, add a truck, record diye / liye, add kharcha, and generate every export; when internet returns, changes sync automatically with no action from him, and the same data appears on a second phone signed in with the same Google account.
- All six exports (E1–E6) generate offline, in the selected language, with totals matching the screens and CNIC masked by default.
- A ledger PDF sent via WhatsApp opens correctly and its closing baqaya matches the Hisab screen.
- All 9 screens (sign-in + 8 core) render correctly in light and dark mode and in English, Urdu (RTL), and Roman Urdu.
- PIN / fingerprint lock blocks access and CNIC reveal; validation rejects bad phone, CNIC, and amount formats with clear messages.

## 8. MVP scope, Phase 2, success criteria and risks

### MVP (v1)

- Google sign-in (Supabase Auth) + offline-first sync across Android devices.
- Trucks with status, search, arrival / departure.
- Per-truck ledger with running baqaya.
- Own kharcha with categories; roznamcha.
- Home dashboard.
- All six exports (E1–E6) + restore.
- 3 languages, light / dark, PIN / fingerprint.

### Phase 2 (later, on demand)

- WhatsApp auto-reminders for pending baqaya.
- Truck / driver photo on the record.
- Charts: monthly kharcha, cash-flow trend.
- Auto ada-fee per day with rate per truck.
- Combined hisab view for one person with many trucks.
- Import from Excel / paper-register transcription help.

### Success criteria

- The paper register is retired: every truck at the ada is in the app, and baqaya questions are answered from the Hisab screen.
- Statements go out as PDFs instead of handwritten rewrites.
- Month-end kharcha and roznamcha totals come from exports, not manual addition.
- No lost entries across offline use, phone change, or restore from backup.

### Risks and mitigations

| Risk | Mitigation in this PRD |
|---|---|
| Phone lost or broken | Cloud sync + E6 backup export; restore flow tested before release. |
| CNIC leaks through a shared file | Masked by default in every export; full CNIC is explicit opt-in per export. |
| Wrong baqaya destroys trust | Balances computed from entries only; export totals must match screens (Section 5). |
| Sync conflict between two phones | Last-write-wins per record, visible sync status, deletions propagate (FR-3). |
| Scope creep (inventory, staff, payments) | Non-goals fixed in Section 1; additions go to Phase 2 only. |

> **Decisions for the owner to confirm:** assumptions A1–A5 (Section 2) — especially hisab per gaari vs per person (A1) and manual ada fee (A3). Everything else in this PRD is ready to build.
