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
- Hardening pass (money, dates, storage) complete:
  - Dates: device local time everywhere; the pinned Asia/Kuala_Lumpur time zone was removed from formatDate/formatTime. One helper (src/logic/dates.ts) builds every date key, so a 6 AM sale counts on the day the iPad shows. (Reason for the change: the brief section 3 used to ask for Asia/Kuala_Lumpur; the iPad is set to Malaysian time anyway, and following the device is safer.)
  - Money and selling calculations moved to pure functions in src/logic/ (money.ts, dates.ts, selling.ts, id.ts); src/helpers.ts just re-exports them, so no screen changed.
  - Automated tests with Vitest added (`npm test`, 19 tests): sen parsing ("0.80", "1.5", "12", " 3.00 ", "RM 12.50", rejects "1,50"/"abc"), date keys from local dates (06:00, 23:59, 00:00 cases), the Aunty-paid mixed deal (Ah Ma earned 300 / Aunty earned 600 / Aunty holds 300), voided deals excluded, price edits do not change old deals, spentOn with voided orders.
  - Storage: keys now start with "kirakuih:" (kirakuih:data-v1 + kirakuih:version, currently 1, with loadVersion/migration ready). Old data under "kira-kuih-data-v1" is migrated automatically on first load (old key kept as backup). Corrupted data starts empty but the app REFUSES to save over it. A storage-full save failure shows a red banner.
  - UNDO in Selling and Ordering: double-tap guard added; the merge case no longer mutates React state objects. Restore still uses the saved line copies (chosen behaviour: if the item was edited/deleted since, the undone lines come back with their original names and prices).
  - No changes to how any screen looks or behaves, apart from the new error banner that only appears when saving fails.
