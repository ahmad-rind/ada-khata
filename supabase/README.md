# Ada Khata — Supabase Setup (owner steps)

Guest mode needs none of this. Follow these steps when you are ready to enable
Google sign-in and cloud sync. Until then the app shows
"Configure Supabase to enable Google sign-in" and never fakes a login.

## 1. Create the Supabase project

1. Go to https://supabase.com, sign in, **New project**.
2. Name it e.g. `ada-khata`, set a strong database password (store it in your
   password manager — it is not needed by the app), pick the region closest to
   Pakistan (e.g. Singapore / Mumbai if available).
3. Wait for provisioning, then open **Project Settings → API** and note:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon / publishable key** (safe for the app; RLS protects the data)
   - **service_role key** — NEVER put this in the app, `.env`, Git or any ZIP.

## 2. Create tables, RLS and triggers

Option A — SQL editor (simplest):
1. Open **SQL Editor → New query**.
2. Paste the entire contents of `supabase/migrations/20261231000001_init.sql` and **Run**.
3. Confirm in **Table Editor** that `trucks`, `ledger_entries`, `expenses` exist
   and RLS is enabled on each.

Option B — Supabase CLI:
```powershell
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

The migration creates owner-only RLS policies, integer-amount checks, a
composite foreign key so a ledger entry can only attach to your own truck,
and an `updated_at` trigger the sync engine relies on. Do not skip it.

## 3. Enable Google sign-in

### 3a. Google Cloud OAuth client
1. https://console.cloud.google.com → create/select a project.
2. **APIs & Services → OAuth consent screen**: External, app name "Ada Khata",
   your email as support/developer contact. Add yourself as a test user while
   the app is in Testing.
3. **Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   - Copy the **Client ID** and **Client secret**.
4. (Optional, for later native builds) also create an **Android** OAuth client
   with package name `com.adakhata.app` and your signing SHA-1.

### 3b. Supabase Auth provider
1. Supabase dashboard → **Authentication → Providers → Google** → enable.
2. Paste the Web **Client ID** and **Client secret** from step 3a. Save.
3. **Authentication → URL Configuration**:
   - Site URL: `adakhata://auth/callback`
   - Redirect URLs: add `adakhata://auth/callback`
   (This is the deep link the app uses; scheme is set in `app.json`.)

## 4. Fill in the app `.env`

Copy `.env.example` to `.env` in the project root and fill **your own** values:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=YOUR_GOOGLE_ANDROID_CLIENT_ID
EXPO_PUBLIC_ENABLE_GUEST_MODE=true
```

- Anon/publishable key only. **Never** the service_role key.
- `.env` is git-ignored and excluded from source ZIPs. Keep it that way.
- Restart Metro after editing `.env` (`npx expo start -c`).

## 5. Verify

1. Run the app (development build recommended for OAuth deep links:
   `npx expo run:android`), tap **Sign in with Google**, complete consent.
   You should land on Home with your email in Settings and sync state "Synced".
2. Add a truck + entry, toggle airplane mode, add another entry (badge shows
   Offline + pending), turn internet back on — it should sync automatically.
3. In Supabase **Table Editor**, confirm rows appear with your `user_id`.
4. Run the checks in `supabase/tests/rls_checks.sql` with two test users to
   confirm one account cannot read/write the other's data or attach entries
   to the other's truck.
5. Sign in with the same Google account on a second Android phone — the same
   data should pull down. Guest data on either phone stays local and separate.

## Notes

- First Google sign-in needs internet; after that the session persists and
  the app works fully offline, syncing when connectivity returns.
- Deleting cloud data/account is not yet in the app UI (see
  `docs/REQUIREMENTS_TRACEABILITY.md` gaps); use the Supabase dashboard
  (Authentication → Users) if you ever need it.
