/*
  Tests for the Accounts calculations (Phase 4).

  Cases asked for in the task:
  - a month with known deals and orders,
  - a voided deal,
  - a deal with only Aunty items,
  - a month with no data,
  - a month with a loss.
  Plus the change-vs-last-month rules and the All-records filters.
*/

import { describe, expect, it } from "vitest";
import type { Deal, DealLine, KuihOrder, OrderLine } from "../storage";
import {
  allRecords,
  changeVsLastMonth,
  dealAhmaAmount,
  dayAmounts,
  filterRecords,
  formatCompact,
  incomeOn,
  recordsTotals,
  spendingOn,
  summarizeMonth,
  type AccountRecord,
} from "./accounts";

/* Small builders so every test is easy to read. */

function line(itemId: string, itemName: string, owner: "ahma" | "aunty", qty: number, unitPrice: number): DealLine {
  return { itemId, itemName, owner, qty, unitPrice, unitCost: 0 };
}

function deal(date: string, timestamp: number, paidTo: "ahma" | "aunty", lines: DealLine[], voided = false): Deal {
  return { id: `d-${date}-${timestamp}`, timestamp, date, paidTo, voided, lines };
}

function order(date: string, timestamp: number, lines: OrderLine[], voided = false): KuihOrder {
  const totalCost = lines.reduce((sum, l) => sum + l.qty * l.unitCost, 0);
  return { id: `o-${date}-${timestamp}`, timestamp, date, voided, lines, totalCost };
}

/* November 2026 starts on a Sunday, which makes weekday maths easy. */
const NOV = { year: 2026, month: 10 }; // month is 0-based: 10 = November

/* The known month: three deal days and two order days in November 2026. */
function knownMonth() {
  const deals: Deal[] = [
    // 1 Nov, one customer, Ah Ma kuih RM 6.20 + Aunty mee hun RM 3.00.
    deal("2026-11-01", 1000, "aunty", [
      line("k1", "kuih 1", "ahma", 2, 155),
      line("m1", "mee hun", "aunty", 1, 300),
    ]),
    // 10 Nov, one customer, only Ah Ma items, RM 3.00.
    deal("2026-11-10", 2000, "ahma", [line("k2", "kuih 2", "ahma", 1, 300)]),
    // 20 Nov, AUNTY-ONLY deal (never counted in Accounts).
    deal("2026-11-20", 3000, "aunty", [line("m1", "mee hun", "aunty", 2, 300)]),
    // 25 Nov, VOIDED deal with Ah Ma items (a record, but no money).
    deal("2026-11-25", 4000, "ahma", [line("k1", "kuih 1", "ahma", 1, 155)], true),
    // 30 Nov, another customer for the best-seller count: 3 x kuih 1.
    deal("2026-11-30", 5000, "ahma", [line("k1", "kuih 1", "ahma", 3, 155)]),
  ];
  const orders: KuihOrder[] = [
    // 2 Nov: spent RM 1.80.
    order("2026-11-02", 1500, [{ itemId: "k1", itemName: "kuih 1", qty: 9, unitCost: 20 }]),
    // 25 Nov: VOIDED order of RM 5.00 (excluded everywhere).
    order("2026-11-25", 4100, [{ itemId: "k2", itemName: "kuih 2", qty: 5, unitCost: 100 }], true),
  ];
  return { deals, orders };
}

describe("day amounts (income and spending by the stored date)", () => {
  const { deals, orders } = knownMonth();

  it("the mixed Aunty-paid deal still counts Ah Ma's lines as her income", () => {
    // 1 Nov: Ah Ma earned 2 x 155 = 310 sen even though Aunty got the cash.
    expect(dayAmounts(deals, orders, "2026-11-01")).toEqual({ income: 310, spending: 0 });
    expect(incomeOn(deals, "2026-11-01")).toBe(310);
  });

  it("spending uses the order's own date field and skips voided orders", () => {
    expect(spendingOn(orders, "2026-11-02")).toBe(180);
    expect(spendingOn(orders, "2026-11-25")).toBe(0);
  });

  it("a day with a voided deal and a voided order shows zeros", () => {
    expect(dayAmounts(deals, orders, "2026-11-25")).toEqual({ income: 0, spending: 0 });
  });

  it("a day with no activity at all shows zeros", () => {
    expect(dayAmounts(deals, orders, "2026-11-15")).toEqual({ income: 0, spending: 0 });
  });

  it("Ah Ma's amount in one deal ignores Aunty's lines", () => {
    const mixed = deals[0];
    expect(dealAhmaAmount(mixed)).toBe(310);
  });
});

