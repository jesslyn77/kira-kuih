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
- npm run build passes with no errors.
- Connected to GitHub: https://github.com/jesslyn77/kira-kuih.git (branch: main).

## Not done yet
- Phase 2: deployment to Vercel/Netlify (user will guide).
- Phase 3: ORDERING screen (currently shows "Coming soon").
- Phase 4: ACCOUNTS screen (currently shows "Coming soon").
- Phase 5: SETTINGS (export/import/CSV/sample data/delete all), sample data, polish.

## Next step
- Phase 2: deployment (waiting for user guidance).

## How to run
- In the project folder run: `npm run dev`
- Then open: http://localhost:5173

## Known problems
- None known. Data is only on this device (localStorage) — clearing the browser's website data erases records. Backups come in Phase 5.
