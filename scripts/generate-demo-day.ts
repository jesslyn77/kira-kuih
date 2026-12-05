/*
  Demo day generator (one-off script, NOT part of the app or the website).

  Writes demo-data/kira-kuih-demo-2026-12-06-backup.json — a SIMULATED
  demo day (Sunday 6 December 2026 at the pasar) in EXACTLY the format of
  the app's own "Download backup" (Settings > Backup):
  { app, backupVersion, exportedAt, dataVersion, data }

  The file is meant to be loaded on the iPad through
  Settings > Restore from backup, for screenshots and the demo video.

  IMPORTANT (honesty): every record in the file is SIMULATED. Inside the
  app the records look like normal records (no isSample flag, ids do not
  start with "sample-") — the repository documents this clearly in
  demo-data/PRICES.md and README.md ("Demo data (simulated)").

  Run with:  npm run demo:data

  How it is built:
  - Uses the app's real TYPES (import type from src/storage.ts) and the
    real money formatter (src/logic/money.ts). The backup object shape is
    the same one src/logic/backup.ts builds; the real validator is tested
    against the generated file in src/logic/demoData.test.ts.
  - Every timestamp is Malaysia time (UTC+8, no daylight saving):
    epoch = Date.UTC(2026, 11, day, hour - 8, minute, second). Date keys
    ("2026-12-05" / "2026-12-06") are set explicitly, never derived from
    the machine's time zone.
  - A seeded random generator (mulberry32, fixed seed) makes the file
    IDENTICAL on every run.
  - Sold quantities are guaranteed exact: each item's target is split
    into small "chunks" (what one customer buys) and the chunks are
    placed into deals, so the totals add up to the targets by
    construction, not by luck.
*/

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { formatMoney } from "../src/logic/money.ts";
import type { AllData, Deal, DealLine, Item, KuihOrder, OrderLine, Owner } from "../storage";

/* ---------- Seeded random (mulberry32) — same seed = same file ---------- */

function makeRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = makeRandom(20261206);

