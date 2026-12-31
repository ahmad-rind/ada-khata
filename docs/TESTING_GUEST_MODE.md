# Testing Ada Khata in Guest Mode

Guest mode exercises the **entire app locally** — same screens, calculations, SQLite
storage and exports as authenticated mode. No internet, account or `.env` needed.
Data persists across app restarts and airplane mode, in a guest-only scope that never
uploads anywhere.

## 0. First launch

1. Open the app. Entry screen shows **Continue as Guest** and **Sign in with Google**.
2. Tap the Google button first: it should explain that Supabase must be configured —
   it must **not** fake a login.
3. Tap **Continue as Guest**. You land on Home with fictional sample data and a
   `Guest · Local only` sync badge (never "Synced").

Sample data includes: 4 trucks (both statuses, positive/negative/zero balances, the
same phone on two gaariyan), ledger entries including an opening balance, and kharcha
in several categories, with movements today.

## 1. Home

- Hero card shows trucks currently at ada; tapping it opens Gaariyan.
- Lena Hai / Dena Hai cards show totals across all trucks; tapping opens Gaariyan.
- Today's kharcha + Cash Aaya/Gaya card opens Roznamcha.
- Quick actions: Gaari Add Karo, Kharcha Add Karo, Hisab Dekho.
- Cross-check: Home Lena/Dena must equal the sum of positive/negative baqaya in Gaariyan.

## 2. Gaariyan (truck list)

- One simple list of **all** trucks — confirm there are **no** Ada Pe Hai / Chali Gayi
  tabs or status filter. Status appears as small text on each row.
- Search by partial name, gaari number (try without dashes, e.g. `les4821`), and phone digits.
- Toggle sort between Name and Highest Baqaya.
- Each row shows baqaya with Lena Hai / Dena Hai / Hisab Barabar. No CNIC anywhere in the list.
- Tap **+** to add a truck; tap a row to open Hisab; tap the share icon to export the truck list.

## 3. Gaari Add / Edit

- Name and gaari number are required (try saving empty → inline errors).
- Phone and CNIC are optional, but validated when entered
  (phone `03xx-xxxxxxx`, CNIC 13 digits).
- Enter an existing gaari number → duplicate warning naming the existing truck,
  but save is still allowed.
- Set status Ada Pe Hai / Chali Gayi; add an **opening balance** (try a negative value
  for a Dena opening) → it appears as the first ledger entry.
- **Save karke entry add karo** goes straight to the entry form.
- Edit from Hisab → Gaari Edit Karo; change fields and save.

## 4. Hisab (truck detail)

- Phone/CNIC are masked; tap the eye to reveal (with PIN/biometric check if a PIN is set).
- Green baqaya hero card; **Paisay Diye** (orange) and **Paisay Liye** (green) buttons.
- History newest-first with running balance after each entry.
- Tap an entry to edit it; long-press to delete (confirmation). Baqaya recalculates immediately.
- Change status (Ada Pe Hai ⇄ Chali Gayi) — ledger history is preserved.
- Delete truck: confirmation warns; truck disappears from lists.
- **PDF Statement** opens the export sheet (format, period, full-CNIC opt-in).

## 5. Entry Add / Edit

- Direction pre-selected from the Hisab button; switch Diye/Liye in the segmented control.
- Large amount field, whole rupees only — 0, empty and decimals are rejected.
- Note and date; backdated entries allowed, future dates rejected.
- Add a backdated entry and confirm running balances and baqaya update everywhere.

## 6. Roznamcha (daily cash book)

- Day navigation with ‹ › (cannot go past today), "Aaj" shortcut back to today.
- Cash Aaya (Paisay Liye), Cash Gaya (Paisay Diye + kharcha), Net for the day,
  plus month net.
- Chronological merged movements; tapping a kharcha row opens it for edit/delete,
  tapping a truck row opens that truck's Hisab.
- Kharcha Summary: today / this week / this month totals + category breakdown.
- Export roznamcha and kharcha statement from here.

## 7. Kharcha Add / Edit

- Large amount, category chips (Khana, Diesel, Mazdoor, Repair, Chai Pani, Bijli, Other),
  note, date (backdate allowed, future rejected).
- Save → Roznamcha and Home totals update immediately.

## 8. Exports (all offline — try airplane mode)

From Gaariyan, Hisab, Roznamcha and Settings → Export & Backup, generate each report
as **PDF, Excel (XLSX) and CSV**:

- Truck list (all trucks; respects current search text when exported from Gaariyan)
- Per-truck ledger statement (all time / this month / custom range, opening + closing baqaya)
- Kharcha statement (category summary + itemized)
- Roznamcha (day/month/custom)
- Baqaya list (non-zero only, Lena/Dena totals)
- Full backup: XLSX workbook **and** JSON restore file

Verify: files open via the Android share sheet (WhatsApp, Files, Excel);
PDF closing baqaya equals the Hisab screen; CNIC is masked unless you explicitly
enable "Include full CNIC" for that export; empty results still produce a valid file.

## 9. Backup / Restore

1. Settings → Full Backup → save/share the JSON file somewhere you can pick it from.
2. Change some data (add a truck).
3. Settings → Restore → pick the JSON → preview shows truck/entry/kharcha counts and
   backup date → confirm. Restore **merges by ID and never deletes** existing rows,
   so the truck you just added must still be there.

## 10. Language and theme

- Settings → Zubaan: English / اردو / Roman Urdu. Urdu mirrors the layout (RTL);
  amounts, phone, CNIC and gaari numbers stay readable left-to-right.
- Switching language mid-form must not clear what you typed.
- Theme: System / Light / Dark — every screen, including entry and settings, follows.
- Exports follow the selected language.

## 11. PIN and fingerprint

- Settings → PIN Lock on → set a 4-digit PIN. Kill and reopen the app → lock screen
  (no names or balances visible). Wrong PIN is rejected.
- Enable Fingerprint (device must have enrolled biometrics; development build required)
  → biometric prompt on the lock screen; PIN remains the fallback.
- Auto-lock: set 1 minute, background the app, wait, return → locked.
- With PIN on, revealing full CNIC in Hisab requires unlock.
- Turn PIN Lock off in Settings to remove it.

## 12. Persistence and reset

- Add data, kill the app, reopen → still in Guest mode with your data.
- Turn on airplane mode → every screen, entry and export still works.
- Settings → Reset sample data (guest only) → warning → fresh sample dataset.
- Sign Out returns to the entry screen; guest data is untouched and re-entering
  Guest shows the same data.
