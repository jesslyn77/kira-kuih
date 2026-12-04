/*
  Accounts calculations (pure functions, easy to test).

  Definitions (Phase 4 task):
  - Income of a day = Ah Ma's lines on NON-VOIDED deals dated that day
    (qty x the unit price copied on the deal). Aunty's items never count.
  - Spending of a day = totalCost of NON-VOIDED kuih orders dated that day.
  - Profit = income - spending (cash basis).
  - We always use the record's OWN stored date field (YYYY-MM-DD),
    never a date recomputed from a timestamp.
*/

import type { Deal, KuihOrder, Owner } from "../storage";

/* ---------- Month names and helpers ---------- */

export const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Month key like "2026-12" (month is 0-based like Date). */
export function monthKeyOf(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

/** The month before the given one (January goes back to last December). */
export function previousMonth(year: number, month: number): { year: number; month: number } {
  return month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 };
}

/** Number of days in a month (month is 0-based like Date). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate(); // day 0 of next month = last day
}

/** Weekday of the 1st of the month, 0 = Sunday (our calendar starts Sunday). */
export function firstWeekdayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

/* ---------- Per-deal helpers (Ah Ma's items only) ---------- */

/** Ah Ma's amount in one deal: her lines only, even when Aunty got the cash. */
export function dealAhmaAmount(deal: Deal): number {
  return deal.lines
    .filter((line) => line.owner === "ahma")
    .reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
}

/** True when a deal has at least one Ah Ma line (Aunty-only deals never show). */
export function dealHasAhmaItems(deal: Deal): boolean {
  return deal.lines.some((line) => line.owner === "ahma");
}

/* ---------- Day amounts ---------- */

/** Ah Ma's income for one day (sen). Voided deals are excluded. */
export function incomeOn(deals: Deal[], dateStr: string): number {
  return deals
    .filter((d) => !d.voided && d.date === dateStr)
    .reduce((sum, d) => sum + dealAhmaAmount(d), 0);
}

/** Spending for one day (sen). Voided orders are excluded. */
export function spendingOn(orders: KuihOrder[], dateStr: string): number {
  return orders
    .filter((o) => !o.voided && o.date === dateStr)
    .reduce((sum, o) => sum + o.totalCost, 0);
}

export interface DayAmounts {
  income: number; // sen
  spending: number; // sen
}

/** Income and spending of one day, from the stored date field. */
export function dayAmounts(deals: Deal[], orders: KuihOrder[], dateStr: string): DayAmounts {
  return { income: incomeOn(deals, dateStr), spending: spendingOn(orders, dateStr) };
}

/* ---------- Month summary (dashboard + calendar) ---------- */

export interface MonthSummary {
  year: number;
  month: number; // 0-based
  income: number; // sen, non-voided Ah Ma lines this month
  spending: number; // sen, non-voided orders this month
  profit: number; // income - spending (negative = loss)
  customers: number; // non-voided deals that include Ah Ma items
  bestSeller: string | null; // Ah Ma item with the highest quantity sold, or null
  /** Amounts per day key (YYYY-MM-DD), only days with any activity. */
  days: Record<string, DayAmounts>;
  /** True when ANY deal or order is dated this month (voided included). */
  hasRecords: boolean;
}

export function summarizeMonth(
  deals: Deal[],
  orders: KuihOrder[],
  year: number,
  month: number,
): MonthSummary {
  const prefix = monthKeyOf(year, month);

  const monthDeals = deals.filter((d) => d.date.startsWith(prefix));
  const monthOrders = orders.filter((o) => o.date.startsWith(prefix));

  let income = 0;
  let spending = 0;
  let customers = 0;
  const days: Record<string, DayAmounts> = {};

  // Oldest first so the day totals and best seller are built in a stable order.
  const sortedDeals = monthDeals
    .slice()
    .sort((a, b) => a.timestamp - b.timestamp);

  for (const deal of sortedDeals) {
    if (!dealHasAhmaItems(deal)) continue; // Aunty-only deals never count
    if (deal.voided) continue; // voided deals count as records, not money
    customers += 1; // a deal with Ah Ma items = one of Ah Ma's customers
    const amount = dealAhmaAmount(deal);
    income += amount;
    const day = days[deal.date] ?? { income: 0, spending: 0 };
    day.income += amount;
    days[deal.date] = day;
  }

  for (const order of monthOrders) {
    if (order.voided) continue;
    spending += order.totalCost;
    const day = days[order.date] ?? { income: 0, spending: 0 };
    day.spending += order.totalCost;
    days[order.date] = day;
  }

  // Best seller from NON-VOIDED deals only (the map above included voided).
  const soldQty = new Map<string, number>();
  for (const deal of sortedDeals) {
    if (deal.voided) continue;
    for (const line of deal.lines) {
      if (line.owner !== "ahma") continue;
      soldQty.set(line.itemName, (soldQty.get(line.itemName) ?? 0) + line.qty);
    }
  }
  let bestSeller: string | null = null;
  let bestQty = 0;
  for (const [name, qty] of soldQty) {
    if (qty > bestQty) {
      bestSeller = name;
      bestQty = qty;
    }
  }

  return {
    year,
    month,
    income,
    spending,
    profit: income - spending,
    customers,
    bestSeller,
    days,
    hasRecords: monthDeals.length > 0 || monthOrders.length > 0,
  };
}

/* ---------- Change vs last month ---------- */

