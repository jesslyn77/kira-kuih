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
  - KuihOrder: what Ah Ma ordered from her supplier. Lines are copies too.

  Storage safety rules:
  - Every key starts with "kirakuih:".
  - kirakuih:version holds the data version number. loadVersion runs the
    small migration steps so future changes can still read old data.
  - If saved data is corrupted, we fall back safely AND set a read-error
    flag so the next save will NOT silently overwrite the broken record
    (the user may still be able to recover it from the browser).
  - If saving fails (storage full / private mode), a message is shown
    through the onStorageError callback instead of a silent console log.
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
  isSample?: boolean; // true only for the built-in sample data (removable)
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
  date: string; // YYYY-MM-DD, the device's local date when the deal was saved
  paidTo: Owner; // who received the cash for the whole deal
  voided: boolean;
  lines: DealLine[];
  isSample?: boolean; // true only for sample deals (removable)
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
  date: string; // YYYY-MM-DD, the device's local date when the order was saved
  voided: boolean;
  lines: OrderLine[];
  totalCost: number; // sen, sum of qty × unitCost at save time
  isSample?: boolean; // true only for sample orders (removable)
}

export interface AllData {
  items: Item[];
  deals: Deal[];
  orders?: KuihOrder[]; // optional so old saved data still loads
}

/* ---------- Keys and version ---------- */

const DATA_KEY = "kirakuih:data-v1";
const VERSION_KEY = "kirakuih:version";
const DATA_VERSION = 1; // bump this + add a migration step when data changes

/* Phase 5 extra keys: a safety copy made before a restore, a copy of
   unreadable data made before "Start fresh", and the last backup time. */
const SAFETY_KEY = "kirakuih:safety-copy";
const CORRUPTED_KEY = "kirakuih:corrupted-copy";
const LAST_BACKUP_KEY = "kirakuih:last-backup";

/* The app version shown in Settings > About. */
export const APP_VERSION = "1.0.0";
export const BACKUP_VERSION = 1;

/* The old key from before this hardening: if present and the new key is
   not, we migrate it (read old data, save under the new key, keep old). */
const OLD_DATA_KEY = "kira-kuih-data-v1";

/* ---------- Storage error reporting ---------- */

let errorHandler: ((message: string) => void) | null = null;

/*
  Register ONE place that shows storage problems to the user.
  The app calls this once (see main.tsx). Kept tiny and simple.
*/
export function setStorageErrorHandler(handler: (message: string) => void): void {
  errorHandler = handler;
}

function reportStorageError(message: string): void {
  console.error(message);
  try {
    errorHandler?.(message);
  } catch {
    // Showing the message must never crash the app.
  }
}

/* ---------- Load and save ---------- */

/* True when the saved record was corrupted. While this is set, saving
   is refused so we never overwrite data we could not read. */
let readFailed = false;

/** Load everything. If nothing is saved yet, or data is broken, start empty. */
export function loadData(): AllData {
  readFailed = false;
  try {
    // Step 1: old key from before "kirakuih:" prefixes? Migrate it once.
    if (localStorage.getItem(DATA_KEY) === null) {
      const oldRaw = localStorage.getItem(OLD_DATA_KEY);
      if (oldRaw !== null) {
        const migrated = loadFromRaw(oldRaw);
        if (migrated !== null) {
          // Save under the new key, then keep the old key as a backup copy.
          try {
            localStorage.setItem(DATA_KEY, JSON.stringify(migrated));
            localStorage.setItem(VERSION_KEY, String(DATA_VERSION));
          } catch {
            // If this fails, loadFromRaw result is still used in memory.
          }
          return migrated;
        }
      }
    }

    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) return { items: [], deals: [], orders: [] }; // empty is normal the first time
    const parsed = loadFromRaw(raw);
    if (parsed === null) {
      // Corrupted: fall back to empty BUT remember it, so the next save
      // cannot silently erase whatever is really stored on the device.
      readFailed = true;
      return { items: [], deals: [], orders: [] };
    }
    return parsed;
  } catch {
    // localStorage itself blocked (rare): fall back to empty, do not overwrite.
    readFailed = true;
    return { items: [], deals: [], orders: [] };
  }
}

/* Parse one raw JSON string. Returns null if the shape is not valid. */
function loadFromRaw(raw: string): AllData | null {
  try {
    const parsed = JSON.parse(raw) as AllData;
    // Check the shape. If it is corrupted, return null (caller handles it).
    // "orders" is optional: data saved before Phase 3 has no orders yet.
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.deals)) {
      return null;
    }
    const orders = Array.isArray(parsed.orders) ? parsed.orders : [];
    return { items: parsed.items, deals: parsed.deals, orders };
  } catch {
    return null;
  }
}

