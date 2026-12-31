# Ada Khata — Agent Swarm Board

Honest record of how this build was actually staffed. The master prompt asked
for 30+ specialist subagents in isolated Git worktrees. That was **not** what
happened, and this board does not pretend otherwise:

- The workspace is **not a Git repository**, so Muse-managed worktrees/branches
  were unavailable; concurrent writers in one shared checkout would have
  risked clobbering each other's files.
- There is **no Android SDK/JDK/adb** in this environment, so no agent could
  run emulator/device verification regardless of headcount.
- File ownership was therefore kept **disjoint by workstream** and the roster
  was consolidated into the workstreams below, executed in waves under one
  lead orchestrator/integrator who owned root config, dependency installs,
  integration, and final packaging.

## Workstreams actually used

| # | Workstream | Ownership (files) | Status |
|---|---|---|---|
| 1 | Lead orchestrator / integrator | Root config (`app.json`, `package.json`, tsconfig, babel/eslint), dependency installs, integration, QA gates, ZIP packaging | Active through delivery |
| 2 | Discovery & design | Read PRD/TRD/plan/design.md v2, reconciled ambiguities, archived legacy code, preserved docs in `docs/source/` | Done |
| 3 | Foundation | Expo scaffold (blank-typescript), SDK-compatible dependency set, `.env.example`, `.gitignore` | Done |
| 4 | Domain & data layer | `src/domain.ts`, `src/db.ts` (SQLite, outbox, guest seed), `src/report.ts` | Done |
| 5 | Backend & sync | `supabase/migrations/20261231000001_init.sql`, `supabase/tests/rls_checks.sql`, `src/supabase.ts` (OAuth + push/pull) | Done (not live-tested — no owner credentials) |
| 6 | App shell & design system | `src/theme.ts`, `src/i18n.ts`, `src/components.tsx`, `src/store.tsx`, `src/app/_layout.tsx` (lock screen), tabs layout | Done |
| 7 | Screens | Entry, Home, Gaariyan (no status tabs), truck form, Hisab, entry form, Roznamcha, kharcha form, Settings | Done |
| 8 | Exports & backup | `src/exports.ts`, ExportSheet, backup/restore flow in Settings | Done |
| 9 | Tests | `__tests__/domain.test.ts`, `__tests__/report.test.ts` (14 tests) | Done, passing |
| 10 | Documentation | `docs/REQUIREMENTS_TRACEABILITY.md`, `docs/OPEN_DECISIONS.md`, `docs/ARCHITECTURE.md`, this board, `docs/LEGACY_REPLACEMENT.md`, `supabase/README.md`, README/setup/testing docs | Done / in progress at packaging |
| 11 | QA & review | Typecheck, lint, Jest, Expo doctor, Android bundle export; independent review pass over financial math, scope isolation, masking | In progress at packaging |
| 12 | Packaging | Clean source ZIP (no `node_modules`, `.expo`, real `.env`, secrets), archive verification, checksum | Final step |

## Rules that were followed

- No two workstreams edited the same files; the lead integrated and ran checks.
- Only the lead installed packages (Expo SDK-matched versions).
- Agent output was accepted only after typecheck/tests/inspection, not on claim.
- Known environment limits (no Git, no Android toolchain, no Supabase
  credentials) are reported as limitations, not papered over.
