# Ada Khata — Legacy Replacement Record

The previous Ada Khata implementation was a partial, unverified scaffold
(42 files: Expo Router screens, `src/lib`, `src/data`, `src/export`, a
Supabase migration draft, `package.json`/`app.json`/`eas.json`). Nothing from
it had ever been installed or run. Per the owner's master build prompt it was
**replaced, not patched**: no old UI components, styles, screen implementations
or architecture were reused.

## What was preserved

- **Full archive of the old project**: `~/workspace/AdaKhata-legacy-archive-2026-12-31.zip`
  (created before any deletion; restore from it if anything is ever needed).
- **Product documents**: PRD, TRD, Implementation Plan and design.md v2.0 were
  copied into the new project at `docs/source/` and remain the source of truth.
- **Approved design reference**: the warm card-based preview image (Image 2
  direction) remains in the workspace media folder; the rejected flat design
  (Image 1) was not used as a style reference.

## What was replaced

- The entire app code/config/tests/assets under `~/workspace/AdaKhata/` were
  removed and rebuilt clean from a fresh Expo blank-typescript scaffold:
  new `src/domain.ts`, `src/db.ts`, `src/supabase.ts`, `src/report.ts`,
  `src/exports.ts`, `src/store.tsx`, `src/components.tsx`, `src/i18n.ts`,
  `src/theme.ts`, `src/app/**` screens, `supabase/` migrations, `__tests__/`.

## What was not touched

- Nothing else in `~/workspace` was modified: unrelated projects, custom
  skills, Muse settings, memory files and user files were left alone.
- The workspace is not a Git repository, so there was no commit history,
  branch, or uncommitted user work to preserve beyond the ZIP archive above.
- No files outside `~/workspace/AdaKhata/` were deleted. The only new file
  outside the project is the legacy archive ZIP named above.
