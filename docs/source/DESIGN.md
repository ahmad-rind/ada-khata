# Ada Khata — Approved Visual Design System

**Version:** 2.0 — visual direction corrected to match the approved reference (Image 2)  
**Platform:** Android · React Native + Expo · TypeScript  
**Scope:** Existing product only. Eight core screens plus the Google sign-in entry screen.

> **Source-of-truth rule:** The approved warm, card-based Ada Khata reference supplied as **Image 2** is the visual source of truth. The later flat/table-like agent output supplied as **Image 1** is a rejected interpretation and must not be used as a style reference. The product requirements and technical requirements remain authoritative for behaviour and functionality. This document defines how that functionality should look.

---

## 1. Design intent

Ada Khata should feel like a carefully designed, dependable khata book for a truck-ada owner: warm, calm, tactile, legible and quick to operate. Its visual character is **soft, card-led and financially expressive**, not a generic admin panel or spreadsheet.

The approved direction combines:

- A warm ivory background rather than stark white.
- Deep forest green as the main brand and action colour.
- A restrained orange accent for outgoing money / Dena Hai / cash gaya.
- Prominent, easy-to-scan financial amounts.
- Rounded, softly elevated summary cards and compact content cards.
- Softly tinted green and orange icon wells used selectively to help scan categories and transaction types.
- Clear typography, consistent spacing and a small, coherent icon family.
- Enough whitespace to feel calm without flattening the whole interface.

**Minimal does not mean flat, colourless, border-heavy or typographically timid.** Remove redundant decoration and duplicated information, but retain the visual hierarchy, warmth, card composition and small moments of personality that make Image 2 distinctive.

### Do not repeat the rejected Image 1 style

Do not turn the screens into a plain list of thin horizontal separators, boxed form fields on an otherwise empty canvas, monochrome icons everywhere, small generic labels, or a spreadsheet-like dashboard. Do not remove the hero balance card, financial summary cards, restrained tinted icon backgrounds or gentle elevation in the name of minimalism.

### Scope lock

Do not introduce, remove or rename product functions. Do not add charts, inventory, itemised billing, payment rails, staff accounts, truck photos, automatic ada-fee calculations, reminders, analytics, or new screens. The only sign-in screen is the Google sign-in screen already required by the PRD.

---

## 2. Screen inventory and navigation

There are **eight core screens** plus the signed-out Google sign-in entry screen:

1. Home
2. Gaariyan
3. Gaari Add Karo
4. Hisab (truck detail)
5. Entry Add Karo
6. Roznamcha
7. Kharcha Add Karo
8. Settings

Google Sign-In appears only when there is no valid signed-in session. It is not a fifth bottom-navigation destination.

Persistent bottom navigation has exactly four destinations: **Home · Gaariyan · Roznamcha · Settings**. Add/edit forms and Hisab are pushed screens reached from those destinations.

### Required Gaariyan correction

Gaariyan is **one simple searchable list of all trucks**. Do not add `Ada Pe Hai` / `Chali Gayi` filter tabs, filter chips, segmented tabs or per-status tab counts. Status may appear as small metadata on each truck row and may be changed on the truck record. This current PRD/TRD rule overrides the older visual reference's tabs.

---

## 3. Core visual system

### 3.1 Colour tokens — light mode

| Token | Hex | Use |
|---|---|---|
| `background` | `#F7F3EA` | Main warm ivory canvas |
| `surface` | `#FFFCF6` | Main cards and content surfaces |
| `surfaceRaised` | `#FFFFFF` | Important raised cards, dialogs and sheets |
| `surfaceSoft` | `#F0EEE5` | Soft field fills and secondary group backgrounds |
| `surfaceGreen` | `#E5F0E8` | Selected/positive icon wells and quiet selected states |
| `surfaceOrange` | `#FBEBDD` | Outgoing-money icon wells and quiet warning states |
| `textPrimary` | `#172820` | Main text, names and key amounts |
| `textSecondary` | `#69766E` | Supporting labels and metadata |
| `textTertiary` | `#89938B` | Low-priority metadata only |
| `border` | `#E7E1D6` | Subtle outlines and dividers |
| `primary` | `#086143` | Main actions, selected nav, key brand surfaces |
| `primaryPressed` | `#064D36` | Pressed state |
| `primaryTint` | `#E1EFE7` | Selected chips, icon wells and soft highlights |
| `positive` | `#08744D` | Lena Hai / cash aaya / positive balance |
| `positiveTint` | `#E2F1E8` | Positive icon background |
| `negative` | `#C35D1D` | Dena Hai / cash gaya / outgoing balance |
| `negativeTint` | `#FBEBDD` | Negative icon background |
| `warning` | `#946116` | Pending attention and warnings |
| `danger` | `#B64032` | Destructive action and validation error |