function randInt(min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(list: T[]): T {
  return list[Math.floor(rand() * list.length)];
}

/* ---------- Items (names exactly as specified; prices/costs in sen) ---------- */

const AHMA_ITEMS: { name: string; price: number; cost: number }[] = [
  { name: "Kuih Talam", price: 120, cost: 70 },
  { name: "Ondeh Ondeh", price: 60, cost: 35 },
  { name: "Kuih Salat", price: 120, cost: 70 },
  { name: "Ang Koo Kuih", price: 180, cost: 110 },
  { name: "Pulut Inti", price: 100, cost: 55 },
  { name: "Kuih Bingka", price: 150, cost: 90 },
  { name: "Rempah Udang", price: 120, cost: 70 },
  { name: "Kuih Bahulu", price: 70, cost: 40 },
  { name: "Karipap", price: 100, cost: 60 },
  { name: "Huat Kuih", price: 120, cost: 70 },
  { name: "Kuih Bakul", price: 350, cost: 220 },
  { name: "Kuih Kapit", price: 50, cost: 30 },
  { name: "Kuih Bulan", price: 350, cost: 220 },
];

const AUNTY_ITEMS: { name: string; price: number }[] = [
  { name: "Mee hun", price: 500 },
  { name: "add prawn", price: 250 },
  { name: "add vege", price: 100 },
  { name: "add egg", price: 100 },
  { name: "add chicken", price: 200 },
  { name: "add fish ball", price: 150 },
  { name: "add fish cake", price: 150 },
  { name: "add sausage", price: 150 },
];

const items: Item[] = [];
AHMA_ITEMS.forEach((spec, index) => {
  items.push({
    id: `demo-item-ahma-${String(index + 1).padStart(2, "0")}`,
    owner: "ahma",
    name: spec.name,
    price: spec.price,
    cost: spec.cost,
    sortOrder: index + 1,
  });
});
AUNTY_ITEMS.forEach((spec, index) => {
  items.push({
    id: `demo-item-aunty-${String(index + 1).padStart(2, "0")}`,
    owner: "aunty",
    name: spec.name,
    price: spec.price,
    cost: 0, // Aunty's items are always stored with cost 0
    sortOrder: index + 1,
  });
});

const itemByName = new Map(items.map((item) => [item.name, item]));

/* ---------- Time helpers (Malaysia = UTC+8, no daylight saving) ---------- */

const DATA_VERSION = 1; // matches src/storage.ts
const BACKUP_VERSION = 1; // matches src/storage.ts BACKUP_VERSION
const YEAR = 2026;
const MONTH = 11; // December (0-based like Date)

/** Epoch ms for a Malaysia wall-clock time. */
function malaysiaEpoch(day: number, hour: number, minute: number, second: number): number {
  return Date.UTC(YEAR, MONTH, day, hour - 8, minute, second);
}

/* ---------- Orders (exact quantities and times given in the task) ---------- */

function makeOrder(
  id: string,
  day: number,
  hour: number,
  minute: number,
  second: number,
  dateKey: string,
  lines: { name: string; qty: number }[],
): KuihOrder {
  const orderLines: OrderLine[] = lines.map((line) => {
    const item = itemByName.get(line.name)!;
    return { itemId: item.id, itemName: item.name, qty: line.qty, unitCost: item.cost };
  });
  const totalCost = orderLines.reduce((sum, line) => sum + line.qty * line.unitCost, 0);
  return {
    id,
    timestamp: malaysiaEpoch(day, hour, minute, second),
    date: dateKey,
    voided: false,
    lines: orderLines,
    totalCost,
  };
}

const orders: KuihOrder[] = [
  // Order A: Saturday 5 December 2026, 17:40:12 Malaysia time.
  makeOrder("demo-order-001", 5, 17, 40, 12, "2026-12-05", [
    { name: "Ang Koo Kuih", qty: 60 },
    { name: "Kuih Bahulu", qty: 50 },
    { name: "Kuih Talam", qty: 60 },
    { name: "Karipap", qty: 60 },
  ]),
  // Order B: Sunday 6 December 2026, 04:35:40 Malaysia time.
  makeOrder("demo-order-002", 6, 4, 35, 40, "2026-12-06", [
    { name: "Ang Koo Kuih", qty: 20 },
    { name: "Kuih Bahulu", qty: 20 },
    { name: "Kuih Talam", qty: 10 },
    { name: "Karipap", qty: 15 },
  ]),
];

/* ---------- Exact sold targets across the 108 VALID deals ---------- */

const SOLD_TARGETS: Record<string, number> = {
  // Ah Ma's kuih (363 pieces, RM 422.30)
  "Kuih Talam": 52,
  "Ondeh Ondeh": 30,
  "Kuih Salat": 24,
  "Ang Koo Kuih": 62,
  "Pulut Inti": 22,
  "Kuih Bingka": 14,
  "Rempah Udang": 18,
  "Kuih Bahulu": 55,
  Karipap: 58,
  "Huat Kuih": 12,
  "Kuih Bakul": 4,
  "Kuih Kapit": 10,
  "Kuih Bulan": 2,
  // Aunty's side (RM 516.00)
  "Mee hun": 66,
  "add prawn": 22,
  "add vege": 30,
  "add egg": 26,
  "add chicken": 12,
  "add fish ball": 14,
  "add fish cake": 10,
  "add sausage": 10,
};

/* Popularity tiers: popular items land in many baskets, rare in few. */
const POPULAR = ["Ang Koo Kuih", "Karipap", "Kuih Bahulu", "Kuih Talam"];
const RARE = ["Kuih Bulan", "Kuih Bakul", "Kuih Kapit"];
const KUIH_NAMES = Object.keys(SOLD_TARGETS).filter((n) => itemByName.get(n)!.owner === "ahma");
const ADDON_NAMES = Object.keys(SOLD_TARGETS).filter((n) => n.startsWith("add "));

/* ---------- Deal skeletons: times and kinds ---------- */

/*
  108 valid deals: 50 kuih-only, 18 mee-hun-only, 40 both.
  Time bands (Malaysia time): 5:08-6:30 -> 14, 6:30-8:30 -> 58,
  8:30-10:00 -> 24, 10:00-11:08 -> 12. First deal >= 5:12,
  last <= 11:04, at least 20 seconds between deals.
*/
interface Skeleton {
  kind: "kuih" | "meehun" | "both";
  hour: number;
  minute: number;
  second: number;
}

const BANDS: { startMin: number; endMin: number; count: number }[] = [
  { startMin: 5 * 60 + 12, endMin: 6 * 60 + 30, count: 14 },
  { startMin: 6 * 60 + 30, endMin: 8 * 60 + 30, count: 58 },
  { startMin: 8 * 60 + 30, endMin: 10 * 60, count: 24 },
  { startMin: 10 * 60, endMin: 11 * 60 + 4, count: 12 },
];

const skeletons: Skeleton[] = [];
for (const band of BANDS) {
  const span = band.endMin - band.startMin;
  const slot = Math.floor(span / band.count); // >= 2 minutes everywhere
  for (let i = 0; i < band.count; i++) {
    const minute = band.startMin + i * slot + randInt(0, slot - 2);
    skeletons.push({
      kind: "kuih", // kind assigned below
      hour: Math.floor(minute / 60),
      minute: minute % 60,
      second: randInt(0, 59),
    });
  }
}

// Assign the kinds (50 / 18 / 40) shuffled across all deals.
const kinds: Skeleton["kind"][] = [
  ...Array<Skeleton["kind"]>(50).fill("kuih"),
  ...Array<Skeleton["kind"]>(18).fill("meehun"),
  ...Array<Skeleton["kind"]>(40).fill("both"),
];
for (let i = kinds.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
}
skeletons.forEach((s, i) => (s.kind = kinds[i]));

// Sort by time of day, then enforce the 20-second minimum gap.
function timeSec(s: Skeleton): number {
  return s.hour * 3600 + s.minute * 60 + s.second;
}
skeletons.sort((a, b) => timeSec(a) - timeSec(b));
for (let i = 1; i < skeletons.length; i++) {
  const prev = skeletons[i - 1];
  const cur = skeletons[i];
  if (timeSec(cur) - timeSec(prev) < 20) {
    // Push this deal just past the previous one (plenty of slack in every band).
    const newSec = timeSec(prev) + 20 + randInt(1, 25);
    cur.hour = Math.floor(newSec / 3600);
    cur.minute = Math.floor((newSec % 3600) / 60);
    cur.second = newSec % 60;
  }
}

/* ---------- Basket allocation ---------- */

/*
  remaining[name] = pieces still to place. Chunks (one customer's line)
  are placed into deals, so the final totals equal the targets exactly.
*/
const remaining: Record<string, number> = { ...SOLD_TARGETS };

interface DealWork {
  skeleton: Skeleton;
  lines: DealLine[];
  pieces: number; // kuih pieces in this deal
  addOnUnits: number; // add-on units in this deal
  addOnTypes: Set<string>;
}

const works: DealWork[] = skeletons.map((skeleton) => ({
  skeleton,
  lines: [],
  pieces: 0,
  addOnUnits: 0,
  addOnTypes: new Set<string>(),
}));

function pushLine(work: DealWork, name: string, qty: number): void {
  const item = itemByName.get(name)!;
  work.lines.push({
    itemId: item.id,
    itemName: item.name,
    owner: item.owner,
    qty,
    unitPrice: item.price,
    unitCost: item.cost,
  });
}

/** Split one item's target into customer-sized chunks (last takes the rest). */
function splitChunks(qty: number, min: number, max: number): number[] {
  const chunks: number[] = [];
  let left = qty;
  while (left > 0) {
    const size = left <= max ? left : randInt(min, max);
    chunks.push(Math.min(size, left));
    left -= chunks[chunks.length - 1];
  }
  return chunks;
}

function shuffle<T>(list: T[]): T[] {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const KUIH_WORKS = works.filter((w) => w.skeleton.kind !== "meehun"); // 90 deals with kuih
const MEEHUN_WORKS = works.filter((w) => w.skeleton.kind !== "kuih"); // 58 deals with mee hun

/* --- Mee hun bowls: 58 mee-hun deals, 66 bowls => exactly 8 deals with 2 --- */
{
  const twoBowlDeals = shuffle(MEEHUN_WORKS).slice(0, 8);
  for (const work of MEEHUN_WORKS) {
    const bowls = twoBowlDeals.includes(work) ? 2 : 1;
    pushLine(work, "Mee hun", bowls);
    remaining["Mee hun"] -= bowls;
  }
}

/* --- Add-ons: only in mee-hun deals, <= 3 units per bowl, <= 2 of a type per bowl --- */
{
  const addons = shuffle(ADDON_NAMES);
  for (const name of addons) {
    const chunks = splitChunks(remaining[name], 1, 2); // <= 2 of one type per bowl
    remaining[name] = 0;
    for (const chunk of chunks) {
      // Find a random mee-hun deal that can still take this add-on type.
      const candidates = shuffle(MEEHUN_WORKS).filter(
        (w) =>
          !w.addOnTypes.has(name) &&
          w.addOnUnits + chunk <= 3 * bowlCount(w) &&
          chunk <= 2 * bowlCount(w),
      );
      if (candidates.length === 0) {
        throw new Error(`Could not place add-on ${name} (${chunk} left) — allocation bug`);
      }
      const work = candidates[0];
      pushLine(work, name, chunk);
      work.addOnUnits += chunk;
      work.addOnTypes.add(name);
    }
  }
}

function bowlCount(work: DealWork): number {
  return work.lines.find((l) => l.itemName === "Mee hun")?.qty ?? 0;
}

/* --- Kuih: pass 1 gives every kuih-bearing deal one line; pass 2 the rest --- */
{
  // Weighted pick: popular items much more likely, rare ones unlikely.
  const weighted: string[] = [];
  for (const name of KUIH_NAMES) {
    const weight = POPULAR.includes(name) ? 6 : RARE.includes(name) ? 1 : 3;
    for (let i = 0; i < weight; i++) weighted.push(name);
  }

  const maxChunk = (name: string) => (POPULAR.includes(name) ? 4 : RARE.includes(name) ? 2 : 3);

  // Pass 1: one chunk per deal, so every kuih deal has at least one kuih.
  for (const work of shuffle(KUIH_WORKS)) {
    const open = KUIH_NAMES.filter((n) => remaining[n] > 0);
    if (open.length === 0) break;
    const name = pick(weighted.filter((n) => remaining[n] > 0));
    const qty = Math.min(randInt(1, maxChunk(name)), remaining[name]);
    pushLine(work, name, qty);
    work.pieces += qty;
    remaining[name] -= qty;
  }

  // Pass 2: place everything that is left, rare items first.
  const order = [...RARE, ...KUIH_NAMES.filter((n) => !RARE.includes(n) && !POPULAR.includes(n)), ...POPULAR];
  for (const name of order) {
    const chunks = splitChunks(remaining[name], 1, maxChunk(name));
    remaining[name] = 0;
    for (const chunk of chunks) {
      const candidates = shuffle(KUIH_WORKS).filter(
        (w) =>
          !w.lines.some((l) => l.itemName === name) &&
          w.lines.length < 4 &&
          w.pieces + chunk <= 12 &&
          chunk <= 10,
      );
      if (candidates.length === 0) {
        throw new Error(`Could not place kuih ${name} (${chunk} left) — allocation bug`);
      }
      const work = candidates[0];
      pushLine(work, name, chunk);
      work.pieces += chunk;
    }
  }
}

/* ---------- Paid-to assignment (only this is reshuffled for the cash check) ---------- */

/*
  Counts are fixed: kuih-only 47 Ah Ma / 3 Aunty; mee-hun-only 2 / 16;
  both 22 / 18. The choice of WHICH deals is random (seeded). The seed
  offset is stepped until the cash difference lands in the wanted range
  (RM 40 to RM 150) — nothing else about the deals changes.
*/
function assignPaidTo(offset: number): void {
  const rnd = makeRandom(777000 + offset);
  const choose = (list: DealWork[], count: number): Set<DealWork> => {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return new Set(copy.slice(0, count));
  };
  const auntyKuih = choose(works.filter((w) => w.skeleton.kind === "kuih"), 3);
  const auntyMeehun = choose(works.filter((w) => w.skeleton.kind === "meehun"), 16);
  const auntyBoth = choose(works.filter((w) => w.skeleton.kind === "both"), 18);
  for (const work of works) {
    work.dealPaidTo = auntyKuih.has(work) || auntyMeehun.has(work) || auntyBoth.has(work) ? "aunty" : "ahma";
  }
}

interface DealWorkWithPaid extends DealWork {
  dealPaidTo?: Owner;
}

// Find a seed offset whose cash difference is between RM 40 and RM 150.
let offset = 0;
let cashDiff = 0;
for (; offset < 20000; offset++) {
  assignPaidTo(offset);
  const paid = works as DealWorkWithPaid[];
  let cashAhma = 0;
  for (const work of paid) {
    const total = work.lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
    if (work.dealPaidTo === "ahma") cashAhma += total;
  }
  // Earned (Ah Ma's lines) is fixed at RM 422.30; the difference is the
  // same for both people (one +x, one -x).
  cashDiff = cashAhma - 42230;
  if (Math.abs(cashDiff) >= 4000 && Math.abs(cashDiff) <= 15000) break;
}
if (offset >= 20000) throw new Error("No paid-to assignment gave a cash difference in RM 40-150");

/* ---------- Build the final Deal records ---------- */

const validDeals: Deal[] = works.map((work) => {
  const w = work as DealWorkWithPaid;
  return {
    id: "demo-deal-000", // renumbered below after sorting by time
    timestamp: malaysiaEpoch(6, w.skeleton.hour, w.skeleton.minute, w.skeleton.second),
    date: "2026-12-06",
    paidTo: (w.dealPaidTo ?? "ahma") as Owner,
    voided: false,
    lines: w.lines,
  };
});

/* ---------- The 2 VOIDED deals (not counted in any total) ---------- */

// One with both stalls at 7:26 AM paid to Ah Ma...
validDeals.push({
  id: "demo-deal-101",
  timestamp: malaysiaEpoch(6, 7, 26, 0),
  date: "2026-12-06",
  paidTo: "ahma",
  voided: true,
  lines: [
    lineFor("Mee hun", 1),
    lineFor("add egg", 1),
    lineFor("Ang Koo Kuih", 2),
    lineFor("Kuih Talam", 1),
  ],
});
// ...and one kuih-only at 9:41 AM paid to Ah Ma.
validDeals.push({
  id: "demo-deal-102",
  timestamp: malaysiaEpoch(6, 9, 41, 0),
  date: "2026-12-06",
  paidTo: "ahma",
  voided: true,
  lines: [lineFor("Karipap", 3), lineFor("Kuih Bahulu", 2)],
});

function lineFor(name: string, qty: number): DealLine {
  const item = itemByName.get(name)!;
  return {
    itemId: item.id,
    itemName: item.name,
    owner: item.owner,
    qty,
    unitPrice: item.price,
    unitCost: item.cost,
  };
}

/* Sort all deals oldest first, then give them tidy sequential ids. */
validDeals.sort((a, b) => a.timestamp - b.timestamp);
validDeals.forEach((deal, index) => {
  deal.id = `demo-deal-${String(index + 1).padStart(3, "0")}`;
});

/* ---------- Assemble and write the backup file ---------- */

const allData: AllData = { items, deals: validDeals, orders };

const EXPORTED_AT = malaysiaEpoch(6, 11, 30, 0); // "saved" 11:30 AM Malaysia time
const backup = {
  app: "kira-kuih",
  backupVersion: BACKUP_VERSION,
  exportedAt: EXPORTED_AT,
  dataVersion: DATA_VERSION,
  data: allData,
};

const outPath = resolve(dirname(fileURLToPath(import.meta.url)), "../demo-data/kira-kuih-demo-2026-12-06-backup.json");
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(backup, null, 2) + "\n", "utf8");

/* ---------- Console summary (for the report and DEMO-SUMMARY.md) ---------- */

function rm(sen: number): string {
  return formatMoney(sen);
}

let cashAhma = 0;
let cashAunty = 0;
for (const deal of validDeals) {
  if (deal.voided) continue;
  const total = deal.lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
  if (deal.paidTo === "ahma") cashAhma += total;
  else cashAunty += total;
}
const earnedAhma = validDeals
  .filter((d) => !d.voided)
  .flatMap((d) => d.lines)
  .filter((l) => l.owner === "ahma")
  .reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
const earnedAunty = validDeals
  .filter((d) => !d.voided)
  .flatMap((d) => d.lines)
  .filter((l) => l.owner === "aunty")
  .reduce((sum, l) => sum + l.qty * l.unitPrice, 0);

// The busiest hour (by number of valid deals).
const hourCounts = new Map<number, number>();
for (const deal of validDeals) {
  if (deal.voided) continue;
  const hour = Math.floor((deal.timestamp - malaysiaEpoch(6, 0, 0, 0)) / 3600000);
  hourCounts.set(hour, (hourCounts.get(hour) ?? 0) + 1);
}
let busiestHour = 0;
let busiestCount = 0;
for (const [hour, count] of hourCounts) {
  if (count > busiestCount) {
    busiestHour = hour;
    busiestCount = count;
  }
}

console.log("Demo backup written to", outPath);
console.log(`Items: ${items.length}, deals: ${validDeals.length} (108 valid + 2 voided), orders: ${orders.length}`);
console.log(`Ah Ma earned ${rm(earnedAhma)}, cash received ${rm(cashAhma)} (diff ${rm(cashAhma - earnedAhma)})`);
console.log(`Aunty earned ${rm(earnedAunty)}, cash received ${rm(cashAunty)} (diff ${rm(cashAunty - earnedAunty)})`);
console.log(`Orders: ${rm(orders[0].totalCost)} on 2026-12-05, ${rm(orders[1].totalCost)} on 2026-12-06`);
console.log(`Month profit: ${rm(earnedAhma - orders.reduce((s, o) => s + o.totalCost, 0))}`);
console.log(`Busiest hour: ${busiestHour}:00 with ${busiestCount} valid deals`);
console.log(`Sold totals check:`, Object.keys(SOLD_TARGETS).map((n) => {
  const sold = validDeals
    .filter((d) => !d.voided)
    .flatMap((d) => d.lines)
    .filter((l) => l.itemName === n)
    .reduce((sum, l) => sum + l.qty, 0);
  return `${n}=${sold}${sold === SOLD_TARGETS[n] ? "" : " MISMATCH!"}`;
}).join(", "));
