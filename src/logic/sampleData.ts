/*
  Sample data generator (pure function, easy to test).

  Builds a whole demo dataset for Ah Ma's demo video:
  - 9 items (5 Ah Ma kuih + 4 Aunty mee hun extras), every one marked
    isSample with an id starting "sample-".
  - 14 days of history ending TODAY (using the ONE date helper):
    12-20 deals per selling day between 06:30 and 10:30, one day per
    week skipped, kuih orders on about 8 of the 14 days.
  - 2 voided deals and 1 voided order, one day with a small loss,
    and several deals TODAY so Selling and Cash check look alive.

  A FIXED random seed makes the result identical every time and on every
  device — only the dates follow the device's "today".

  Prices and costs are COPIED onto every line, exactly like real records,
  so editing or removing a sample item never changes history.
*/

import { formatDate } from "./dates";
import type { AllData, Deal, DealLine, Item, KuihOrder, OrderLine, Owner } from "../storage";

/*
  Seeded pseudo-random numbers (mulberry32). Same seed = same numbers,
  so the sample data is the same every time (important for the demo).
*/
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

/* The sample items: believable pasar prices in sen. */
const SAMPLE_ITEMS: { owner: Owner; name: string; price: number; cost: number }[] = [
  // Ah Ma's kuih (selling price and cost price).
  { owner: "ahma", name: "Ang ku kuih", price: 150, cost: 80 },
  { owner: "ahma", name: "Curry puff", price: 200, cost: 100 },
  { owner: "ahma", name: "Kuih talam", price: 120, cost: 60 },
  { owner: "ahma", name: "Kuih lapis", price: 180, cost: 90 },
  { owner: "ahma", name: "Onde-onde", price: 150, cost: 70 },
  // Aunty's mee hun (cost is always 0 for Aunty's items).
  { owner: "aunty", name: "Mee hun", price: 400, cost: 0 },
  { owner: "aunty", name: "Add prawns", price: 200, cost: 0 },
  { owner: "aunty", name: "Add veg", price: 100, cost: 0 },
  { owner: "aunty", name: "Add egg", price: 120, cost: 0 },
];

/** Build the sample item list (ids and sortOrder are deterministic). */
export function buildSampleItems(): Item[] {
  return SAMPLE_ITEMS.map((item, index) => ({
    id: `sample-item-${index + 1}`,
    owner: item.owner,
    name: item.name,
    price: item.price,
    cost: item.cost,
    sortOrder: index + 1,
    isSample: true,
  }));
}