### 3.2 Colour tokens — dark mode

Dark mode must preserve the same warm-green identity and the same financial semantics. Do not simply invert the light theme or make every surface black.

| Token | Hex | Use |
|---|---|---|
| `background` | `#101A15` | Main deep charcoal-green canvas |
| `surface` | `#19261F` | Main cards and content surfaces |
| `surfaceRaised` | `#223229` | Raised cards, dialogs and sheets |
| `surfaceSoft` | `#24352B` | Soft field fills and secondary group backgrounds |
| `surfaceGreen` | `#203B2D` | Selected/positive icon wells |
| `surfaceOrange` | `#432D20` | Outgoing-money icon wells |
| `textPrimary` | `#F2F5EF` | Main text and amounts |
| `textSecondary` | `#B2BEB5` | Supporting labels and metadata |
| `textTertiary` | `#87968C` | Low-priority metadata only |
| `border` | `#34453A` | Subtle outlines and dividers |
| `primary` | `#42A77A` | Main actions and selected navigation |
| `primaryPressed` | `#55B78A` | Pressed state |
| `primaryTint` | `#203B2D` | Selected chips and quiet highlights |
| `positive` | `#75D0A0` | Lena Hai / cash aaya / positive balance |
| `positiveTint` | `#1D3C2C` | Positive icon background |
| `negative` | `#F0A064` | Dena Hai / cash gaya / outgoing balance |
| `negativeTint` | `#432D20` | Negative icon background |
| `warning` | `#E7BD70` | Pending attention and warnings |
| `danger` | `#F18A7E` | Destructive action and validation error |

### 3.3 Financial colour semantics

Use colour consistently everywhere:

- **Lena Hai** (positive receivable): deep/bright green plus the words `Lena Hai`.
- **Dena Hai** (negative payable): warm orange plus the words `Dena Hai`.
- **Hisab Barabar**: neutral text; no green success badge is necessary.
- **Cash Aaya**: green.
- **Cash Gaya**: orange.
- `Paisay Diye` and `Paisay Liye` must retain their exact labels and correct actions. They are not interchangeable with Lena/Dena labels.
- Never communicate meaning through colour alone. Amounts always have their written label or transaction description.
- Red is reserved for destructive/error states, not normal Dena Hai transactions.

### 3.4 Typography

Use a clean Android-native sans-serif (Roboto/system sans is acceptable) for English and Roman Urdu. Use bundled Noto Nastaliq Urdu for Urdu, with a larger line-height and flexible row height.

| Style | Size | Weight | Use |
|---|---:|---:|---|
| Screen title | 22–24sp | 700 | Main screen heading |
| Section heading | 16–18sp | 600–700 | Card and list section heading |
| Body / name | 14–16sp | 500 | Names, notes, main row content |
| Supporting | 11–13sp | 400–500 | Dates, numbers and secondary labels |
| Card amount | 23–30sp | 700 | Main financial card values |
| Hisab hero amount | 28–34sp | 700 | Truck balance |
| Entry amount | 38–44sp | 700 | Primary amount being entered |
| List amount | 16–18sp | 700 | Truck and transaction balance |
| Button | 14–15sp | 600 | Actions |

Use tabular numerals for money. Preserve clear contrast and do not use tiny, faint metadata. Large amounts should be the first thing the eye finds in a financial card or amount-entry screen.

### 3.5 Shape, spacing and elevation