- Phase 4 (ACCOUNTS) complete:
  - New screen src/screens/Accounts.tsx (the "Coming soon" page for Accounts is gone) plus src/screens/AllRecords.tsx for the full list.
  - Month calendar: current month by default, left/right arrows, "Today" word, Sunday-first weeks with short names, "Amounts in RM" note. Day boxes (cream fill, 1px brown border at 35% opacity, radius 12px, min 84px, fully tappable) show income "+62.20" in brown bold and spending "-30" in maroon at --fs-small, sen only when not zero; Today's box is #BBCDDF with a 2px brown border. No horizontal scrolling at 1180/820px; phone layout shrinks the boxes and hides the "Today" word.
  - Tapping a day opens a READ-ONLY popup: date title ("Fri, 4 Dec 2026"), Income / Spending / Profit-or-Loss lines, a Sales list (deals with Ah Ma items, newest first, thin dividers, Ah Ma items + amount + "(Paid to: ...)") and an Orders list (time + items + total). Voided rows show VOID + a line through and are excluded from the three lines. Voiding itself stays in Selling and Ordering.
  - Dashboard for the shown month: 2-column light cards — Profit/Loss (maroon for a loss), Income, Spending, Customers (non-voided deals with Ah Ma items), Best seller (highest Ah Ma quantity this month or "-"), Change vs last month (% with one decimal when last month's profit was positive; RM difference otherwise; "No data for <month>" when last month is empty; never divides by zero).
  - "All records" screen from the top-right button: Back arrow to Accounts, filters (From/To dates, All/Sales/Orders toggles, item-name search, All/Ah Ma/Aunty paid-to) that apply instantly, a "Clear filters" word, an Income/Spending/Profit totals bar (voided excluded), records newest first 50 at a time with "Show more", and the empty state "No records match these filters."
  - With no records at all: calendar still shows, dashboard zeros, message "No records yet. Your sales and orders will appear here." under the calendar.
  - All maths in new pure functions in src/logic/accounts.ts with 29 new Vitest tests (48 total): known month, voided deal, Aunty-only deal, empty month, loss month, change rules, filters. Records are counted by their own stored date field, never a recomputed timestamp.
  - Small addition: formatDayTitle in src/logic/dates.ts for the popup titles.
  - Smoke-tested in the browser at 1180px, 820px and 400px: the worked example (+62.20 / -30 on the day box, month Profit RM 32.20), voiding the deal (income drops to 0, Loss -RM 30.00), an Aunty-only deal never appearing anywhere, month navigation, filters and the empty state.
- Accounts polish (2026-12-04, Accounts screen only) complete:
  - Dashboard cards: ALL SIX (Profit or Loss, Income, Spending, Customers, Best seller, Change vs last month) now share exactly one style — same padding (12px 16px), same min-height (104px), label at --fs-small top-left, value at --fs-key bold directly under it, so labels and values line up across each row. The Profit/Loss card's bigger number and extra padding are gone; only the colour differs (Profit/Income brown #462E24, Loss/Spending maroon #490B0C, others #1D120E).
  - "Amounts in RM" removed from above the calendar. New footnote under the calendar grid, above the dashboard: "*All amounts are in Malaysian Ringgit (RM)." at --fs-small, normal text colour, not bold, not clickable.
  - Month/year pickers: the month and year in the calendar header are two separate clickable words (same Josefin Sans size/colour, no boxes) with a small chevron-down icon each and a 48px tap area. The month panel lists the 12 months as a 3x4 grid of buttons (48px+, --fs-body, viewed month filled brown with cream text). The year panel has a numeric text field (max 4 digits, pre-filled and selected) with a check button (Enter also works; only 2000–2100 accepted, otherwise the message "Enter a year from 2000 to 2100." shows inside the panel) plus a scrollable list from 10 years before to 5 years after the current year, viewed year highlighted and scrolled into view. Panels: #FFF9EC fill, 2px solid #462E24 border, 16px radius, soft shadow, z-index above the calendar, capped to the viewport width for phones; only one open at a time; close on choose, outside tap or Escape; aria-haspopup/aria-expanded/aria-label included. Choosing a month or year only changes the displayed month — it never touches saved data. The arrows and the "Today" word are unchanged.
  - No calculation, no other screen, and no saved data was touched.
- Phase 5 (SETTINGS, data safety, sample data, README) complete:
  - New screen src/screens/Settings.tsx (the "Coming soon" page is gone). Home has a gear icon button top-right (56px, aria-label "Settings").
  - Sections: Backup (Download backup / Last backup line / Restore from backup), Spreadsheet export (sales + orders CSV), Sample data (Load / Remove + "Sample records: N"), Use on iPad (3 numbered steps + one sentence), a divider, Delete all data (popup with a Download backup button and a text field where DELETE must be typed exactly — Delete stays disabled until it matches; after deleting the app is empty and returns Home), About (name + version 1.0.0).
  - ONE file-saving helper (src/files.ts) for backup, CSV and unreadable-data copy: prefers navigator.share with files (navigator.canShare checked first) so the iPad can "Save to Files"; falls back to a normal download link; returns failed so the screen can show a message.
  - Backup: kira-kuih-backup-YYYY-MM-DD.json (local date), shape { app: "kira-kuih", backupVersion: 1, exportedAt, dataVersion, data }. Restore: strict validation (app name, versions, item/deal/order shapes, whole-sen money, YYYY-MM-DD dates, qty 1-999) — invalid or newer-version files change NOTHING; valid files show the summary sentence and a Cancel/Replace confirmation; the current data is kept in "kirakuih:safety-copy" first; "Undo last restore" shows in Settings while a safety copy exists. Older versions go through the existing migration.
  - CSV: UTF-8 with BOM, escaped values, dot decimals, 2-decimal money; kira-kuih-sales-YYYY-MM-DD.csv (one row per deal line: date, time, deal_id, paid_to, owner, item, qty, unit_price_rm, line_total_rm, status, sample) and kira-kuih-orders-YYYY-MM-DD.csv (date, time, order_id, item, qty, unit_cost_rm, line_total_rm, status, sample).
  - Sample data (src/logic/sampleData.ts, fixed seed = identical every run): 9 items (5 Ah Ma kuih: ang ku kuih, curry puff, kuih talam, kuih lapis, onde-onde; 4 Aunty: mee hun, add prawns, add veg, add egg), 14 days ending today (12-20 deals/day between 06:30 and 10:30 via even slots, Sundays skipped but never today, orders on every other selling day), 2 voided deals, 1 voided order, month profit positive with one small-loss day, several deals today. Every sample record has isSample: true and a "sample-" id; loading never touches real records (confirmation first when real data exists); removing deletes only isSample things.
  - SAMPLE tag (#A4BCD4 fill, dark text, same shape as VOID) on sample deals/orders in Selling's Today's deals + earned-today popup, Accounts day popup and All records.
  - Home: "Sample data is on. Remove sample data" when sample records exist; "New here? Load sample data" when the app has nothing at all (both --fs-small plain text).
  - Unreadable data: a banner on EVERY screen (fill #FFF9EC, 2px solid #490B0C, maroon text) with "Download unreadable data" (raw saved text via the file helper) and "Start fresh" (tap-again confirmation; copies raw text to "kirakuih:corrupted-copy", clears the data and saving resumes). The storage-full banner uses the same style (data-banner CSS).
  - Storage additions: isSample flags on Item/Deal/KuihOrder, "kirakuih:safety-copy", "kirakuih:corrupted-copy", "kirakuih:last-backup", startFresh(), deleteEverything() (also clears the pre-hardening "kira-kuih-data-v1" key, otherwise delete-all was undone by the old-key migration), currentDataVersion(), APP_VERSION.
  - README.md written for hackathon judges (with placeholders for screenshots, real-world use and author); docs/screenshots/ created.
  - 32 new Vitest tests (80 total): sample determinism/flagging/removal, backup round-trip + validator rejections, CSV BOM/escaping/rows, storage safety (corrupted data, start fresh, safety copy, delete-everything).
  - Smoke-tested in the browser: Settings sections render, sample load/remove from Settings and Home, Selling earned amounts + SAMPLE tags, Accounts day popup + SAMPLE tags, month Profit RM 331.90 with Today +147.60/-31.50, delete-all flow, empty-state "New here?" line.
- Home picture logo + app icons (2026-12-04) complete:
  - Home brand row: "Kira" + ang ku kuih picture + "Kuih" on one line and one baseline (h1 with aria-label; decorative img alt=""). The old SVG logo (KuihLogo component) and public/kuih.svg are removed; the name is never shown twice.
  - Picture prepared by scripts/prepare_logo.py (one-off; Pillow + numpy, NOT an app dependency): background (border-median off-white) made transparent, kuih/leaf/outlines kept fully opaque, pale shadow pixels recoloured #462E24 with alpha from darkness (max ~55%), object mask dilated 2px + feathered 1.5px, cropped to content + whole shadow with 4% padding, longest side 900px, quantized → src/assets/ang-ku-kuih-logo.png (69 KB). Verified numerically (corners alpha 0, centre opaque, no opaque near-white pixels within 3px of the edge) and visually on cream (#F3E5C2) and dark composites (design/check-on-*.png). Original kept untouched in design/original/ and NOT bundled.
  - --fs-brand: clamp(40px, min(calc((100vw - 48px) / 8), 15vh), 132px) replaces the old 44px --fs-app-name (3x on big screens; the row always stays on one line). Measured in the browser: 123px at 1180 wide (15vh cap on 820-high landscape), 96.5px at 820, 42.75px at 390; zero sideways overflow at all three; on iPad landscape the three mode buttons and the settings gear stay on screen without scrolling.
  - App icons remade from the same picture (cream square, kuih ~70% width, ~55% for maskable): apple-touch-icon.png 180, icon-192.png, icon-512.png, icon-512-maskable.png, favicon.png 48. index.html + manifest.webmanifest now use relative icon paths so everything works under the GitHub Pages /kira-kuih/ sub-path.
  - No other screen, no calculation and no saved data were touched. npm test passes (80 tests); npm run build passes.
- Home brand row redesign (2026-12-05) complete:
  - The Home words "Kira" and "Kuih" now use the Google font "Bagel Fat One" (chunky rounded lettering, style-matched to the user's poster) through ONE new variable --font-brand; weight 400, font-synthesis none, colour #462E24. Loaded with <link> + preconnect in index.html. All other titles still use Josefin Sans.
  - The words are vertically centred on the kuih picture (middle of the "K" capitals level with the middle of the picture box, checked with a temporary guide-line screenshot; optical lift translateY(-0.067em) because Bagel Fat One draws caps low).
  - --fs-brand now: clamp(36px, min(calc((100vw - 48px) / 7.2), 18vh, calc((100vh - 244px) / 2.88)), 180px). The height term is new so the whole Home stack fits without scrolling even on 722x504. Measured font sizes: 147.6px at 1180x820, 107.2px at 820x1180, 90.3px at 722x504, 47.5px at 390x844; zero sideways overflow at all four (Home container has overflow-x: clip).
  - A decorative inline-SVG magnifying glass sits over the kuih: lens exactly centred on the picture (diameter ~1.25x picture width), brown rim with thin cream inner rim, blue-tinted glass, cream shine, brown handle with maroon grip and cream highlight, soft CSS drop-shadow. Hidden from screen readers and never tappable.
  - The handle is much SHORTER than the original spec coordinates (ends at svg (101.4,109.6) instead of (144,160)) and the title row is nudged 0.11em left: pixel checks showed the original length crossing the gap between the ORDERING and ACCOUNTS buttons. The lens tucks ~0.2em behind the button tops. Layering: picture z0, magnifier z1, words z2, buttons + gear z3.
  - Verified by pixel measurement at all four sizes: 0 handle pixels visible in the button gaps, words level with the kuih middle within ~2px, buttons + gear + sample-data line all on screen.
  - Only Home.tsx, index.css, index.html, PROJECT_BRIEF.md and PROGRESS.md changed. No other screen, no app icons, no kuih picture file, no calculation.
- npm test passes (80 tests); npm run build passes with no errors.
- "Kuih" h clipping fix (2026-12-05):
  - On windows wider than 1180px the final "h" of "Kuih" was sliced at the right edge. Cause: --fs-brand's width term used raw 100vw, so past the page container's 1180px cap the font kept growing to its 180px max and the title row became wider than the page; the Home container's overflow-x: clip then cut it at the page edge.
  - Fix: the width term now uses the capped page width — min(100vw, 1180px) — so the font stops growing where the page stops. Verified in the browser at 1800px (full "Kuih" visible), 1180x820, 820x1180 and 390x844 (all unchanged); npm test (80) and npm run build still pass. Only index.css and the two docs changed.
- Simulated demo day backup (2026-12-05) complete:
  - `npm run demo:data` runs scripts/generate-demo-day.ts, which writes demo-data/kira-kuih-demo-2026-12-06-backup.json — a SIMULATED pasar day (Sunday 6 December 2026, history starts 5 December) in exactly the app's backup format.
  - The data is SIMULATED: on the iPad it is loaded via Settings > Restore from backup and the records look like normal records (no isSample flag, ids start "demo-"), so the SAMPLE feature is untouched. The repo documents this honestly in demo-data/PRICES.md (price sources + estimates), demo-data/DEMO-SUMMARY.md (every number) and README "Demo data (simulated)".
  - Content: 21 items, 110 deals (108 valid + 2 voided), 2 orders; exact sold totals (Ah Ma 363 pieces / RM 422.30, Aunty RM 516.00); deal mix 50/18/40 with fixed paid-to counts; Malaysia-time deal bands 5:08-11:08 AM with >= 20 s gaps; fixed seed so the file is identical every run; not in public/, never bundled.
  - Verified by 13 new Vitest tests (93 total): real validator, storage round-trip, counts, sold totals, deal totals, dates, Malaysia-time windows, sold <= ordered, app calculations (profit RM 212.30, 90 customers, best seller Ang Koo Kuih), cash diff RM 133.80 (within RM 40-150).
  - No change to any screen, calculation or storage; npm test and npm run build pass.
- Connected to GitHub: https://github.com/jesslyn77/kira-kuih.git (branch: main).

## LIVE ADDRESS
- https://jesslyn77.github.io/kira-kuih/ — live and working (verified on 2026-12-03).
- Deployment: automatic on every push to main, via GitHub Actions. Pages Source is set to "GitHub Actions" in the repository settings; the deployment run succeeded.

## Not done yet
- Nothing from the phase list. Possible future work: cloud sync, automatic backups, offline mode.

## Next step
- Test Phase 5 on the real iPad (Home Screen mode), add screenshots to docs/screenshots/ and fill the README placeholders.

## How to run
- In the project folder run: `npm run dev`
- Then open: http://localhost:5173/kira-kuih/

## Known problems
- Data is only on this device (localStorage) — clearing the browser's website data erases records. Use Settings > Download backup regularly.
- Downloads behave differently in iPad Home Screen mode (no visible download bar): the app uses the share sheet ("Save to Files") when available, which is the reliable path there.
