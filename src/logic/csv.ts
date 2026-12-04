/*
  CSV export (pure functions, easy to test).

  Two files, one row per deal line / order line:
  - kira-kuih-sales-YYYY-MM-DD.csv   (one row per DEAL line)
  - kira-kuih-orders-YYYY-MM-DD.csv  (one row per ORDER line)

  Rules (task point 5):
  - UTF-8 with a BOM at the front, so Excel reads it correctly
  - values escaped properly (commas, quotes, new lines)
  - dot decimals; money as "12.50" (RM, 2 decimals)
  - status: OK or VOID; sample: yes or no

  The BOM is added here (in logic) so the tests can check it and the
  screen code just writes one string.
*/

import type { Deal, KuihOrder } from "../storage";

/*
  RM amount as CSV text: "12.50". We build it from sen ourselves instead
  of formatMoney so the cell has no "RM " prefix (cleaner in Excel).
*/
function rmText(sen: number): string {
  const abs = Math.abs(sen);
  const sign = sen < 0 ? "-" : "";
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** Escape one CSV cell: quotes doubled; value wrapped in quotes only when needed. */
export function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** The BOM (byte order mark) that makes Excel open UTF-8 CSVs correctly. */
export const CSV_BOM = "\uFEFF";

/** Join a row's cells into one CSV line. */
function csvRow(cells: (string | number)[]): string {
  return cells.map((cell) => csvCell(String(cell))).join(",");
}

/** Local date "HH:MM" 24-hour text for the CSV (not the 12-hour display time). */
function csvTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
  Build the sales CSV text (with BOM).
  One row per deal LINE, so a mixed deal produces one row per item.
*/
export function buildSalesCsv(deals: Deal[]): string {
  const header = [
    "date", "time", "deal_id", "paid_to", "owner", "item", "qty",
    "unit_price_rm", "line_total_rm", "status", "sample",
  ];
  const rows: string[] = [csvRow(header)];
  // Oldest first so the file reads like the morning went.
  const sorted = deals.slice().sort((a, b) => a.timestamp - b.timestamp);
  for (const deal of sorted) {
    for (const line of deal.lines) {
      rows.push(
        csvRow([
          deal.date,
          csvTime(deal.timestamp),
          deal.id,
          deal.paidTo,
          line.owner,
          line.itemName,
          line.qty,
          rmText(line.unitPrice),
          rmText(line.qty * line.unitPrice),
          deal.voided ? "VOID" : "OK",
          deal.isSample ? "yes" : "no",
        ]),
      );
    }
  }
  return CSV_BOM + rows.join("\r\n");
}

/** Build the orders CSV text (with BOM). One row per order LINE. */
export function buildOrdersCsv(orders: KuihOrder[]): string {
  const header = [
    "date", "time", "order_id", "item", "qty", "unit_cost_rm",
    "line_total_rm", "status", "sample",
  ];
  const rows: string[] = [csvRow(header)];
  const sorted = orders.slice().sort((a, b) => a.timestamp - b.timestamp);
  for (const order of sorted) {
    for (const line of order.lines) {
      rows.push(
        csvRow([
          order.date,
          csvTime(order.timestamp),
          order.id,
          line.itemName,
          line.qty,
          rmText(line.unitCost),
          rmText(line.qty * line.unitCost),
          order.voided ? "VOID" : "OK",
          order.isSample ? "yes" : "no",
        ]),
      );
    }
  }
  return CSV_BOM + rows.join("\r\n");
}