- Use a consistent 4dp spacing rhythm: `4, 8, 12, 16, 20, 24, 32`.
- Screen side padding: 16dp (20dp where the layout needs more breathing room).
- Main summary/hero cards: 18–22dp radius.
- List/content cards: 14–18dp radius.
- Fields: 12–14dp radius.
- Buttons: 12–14dp radius.
- Chips: pill-shaped, but only where category/direction selection benefits from it.
- Cards should separate content from the warm canvas. Use a very subtle Android elevation/shadow (roughly 1–3dp), not heavy drop shadows.
- Borders are low-contrast. Do not outline every card and every row with a strong border.
- Do not put every small piece of content in its own card. Use a few meaningful groups and well-composed cards.
- Do not make the whole UI flat. The hero cards, summary cards and important content groups need visible but restrained elevation.

### 3.6 Icons and illustration

Use one coherent family of simple rounded outline icons. Do not mix filled, outlined, emoji and multicolour icon packs.

- Use small pale-green icon wells for vehicle, income, or positive actions where helpful.
- Use small pale-orange icon wells for expense/outgoing transaction types.
- Use a restrained truck line illustration only inside the Home hero or Hisab balance card if it helps echo the approved reference. It must be faint, low-contrast and secondary to the amount.
- Do not place an icon in a coloured circle on every single row. Apply icon wells selectively to support scanning, especially in quick actions and Roznamcha entries.
- No abstract blobs, gradients, glass effects, 3D icons, emojis or decorative textures.

---

## 4. Shared component specification

### Cards

Use three card roles, not a card for everything:

1. **Hero card:** strong green surface, white amount/title, subtle optional truck line-art, primary summary (Home / Hisab).
2. **Metric card:** warm raised surface, clear small label and prominent amount; green for Lena Hai/Cash Aaya and orange for Dena Hai/Cash Gaya.
3. **Content card:** neutral raised surface containing a short list, profile details or grouped controls.

Use consistent internal padding (14–18dp). Align card edges and use consistent gaps. Avoid excessive stacks of nested cards.

### Buttons

- Primary action: solid forest green, white text, 48–52dp height, 12–14dp radius.
- Secondary action: warm surface with thin subtle green outline or quiet text treatment.
- Paired actions: use one filled primary and one outlined/quiet secondary unless both are equally critical; keep their labels clear.
- Destructive action: use danger styling and confirmation.
- Keep the main action near the bottom of forms and reachable with one thumb. Respect Android navigation and safe-area insets.

### Inputs

- Keep persistent labels above fields; placeholders are supplementary only.
- Use a warm white/soft neutral field surface with a subtle border, 48–54dp minimum height and 12–14dp radius.
- Focus state uses a visible green border or focus treatment.
- Do not use sharp rectangular boxes or dense, spreadsheet-like form rows.
- Amount fields are visually dominant and use numeric keyboards.
- Inline validation appears next to the affected field and uses the selected language.

### List rows

- Keep truck rows compact but comfortable, preferably as separate softly raised rows/cards with a 12–16dp gap or grouped rows inside one clean container.
- Primary name is medium/semibold; gaari number and status are smaller supporting text.
- Balance is aligned to the trailing edge and is visually prominent, with `Lena Hai`, `Dena Hai` or `Hisab Barabar` beneath/alongside.
- Use a small truck icon in a softly tinted green well at the leading edge when it improves scanning.
- Do not show CNIC in Gaariyan.
- Search field should be a rounded, soft surface, not a hard-edged desktop-style input.

### Bottom navigation

- Exactly four items: Home, Gaariyan, Roznamcha, Settings.
- Use consistent 22–24dp outline icons and short labels.
- Active item: green icon/text with a pale green rounded selected background.
- Inactive items: muted charcoal/secondary text, still legible.
- Keep the navigation bar warm/neutral in light mode and surface-coloured in dark mode. Do not use a large floating capsule.

### Toggles, segmented choices and chips

- Use a clear green selected state for binary/mutually-exclusive controls.
- The selected segment must be unmistakable in both themes.
- Category chips may use small icons, but labels must remain readable and the chip sizes must accommodate Urdu text.
- Gaariyan must not have status filter chips/tabs.

