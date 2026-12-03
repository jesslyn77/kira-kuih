/*
  Storage module — the ONLY place that talks to localStorage.

  Why one module? (PROJECT_BRIEF.md section 3)
  Later, if Ah Ma wants the data on the cloud, we only need to
  change this one file and the rest of the app stays the same.

  Data types (PROJECT_BRIEF.md section 5) — past records never change:
  - Item: a kuih or mee hun that can be sold. Price/cost are in sen.
  - Deal: one customer's sale. Lines are COPIES of the item details
    at the moment "Deal" was pressed, so editing or deleting an item
    later never changes past records.
*/

import { formatDate, makeId } from "./helpers";

export type Owner = "ahma" | "aunty";

export interface Item {
  id: string;
  owner: Owner;
  name: string;
  price: number; // selling price in sen
  cost: number; // cost price in sen (0 allowed for Aunty)
  sortOrder: number;
}

export interface DealLine {
  itemId: string;
  itemName: string;
  owner: Owner;
  qty: number;
  unitPrice: number; // sen, copy from item at deal time
  unitCost: number; // sen, copy from item at deal time
}

export interface Deal {
  id: string;
  timestamp: number; // JS ms timestamp (Date.now())
  date: string; // YYYY-MM-DD in Malaysia time
  paidTo: Owner; // who received the cash for the whole deal
  voided: boolean;
  lines: DealLine[];
}

/* KuihOrder: what Ah Ma ordered from her supplier. Lines are COPIES of
   the item details at the moment the order was saved, so editing an
   item's cost later never changes a saved order. */
export interface OrderLine {
  itemId: string;
  itemName: string;
  qty: number;
  unitCost: number; // sen, copy from item at save time
}

export interface KuihOrder {
  id: string;
  timestamp: number; // JS ms timestamp (Date.now())
  date: string; // YYYY-MM-DD, the order date (default today, editable)
  voided: boolean;
  lines: OrderLine[];
  totalCost: number; // sen, sum of qty × unitCost at save time
}

interface AllData {
  items: Item[];
  deals: Deal[];
  orders?: KuihOrder[]; // optional so old saved data still loads
}

const STORAGE_KEY = "kira-kuih-data-v1";

/* ---------- Load and save ---------- */

/** Load everything. If nothing is saved yet, or data is broken, start empty. */
export function loadData(): AllData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [], deals: [] }; // empty is normal the first time
    const parsed = JSON.parse(raw) as AllData;
    // Check the shape. If it is corrupted, start empty rather than crash.
    // "orders" is optional: data saved before Phase 3 has no orders yet.
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.deals)) {
      return { items: [], deals: [], orders: [] };
    }
    const orders = Array.isArray(parsed.orders) ? parsed.orders : [];
    return { items: parsed.items, deals: parsed.deals, orders };
  } catch {
    // Corrupted JSON or localStorage blocked: start empty.
    return { items: [], deals: [], orders: [] };
  }
}

/** Save everything. Wraps in try/catch so a full/quota error never crashes the app. */
export function saveData(data: AllData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Could not save (storage full or blocked). The app keeps working in memory.
    console.error("Could not save data to this device.");
  }
}

/* ---------- Items ---------- */

/** Add a new item and return the updated item list. */
export function addItem(items: Item[], item: Omit<Item, "id" | "sortOrder">): Item[] {
  const maxSort = items.reduce((max, i) => Math.max(max, i.sortOrder), 0);
  const newItem: Item = { ...item, id: makeId(), sortOrder: maxSort + 1 };
  return [...items, newItem];
}

/** Update one item (name/price/cost). Past deals are NOT touched. */
export function updateItem(items: Item[], id: string, changes: Partial<Item>): Item[] {
  return items.map((item) => (item.id === id ? { ...item, ...changes } : item));
}

/** Delete an item — only removes the button; past deals keep their copies. */
export function deleteItem(items: Item[], id: string): Item[] {
  return items.filter((item) => item.id !== id);
}

/* ---------- Deals ---------- */

/** Save one customer's deal. Lines must already be copies of item details. */
export function addDeal(lines: DealLine[], paidTo: Owner): Deal {
  const now = new Date();
  const deal: Deal = {
    id: makeId(),
    timestamp: now.getTime(),
    date: formatDate(now),
    paidTo,
    voided: false,
    lines,
  };
  return deal; // caller stores it: [...deals, deal]
}

/** Mark a deal voided (stays in the list, excluded from totals). */
export function voidDeal(deals: Deal[], id: string): Deal[] {
  return deals.map((deal) => (deal.id === id ? { ...deal, voided: true } : deal));
}

/** Remove a deal completely (used by Undo right after saving). */
export function removeDeal(deals: Deal[], id: string): Deal[] {
  return deals.filter((deal) => deal.id !== id);
}

/* ---------- Money maths (whole sen only) ---------- */

/** "Earned" by a person = sum of lines owned by them, on non-voided deals. */
export function earnedFor(deals: Deal[], owner: Owner, date?: string): number {
  return deals
    .filter((d) => !d.voided && (date === undefined || d.date === date))
    .flatMap((d) => d.lines)
    .filter((line) => line.owner === owner)
    .reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
}

/** "Cash received" = sum of whole-deal totals where paidTo is that person (non-voided). */
export function cashReceivedFor(deals: Deal[], owner: Owner, date?: string): number {
  return deals
    .filter((d) => !d.voided && (date === undefined || d.date === date))
    .filter((d) => d.paidTo === owner)
    .reduce(
      (sum, d) => sum + d.lines.reduce((lineSum, line) => lineSum + line.qty * line.unitPrice, 0),
      0,
    );
}

/* ---------- Kuih orders (Ordering screen, Ah Ma only) ---------- */

/** Save one order for the chosen date. Lines must already be copies. */
export function addOrder(lines: OrderLine[], date: string): KuihOrder {
  const totalCost = lines.reduce((sum, line) => sum + line.qty * line.unitCost, 0);
  const order: KuihOrder = {
    id: makeId(),
    timestamp: new Date().getTime(),
    date,
    voided: false,
    lines,
    totalCost,
  };
  return order; // caller stores it: [...orders, order]
}

/** Total spent on a date: non-voided orders only (money going out). */
export function spentOn(orders: KuihOrder[], date: string): number {
  return orders
    .filter((o) => !o.voided && o.date === date)
    .reduce((sum, o) => sum + o.totalCost, 0);
}

/** Mark an order voided (stays visible, excluded from totals). */
export function voidOrder(orders: KuihOrder[], id: string): KuihOrder[] {
  return orders.map((o) => (o.id === id ? { ...o, voided: true } : o));
}

/** Remove an order completely (used by Undo right after saving). */
export function removeOrder(orders: KuihOrder[], id: string): KuihOrder[] {
  return orders.filter((o) => o.id !== id);
}