/*
  Read the saved version number (missing = version 1, the first format).
  Migrations run here, one small step per version, so future changes can
  load old data. Version 1 is the current format, so nothing to do yet.
*/
export function loadVersion(): number {
  try {
    const raw = localStorage.getItem(VERSION_KEY);
    if (raw === null) return 1; // no version saved yet = first format
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  } catch {
    return 1;
  }
}

/** Save everything. Wraps in try/catch so a full/quota error never crashes the app. */
export function saveData(data: AllData): void {
  if (readFailed) {
    // We could not read the saved record, so we refuse to overwrite it.
    // This is rare (corrupted data); nothing is lost by not saving.
    return;
  }
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    localStorage.setItem(VERSION_KEY, String(DATA_VERSION));
  } catch {
    // Could not save (storage full or blocked). Tell the user; the app
    // keeps working in memory but this save is lost.
    reportStorageError(
      "Could not save. Your device's storage may be full — records after this point are not saved.",
    );
  }
}

/* ---------- Phase 5: read-failed flag, safety/corrupted copies, backup time ---------- */

/** True when the saved record could not be read (the app refuses to save). */
export function isReadFailed(): boolean {
  return readFailed;
}

/**
  Give the raw saved text (for "Download unreadable data").
  Returns null when there is nothing saved or localStorage is blocked.
*/
export function getRawSavedText(): string | null {
  try {
    return localStorage.getItem(DATA_KEY);
  } catch {
    return null;
  }
}

/**
  "Start fresh": copy the unreadable text to kirakuih:corrupted-copy (one
  slot, so an older corrupted copy is replaced), clear the data and let
  saving work again.
*/
export function startFresh(): void {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw !== null) {
      localStorage.setItem(CORRUPTED_KEY, raw);
      localStorage.removeItem(DATA_KEY);
    }
  } catch {
    // Even if the copy fails, we still clear and resume saving.
    try {
      localStorage.removeItem(DATA_KEY);
    } catch {
      // Nothing more we can do; stay in read-failed mode.
      return;
    }
  }
  readFailed = false;
}

/** Save the current data as a safety copy (one slot) before a restore. */
export function keepSafetyCopy(data: AllData): void {
  try {
    localStorage.setItem(SAFETY_KEY, JSON.stringify(data));
  } catch {
    // A full storage cannot keep a safety copy; restore still proceeds.
  }
}

/** True while a safety copy exists (shows "Undo last restore" in Settings). */
export function hasSafetyCopy(): boolean {
  try {
    return localStorage.getItem(SAFETY_KEY) !== null;
  } catch {
    return false;
  }
}

/** Read the safety copy. Returns null if missing or unreadable. */
export function loadSafetyCopy(): AllData | null {
  try {
    const raw = localStorage.getItem(SAFETY_KEY);
    if (raw === null) return null;
    return loadFromRaw(raw);
  } catch {
    return null;
  }
}

/** Delete the safety copy (used after the user chooses "Undo last restore"). */
export function clearSafetyCopy(): void {
  try {
    localStorage.removeItem(SAFETY_KEY);
  } catch {
    // Ignore: nothing to clear.
  }
}

/** Remember the time of the last successful backup save (ms timestamp). */
export function setLastBackupTime(ms: number): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(ms));
  } catch {
    // Not critical: the Settings line will just show the old value.
  }
}

/** The last backup time, or null for "never". */
export function getLastBackupTime(): number | null {
  try {
    const raw = localStorage.getItem(LAST_BACKUP_KEY);
    if (raw === null) return null;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/** The current data version (used by Settings when building a backup). */
export function currentDataVersion(): number {
  return DATA_VERSION;
}

/**
  "Delete all data": remove the saved record, the version number and the
  safety copy. The corrupted-copy slot is kept on purpose — it may be the
  only copy of unreadable data. After this the app starts empty.
*/
export function deleteEverything(): void {
  try {
    localStorage.removeItem(DATA_KEY);
    localStorage.removeItem(VERSION_KEY);
    localStorage.removeItem(SAFETY_KEY);
    // Also remove the pre-hardening copy: loadData() would otherwise
    // migrate it straight back and "delete all" would look broken.
    localStorage.removeItem(OLD_DATA_KEY);
  } catch {
    // Ignore: nothing more we can do here.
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
    date: formatDate(now), // the device's local date at the moment of saving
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

/* ---------- Kuih orders (Ordering screen, Ah Ma only) ---------- */

/** Save one order for the chosen date. Lines must already be copies. */
export function addOrder(lines: OrderLine[], date: string): KuihOrder {
  const totalCost = lines.reduce((sum, line) => sum + line.qty * line.unitCost, 0);
  const order: KuihOrder = {
    id: makeId(),
    timestamp: new Date().getTime(),
    date, // the device's local date at the moment of saving
    voided: false,
    lines,
    totalCost,
  };
  return order; // caller stores it: [...orders, order]
}

/** Total spent on a date: non-voided only (money going out). */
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