export interface MonthChange {
  kind: "noData" | "percent" | "ringgit";
  text: string; // ready to show, e.g. "+12.5% vs Nov"
}

/*
  The change of PROFIT versus the previous month:
  - No records at all last month -> "No data for Nov".
  - Last month's profit greater than zero -> the % change (one decimal).
  - Otherwise (zero or a loss) -> the RM difference in profit, "-" for the %.
  We never divide by zero: the % path only runs when last profit > 0.
*/
export function changeVsLastMonth(
  current: MonthSummary,
  previous: MonthSummary,
  prevShortName: string,
): MonthChange {
  if (!previous.hasRecords) {
    return { kind: "noData", text: `No data for ${prevShortName}` };
  }
  if (previous.profit > 0) {
    const pct = ((current.profit - previous.profit) / previous.profit) * 100;
    const rounded = Math.round(pct * 10) / 10;
    const sign = rounded < 0 ? "-" : "+";
    return {
      kind: "percent",
      text: `${sign}${Math.abs(rounded).toFixed(1)}% vs ${prevShortName}`,
    };
  }
  const diff = current.profit - previous.profit;
  return { kind: "ringgit", text: `RM ${signedRm(diff)} vs ${prevShortName}` };
}

/** "+120.00" / "-50.00" — signed RM text for the RM-difference line. */
function signedRm(sen: number): string {
  const sign = sen < 0 ? "-" : "+";
  const abs = Math.abs(sen);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/* ---------- Calendar day boxes ---------- */

/*
  Compact money for the day boxes: "320" when there are no sen,
  "62.20" when there are. The + / - sign is added by the screen.
*/
export function formatCompact(sen: number): string {
  const abs = Math.abs(sen);
  const senPart = abs % 100;
  if (senPart === 0) return `${abs / 100}`;
  return `${Math.floor(abs / 100)}.${String(senPart).padStart(2, "0")}`;
}

/* ---------- All records list (with filters) ---------- */

/*
  One row in the "All records" list. Only deals WITH Ah Ma items become
  sales rows; Aunty-only deals never appear in Accounts.
  amount = Ah Ma's amount (sale) or the total cost (order), in sen.
*/
export interface AccountRecord {
  kind: "sale" | "order";
  id: string;
  timestamp: number;
  date: string; // the record's own stored date
  voided: boolean;
  isSample?: boolean; // true for sample records (SAMPLE tag in the list)
  paidTo: Owner | null; // sales only
  items: { name: string; qty: number }[];
  amount: number; // sen
}

/** All records, newest first. Voided records stay (marked in the list). */
export function allRecords(deals: Deal[], orders: KuihOrder[]): AccountRecord[] {
  const sales: AccountRecord[] = deals
    .filter(dealHasAhmaItems)
    .map((deal) => ({
      kind: "sale" as const,
      id: deal.id,
      timestamp: deal.timestamp,
      date: deal.date,
      voided: deal.voided,
      isSample: deal.isSample,
      paidTo: deal.paidTo,
      items: deal.lines
        .filter((line) => line.owner === "ahma")
        .map((line) => ({ name: line.itemName, qty: line.qty })),
      amount: dealAhmaAmount(deal),
    }));
  const orderRecords: AccountRecord[] = orders.map((order) => ({
      kind: "order" as const,
      id: order.id,
      timestamp: order.timestamp,
      date: order.date,
      voided: order.voided,
      isSample: order.isSample,
      paidTo: null,
    items: order.lines.map((line) => ({ name: line.itemName, qty: line.qty })),
    amount: order.totalCost,
  }));
  return [...sales, ...orderRecords].sort((a, b) => b.timestamp - a.timestamp);
}

export interface RecordFilters {
  from: string; // "" = no filter (YYYY-MM-DD otherwise)
  to: string; // "" = no filter
  type: "all" | "sales" | "orders";
  itemName: string; // case-insensitive search text
  paidTo: "all" | "ahma" | "aunty"; // applies to SALES only
}

/** Apply the filters. Empty strings mean "no filter". Instant, no clicks needed. */
export function filterRecords(
  records: AccountRecord[],
  filters: RecordFilters,
): AccountRecord[] {
  const search = filters.itemName.trim().toLowerCase();
  return records.filter((r) => {
    if (filters.type === "sales" && r.kind !== "sale") return false;
    if (filters.type === "orders" && r.kind !== "order") return false;
    if (filters.from !== "" && r.date < filters.from) return false;
    if (filters.to !== "" && r.date > filters.to) return false;
    if (search !== "" && !r.items.some((it) => it.name.toLowerCase().includes(search))) {
      return false;
    }
    // "Paid to" is a SALES filter (orders never have a paid-to), so picking
    // Ah Ma or Aunty shows only the sales that match. Orders are hidden then.
    if (filters.paidTo !== "all" && r.paidTo !== filters.paidTo) {
      return false;
    }
    return true;
  });
}

export interface RecordsTotals {
  income: number; // sen, non-voided sales
  spending: number; // sen, non-voided orders
  profit: number; // income - spending
}

/** Totals for the filtered records. Voided rows are excluded. */
export function recordsTotals(records: AccountRecord[]): RecordsTotals {
  let income = 0;
  let spending = 0;
  for (const r of records) {
    if (r.voided) continue;
    if (r.kind === "sale") income += r.amount;
    else spending += r.amount;
  }
  return { income, spending, profit: income - spending };
}
