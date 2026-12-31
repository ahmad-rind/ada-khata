# Ada Khata — Open Decisions (resolved defaults)

Each ambiguity found across PRD/TRD/Implementation Plan/design.md, the safe
default chosen for this build, and where it is implemented. The owner can flip
any of these later; none blocked the build.

| # | Ambiguity | Chosen default | Implemented in |
|---|---|---|---|
| 1 | Gaariyan status tabs in old concept images vs PRD change | **One simple list of all trucks. No Ada Pe Hai / Chali Gayi tabs, filter chips, segmented filter, or per-status counts.** Status is small text on each row/detail and editable on form/detail. Truck-list export has no status filter. | `src/app/(tabs)/gaariyan.tsx`, `truckListReport` |
| 2 | Phone/CNIC requiredness (PRD unclear, TRD SQL said NOT NULL) | **Name + gaari number required; phone and CNIC optional**, validated only when supplied. Local schema, SQL schema, validation and exports are consistent. | `src/app/truck-form.tsx`, `validPhone`/`validCnic`, migration (`phone text, cnic text` nullable) |
| 3 | PIN length (PRD 4-digit vs TRD 4–6) | **4-digit PIN** for MVP. Salted SHA-256 hash in SecureStore, never plaintext. | `src/store.tsx`, lock screen, Settings |
| 4 | Manual Sync Now (PRD: automatic, no manual button; TRD/plan mention Sync Now) | **Automatic sync is the normal path** (NetInfo reconnect + app foreground). A secondary **Sync Now** troubleshooting action exists in Settings only; never required for normal use. | `src/store.tsx`, Settings cloud-sync row |
| 5 | Export formats disagree across docs | **Every report (E1–E5): PDF + XLSX + CSV.** Full backup (E6): **XLSX human-readable workbook + versioned JSON restore file.** | `src/report.ts`, `src/exports.ts`, `ExportSheet` |
| 6 | Restore semantics (replace vs merge) | **Safe merge-by-ID**: preview counts + backup date, explicit confirmation, upsert by UUID, **never silently deletes existing rows**. No destructive replace mode in MVP. | Settings restore flow, `parseBackup` |
| 7 | Opening balance representation | **A normal ledger entry** flagged `is_opening`, with date and "Opening balance" note; direction from sign (positive = Diye, negative = Liye). No separate editable balance column anywhere. | `src/app/truck-form.tsx`, `entries.is_opening` |
| 8 | Kharcha overview has no screen in the 8-screen inventory | **Kharcha summary lives inside Roznamcha** (today/week/month totals + category breakdown). Tapping an expense opens Kharcha Add/Edit. No ninth screen. | `src/app/(tabs)/roznamcha.tsx`, `kharchaSummary` |
| 9 | Money number grouping (plan left it open, TRD said lakh) | **Pakistan lakh grouping everywhere**: `Rs 1,25,000`. One shared formatter for UI and exports. Whole PKR integers only, never float. | `fmtAmount`/`fmtRs` in `src/domain.ts` |
| 10 | Date/time semantics | **Asia/Karachi business dates** (`yyyy-mm-dd`, UTC+5) for entries/expenses; created timestamps kept for ordering; **future-dated entries rejected**; backdating allowed. | `karachiToday`, form validation |
| 11 | Sync conflict + pull cursor (clock skew, tied timestamps) | **Last-accepted-by-server wins**: a Postgres trigger stamps `updated_at = now()` on insert/update, so device clock skew cannot reorder history. Pull uses a **composite `(updated_at, id)` cursor** with pagination, so tied rows are never skipped. New entries from two devices both survive (client UUIDs). Tombstones propagate; pulls never resurrect deleted rows. | Migration triggers, `syncNow` in `src/supabase.ts` |
| 12 | Guest data vs cloud account | **Strict scope isolation**: guest rows live under scope `guest`, never enqueue outbox rows, never sync. Signing in does **not** silently migrate/merge/upload guest data; any future import needs an explicit owner action (out of MVP). Sync badge reads "Guest · Local only", never "Synced". | `src/db.ts` (`GUEST_SCOPE`, enqueue guard), `src/store.tsx` |
| 13 | Hisab per truck vs per person | **Per gaari record** (one person with two trucks = two records, findable by same phone). | Schema + search |
| 14 | Ada fee | **Manual ledger entry** in MVP; no auto-calculation (Phase 2). | Entry form only |
| 15 | Kharcha categories | Fixed: Khana, Diesel, Mazdoor, Repair, Chai Pani, Bijli, Other (+ note). No custom categories in MVP. | `CATEGORIES`, SQL check constraint |
| 16 | CNIC/phone reveal | Masked in lists and exports by default. Full reveal in Hisab requires deliberate tap + PIN/biometric check when PIN is set. Full CNIC in an export requires explicit per-export opt-in, every time. | `maskPhone`/`maskCnic`, Hisab reveal, `ExportSheet` |
| 17 | Sign-out / account switching local data | User-scope local data stays bound to that user id and is never shown to another account or to Guest. Pending outbox is preserved, never silently discarded. | `src/store.tsx` (`signOut`), scope column on every table |