---

## 5. Screen-by-screen visual and behaviour specification

### 5.1 Google Sign-In

- Only shown when signed out; no bottom navigation.
- Warm background, centered compact brand mark, app name and a short one- or two-line description.
- One wide, clearly legible `Sign in with Google` button.
- A quiet privacy explanation below the action.
- Keep the screen calm and balanced, not a marketing landing page. Loading, cancellation and errors must be real functional states.

### 5.2 Home

**Visual goal:** an inviting, quick-to-read financial dashboard. The Home screen should resemble Image 2's composition: branded header, one strong hero summary, two clear balance cards, a compact kharcha row and a small group of quick actions.

Recommended order:

1. Header: compact Ada Khata mark/name, greeting or date, and a small sync indicator.
2. **Hero card:** `Ada pe Gaariyan`, prominent current count, short explanatory label and a faint truck outline near the trailing side. Use deep green surface; do not let illustration overpower the count.
3. **Two metric cards side by side:** total `Lena Hai` (green) and total `Dena Hai` (orange). Use large, prominent amounts. Amounts are derived totals, not editable fields.
4. **Today's kharcha row/card:** small orange/neutral icon well, label, amount and date/context.
5. **Jaldi Options:** three compact quick-action tiles for `Gaari Add Karo`, `Kharcha Add Karo` and `Hisab Dekho` (navigate to the relevant existing view/action; do not create a new screen).
6. The bottom navigation.

Required data: trucks currently at ada; total Lena Hai; total Dena Hai; today's kharcha; today's cash in/out; sync status. Show cash in/out without turning Home into an analytics dashboard. The required numbers must not be silently dropped to make the layout simpler.

Interactions: truck count opens Gaariyan; balance summaries open the relevant balance list/view; today's cash opens Roznamcha for today; kharcha opens the corresponding expense entries within Roznamcha. Quick actions must navigate to existing functions.

Avoid: charts, generic stat grids, long tables, too many equally weighted cards, or decorative hero copy.

### 5.3 Gaariyan

**Visual goal:** searchable, easy-to-scan truck register. Use a large clear heading, soft rounded search field and a vertical list of softly elevated rows. A floating green circular plus action may be used, matching Image 2's compact floating add affordance.

Each row includes:
- Small truck icon in a subtle pale-green rounded/circular well.
- Party/driver name.
- Gaari number and small status text (`Ada Pe Hai` / `Chali Gayi`).
- Right-aligned prominent balance and a clear `Lena Hai` / `Dena Hai` / `Hisab Barabar` label.

Rules:
- One list containing all non-deleted trucks, sorted by name by default.
- Search by name, normalized gaari number or phone digits.
- No status tabs, status chips, per-status counts or filters.
- No CNIC and no full phone number in rows.
- Add action remains obvious; empty and no-results states are designed.

### 5.4 Gaari Add Karo

**Visual goal:** spacious, welcoming form with clear labels and soft rounded fields. Avoid the rejected dense stack of hard rectangular inputs.

Fields remain exactly as defined by the product requirements: name, gaari number, phone, CNIC, status and optional note. Do not change field requiredness or validation based on design preferences; follow the final agreed PRD/TRD rules.

- Persistent label above each field.
- Soft warm field surface and subtle outline.
- Status uses a two-option segmented control (`Ada Pe Hai` / `Chali Gayi`) with a strong green selected state.
- Duplicate truck-number warning is inline and does not hard-block save where PRD allows same plate reuse.
- Bottom primary `Gaari Save Karo` / `Save Karo` action is wide and visually dominant.
- The existing `Save and add entry` option may remain as a quiet secondary action if supported by the current product flow.

Do not add extra fields, a separate status-management screen or new workflows.

### 5.5 Hisab (truck detail)

**Visual goal:** the most important truck balance is immediately obvious. The content should follow Image 2's structure: compact party/vehicle identity, a strong green balance hero card, paired money actions and an easy-to-read transaction history.