describe("month summary (the known month)", () => {
  const { deals, orders } = knownMonth();
  const s = summarizeMonth(deals, orders, NOV.year, NOV.month);

  it("income, spending and profit", () => {
    // Income: 310 + 300 + 465 (the voided deal does not count) = 1075.
    expect(s.income).toBe(1075);
    // Spending: 180 (the voided order does not count).
    expect(s.spending).toBe(180);
    expect(s.profit).toBe(1075 - 180);
  });

  it("customers counts non-voided deals with Ah Ma items only", () => {
    // 1 Nov, 10 Nov, 30 Nov have Ah Ma items. The Aunty-only deal and the
    // voided deal never count. 3 customers.
    expect(s.customers).toBe(3);
  });

  it("best seller is the Ah Ma item with the highest quantity sold", () => {
    // kuih 1: 2 (1 Nov) + 3 (30 Nov) = 5. The voided 1 does not count.
    // kuih 2: 1. So the best seller is kuih 1.
    expect(s.bestSeller).toBe("kuih 1");
  });

  it("day boxes only exist for days with non-voided money", () => {
    expect(Object.keys(s.days).sort()).toEqual(["2026-11-01", "2026-11-02", "2026-11-10", "2026-11-30"]);
    expect(s.days["2026-11-01"]).toEqual({ income: 310, spending: 0 });
    expect(s.days["2026-11-02"]).toEqual({ income: 0, spending: 180 });
  });

  it("voided and Aunty-only records still count as 'data for the month'", () => {
    expect(s.hasRecords).toBe(true);
  });
});

describe("a month with no data", () => {
  const { deals, orders } = knownMonth();
  const s = summarizeMonth(deals, orders, 2026, 7); // August 2026: nothing

  it("shows zeros, no best seller, no day boxes, no records", () => {
    expect(s.income).toBe(0);
    expect(s.spending).toBe(0);
    expect(s.profit).toBe(0);
    expect(s.customers).toBe(0);
    expect(s.bestSeller).toBeNull();
    expect(s.days).toEqual({});
    expect(s.hasRecords).toBe(false);
  });
});

describe("a month with a loss", () => {
  it("profit is negative when spending is bigger than income", () => {
    const deals = [deal("2026-09-05", 1000, "ahma", [line("k1", "kuih 1", "ahma", 1, 100)])];
    const orders = [
      order("2026-09-06", 2000, [{ itemId: "k1", itemName: "kuih 1", qty: 20, unitCost: 100 }]),
    ];
    const s = summarizeMonth(deals, orders, 2026, 8); // September 2026
    expect(s.income).toBe(100);
    expect(s.spending).toBe(2000);
    expect(s.profit).toBe(-1900);
  });
});

