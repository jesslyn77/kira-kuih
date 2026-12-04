# PROJECT BRIEF — Kira Kuih

## 1. THE PRODUCT
I am building a web app called "Kira Kuih" for my grandma ("Ah Ma"). She sells kuih at a pasar (morning market). Her stall is right beside "Aunty", who sells mee hun. Many customers buy from both stalls and pay ONE combined amount to whichever person is closer. Right now nothing records what each customer bought from which stall, who received the money, or what Ah Ma orders and spends. The app must make every sale, every kuih order, and the accounts (income, spending, profit or loss) clear. Ah Ma is the main user and is elderly and not technical; Aunty is the second user. They share ONE iPad placed between the two stalls. The app must be extremely simple: big buttons, very few steps.

## 2. HOW WE WILL WORK (IMPORTANT)
- This brief describes the whole product, but build ONLY the phase named in section 8. After finishing, STOP and wait for me.
- FIRST, before any code: save this entire brief word for word as PROJECT_BRIEF.md in the project root. Also create AGENTS.md (3-5 lines: "Read PROJECT_BRIEF.md and PROGRESS.md before doing anything. Follow them. Build one phase at a time. All UI text in English or Malay.") and PROGRESS.md (done / not done / next step / how to run / known problems). Update PROGRESS.md at the end of every phase.
- Use git: run git init and commit after each meaningful step with clear messages. When I give you my GitHub repository link, connect it and push. This is the repo link: https://github.com/jesslyn77/kira-kuih.git
- Check that Node.js is installed. If not, tell me exactly how to install it and wait.
- Ask me before installing anything unusual or running any command that deletes files. Never ask for or store passwords or API keys.
- Keep dependencies minimal. Keep the code simple, readable and commented in plain English.

## 3. TECH (do not change)
- React + Vite + TypeScript. Plain CSS with CSS variables (no Tailwind, no UI kits). Icons: lucide-react or inline SVG.
- No backend and no login. Save data in the browser's localStorage through ONE module (src/storage.ts) so it can be swapped for a cloud database later. Wrap reads and writes in try/catch and handle empty or corrupted data.
- Must build to a static site that can be hosted on Vercel or Netlify (npm run build must pass with no errors).
- Store money as whole sen (RM 12.50 = 1250), display as "RM 12.50". Never use floating-point maths for money.
- Dates follow the DEVICE's local time (see "Rules for data and dates" below). Save each record's local date (YYYY-MM-DD) and timestamp. "Today" means the local date.

## 4. DESIGN RULES
- LIGHT MODE ONLY. Set color-scheme: light. It must never turn dark, even if the iPad is in dark mode.
- Palette (use only these plus lighter/darker tints for cards, shadows and borders), used consistently:
  - #F3E5C2 (cream) = page background on EVERY page
  - #1D120E = main text
  - #462E24 = main buttons, headings, borders, selected tab (cream text on top)
  - #A4BCD4 = soft blue: Aunty's side, highlights, secondary buttons (dark text on top)
  - #490B0C = deep maroon: warnings, delete, void, and money going out (spending)
  - Never rely on colour alone: always show + and - signs.
- Cute style: rounded corners (16-24px), soft shadows, friendly rounded font (Nunito or Quicksand from Google Fonts, fallback ui-rounded, system-ui, sans-serif), a simple cute logo made with inline SVG, generous spacing. No copyrighted characters. Cute but always readable.
- iPad first: must work in landscape (about 1180x820) AND portrait (820x1180), and remain usable on a phone. Touch targets at least 56px high; item names at least 20px; totals at least 28px. Use touch-action: manipulation. No hover-only features. No accidental zoom or text selection when tapping fast.
- Language: ALL text in English (mostly) or simple Malay.
- Friendly empty states, simple error messages, and a confirmation before anything destructive.
- Input rules: item name required; prices in RM with up to 2 decimals, not negative; quantity a whole number from 1 to 999.

## 5. DATA (past records never change)
- Owner: "ahma" or "aunty".
- Item: id, owner, name, price (selling, sen), cost (cost price, sen), sortOrder. Cost is required for Ah Ma's items. Aunty's items have NO cost price field in the form and are always stored with cost 0.
- Deal (one customer sale): id, timestamp, date, paidTo ("ahma" or "aunty"), voided (true/false), lines. Each line is a COPY of itemId, itemName, owner, qty, unitPrice, unitCost taken at the moment Deal is pressed.
- KuihOrder: id, timestamp, date (default today, editable), voided, lines (copy of itemId, itemName, qty, unitCost at save time), totalCost. Because lines are copies, editing an item's cost later must NOT change a saved order.
- Because lines are copies, editing a price or deleting an item later must NOT change any past record. Deleting an item only removes its button.
- "Earned" by a person = sum of lines whose owner is that person, on non-voided deals. This is different from "cash received", which is the sum of whole-deal totals where paidTo is that person.