Recommended order:
1. Compact identity area: party name, gaari number and status.
2. Small profile/contact surface: phone and CNIC masked by default; reveal only through the existing secure reveal interaction. Never use real personal data in mockups.
3. **Green balance hero:** `Baqaya — Lena Hai` (or `Dena Hai` / `Hisab Barabar`), large white amount and optional subtle truck line art.
4. Paired actions: `Paisay Diye` and `Paisay Liye`, one filled and one outlined/secondary or two equal-weight buttons if current interaction design requires it. Both must remain unmistakable.
5. `Hisab ki Tareekh`: clean chronological transaction rows, date, note/type, signed amount and running balance where required. Use restrained green/orange icon wells for transaction types.
6. Existing edit/status/export actions remain accessible but do not compete with the two primary money actions.

Behaviour: positive = Lena Hai, negative = Dena Hai, zero = Hisab Barabar. Balance is derived from entries. History edits, deletes and backdated records must continue working and immediately recalculate balances.

### 5.6 Entry Add Karo

**Visual goal:** a focused, low-friction money-entry form. Image 2's large central amount treatment is intentional and must not be replaced with an ordinary small text input.

- Top direction selector: `Paisay Diye` / `Paisay Liye`, with strong visible selected state.
- A large, spacious amount panel centred in the content, with `Raqam` label and dominant whole-rupee value.
- Note field beneath.
- Date field beneath, default today, editable for valid backdated entries.
- Wide primary `Entry Save Karo` action near the bottom.
- Android numeric keypad; save locally before sync. No payment method, quantity, unit price, attachment or extra field.

### 5.7 Roznamcha

**Visual goal:** a friendly daily cash register, not a dense spreadsheet. Keep the selected date prominent, show three concise totals, then a readable movement list.

- Date selector/header.
- Two prominent summary cards: `Cash Aaya` (green) and `Cash Gaya` (orange); a compact `Net` value may sit beside/below them.
- A section heading for the day's entries with an entry count if already available from data.
- Clean transaction rows with optional small tinted icon wells, name/category, note and time on the leading side, amount on trailing side.
- Green for incoming; orange for outgoing.
- Wide/clear `Kharcha Add Karo` action near the bottom or a suitable existing quick-add affordance.
- Preserve the existing day/month totals, date navigation and export behaviour. Expense period/category totals required by the PRD must live within this existing screen/flow, not in a newly invented screen.

The movement list combines `Paisay Liye` (cash aaya) with `Paisay Diye` and kharcha (cash gaya), in chronological order. Keep edit/delete for expenses and existing ledger edit/delete flows functional.

### 5.8 Kharcha Add Karo

**Visual goal:** a simple expense form where the amount leads. Match Image 2's spacious amount card and compact category chip group.

- Large, prominent amount card with `Raqam` label.
- The seven existing category chips only: Khana, Diesel, Mazdoor, Repair, Chai Pani, Bijli, Other.
- Selected category uses forest green fill/white text; unselected chips use warm light surface and quiet border. In dark mode use the dark equivalents.
- Note field.
- Date field.
- Wide green `Kharcha Save Karo` action.
- No custom categories, itemisation, quantity, rate, recurring expense or payment method.

### 5.9 Settings

**Visual goal:** clear, grouped settings rows on a warm surface. Use grouped sections rather than turning every individual setting into a floating card.

Groups and existing options:
- Account: Google account/email and sign out.
- Language: English, Urdu, Roman Urdu.
- Theme: System, Light, Dark.
- Security: PIN lock, fingerprint, auto-lock and existing privacy controls.
- Sync: Offline / Syncing / Synced and pending changes; manual retry only if permitted by the final product requirement.
- Export & Backup: existing report exports, backup and restore.

Each row uses a consistent small icon, a readable title, optional concise helper text and a clear current value/switch/chevron. Selected language/theme must be obvious. Do not make the page a long dense settings spreadsheet.

---

## 6. Light and dark theme behaviour

Every screen, form, dialog, bottom sheet, keyboard-adjacent surface, navigation bar and state must support both themes. Dark mode is a deliberate redesign of the same composition, not a simple colour inversion.

