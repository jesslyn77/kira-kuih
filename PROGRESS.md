# PROGRESS

## Done (Phase 1 complete)
- PROJECT_BRIEF.md, AGENTS.md, PROGRESS.md saved.
- Project set up: React + Vite + TypeScript, plain CSS, lucide-react icons.
- Design system: cream/brown/blue/maroon palette, Nunito font, light mode only, big touch targets (56px+).
- Money helpers: money stored as whole sen, shown as "RM 12.50"; Malaysia time (Asia/Kuala_Lumpur).
- Storage module (src/storage.ts): one safe place for all saved data; handles empty/corrupted data.
- HOME screen: SELLING / ORDERING / ACCOUNTS big buttons + gear icon.
- SELLING screen complete: Aunty (left) and Ah Ma (right) item grids, add/edit/delete item, current order with +/-/typed quantity, subtotals and grand total, "Paid to" switch, DEAL button with 8-second UNDO, Clear with confirmation, earned-today chips opening today's deals list, VOID with confirmation, and Cash check with one neutral sentence.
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