/**
  Build the full sample dataset ending on `today` (YYYY-MM-DD, made by
  the normal date helper). Pure: it never touches storage itself.
*/
export function buildSampleData(today: string): AllData {
  const items = buildSampleItems();
  const random = makeRandom(20261204); // fixed seed = same result every run

  /* The last 14 calendar days ending today, oldest first. We skip one
     day per week (Sundays) to mimic the pasar's rest day — but never
     skip TODAY, so the demo always has fresh sales. */
  const todayDate = new Date(`${today}T00:00:00`);
  const dayDates: Date[] = [];
  for (let back = 13; back >= 0; back--) {
    const date = new Date(todayDate);
    date.setDate(date.getDate() - back);
    const isSunday = date.getDay() === 0;
    const isToday = back === 0;
    if (isSunday && !isToday) continue; // one skipped day per week
    dayDates.push(date);
  }

  const ahmaItems = items.filter((item) => item.owner === "ahma");
  const auntyItems = items.filter((item) => item.owner === "aunty");
  const deals: Deal[] = [];
  const orders: KuihOrder[] = [];
  let dealNo = 0;
  let orderNo = 0;

  for (let dayIndex = 0; dayIndex < dayDates.length; dayIndex++) {
    const dayDate = dayDates[dayIndex];
    const dateKey = formatDate(dayDate);

    /* --- Deals for this day: 12 to 20, spread over 06:30 to 10:30.
           The 4-hour window is divided into slots so the morning can
           never run past 10:30, even on the busiest days. --- */
    const dealCount = 12 + Math.floor(random() * 9); // 12..20
    const windowMinutes = 10 * 60 + 30 - (6 * 60 + 30); // 240 minutes
    const slot = Math.floor(windowMinutes / dealCount); // >= 12 minutes
    for (let d = 0; d < dealCount; d++) {
      dealNo += 1;
      const minutes = 6 * 60 + 30 + d * slot + Math.floor(random() * slot);
      const hour = Math.floor(minutes / 60);
      const minute = minutes % 60;
      const stamp = new Date(dayDate);
      stamp.setHours(hour, minute, Math.floor(random() * 60), 0);

      /* Mixed basket: 1-3 Ah Ma kuih, and Aunty's items in about half
         of the deals (customers often buy from both stalls). */
      const lines: DealLine[] = [];
      const ahmaKinds = 1 + Math.floor(random() * 3); // 1..3 different kuih
      const pickedAhma = pickSome(ahmaItems, ahmaKinds, random);
      for (const item of pickedAhma) {
        const qty = 1 + Math.floor(random() * 3); // 1..3
        lines.push(makeDealLine(item, qty));
      }
      if (random() < 0.5) {
        const pickedAunty = pickSome(auntyItems, 1 + Math.floor(random() * 2), random);
        for (const item of pickedAunty) {
          const qty = 1 + Math.floor(random() * 2);
          lines.push(makeDealLine(item, qty));
        }
      }

      /* About a quarter of the deals are paid to Aunty. */
      const paidTo: Owner = random() < 0.25 ? "aunty" : "ahma";

      /* Exactly 2 voided deals (the 2nd deal of the 2nd day and the
         1st deal of the 5th selling day) — cancelled sales that stay
         visible with a VOID tag. */
      const voided =
        (dayIndex === 1 && d === 1) || (dayIndex === 4 && d === 0);

      deals.push({
        id: `sample-deal-${String(dealNo).padStart(4, "0")}`,
        timestamp: stamp.getTime(),
        date: dateKey,
        paidTo,
        voided,
        lines,
        isSample: true,
      });
    }

    /* --- Kuih orders on about 8 of the 14 days (every other selling
           day, offset so day 0 has no order). --- */
    const hasOrder = dayIndex % 2 === 1;
    if (hasOrder) {
      orderNo += 1;
      // One order per order-day, placed at 11:05.
      const stamp = new Date(dayDate);
      stamp.setHours(11, 5, 0, 0);

      /* Ah Ma ordering kuih from her supplier: 2-4 kuih kinds with
         bigger quantities (she orders stock, not sells it). */
      const lines: OrderLine[] = [];
      const picked = pickSome(ahmaItems, 2 + Math.floor(random() * 3), random);
      for (const item of picked) {
        const qty = 10 + Math.floor(random() * 20); // 10..29 pieces
        lines.push({ itemId: item.id, itemName: item.name, qty, unitCost: item.cost });
      }
      const totalCost = lines.reduce((sum, line) => sum + line.qty * line.unitCost, 0);

      /* Exactly 1 voided order (the 2nd order day). */
      const voided = orderNo === 2;

      orders.push({
        id: `sample-order-${String(orderNo).padStart(3, "0")}`,
        timestamp: stamp.getTime(),
        date: dateKey,
        voided,
        lines,
        totalCost,
        isSample: true,
      });
    }
  }

  /* --- One day with a small loss: on the 6th selling day, add one
         more order costing a little MORE than that day's income
         (restocking before a big order), so the day shows a small loss. --- */
  const lossDay = dayDates[Math.min(5, dayDates.length - 1)];
  const lossKey = formatDate(lossDay);
  const dayIncome = deals
    .filter((deal) => deal.date === lossKey && !deal.voided)
    .flatMap((deal) => deal.lines)
    .filter((line) => line.owner === "ahma")
    .reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
  const lossCost = dayIncome + 350; // a small, believable loss (RM 3.50)
  const lossLines: OrderLine[] = [
    { itemId: "sample-item-1", itemName: "Ang ku kuih", qty: 30, unitCost: 80 },
    { itemId: "sample-item-2", itemName: "Curry puff", qty: 20, unitCost: 100 },
  ];
  // Scale the first line so the total lands exactly on lossCost.
  const rest = lossLines[1].qty * lossLines[1].unitCost;
  const firstQty = Math.max(1, Math.round((lossCost - rest) / lossLines[0].unitCost));
  lossLines[0] = { ...lossLines[0], qty: firstQty };
  const lossStamp = new Date(lossDay);
  lossStamp.setHours(11, 30, 0, 0);
  orders.push({
    id: "sample-order-loss",
    timestamp: lossStamp.getTime(),
    date: lossKey,
    voided: false,
    lines: lossLines,
    totalCost: lossLines.reduce((sum, line) => sum + line.qty * line.unitCost, 0),
    isSample: true,
  });

  return { items, deals, orders };
}

/* ---------- Small helpers ---------- */

/** Pick `count` different items starting deterministically. */
function pickSome<T>(list: T[], count: number, random: () => number): T[] {
  const start = Math.floor(random() * list.length);
  const picked: T[] = [];
  for (let i = 0; i < count; i++) {
    picked.push(list[(start + i) % list.length]);
  }
  return picked;
}

/** Copy the item details onto a deal line (like a real deal does). */
function makeDealLine(item: Item, qty: number): DealLine {
  return {
    itemId: item.id,
    itemName: item.name,
    owner: item.owner,
    qty,
    unitPrice: item.price,
    unitCost: item.cost,
  };
}

/*
  Sample-data helpers used by the screens:

  - hasSampleRecords: does ANY sample record exist?
  - mergeSampleData: adds sample items/records WITHOUT touching real
    ones (real data is never changed or deleted).
  - removeSampleData: deletes ONLY sample items/deals/orders, and
    clears current-order lines that use sample items.
*/

export function hasSampleRecords(data: AllData): boolean {
  return (
    data.items.some((i) => i.isSample) ||
    data.deals.some((d) => d.isSample) ||
    (data.orders ?? []).some((o) => o.isSample)
  );
}

export function countSampleRecords(data: AllData): number {
  return (
    data.items.filter((i) => i.isSample).length +
    data.deals.filter((d) => d.isSample).length +
    (data.orders ?? []).filter((o) => o.isSample).length
  );
}

/** Real data kept as-is; sample items/deals/orders added on top. */
export function mergeSampleData(real: AllData, sample: AllData): AllData {
  return {
    items: [...real.items, ...sample.items],
    deals: [...real.deals, ...sample.deals],
    orders: [...(real.orders ?? []), ...(sample.orders ?? [])],
  };
}

/** Delete only isSample things; real records are untouched. */
export function removeSampleData(data: AllData): AllData {
  const items = data.items.filter((item) => !item.isSample);
  const deals = data.deals.filter((deal) => !deal.isSample);
  const orders = (data.orders ?? []).filter((order) => !order.isSample);
  return { items, deals, orders };
}

/**
  True when a current-order line points at a sample item (its id starts
  with "sample-"). The screens use this to clear such lines after a
  "Remove sample data", because the item no longer exists.
*/
export function usesSampleItem(itemId: string): boolean {
  return itemId.startsWith("sample-");
}