describe("change vs last month", () => {
  const prevName = "Oct";

  it("says 'No data for Oct' when last month has no records at all", () => {
    const current = summarizeMonth([], [], NOV.year, NOV.month);
    const previous = summarizeMonth([], [], 2026, 9); // October: empty
    expect(changeVsLastMonth(current, previous, prevName)).toEqual({
      kind: "noData",
      text: "No data for Oct",
    });
  });

  it("shows a % change (one decimal) when last month's profit was positive", () => {
    // Last month profit 1000, this month 1125 -> +12.5%.
    const previous = summarizeMonth(
      [deal("2026-10-01", 1000, "ahma", [line("k1", "kuih 1", "ahma", 10, 100)])],
      [],
      2026, 9,
    );
    const current = summarizeMonth(
      [deal("2026-11-01", 2000, "ahma", [line("k1", "kuih 1", "ahma", 3, 375)])],
      [],
      NOV.year, NOV.month,
    );
    expect(changeVsLastMonth(current, previous, prevName)).toEqual({
      kind: "percent",
      text: "+12.5% vs Oct",
    });
  });

  it("shows a negative % when profit fell", () => {
    // Last month profit 1000, this month 920 -> -8.0%.
    const previous = summarizeMonth(
      [deal("2026-10-01", 1000, "ahma", [line("k1", "kuih 1", "ahma", 10, 100)])],
      [],
      2026, 9,
    );
    const current = summarizeMonth(
      [deal("2026-11-01", 2000, "ahma", [line("k1", "kuih 1", "ahma", 1, 920)])],
      [],
      NOV.year, NOV.month,
    );
    expect(changeVsLastMonth(current, previous, prevName)).toEqual({
      kind: "percent",
      text: "-8.0% vs Oct",
    });
  });

  it("shows the RM difference when last month's profit was zero", () => {
    // Last month: no records at all? No — has records but zero profit
    // (an order exactly equal to income, so profit = 0, not > 0).
    const previous = summarizeMonth(
      [deal("2026-10-01", 1000, "ahma", [line("k1", "kuih 1", "ahma", 2, 100)])],
      [order("2026-10-02", 1100, [{ itemId: "k1", itemName: "kuih 1", qty: 2, unitCost: 100 }])],
      2026, 9,
    );
    expect(previous.hasRecords).toBe(true);
    expect(previous.profit).toBe(0);
    const current = summarizeMonth(
      [deal("2026-11-01", 2000, "ahma", [line("k1", "kuih 1", "ahma", 3, 700)])],
      [],
      NOV.year, NOV.month,
    );
    // Current profit 2100, previous 0 -> +2100.00 RM difference.
    expect(changeVsLastMonth(current, previous, prevName)).toEqual({
      kind: "ringgit",
      text: "RM +21.00 vs Oct",
    });
  });

  it("shows the RM difference when last month had a loss", () => {
    // Last month: income 100, spending 500 -> loss of 400 (not positive).
    const previous = summarizeMonth(
      [deal("2026-10-01", 1000, "ahma", [line("k1", "kuih 1", "ahma", 1, 100)])],
      [order("2026-10-02", 1100, [{ itemId: "k1", itemName: "kuih 1", qty: 5, unitCost: 100 }])],
      2026, 9,
    );
    expect(previous.profit).toBe(-400);
    const current = summarizeMonth(
      [deal("2026-11-01", 2000, "ahma", [line("k1", "kuih 1", "ahma", 1, 100)])],
      [],
      NOV.year, NOV.month,
    );
    // Current profit 100, previous -400 -> RM +5.00 difference.
    expect(changeVsLastMonth(current, previous, prevName)).toEqual({
      kind: "ringgit",
      text: "RM +5.00 vs Oct",
    });
  });

  it("never divides by zero: a % is only used when last profit > 0", () => {
    // Last month: spending only (an order), so profit is negative, not > 0.
    const previous = summarizeMonth(
      [],
      [order("2026-10-01", 1000, [{ itemId: "k1", itemName: "kuih 1", qty: 1, unitCost: 100 }])],
      2026, 9,
    );
    expect(previous.profit).toBe(-100);
    const current = summarizeMonth([], [], NOV.year, NOV.month);
    expect(changeVsLastMonth(current, previous, prevName).kind).toBe("ringgit");
  });
});

describe("compact money for the day boxes", () => {
  it("hides sen when they are zero and shows them when they are not", () => {
    expect(formatCompact(32000)).toBe("320");
    expect(formatCompact(6220)).toBe("62.20");
    expect(formatCompact(620)).toBe("6.20");
    expect(formatCompact(5)).toBe("0.05");
    expect(formatCompact(0)).toBe("0");
  });
});

