/*
  Backup building and STRICT validation (pure functions, easy to test).

  A backup file looks like:
  {
    app: "kira-kuih",
    backupVersion: 1,
    exportedAt: <ms timestamp>,
    dataVersion: 1,
    data: { items: [...], deals: [...], orders: [...] }
  }

  Validation is strict on purpose: a wrong file must change NOTHING.
  Rules (task point 4):
  - app name, backupVersion and dataVersion must match
  - every item / deal / order must have the right shape
  - money is whole sen (a non-integer or negative is rejected)
  - dates are exactly YYYY-MM-DD
  - quantities are whole numbers from 1 to 999
  A newer dataVersion is also rejected — it was saved by a newer app
  that we cannot safely read. Older versions are migrated by the
  caller through the normal storage migration hook.
*/

import type { AllData, Deal, Item, KuihOrder, Owner } from "../storage";
import { APP_VERSION, BACKUP_VERSION } from "../storage";

export interface BackupFile {
  app: string;
  backupVersion: number;
  exportedAt: number;
  dataVersion: number;
  data: AllData;
}

/** Build the backup object for the current data. */
export function buildBackup(data: AllData, dataVersion: number, exportedAt: number): BackupFile {
  return {
    app: "kira-kuih",
    backupVersion: BACKUP_VERSION,
    exportedAt,
    dataVersion,
    data,
  };
}

/** The JSON text of a backup (pretty-printed so it is human-readable). */
export function backupToJson(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

/* ---------- Small strict checkers ---------- */

function isWholeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

/** Money: whole sen, never negative. */
function isMoney(value: unknown): value is number {
  return isWholeNumber(value) && value >= 0;
}

/** Quantities: a whole number from 1 to 999. */
function isQty(value: unknown): value is number {
  return isWholeNumber(value) && value >= 1 && value <= 999;
}

/** Dates: exactly YYYY-MM-DD (and a real calendar date). */
function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = parseInt(value.slice(0, 4), 10);
  const month = parseInt(value.slice(5, 7), 10);
  const day = parseInt(value.slice(8, 10), 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  // Check the day exists in that month (e.g. no 30 Feb).
  const daysInMonth = new Date(year, month, 0).getDate();
  return day <= daysInMonth;
}

function isOwner(value: unknown): value is Owner {
  return value === "ahma" || value === "aunty";
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/* ---------- Record shapes ---------- */

function isValidItem(value: unknown): value is Item {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    isString(item.id) &&
    isOwner(item.owner) &&
    isString(item.name) &&
    isMoney(item.price) &&
    isMoney(item.cost) &&
    isWholeNumber(item.sortOrder)
  );
}

function isValidDealLine(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    isString(line.itemId) &&
    isString(line.itemName) &&
    isOwner(line.owner) &&
    isQty(line.qty) &&
    isMoney(line.unitPrice) &&
    isMoney(line.unitCost)
  );
}

function isValidDeal(value: unknown): value is Deal {
  if (typeof value !== "object" || value === null) return false;
  const deal = value as Record<string, unknown>;
  if (!Array.isArray(deal.lines) || !deal.lines.every(isValidDealLine)) return false;
  return (
    isString(deal.id) &&
    isWholeNumber(deal.timestamp) &&
    isDateKey(deal.date) &&
    isOwner(deal.paidTo) &&
    typeof deal.voided === "boolean"
  );
}

function isValidOrderLine(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Record<string, unknown>;
  return isString(line.itemId) && isString(line.itemName) && isQty(line.qty) && isMoney(line.unitCost);
}

function isValidOrder(value: unknown): value is KuihOrder {
  if (typeof value !== "object" || value === null) return false;
  const order = value as Record<string, unknown>;
  if (!Array.isArray(order.lines) || !order.lines.every(isValidOrderLine)) return false;
  return (
    isString(order.id) &&
    isWholeNumber(order.timestamp) &&
    isDateKey(order.date) &&
    typeof order.voided === "boolean" &&
    isMoney(order.totalCost)
  );
}

function isValidData(value: unknown): value is AllData {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Record<string, unknown>;
  if (!Array.isArray(data.items) || !data.items.every(isValidItem)) return false;
  if (!Array.isArray(data.deals) || !data.deals.every(isValidDeal)) return false;
  // "orders" is optional (data before Phase 3 had none).
  const orders = data.orders === undefined ? [] : data.orders;
  if (!Array.isArray(orders) || !orders.every(isValidOrder)) return false;
  return true;
}

/* ---------- The validator ---------- */

export type ValidateResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; reason: string };

/**
  Parse a backup file's text and validate EVERYTHING strictly.
  On any problem, returns { ok: false, reason } and the caller changes
  nothing on the device.
*/
export function validateBackupText(text: string, currentDataVersion: number): ValidateResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: "This file is not a valid backup (not readable JSON)." };
  }

  if (typeof parsed !== "object" || parsed === null) {
    return { ok: false, reason: "This file is not a Kira Kuih backup." };
  }
  const backup = parsed as Record<string, unknown>;

  if (backup.app !== "kira-kuih") {
    return { ok: false, reason: "This file was not made by Kira Kuih." };
  }
  if (backup.backupVersion !== BACKUP_VERSION) {
    return { ok: false, reason: "This backup file format is not supported by this app." };
  }
  if (!isWholeNumber(backup.dataVersion)) {
    return { ok: false, reason: "This backup has no valid data version." };
  }
  if (backup.dataVersion > currentDataVersion) {
    return {
      ok: false,
      reason: "This backup was made by a NEWER version of the app. Please update this app first.",
    };
  }
  if (!isWholeNumber(backup.exportedAt)) {
    return { ok: false, reason: "This backup has no valid save date." };
  }
  if (!isValidData(backup.data)) {
    return { ok: false, reason: "This backup's records are damaged or not in the expected shape." };
  }

  return {
    ok: true,
    backup: {
      app: "kira-kuih",
      backupVersion: backup.backupVersion as number,
      exportedAt: backup.exportedAt as number,
      dataVersion: backup.dataVersion as number,
      data: {
        items: (backup.data as AllData).items,
        deals: (backup.data as AllData).deals,
        orders: (backup.data as AllData).orders ?? [],
      },
    },
  };
}

/** The message shown before replacing: "This backup has X items, ...". */
export function restoreSummary(backup: BackupFile): string {
  const dateWords = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(backup.exportedAt));
  const orders = backup.data.orders?.length ?? 0;
  return `This backup has ${backup.data.items.length} items, ${backup.data.deals.length} deals and ${orders} orders (saved on ${dateWords}).`;
}

/** The version line in Settings > About, e.g. "Version 1.0.0". */
export function aboutVersionLine(): string {
  return `Version ${APP_VERSION}`;
}