## 5a. RULES FOR DATA AND DATES (added 2026-12-03, hardening pass)

- Money is ALWAYS whole sen (RM 12.50 = 1250). Parsing typed text into sen and displaying "RM x.xx" live in ONE place each: src/logic/money.ts (parseRmToSen, formatMoney). No screen does its own money maths in decimals.
- A "day" is the normal calendar day, 00:00–23:59, on the DEVICE's own clock (the iPad is in Malaysia). The date key (YYYY-MM-DD) is made by ONE helper: src/logic/dates.ts (formatDate / todayStr), using local date parts — never toISOString() or any UTC conversion, and never a pinned time zone like Asia/Kuala_Lumpur. Every screen, deal and order uses that one helper.
- Deals and orders stamp their date key with the device's local date at the moment they are saved.
- All calculations that other screens (Accounts) will reuse live in pure functions in src/logic/ (money.ts, dates.ts, selling.ts): earned, cash received, deal totals, Cash check sentence, spent on a date. They are covered by Vitest tests (npm test).
- Storage: every localStorage key starts with "kirakuih:". The main record is "kirakuih:data-v1" and the version number is "kirakuih:version" (currently 1; migrations happen in storage.ts when it rises). If saved data cannot be read (corrupted), the app starts empty but REFUSES to save over the broken record so it can be recovered. If saving fails (storage full), a red banner tells the user the record was not saved.
- Double-tap safety: DEAL, SAVE ORDER and UNDO each ignore a second tap while running (a guard flag), so no duplicates.
- UNDO always restores from the COPIES saved with the deal/order (name, price, cost), so an item edited or deleted since the deal was made never changes what is restored.

## 6. SCREENS
HOME: three big cute buttons: SELLING, ORDERING, ACCOUNTS. Every other screen has a Home button at top left (icon only, no visible word).

