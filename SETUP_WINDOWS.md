# Ada Khata — Windows Setup

Goal: run Ada Khata locally on Windows, in Guest mode, with no cloud accounts.
Guest mode needs **no `.env` file** and no internet after dependencies are installed.

## 1. Install prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20 LTS or newer (24 works) | https://nodejs.org — includes npm |
| JDK | 17 (Temurin/OpenJDK) | Needed only for `npx expo run:android` native builds |
| Android Studio | Latest | Provides Android SDK, emulator, `adb` |

Verify in PowerShell:

```powershell
node --version
npm --version
java -version
adb version
```

Or run the bundled checker (non-destructive, installs nothing):

```powershell
.\scripts\check-env.ps1
```

## 2. Android SDK environment

Android Studio installs the SDK at `%LOCALAPPDATA%\Android\Sdk` by default.
Set these **user** environment variables (Settings → "Edit environment variables
for your account"), then open a fresh PowerShell:

```powershell
[Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
```

Add to your user `Path`:

```text
%LOCALAPPDATA%\Android\Sdk\platform-tools
%LOCALAPPDATA%\Android\Sdk\emulator
```

In Android Studio → SDK Manager, make sure these are installed:
Android SDK Platform (latest), Android SDK Build-Tools, Android SDK Platform-Tools,
Android Emulator, and one system image (e.g. a Google APIs x86_64 image) if you
want an emulator. Create a virtual device in Device Manager.

## 3. Use a physical phone (recommended)

1. On the phone: Settings → About → tap **Build number** 7 times to enable Developer options.
2. Developer options → enable **USB debugging**.
3. Connect by USB, accept the "Allow USB debugging?" prompt on the phone.
4. Verify: `adb devices` should list your phone as `device` (not `unauthorized`).

## 4. Install and run

From the project root:

```powershell
npm install
npx expo run:android
```

`run:android` compiles a development build, installs it on the connected
device/emulator, and starts Metro. The first build takes a while; later runs are faster.

Why not Expo Go? The app uses native modules (`expo-sqlite`, `expo-secure-store`,
`expo-local-authentication`, `expo-print`, …) that Expo Go may not bundle, so a
development build is the reliable route. After the dev build is installed, day-to-day
JS changes only need:

```powershell
npx expo start
```

Then tap **Continue as Guest** in the app — everything works offline with sample data.
See [docs/TESTING_GUEST_MODE.md](docs/TESTING_GUEST_MODE.md) for a full tour.

Helper scripts:

```powershell
.\scripts\setup.ps1        # npm install + typecheck + tests
.\scripts\run-android.ps1  # environment checks, then npx expo run:android
.\scripts\run-android.ps1 -StartOnly   # just npx expo start (dev build already installed)
```

If PowerShell blocks scripts, allow them for your user once:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## 5. Checks

```powershell
npm run typecheck
npm run lint
npm test
npm run doctor
npm run export:android   # JS bundle sanity check, no device needed
```

## 6. Troubleshooting

- **`adb` not recognized** — `platform-tools` is not on `Path`, or the terminal was
  opened before the variable was set. Open a new PowerShell.
- **`JAVA_HOME` / JDK errors during build** — install JDK 17 and point `JAVA_HOME`
  at it, e.g. `C:\Program Files\Eclipse Adoptium\jdk-17...`. Newer JDKs can break
  Android Gradle builds.
- **Device shows `unauthorized`** — unlock the phone and accept the USB debugging prompt;
  try `adb kill-server` then `adb devices` again.
- **Metro port already in use** — stop the other process or run `npx expo start --port 8082`.
- **Stale bundle after big changes** — `npx expo start --clear`.
- **Google button says configure Supabase** — expected. Guest mode is fully functional;
  cloud setup is documented in [supabase/README.md](supabase/README.md).
- **Fingerprint unlock unavailable** — the device needs enrolled biometrics and a
  development build; PIN unlock always works as the fallback.
