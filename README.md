# Kira Kuih

A simple web app that records every sale, every order and the money between two neighbouring market stalls — built for an elderly kuih seller.

## Who it is for

Kira Kuih is made for my grandma ("Ah Ma"), a kuih seller at a pasar (morning market). She is elderly and not technical, so every screen uses big buttons and very few steps. The second user is "Aunty", who runs the mee hun stall right beside hers. They share one iPad placed between the two stalls.

## The problem

Two neighbouring stalls often have customers who buy from both and pay one combined amount to whichever person is closer. Nothing recorded who sold what, who received which money, or what was ordered and spent — so at the end of the morning, nobody knew exactly who earned what.

## What it does

- **Selling** — a shared page split into Aunty's and Ah Ma's stalls. Each customer's basket is built with big item buttons, one tap saves a deal, and "Paid to" records who received the money. A **Cash check** shows, for the day, each person's earnings versus the cash they hold, with one plain sentence like "Aunty holds RM 3.00 of Ah Ma's earnings." A recent deal can be undone; older deals can be voided (they stay visible, marked VOID, and never count in totals).
- **Ordering** — Ah Ma records the kuih she orders from her supplier and what each order costs.
- **Accounts** — a month calendar of income and spending, a dashboard (profit, income, spending, customers, best seller, change vs last month), a read-only popup for any day, and an "All records" list with filters.
- **Settings** — download a backup file, restore from a backup (with a safety copy and one-step "Undo last restore"), export sales and orders as CSV spreadsheets, load/remove clearly marked sample data, and delete everything (protected by typing DELETE).

## Design choices

- **All money is whole sen.** RM 12.50 is stored as 1250. No floating-point maths touches money, so amounts can never drift by tiny rounding errors.
- **Past records never change.** Every deal and order saves a *copy* of the item names, prices and costs from that moment, so editing a price or deleting an item later can never rewrite history.
- **Simple big-button screens** for an elderly user: one type scale, one common page edge, at least 56px touch targets, light mode only, and friendly English/Malay text.
- **Data safety** through manual backups, a strict backup validator, a safety copy before every restore, and a protection banner when saved data cannot be read (the app refuses to save over data it could not read).

## Screenshots

Real screenshots from use at the pasar.

![Home](docs/screenshots/01-home.png)
_Home_

![Selling](docs/screenshots/02-selling.png)
_Selling: both stalls on one screen, with today's deals_

![Cash check](docs/screenshots/03-cash-check.png)
_Cash check: who received which money_

![Ordering](docs/screenshots/04-ordering.png)
_Ordering: recording kuih orders_

![Accounts](docs/screenshots/05-accounts.png)
_Accounts: calendar and monthly dashboard_

![One day in detail](docs/screenshots/06-day-details.png)
_One day in detail_

![All records with filters](docs/screenshots/07-all-records.png)
_All records with filters_

![Today's deals](docs/screenshots/08-todays-deals.png)
_Today's deals list on the Selling screen_

![Earned today popup](docs/screenshots/09-earned-today-popup.png)
_Today's deals for one person, with void_

![Orders on a date](docs/screenshots/10-ordering-orders-list.png)
_Ordering: the day's orders and what was spent_

![Orders popup](docs/screenshots/11-order-popup.png)
_The orders popup for one date, with void_

![Accounts dashboard](docs/screenshots/12-accounts-dashboard.png)
_Monthly dashboard: profit, income, spending, customers, best seller_

## Live link

https://jesslyn77.github.io/kira-kuih/

## Run locally

```bash
npm install    # once
npm run dev    # start the app at http://localhost:5173/kira-kuih/
npm test       # run the Vitest tests
npm run build  # build the production site into dist/
```

## Built with

React, Vite and TypeScript. Built during **ILMUcode: Jom Bina Hackathon, 1–8 Dec 2026**, using ILMUcode with ILMU GLM 5.3 and GLM 5.3 Flash.

## Real-world use

<!-- PLACEHOLDER: add a real photo of Ah Ma using the app at the pasar, or a short quote from her, after you have one. Do not write this section until then. -->

## Known limitations and next steps

- Data lives on one device (browser localStorage) — there is no cloud sync yet, and clearing the browser's website data erases records (backups protect against this).
- No offline mode: the app needs the page to be loaded at least once; an already-loaded Home Screen app works offline for a while but this is not guaranteed.
- Backups are manual — there is no automatic scheduled backup yet.

## Author

[Your name]