- Preserve the same card hierarchy, radius, spacing, amount sizing and action placement in both themes.
- Dark background is charcoal-green, not pure black.
- Main cards are visibly lifted from the background using a small surface-value shift, not bright outlines on every edge.
- Green hero cards remain rich green and maintain white text contrast.
- Orange financial semantics remain warm orange, never muddy brown.
- Inputs, selected chips, icon wells and disabled states must remain distinguishable.
- Avoid pure white flashes while theme is changing or screens are loading.

---

## 7. Functional and accessibility requirements

Visual changes must not change the product contract:

- Every visible control must have a real working action. No decorative/inert buttons, fake toggles, dead search fields or placeholder navigation.
- Do not rename data fields, entry types, balance rules, categories or navigation destinations.
- Search works offline against local data.
- Saving writes to SQLite/outbox according to the TRD; the screen updates from local data without waiting for the network.
- Sync status remains truthful: `Synced` only when pending changes are drained and the latest pull has completed successfully.
- Full CNIC and phone remain masked by default according to the security rules. Never use real identifying data in demo screenshots.
- Amounts are whole PKR integers and use one shared formatter. Keep the final grouping convention consistent with the approved product decision.
- Minimum touch target: 48dp. Support font scaling. Never clip Urdu Nastaliq glyphs, amounts, names or status labels.
- Urdu uses full RTL layout. Phone, CNIC, gaari numbers and amounts remain LTR-isolated.
- Show visible loading, empty, no-results, offline, syncing, pending, error, validation and delete-confirmation states.

---

## 8. Implementation guidance

- Build a shared theme token module (the TRD proposes `lib/theme.ts`). Never hard-code one-off screen colours.
- Build reusable components for hero cards, metric cards, list rows, money values, icon wells, fields, buttons, category chips, status labels, sync indicators and confirmation dialogs.
- Use React Native/Expo components and Android-appropriate navigation, keyboard handling, safe areas and system bars. The visual reference is an image of phones; do not implement an iPhone frame, Dynamic Island or iOS-only behaviour inside the Android app.
- Keep business calculations in the shared calculation layer. UI must not calculate balances independently.
- Keep repository/SQLite/Supabase responsibilities outside screen components, as defined in the TRD.
- Preserve current routing and existing working handlers when restyling. Do not replace functional controls with screenshot-only artwork.

---

## 9. Visual acceptance checklist

A build is not considered visually aligned until all items pass:

- [ ] The warm ivory + forest-green + orange visual identity is clearly visible in light mode.
- [ ] Dark mode uses the corresponding charcoal-green + lifted surfaces + readable green/orange semantic colours.
- [ ] Home has the hero truck-count card, paired Lena/Dena metric cards, a compact kharcha summary and quick-action tiles; it does not look like a flat stats table.
- [ ] Gaariyan uses a soft search field and grouped truck rows with prominent balances; it has no status tabs.
- [ ] Hisab has a prominent green balance hero, paired money actions and readable history.
- [ ] Entry Add Karo and Kharcha Add Karo use large amount-focused layouts rather than generic small inputs.
- [ ] Roznamcha has clear incoming/outgoing summaries and a well-spaced movement list.
- [ ] Forms use warm rounded fields, clear labels and a strong bottom action.
- [ ] Cards have intentional grouping, rounded corners and subtle elevation. The UI is neither flat nor overloaded with cards.
- [ ] Tinted green/orange icon wells are used selectively as in the approved reference.
- [ ] There are no heavy borders around every row, no spreadsheet-like layout and no monochrome-only treatment.
- [ ] All eight core screens plus Google sign-in are present; no extra feature or screen has been introduced.
- [ ] All existing functions, navigation, search, validation, masking, offline states, export and settings controls remain operational.
- [ ] The same screens have been checked in both light and dark mode and at realistic Android phone dimensions.

**Final visual test:** Put the new Home, Gaariyan, Hisab, Entry Add Karo, Roznamcha, Kharcha Add Karo and Settings screenshots next to the approved Image 2. Their overall composition, card hierarchy, warmth, amount emphasis, rounded forms and use of green/orange should feel like the same app. Do not accept a result that merely uses similar colours while retaining Image 1's flat layout.