describe("All records list", () => {
  const { deals, orders } = knownMonth();

  it("is newest first and skips Aunty-only deals", () => {
    const records = allRecords(deals, orders);
    // 5 deals + 2 orders, minus the 1 Aunty-only deal = 6 records.
    expect(records).toHaveLength(6);
    // Newest first by timestamp: order 4100 < deal 5000.
    expect(records[0].id).toBe("d-2026-11-30-5000");
    // Timestamps never increase as we go down the list.
    for (let i = 1; i < records.length; i++) {
      expect(records[i - 1].timestamp).toBeGreaterThanOrEqual(records[i].timestamp);
    }
    // The Aunty-only deal (d-2026-11-20) never appears.
    expect(records.some((r) => r.id === "d-2026-11-20-3000")).toBe(false);
  });

  it("a sale row keeps only Ah Ma's items, her amount and paidTo", () => {
    const records = allRecords(deals, orders);
    const mixed = records.find((r) => r.id === "d-2026-11-01-1000") as AccountRecord;
    expect(mixed.kind).toBe("sale");
    expect(mixed.items).toEqual([{ name: "kuih 1", qty: 2 }]);
    expect(mixed.amount).toBe(310);
    expect(mixed.paidTo).toBe("aunty");
  });

  it("an order row keeps items and the total cost", () => {
    const records = allRecords(deals, orders);
    const first = records.find((r) => r.id === "o-2026-11-02-1500") as AccountRecord;
    expect(first.items).toEqual([{ name: "kuih 1", qty: 9 }]);
    expect(first.amount).toBe(180);
    expect(first.paidTo).toBeNull();
  });

  it("voided records stay in the list but not in the totals", () => {
    const records = allRecords(deals, orders);
    const voidedDeal = records.find((r) => r.id === "d-2026-11-25-4000") as AccountRecord;
    expect(voidedDeal.voided).toBe(true);
    const voidedOrder = records.find((r) => r.id === "o-2026-11-25-4100") as AccountRecord;
    expect(voidedOrder.voided).toBe(true);
    // Totals: income 310+300+465, spending 180; voided rows excluded.
    const totals = recordsTotals(records);
    expect(totals).toEqual({ income: 1075, spending: 180, profit: 895 });
  });
});

describe("All records filters", () => {
  const { deals, orders } = knownMonth();
  const records = allRecords(deals, orders);
  const noFilters = { from: "", to: "", type: "all", itemName: "", paidTo: "all" } as const;

  it("no filters: everything shows", () => {
    expect(filterRecords(records, noFilters)).toHaveLength(6);
  });

  it("type filter: sales only or orders only", () => {
    const sales = filterRecords(records, { ...noFilters, type: "sales" });
    expect(sales.every((r) => r.kind === "sale")).toBe(true);
    expect(sales).toHaveLength(4);
    const onlyOrders = filterRecords(records, { ...noFilters, type: "orders" });
    expect(onlyOrders.every((r) => r.kind === "order")).toBe(true);
    expect(onlyOrders).toHaveLength(2);
  });

  it("date range filter", () => {
    const ranged = filterRecords(records, { ...noFilters, from: "2026-11-02", to: "2026-11-25" });
    // 2 Nov order (from is inclusive), 10 Nov deal, 25 Nov voided deal+order.
    // The 20 Nov Aunty-only deal is already gone from the records list.
    expect(ranged.map((r) => r.date).sort()).toEqual([
      "2026-11-02",
      "2026-11-10",
      "2026-11-25",
      "2026-11-25",
    ]);
  });

  it("item name search is case-insensitive and matches part of a name", () => {
    const hits = filterRecords(records, { ...noFilters, itemName: "KUIH 2" });
    // The 10 Nov deal and the voided 25 Nov order have kuih 2.
    expect(hits.map((r) => r.id)).toContain("d-2026-11-10-2000");
    expect(hits.map((r) => r.id)).toContain("o-2026-11-25-4100");
  });

  it("paid-to filter applies to SALES only (orders have no paid-to and hide)", () => {
    const auntyPaid = filterRecords(records, { ...noFilters, paidTo: "aunty" });
    // Only the 1 Nov mixed deal was paid to Aunty; the Aunty-only deal is
    // gone and orders have no paid-to, so they hide too.
    expect(auntyPaid.map((r) => r.id)).toEqual(["d-2026-11-01-1000"]);
    const ahmaPaid = filterRecords(records, { ...noFilters, paidTo: "ahma" });
    expect(ahmaPaid.every((r) => r.paidTo === "ahma")).toBe(true);
    expect(ahmaPaid).toHaveLength(3);
  });

  it("combined filters: sales, kuih 1, paid to Ah Ma", () => {
    const hits = filterRecords(records, {
      ...noFilters,
      type: "sales",
      itemName: "kuih 1",
      paidTo: "ahma",
    });
    // Only the 30 Nov deal (3 x kuih 1, paid to Ah Ma). The 1 Nov kuih 1
    // deal was paid to Aunty; the 25 Nov kuih 1 deal is voided but still
    // matches the FILTERS (void only affects totals, not visibility).
    expect(hits.map((r) => r.id).sort()).toEqual(["d-2026-11-25-4000", "d-2026-11-30-5000"]);
  });
});
