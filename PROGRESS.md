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
  - iPad home-screen support: viewport-fit=cover, apple-touch-icon.png (180×180 PNG), manifest.webmanifest (name "Kira Kuih", display standalone, background/theme #F3E5C2).
  - Removed two unused template icon files (favicon.svg, icons.svg) from public/.
- Phase 3 (ORDERING) complete:
  - New screen src/screens/Ordering.tsx (the Coming soon page is gone).
  - Ah Ma item panel in the Selling style: + adds an item (Name, Selling price, Cost price), pencil edits; buttons show the COST price; only Ah Ma's items appear.
  - Items are shared with Selling (same storage); ordering never touches Selling's look.
  - Order list with -/+ and typed quantities, line cost, remove button, Clear button; inner box min 300px.
  - Order date shown as plain info text "Order date: <date>" — always the day the order is made (Malaysia time), not editable (changed from the original date field after feedback). The saved-orders title and "Spent on …" always follow today's date.
  - Sticky bottom summary bar: "Total: RM x" left, SAVE ORDER right (disabled when empty), "Saved" note, double-tap guard.
  - Clickable "Spent on <date> RM x" word (amount in maroon — money going out) opens that date's orders in a popup; VOID with confirmation; voided orders stay with a VOID tag and are excluded from totals.
  - "Orders on <date>" list: newest first, thin dividers, time + items + total; UNDO only on the newest order saved this session (restore or merge-with-confirmation), gone after reload or next save.
  - New storage: KuihOrder { id, timestamp, date, voided, lines (copies of itemId/itemName/qty/unitCost), totalCost }; saved in the same localStorage record with "orders" optional so old data still loads. Lines are copies, so editing a cost later never changes a saved order.
  - One small shared tweak in Selling: its save effect now re-reads the saved orders so saving from Selling cannot erase them (nothing visual changed).
  - Smoke-tested in the browser: add item, order for today and yesterday, undo, void, reload persistence, cost edit keeps old order totals, shared item visible in Selling.
- npm run build passes with no errors.
- Connected to GitHub: https://github.com/jesslyn77/kira-kuih.git (branch: main).

## LIVE ADDRESS
- https://jesslyn77.github.io/kira-kuih/ — live and working (verified on 2026-12-03).
- Deployment: automatic on every push to main, via GitHub Actions. Pages Source is set to "GitHub Actions" in the repository settings; the deployment run succeeded.

## Not done yet
- Phase 4: ACCOUNTS screen (currently shows "Coming soon").
- Phase 5: SETTINGS (export/import/CSV/sample data/delete all), sample data, polish.

## Next step
- Phase 4: ACCOUNTS.

## How to run
- In the project folder run: `npm run dev`
- Then open: http://localhost:5173

## Known problems
- None known. Data is only on this device (localStorage) — clearing the browser's website data erases records. Backups come in Phase 5.