HOME BRAND ROW (2026-12-04, picture logo):
- The app name is one centred row: "Kira" + the ang ku kuih picture + "Kuih" on the SAME baseline (the bottom of the kuih's shadow rests on the text baseline). Structure: <h1 aria-label="Kira Kuih"> with <span>Kira</span>, a decorative <img alt=""> (imported from src/assets so Vite handles the base path) and <span>Kuih</span>, gap ~0.15em, image height ~1.6em.
- Size comes from ONE variable, --fs-brand (replaces the old 44px --fs-app-name): clamp(40px, min(calc((100vw - 48px) / 8), 15vh), 132px) — 132px (3x the old 44px) on big screens, shrinking only as needed so the row ALWAYS stays on one line; the 15vh cap keeps the three buttons and the settings gear visible on iPad landscape without scrolling. The Home app name is the ONLY allowed exception to "titles are not bigger than other text"; every other screen keeps its sizes.
- Picture preparation (one-off script scripts/prepare_logo.py; original kept untouched in design/original/, never bundled): background made transparent using the border-median colour; saturated/dark pixels (kuih, leaf, outlines) stay fully opaque; pale shadow pixels become #462E24 with alpha from their darkness (max ~55%); mask dilated ~2px and feathered ~1.5px; cropped to content + shadow with 4% padding; resized to 900px longest side; quantized PNG. Result: src/assets/ang-ku-kuih-logo.png (~69 KB, transparent, corners fully transparent, no white fringe).
- App icons (same picture, cream #F3E5C2 square, kuih ~70% width, ~55% for maskable): public/apple-touch-icon.png (180), public/icon-192.png, public/icon-512.png, public/icon-512-maskable.png, public/favicon.png (48). All referenced with RELATIVE paths (manifest + index.html) so they work under the /kira-kuih/ sub-path.

SELLING (Ah Ma and Aunty use it all morning):
- Page split in two: LEFT half = "Aunty", RIGHT half = "Ah Ma". Each half shows a grid of that owner's item buttons (name + price). Tapping a button adds 1 of that item to the current customer's order; a small badge on the button shows the quantity chosen.
- Item buttons take roughly the top 55% of the page so the order and DEAL stay visible without scrolling in iPad landscape. The bottom part is the current customer's order. The page may scroll down to show "Today's deals".
- Each panel has its own "+" button that adds an item for THAT owner (owner pre-selected in the dialog). A pencil icon at the top right corner of every item button = Edit item (name, selling price, cost price for Ah Ma, delete). The app starts empty with a plain "Tap + to add your first item" message (not a button).
- Current order: an inner box holding the order list (no outer box around the whole section). Items grouped under "Aunty" and "Ah Ma". Each line shows name, quantity with - and + buttons, a quantity that can also be typed directly, line price, and a remove button. Show a subtotal per owner and a grand total.
- "Paid to: Ah Ma" is plain text (not a button look) directly under the big DEAL button, centred, with an exchange icon beside the words. Tapping it switches between Ah Ma and Aunty. It resets to Ah Ma after every deal. The chosen value is saved on the deal.
- Big DEAL button (disabled when the order is empty). It ALWAYS says "DEAL" — it never turns into UNDO. One tap saves one customer's deal and clears the order, with a short "Saved" message. No extra confirmation step. Prevent double-saving from fast double taps. A small "Clear" button empties the current order.
- Below the order: plain clickable text "Aunty earned today RM x" (left) and "Ah Ma earned today RM x" (right) with the amount in bold. Tapping either opens today's list of deals for that person (time, that person's items, amount, paid to). A deal can be VOIDED there after a confirmation. Voided deals stay visible, marked VOID with a line through them, and are excluded from all totals.
- "Cash check" button sits directly under "Aunty earned today", styled like a form field (#FFF9EC fill, brown border), with a balance-scale icon. For today, show for each person Earned, Cash received and Difference, then ONE plain sentence such as "Aunty holds RM 3.00 of Ah Ma's earnings", "Ah Ma holds RM x of Aunty's earnings", or "Everything is even". Use neutral wording only. Never use blaming or emotional wording anywhere in the app.
- NEW "Today's deals" list at the bottom of the page: ALL of today's deals, newest first, under the title "Today's deals". Each row shows: time (HH:MM), Aunty items with quantities and her subtotal, Ah Ma items with quantities and her subtotal, the deal total, and "Paid to: Ah Ma" or "Paid to: Aunty". Rows are NOT clickable and have no heavy boxes: a simple list with thin dividers (brown at ~20% opacity). Voided deals stay in the list with a VOID tag and a line through them, excluded from all totals.
- UNDO behaviour: only the NEWEST deal saved in the current session has an UNDO button beside it (Undo2 icon + word UNDO). Clicking UNDO permanently removes that deal and puts its items back into the current order. If the current order is empty, restore directly including the deal's original "Paid to". If the current order already has items, first ask "You are already adding a new order. Put the undone order back anyway? It will be added to the current order." with Cancel and Put back, then merge quantities and keep the current "Paid to". The UNDO button disappears when another deal is saved, after it is used, or when the page reloads. Older deals can only be voided through the "earned today" lists.

COLOUR SYSTEM (whole app):
- Page background (every page): #F3E5C2. Text: #1D120E. Brown accent (borders, icons, clickable words): #462E24.
- Aunty's panel fill: #BBCDDF. Ah Ma's panel fill: #FAF2DC. BOTH panels use exactly the same border (2px solid #462E24), corner radius, shadow and padding — only the fill differs.
- Item buttons in BOTH panels: same style — fill #FFF9EC, border 2px solid #462E24, text #1D120E, price in #462E24. Quantity badge: #462E24 circle with cream text. The badge sits INSIDE the button's top-left corner and the pencil edit button INSIDE the top-right corner (nothing sticks out); at least 12px gap between item buttons.
- Text inputs in every dialog: fill #FFF9EC, border 2px solid #462E24.
- Every dialog button (Delete, Cancel, Save) looks like a form field: fill #FFF9EC, border 2px solid #462E24, text #1D120E, icon #462E24, height at least 56px. Buttons sit in a flex row with at least 12px gap between ALL buttons (wrapping to a second row on narrow screens). Icons: Delete = Trash2, Cancel = X, Save = Check. Edit item: Delete far left, Cancel and Save grouped on the right. Add item: Cancel and Save on the right. Deleting always asks for confirmation first.
- #490B0C (maroon) is ONLY for money going out and VOID labels, never for ordinary buttons.
- Titles and headings use Josefin Sans (Google Fonts, weights 600 and 700; fallback ui-rounded, system-ui, sans-serif). Body text keeps Nunito.

TYPE SCALE (the ONLY font sizes allowed — defined once as CSS variables):
- --fs-brand: clamp(40px, min(calc((100vw - 48px) / 8), 15vh), 132px), Josefin Sans 700 — Home screen brand row "Kira [kuih] Kuih" (largest text in the app; the ONE allowed exception to the size rule below, added 2026-12-04; replaces --fs-app-name 44px).
- --fs-page-title: 36px, Josefin Sans 700 — page titles ("Selling", later "Ordering", "Accounts").
- --fs-section-title: 28px, Josefin Sans 700 — the "Aunty"/"Ah Ma" panel titles, "Order", "Today's deals", dialog titles, Home mode names.
- --fs-key: 22px bold — item names on item buttons, the order Total, the amounts in "Aunty/Ah Ma earned today", deal totals in Today's deals rows.
- --fs-body: 20px — order rows, subtotal lines, item prices, Today's deals text lines, earned-today labels, input text, dialog button labels.
- --fs-small: 16px — "Paid to" under DEAL, "(Paid to: …)" in deal rows, small owner labels in the order box, form field labels, VOID tags.
- Rule: a title is ALWAYS larger than the content under it; more important content is larger than less important content. The Home brand row is the single exception.

ALIGNMENT RULES:
- One common left edge and one common right edge for the whole page. Left-side content (Order title, subtotals, Total, "Aunty earned today", "Today's deals" rows) starts at exactly the same left edge; right-side content (Clear, DEAL, "Paid to", "Ah Ma earned today", Cash check, panels' "+" buttons) ends at exactly the same right edge.
- Plain clickable words get no tap area from horizontal padding; their 48px tap area comes from vertical padding/min-height plus an invisible extended hit area (::after), so the visible text sits exactly on the edge.

ORDER / SUMMARY (Selling):
- The inner order box is at least 300px tall, grows with content, and scrolls inside itself only after about 60% of the screen height, so 2–3 items per owner are visible without scrolling.
- Subtotals are two separate lines at --fs-body ("Aunty: RM x" then "Ah Ma: RM x"), with "Total: RM x" under them at --fs-key bold.
- The summary bar (subtotal lines + Total on the left; DEAL with the small "Paid to" note on the right) is sticky at the bottom of the screen (page background #F3E5C2, thin 1px top border in brown at ~20% opacity) while the Order section is on screen; it scrolls away normally when the user scrolls to the earned-today row and Today's deals.
- "Paid to: Ah Ma" sits under DEAL at --fs-small like a small note, with the exchange icon; tapping switches Ah Ma/Aunty; resets to Ah Ma after every deal.

EARNED-TODAY ROW (Selling):
- Two columns. LEFT: "Aunty earned today RM x". RIGHT (right-aligned): "Ah Ma earned today RM x" with the "Cash check" button directly UNDER it, also right-aligned. Both earned lines sit on the same baseline. On narrow screens they stack in the same order.
- Earned labels are at --fs-body and the amounts at --fs-key bold. Tapping an earned line opens that person's today list (with VOID, unchanged).

TODAY'S DEALS ROWS (Selling):
- Title at --fs-section-title, clearly bigger than the rows. Rows: newest first, thin dividers, no boxes, not clickable, ~14px spacing between deals. All left-aligned, exactly:
  - Line 1: time (HH:MM) at --fs-body semi-bold; UNDO button (newest session deal only) at the far right of this line.
  - Owner lines at --fs-body: "Aunty: 3× prawn RM 2.40" / "Ah Ma: 1× kuih 5, 1× kuih 3 RM 7.90" — owner name semi-bold, items regular, amount bold at the end. An owner with no items in the deal gets NO line at all.
  - Last line: "Total: RM 10.30" at --fs-key bold followed on the same line by "(Paid to: Ah Ma)" at --fs-small regular.
  - Voided deals keep a VOID tag next to the time, a line through their text, and are excluded from totals.
- UNDO behaviour: only the NEWEST deal saved in the current session has an UNDO button. Clicking UNDO permanently removes that deal and puts its items back into the current order. If the current order is empty, restore directly including the deal's original "Paid to". If the current order already has items, first ask "You are already adding a new order. Put the undone order back anyway? It will be added to the current order." with Cancel and Put back, then merge quantities and keep the current "Paid to". The UNDO button disappears when another deal is saved, after it is used, or when the page reloads. Older deals can only be voided through the "earned today" lists.

ORDERING (Ah Ma only): same style as Selling but only Ah Ma's items; buttons show the COST price. Tap or type quantities; show each line (qty x cost) and the total cost; an order date (default today); a "Save order" button; the list of saved orders for that date. Same "+" and pencil for adding and editing items.
ORDERING (Phase 3, as built):
- Home icon button + title "Ordering" at the top.
- One "Ah Ma" panel in the Selling style (fill #FAF2DC, same border/radius/shadow) with "+" (adds an Ah Ma item: Name, Selling price, Cost price) and a grid of item buttons showing name + COST price. Badge top-left, pencil top-right, 12px gaps, same Edit item dialog. Empty state: plain "No kuih yet. Tap + to add your first item."
- Current order box in the Selling inner-box style (min 300px): one line per item with name, -/+ and typed quantity, line cost, remove button; small "Clear" button.
- Order date shown as plain info text "Order date: <date>" (form-field label style, brown, bold); it is always the day the order is made (Malaysia time) and cannot be changed. The "Orders on <date>" title and "Spent on <date>" follow it.
- Sticky bottom summary bar: "Total: RM x" left (--fs-key); SAVE ORDER right, styled like DEAL, disabled when empty; "Saved" note; double-tap guard.
- Clickable word "Spent on <date> RM x" (plain brown text, amount bold in maroon #490B0C — money going out) opens that date's orders in a popup; VOID after confirmation; voided orders stay with a VOID tag and are excluded from totals.
- "Orders on <date>" list (--fs-section-title), newest first, thin dividers, not clickable: time (--fs-body semi-bold), items on one line ("2× kuih 5, 1× kuih 3"), "Total: RM 10.30" (--fs-key bold). UNDO only on the newest order saved this session, same rules as Selling's UNDO (restore directly when the order box is empty; ask and merge when it is not); it disappears after the next save or a reload.

ACCOUNTS (Phase 4, as built; small fixes + month/year pickers 2026-12-04):
- Home's ACCOUNTS button opens the screen (the "Coming soon" page is gone). Top bar: icon-only Home button, "Accounts" title, and an "All records" button (list icon + words) at the far right, styled like the Cash check button.
- Month calendar: header with the month and year as TWO separate clickable words (same Josefin Sans look, no boxes; each with a small ChevronDown icon and a 48px tap area), left/right arrow buttons (56px), a "Today" clickable word; opens on the current month. Week starts on Sunday with short names (Sun–Sat). Under the calendar grid, above the dashboard, a footnote: "*All amounts are in Malaysian Ringgit (RM)." at --fs-small, normal colour, not bold (the old "Amounts in RM" note above the calendar is gone).
- Month/year dropdown panels: tapping the month word opens a panel under it with the 12 months as 3x4 buttons (48px+, --fs-body; viewed month filled #462E24 with cream text). Tapping the year word opens a panel with a numeric year field (max 4 digits, pre-filled and selected) + a Check button (Enter also submits; only 2000–2100 accepted, otherwise "Enter a year from 2000 to 2100." stays inside the panel), and a scrollable year list from 10 years before the current year to 5 after it, viewed year highlighted and scrolled into view. Panels: fill #FFF9EC, 2px solid #462E24 border, radius 16px, soft shadow, above the calendar content (z-index), max-width so they fit a phone; only one open at a time; close on choose, outside tap or Escape; proper aria-haspopup/aria-expanded/aria-label. Choosing a month or year ONLY changes which month is displayed — it never changes saved data.
- Day boxes: fill #FFF9EC, 1px brown border at 35% opacity, radius 12px, at least 84px high, fully tappable; income "+62.20" (sen shown only when not zero) in brown bold and spending "-30" in maroon at --fs-small under the day number. Today's box: fill #BBCDDF with a 2px solid brown border. No horizontal scrolling at 1180px or 820px; usable on a phone (boxes shrink, "Today" word hidden there).
- Tapping a day opens a READ-ONLY popup: the date as title (e.g. "Fri, 4 Dec 2026"), Income / Spending / Profit-or-Loss lines with RM amounts, then a Sales list (deals with Ah Ma items, newest first, thin dividers, time + Ah Ma items + Ah Ma amount + "(Paid to: ...)") and an Orders list (time + items + total). Voided rows keep a VOID tag and a line through them. Voiding itself stays in Selling and Ordering.
- Dashboard under the calendar (2-column light cards #FFF9EC, 2px brown border): ALL SIX cards (Profit or Loss, Income, Spending, Customers, Best seller, Change vs last month) share EXACTLY one style — same padding, same min-height, the label at --fs-small top-left and the value at --fs-key bold directly under it, lined up across each row. Colour only differs: Income and a Profit in brown #462E24, Spending and a Loss in maroon #490B0C, everything else #1D120E. Cards: Customers (non-voided deals with Ah Ma items), Best seller (highest Ah Ma quantity this month, or "-"), Change vs last month (% when last month's profit was positive, otherwise the RM difference; "No data for <month>" when last month is empty). Percentages rounded to one decimal; never divides by zero.
- "All records" screen (top-right button): icon-only Back arrow returns to Accounts. Filters in one block — From/To dates, Type (All/Sales/Orders toggles), Item name text search, Paid to (All/Ah Ma/Aunty) — plus a "Clear filters" word; filters apply instantly. Totals bar (Income/Spending/Profit or Loss, voided excluded) and the matching records newest first, 50 rows first with a "Show more" button. Empty state: "No records match these filters."
- With no records at all, the calendar still shows, the dashboard shows zeros, and a message appears under the calendar: "No records yet. Your sales and orders will appear here."
- All calculations live in pure functions in src/logic/accounts.ts (day/month income, spending, profit, customers, best seller, change vs last month, the records list and filters) covered by Vitest tests. Records are counted by their OWN stored date field, never a recomputed timestamp.

SETTINGS (Phase 5, as built):
- Home has a gear icon button at the top right (icon only, 56px, aria-label "Settings") that opens the screen. Top bar: icon-only Home button + title "Settings".
- Sections in this order, each with a --fs-section-title title and --fs-body content, buttons styled like the Cash check button (#FFF9EC fill, 2px solid #462E24 border, icon + label, at least 56px high), one common left/right edge, no heavy outer boxes:
  a. Backup: "Download backup" (JSON named kira-kuih-backup-YYYY-MM-DD.json, local date; shape { app: "kira-kuih", backupVersion, exportedAt, dataVersion, data }), a small "Last backup: <date and time>" / "Last backup: never" line (--fs-small), and "Restore from backup" (file picker, accept .json).
  b. Spreadsheet export: "Download sales (CSV)" and "Download orders (CSV)" — UTF-8 with BOM, escaped values, dot decimals, money with 2 decimals; one row per deal/order line with status OK/VOID and sample yes/no.
  c. Sample data: "Load sample data" and "Remove sample data" (disabled when none) with "Sample records: N".
  d. Use on iPad: three numbered steps (open in Safari, tap Share, Add to Home Screen) + the "always open the same way" sentence.
  e. Delete everything after a divider: "Delete all data" opens a popup with a "Download backup" button and a text field where DELETE must be typed exactly; the Delete button stays disabled until it matches; after deleting the app is empty and returns to Home.
  f. About: "Kira Kuih" and the version number.
- Saving files uses ONE helper (src/files.ts): on iPad it prefers the share sheet with the file attached (navigator.share + navigator.canShare) so "Save to Files" works; falls back to a normal download link; shows a message if both fail.
- Restore validates the file STRICTLY (app name, backup/data versions, shapes of items/deals/orders, whole-sen money, YYYY-MM-DD dates, quantities 1-999). Invalid or newer-version files change nothing and show a clear message. Valid files show "This backup has X items, Y deals and Z orders (saved on <date>)." and a confirmation ("Restoring replaces everything saved on this device." with Cancel/Replace). Before replacing, the current data is kept under "kirakuih:safety-copy" (one slot); a clickable "Undo last restore" shows in Settings while a safety copy exists. Older data versions go through the existing migration.
- Sample data: every sample item/deal/order has isSample: true and an id starting "sample-". Loading never changes or deletes real records (confirmation first when real data exists). Content: 5 Ah Ma kuih + 4 Aunty items, 14 days of history ending today (12-20 deals per day, 06:30-10:30, one day per week skipped, kuih orders on about half the days, 2 voided deals, 1 voided order, month profit positive, one small-loss day, several deals today). Fixed random seed so the result is identical every time. "Remove sample data" deletes only isSample things. A SAMPLE tag (#A4BCD4 fill, dark text, same shape as VOID) shows on sample deals/orders in Today's deals, Accounts popups and All records. Home shows "Sample data is on. Remove sample data" (or "New here? Load sample data" on an empty app) as small plain text.
- Unreadable data: a banner at the top of EVERY screen (fill #FFF9EC, 2px solid #490B0C, maroon text) says nothing is being saved and the old data is not erased, with "Download unreadable data" (raw text through the file helper) and "Start fresh" (confirmation; copies raw text to "kirakuih:corrupted-copy", clears data, saving resumes). The storage-full banner uses the same style.

## 6a. CHANGE LOG

### 2026-12-04 — Home picture logo + app icons
- New Home brand row: "Kira" + ang ku kuih picture + "Kuih" on one line, one baseline (replaces the small inline SVG logo and the plain 44px title; the old KuihLogo component and public/kuih.svg are gone).
- The picture: from the drawing Glossy_Ang_Ku_Kuih_on_Banana_Leaf.png (kept untouched in design/original/, not bundled). One-off script scripts/prepare_logo.py makes the background transparent while keeping the kuih, leaf and soft shadow (shadow recoloured brown #462E24, alpha up to ~55% from its darkness), dilates/feathers the object edge, crops with 4% padding, resizes to 900px and quantizes → src/assets/ang-ku-kuih-logo.png (~69 KB, transparent, no white fringe; verified numerically and on cream/dark composites in design/).
- Brand size now --fs-brand: clamp(40px, min(calc((100vw - 48px) / 8), 15vh), 132px) — 3x the old 44px on large screens, shrinking only as needed; measured 123px at 1180 (15vh cap), 96.5px at 820, 42.75px at 390; no sideways overflow anywhere; buttons + gear stay visible on iPad landscape.
- App icons rebuilt from the same picture on a cream #F3E5C2 square (apple-touch-icon 180, manifest 192/512/512-maskable, favicon 48); manifest and index.html now use RELATIVE icon paths (old /kira-kuih/ absolute paths replaced), still correct under the GitHub Pages sub-path.

### 2026-12-04 — Phase 5 (Settings, data safety, sample data, README)
- New SETTINGS screen (src/screens/Settings.tsx); Home gear at top right; the "Coming soon" page is removed.
- One file-saving helper (src/files.ts): share sheet with the file first (iPad "Save to Files"), download link fallback, clear message if both fail.
- Backup export/import with strict validation (src/logic/backup.ts), safety copy + "Undo last restore", last-backup line. CSV export with BOM and escaping (src/logic/csv.ts). Sample data generator with fixed seed (src/logic/sampleData.ts). Delete-all with typed DELETE confirmation. SAMPLE tags on sample records. Unreadable-data banner on every screen + matching storage-full banner style. README.md for judges written; docs/screenshots/ created.
- Storage additions: isSample flags, "kirakuih:safety-copy", "kirakuih:corrupted-copy", "kirakuih:last-backup", startFresh/deleteEverything, read-failed flag exposed. Delete-all also removes the pre-hardening "kira-kuih-data-v1" key so the app truly starts empty.
- Tests: 32 new Vitest tests (80 total).

### 2026-12-04 — Accounts polish (small fixes + month/year pickers)
- Dashboard: all six cards now share one exact style (same padding/min-height, label --fs-small top-left, value --fs-key bold under it). The Profit/Loss card no longer has a bigger number or different padding; only the colour differs (Profit/Income brown, Loss/Spending maroon, others normal text colour).
- "Amounts in RM" note removed from above the calendar; a plain footnote "*All amounts are in Malaysian Ringgit (RM)." (--fs-small, normal colour) now sits under the calendar grid, above the dashboard.
- Month and year in the calendar header became two separate clickable words with chevron icons, each opening a dropdown panel (months 3x4 grid; year panel with a typed-year field + check button and a scrollable 16-year list). Panels close on choose, outside tap or Escape, sit above the calendar content, and only ever change the displayed month — never any saved data.

### 2026-12-04 — Phase 4 (Accounts)
- New ACCOUNTS screen (src/screens/Accounts.tsx) and "All records" screen (src/screens/AllRecords.tsx); the Accounts "Coming soon" page is gone.
- Money maths in new pure functions in src/logic/accounts.ts with 29 Vitest tests (npm test, 48 total): day/month income (Ah Ma's lines on non-voided deals), spending (non-voided orders' totalCost), profit, customers, best seller, change vs last month (% only when last month's profit was positive), the all-records list and filters.
- Definitions kept: income = Ah Ma's lines only (Aunty's items never count, even when Aunty received the cash); spending = order totalCost; voided excluded everywhere but still visible with a VOID tag; every record is counted by its own stored date field.
- Day popup is read-only; voiding stays in Selling and Ordering.
- Small addition to src/logic/dates.ts: formatDayTitle ("Fri, 4 Dec 2026" popup titles).

### 2026-12-03 — Hardening pass (money, dates, storage)
- Dates now use the device's local clock, not a pinned Asia/Kuala_Lumpur time zone (a sale at 6 AM is counted on the day the iPad shows). No code uses toISOString() for dates.
- Money, date-key and selling calculations moved into pure functions in src/logic/ (money.ts, dates.ts, selling.ts), covered by Vitest tests (`npm test`).
- Storage keys renamed to the "kirakuih:" prefix; "kirakuih:version" added with a migration path. Old data ("kira-kuih-data-v1") is migrated automatically on first load and the old key is kept as a backup.
- Corrupted data no longer gets silently overwritten by the next save; a storage-full failure now shows a red banner instead of a silent console log.
- UNDO in Selling and Ordering now ignores double taps and merges without mutating React state.
- No visual or behaviour changes on any screen (only the new error banner, which appears only when saving fails).

### 2026-12-03 — Phase 3 (Ordering)
- New Ordering screen (src/screens/Ordering.tsx); the "Coming soon" page for it removed.
- Ah Ma's item panel shows COST prices and reuses the Selling panel/item-button/dialog styles; items are shared with Selling through the same storage.
- Order box with -/+/typed quantities, line costs, remove, Clear; order date shown as plain info (always today, not editable).
- Sticky summary bar with "Total" and SAVE ORDER (double-tap guarded, "Saved" note).
- "Spent on <date> RM x" clickable word (maroon amount) opening that date's orders with VOID; "Orders on <date>" list, newest first, with session-only UNDO.
- Storage: KuihOrder with copied lines and totalCost; "orders" is optional in the saved record so old data still loads.
- Small shared tweak: Selling's save effect keeps the saved orders (no visual change to Selling).

### 2026-12-01 — Phase 2 (deployment)
- Live address: https://jesslyn77.github.io/kira-kuih/
- GitHub Pages via GitHub Actions (.github/workflows/deploy.yml): installs, builds and publishes on every push to main.
- Vite `base` set to /kira-kuih/; app uses in-app navigation only, so refreshing never 404s.
- iPad home-screen support added: apple-touch-icon.png (180×180 PNG, cream background with the kuih logo), manifest.webmanifest (name "Kira Kuih", display standalone, background and theme colour #F3E5C2), viewport-fit=cover, apple-mobile-web-app-capable, status bar and title tags.

### 2026-12-01 — Phase 1.1 (design and behaviour refinement of Selling)
- Colour system unified: new panel fills (#BBCDDF Aunty, #FAF2DC Ah Ma), identical panel borders, identical item buttons in both panels (#FFF9EC fill, brown border), inputs and dialog buttons styled like form fields; maroon only for money-out and VOID.
- Home screen: removed tagline and button description lines; icon + title only.
- Titles use Josefin Sans; body keeps Nunito.
- Home button: icon only (no visible word), aria-label kept, 56x56 tap area.
- Selling: removed the top "+ Add item" (each panel has its own "+"); plain empty-state text; order section has no outer box (inner box kept); removed the order hint text; "Paid to" is plain text under DEAL; "earned today" are plain clickable text; DEAL always stays DEAL.
- UNDO moved to the newest deal row in the "Today's deals" list with merge/restore rules; UNDO only exists for deals saved in the current session.
- New "Today's deals" list on the page (all of today, newest first, thin dividers, VOID tag + line-through).
- Cash check moved directly under "Aunty earned today", form-field styling, Scale icon.
- Item dialogs: uniform field-styled buttons with Trash2/X/Check icons; Delete far left on edit; Aunty's items have no Cost price field (stored cost 0).

### 2026-12-01 — Phase 1.2 (type scale, alignment and layout refinement)
- One type scale as CSS variables (--fs-app-name 44, --fs-page-title 36, --fs-section-title 28, --fs-key 22 bold, --fs-body 20, --fs-small 16); all other hard-coded font sizes removed so titles are always larger than their content.
- Selling: order box min 300px (scrolls inside itself after ~60vh); subtotals as two separate lines with Total below at key size; "Paid to" at small size under DEAL.
- Whole-page alignment: one common left/right edge; clickable words get their tap area from vertical padding + invisible ::after, not horizontal padding.
- Earned-today row is two columns: Aunty left; Ah Ma right-aligned with Cash check directly under it; both earned lines on the same baseline; stacks on narrow screens.
- Item buttons: quantity badge inside the top-LEFT corner, pencil inside the top-RIGHT corner, nothing sticking out; 12px gap between buttons.
- Sticky summary bar (page background, thin brown top border) keeps DEAL visible at the screen bottom while the Order section is on screen; scrolls away normally afterwards.
- Today's deals rows rebuilt: time + UNDO line, owner lines (skipped when empty), "Total: RM x (Paid to: …)" on one line; ~14px spacing; VOID tag next to the time.
- Dialog buttons: flex row, at least 12px gap between all buttons, Delete far left in Edit; labels at body size.

## 7. PHASES
- Phase 1: project setup, git, brief files, design system (colours, fonts, shared components), storage module, HOME (Ordering and Accounts show a "Coming soon" page), and the complete SELLING screen with add/edit/delete item, deals, undo, void, earned today, today's deals list and Cash check.
- Phase 2: deployment (I will guide you).
- Phase 3: ORDERING. Phase 4: ACCOUNTS. Phase 5: SETTINGS, sample data, polish.

## 8. DO THIS NOW
Build Phase 1 ONLY. When finished:
1. Run npm run build and fix any errors.
2. Update PROGRESS.md and commit.
3. Tell me in simple English: the exact command to start the app and the address to open; a numbered checklist of things I should test, including a worked example for Cash check; what is not built yet; and anything you decided on my behalf.
Then STOP and wait for me.
