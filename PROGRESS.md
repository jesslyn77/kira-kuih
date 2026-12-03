# PROGRESS

## Done
- PROJECT_BRIEF.md, AGENTS.md, PROGRESS.md saved.
- Phase 1 complete: setup, design system, storage, HOME, full SELLING screen.
- Phase 1.1 (design and behaviour refinement) complete:
  - Colour system unified (panel fills #BBCDDF/#FAF2DC, same borders, item buttons and inputs #FFF9EC with brown border, maroon only for money-out/VOID).
  - Josefin Sans for all titles; Nunito for body.
  - Home screen: tagline and button descriptions removed.
  - Home button: icon only with aria-label, 56x56.
  - Selling: per-panel "+" buttons, plain empty-state text, inner order box only, no hint text, plain-text "Paid to" under DEAL, plain-text earned-today words, DEAL always stays DEAL.
  - New "Today's deals" list on the page (newest first, thin dividers, VOID + line-through) with UNDO only on the newest deal of the session (restore or merge-into-order with confirmation).
  - Cash check directly under "Aunty earned today", form-field style with Scale icon.
  - Item dialogs: uniform field-style buttons with Trash2/X/Check icons; Delete far left on edit; no Cost price field for Aunty (stored cost 0).
  - PROJECT_BRIEF.md sections 5/6 updated + change log added.
  - Old saved data still loads (extra cost on old Aunty items is ignored and reset on next edit).
- Phase 1.2 (type scale, alignment and layout) complete:
  - Single type scale as CSS variables (44/36/28/22/20/16px); no hard-coded font sizes left.
  - Order box min 300px; two subtotal lines + Total at key size; sticky summary bar with DEAL pinned to the screen bottom until the user scrolls past the order.
  - Common left/right page edges; clickable words use vertical padding + invisible hit area (no horizontal padding).
  - Earned-today row: Aunty left, Ah Ma right with Cash check under it, same baseline; stacks on narrow screens.
  - Item button badge inside top-left, pencil inside top-right; 12px gaps.
  - Today's deals rows: time+UNDO line, owner lines skipped when empty, "Total … (Paid to: …)" one line; VOID tag next to time.
  - Dialog buttons: 12px gap in one flex row (wraps if narrow); Delete far left in Edit.
- Phase 2 (deployment) complete:
  - Hosted on GitHub Pages, deployed automatically by GitHub Actions on every push to main (.github/workflows/deploy.yml).
  - Vite base set to /kira-kuih/ so fonts, icons and scripts load correctly.
  - In-app navigation only (no URL routing), so refreshing any screen never gives a 404.
  - iPad home-screen support: viewport-fit=cover, apple-touch-icon.png (180x180 PNG), manifest.webmanifest (name "Kira Kuih", display standalone, background/theme #F3E5C2).
  - Removed two unused template icon files (favicon.svg, icons.svg) from public/.
- npm run build passes with no errors.
- Connected to GitHub: https://github.com/jesslyn77/kira-kuih.git (branch: main).

## LIVE ADDRESS
- https://jesslyn77.github.io/kira-kuih/ — live and working (verified on 2026-12-03).
- Deployment: automatic on every push to main, via GitHub Actions. Pages Source is set to "GitHub Actions" in the repository settings; the deployment run succeeded.

## Not done yet
- Phase 3: ORDERING screen (currently shows "Coming soon").
- Phase 4: ACCOUNTS screen (currently shows "Coming soon").
- Phase 5: SETTINGS (export/import/CSV/sample data/delete all), sample data, polish.

## Next step
- Phase 3: ORDERING.

## How to run
- In the project folder run: `npm run dev`
- Then open: http://localhost:5173

## Known problems
- None known. Data is only on this device (localStorage) — clearing the browser's website data erases records. Backups come in Phase 5.
