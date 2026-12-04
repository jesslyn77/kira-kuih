/*
  Phase 5 tests: sample data, backup round-trip, strict validator,
  CSV export (BOM + escaping). Everything uses the ONE date helper
  (formatDate) for dates, never a hand-built string.
*/

import { describe, it, expect } from "vitest";
import { formatDate } from "./dates";
import { buildSampleData, hasSampleRecords, mergeSampleData, removeSampleData, countSampleRecords } from "./sampleData";
import { buildBackup, backupToJson, validateBackupText, restoreSummary } from "./backup";
import { buildSalesCsv, buildOrdersCsv, csvCell, CSV_BOM } from "./csv";
import { currentDataVersion, type AllData, type Deal } from "../storage";

/* A fixed "today" for the pure tests (the screens pass the real one). */
const TODAY = "2026-12-04";

describe("sample data", () => {
  const sample = buildSampleData(TODAY);

  it("is deterministic: building twice gives identical data", () => {
    const again = buildSampleData(TODAY);
    expect(again).toEqual(sample);
  });

  it("every record and item is marked isSample with a sample- id", () => {
    for (const item of sample.items) {
      expect(item.isSample).toBe(true);
      expect(item.id.startsWith("sample-")).toBe(true);
    }
    for (const deal of sample.deals) {
      expect(deal.isSample).toBe(true);
      expect(deal.id.startsWith("sample-")).toBe(true);
    }
    for (const order of sample.orders ?? []) {
      expect(order.isSample).toBe(true);
      expect(order.id.startsWith("sample-")).toBe(true);
    }
  });

  it("has 5 Ah Ma kuih and 4 Aunty items with the expected names", () => {
    const ahma = sample.items.filter((i) => i.owner === "ahma");
    const aunty = sample.items.filter((i) => i.owner === "aunty");
    expect(ahma.length).toBe(5);
    expect(aunty.length).toBe(4);
    const names = sample.items.map((i) => i.name);
    for (const expected of [
      "Ang ku kuih", "Curry puff", "Kuih talam", "Kuih lapis", "Onde-onde",
      "Mee hun", "Add prawns", "Add veg", "Add egg",
    ]) {
      expect(names).toContain(expected);
    }
    // Aunty items always cost 0.
    for (const item of aunty) expect(item.cost).toBe(0);
  });

  it("covers 14 days ending TODAY, skipping one day per week, never today", () => {
    const dateKeys = new Set(sample.deals.map((d) => d.date));
    expect(dateKeys.has(TODAY)).toBe(true); // TODAY always has deals
    // 14 calendar days minus skipped Sundays (1-2 in the window) = 12-13 days.
    expect(dateKeys.size).toBeGreaterThanOrEqual(12);
    expect(dateKeys.size).toBeLessThanOrEqual(13);
    // All dates end on or before TODAY.
    for (const key of dateKeys) expect(key <= TODAY).toBe(true);
  });

  it("each selling day has 12-20 deals between 06:30 and 10:30", () => {
    const byDay = new Map<string, Deal[]>();
    for (const deal of sample.deals) {
      const list = byDay.get(deal.date) ?? [];
      list.push(deal);
      byDay.set(deal.date, list);
    }
    for (const [, list] of byDay) {
      expect(list.length).toBeGreaterThanOrEqual(12);
      expect(list.length).toBeLessThanOrEqual(20);
      for (const deal of list) {
        const hour = new Date(deal.timestamp).getHours();
        const minute = new Date(deal.timestamp).getMinutes();
        const morning = hour * 60 + minute;
        expect(morning).toBeGreaterThanOrEqual(6 * 60 + 30);
        expect(morning).toBeLessThanOrEqual(10 * 60 + 30);
      }
    }
  });

  it("has exactly 2 voided deals and 1 voided order", () => {
    expect(sample.deals.filter((d) => d.voided).length).toBe(2);
    expect((sample.orders ?? []).filter((o) => o.voided).length).toBe(1);
  });

  it("about a quarter of non-voided deals are paid to Aunty", () => {
    const real = sample.deals.filter((d) => !d.voided);
    const auntyPaid = real.filter((d) => d.paidTo === "aunty").length;
    const share = auntyPaid / real.length;
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.4);
  });

  it("the month has an overall positive profit with one small-loss day", () => {
    const incomePerDay = new Map<string, number>();
    for (const deal of sample.deals) {
      if (deal.voided) continue;
      const amount = deal.lines
        .filter((l) => l.owner === "ahma")
        .reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
      incomePerDay.set(deal.date, (incomePerDay.get(deal.date) ?? 0) + amount);
    }
    const spendingPerDay = new Map<string, number>();
    for (const order of sample.orders ?? []) {
      if (order.voided) continue;
      spendingPerDay.set(order.date, (spendingPerDay.get(order.date) ?? 0) + order.totalCost);
    }
    let totalProfit = 0;
    let lossDays = 0;
    const days = new Set([...incomePerDay.keys(), ...spendingPerDay.keys()]);
    for (const day of days) {
      const profit = (incomePerDay.get(day) ?? 0) - (spendingPerDay.get(day) ?? 0);
      totalProfit += profit;
      if (profit < 0) lossDays += 1;
    }
    expect(totalProfit).toBeGreaterThan(0);
    expect(lossDays).toBe(1);
  });

  it("TODAY has several deals so Selling and Cash check show amounts", () => {
    const todayDeals = sample.deals.filter((d) => d.date === TODAY && !d.voided);
    expect(todayDeals.length).toBeGreaterThanOrEqual(3);
    const earned = todayDeals
      .flatMap((d) => d.lines)
      .filter((l) => l.owner === "ahma")
      .reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
    expect(earned).toBeGreaterThan(0);
    const cash = todayDeals.reduce(
      (sum, d) => sum + d.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0),
      0,
    );
    expect(cash).toBeGreaterThan(0);
  });

  it("lines carry COPIES of prices and costs like real records", () => {
    for (const deal of sample.deals.slice(0, 20)) {
      for (const line of deal.lines) {
        const item = sample.items.find((i) => i.id === line.itemId)!;
        expect(line.unitPrice).toBe(item.price);
        expect(line.unitCost).toBe(item.cost);
        expect(line.itemName).toBe(item.name);
        expect(line.qty).toBeGreaterThanOrEqual(1);
        expect(line.qty).toBeLessThanOrEqual(999);
      }
    }
  });

  it("removeSampleData deletes only sample records and leaves real data untouched", () => {
    const real: AllData = {
      items: [
        { id: "real-item-1", owner: "ahma", name: "Real kuih", price: 100, cost: 50, sortOrder: 1 },
      ],
      deals: [
        {
          id: "real-deal-1",
          timestamp: 1,
          date: TODAY,
          paidTo: "ahma",
          voided: false,
          lines: [
            { itemId: "real-item-1", itemName: "Real kuih", owner: "ahma", qty: 2, unitPrice: 100, unitCost: 50 },
          ],
        },
      ],
      orders: [
        {
          id: "real-order-1",
          timestamp: 2,
          date: TODAY,
          voided: false,
          lines: [{ itemId: "real-item-1", itemName: "Real kuih", qty: 5, unitCost: 50 }],
          totalCost: 250,
        },
      ],
    };
    const mixed = mergeSampleData(real, sample);
    expect(hasSampleRecords(mixed)).toBe(true);
    expect(countSampleRecords(mixed)).toBe(
      sample.items.length + sample.deals.length + (sample.orders ?? []).length,
    );
    const cleaned = removeSampleData(mixed);
    // Real data is exactly what it was (deep equality).
    expect(cleaned.items).toEqual(real.items);
    expect(cleaned.deals).toEqual(real.deals);
    expect(cleaned.orders).toEqual(real.orders);
    expect(hasSampleRecords(cleaned)).toBe(false);
  });
});

describe("backup export and restore", () => {
  const sample = buildSampleData(TODAY);
  const backup = buildBackup(sample, currentDataVersion(), 1764800000000);
  const json = backupToJson(backup);

  it("has the right shape: app name, versions, exportedAt, data", () => {
    expect(backup.app).toBe("kira-kuih");
    expect(backup.backupVersion).toBe(1);
    expect(backup.dataVersion).toBe(currentDataVersion());
    expect(backup.exportedAt).toBe(1764800000000);
    expect(backup.data).toEqual(sample);
  });

  it("a valid backup validates and gives identical data after restore", () => {
    const result = validateBackupText(json, currentDataVersion());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.backup.data).toEqual(sample);
      expect(restoreSummary(result.backup)).toContain(
        `${sample.items.length} items, ${sample.deals.length} deals`,
      );
    }
  });

  it("rejects broken JSON", () => {
    const result = validateBackupText("{not json", currentDataVersion());
    expect(result.ok).toBe(false);
  });

  it("rejects a file from another app", () => {
    const result = validateBackupText('{"app":"other"}', currentDataVersion());
    expect(result.ok).toBe(false);
  });

  it("rejects a newer data version", () => {
    const newer = JSON.stringify({ ...backup, dataVersion: currentDataVersion() + 1 });
    const result = validateBackupText(newer, currentDataVersion());
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.reason).toContain("NEWER");
  });

  it("rejects missing fields (deal without paidTo)", () => {
    const broken = structuredClone(backup);
    const deal = { ...broken.data.deals[0] } as Record<string, unknown>;
    delete deal.paidTo;
    broken.data = { ...broken.data, deals: [deal as unknown as Deal] };
    const result = validateBackupText(JSON.stringify(broken), currentDataVersion());
    expect(result.ok).toBe(false);
  });

  it("rejects wrong types (price as text)", () => {
    const broken = structuredClone(backup);
    const item = { ...broken.data.items[0], price: "150" } as unknown as (typeof broken.data.items)[0];
    broken.data = { ...broken.data, items: [item] };
    const result = validateBackupText(JSON.stringify(broken), currentDataVersion());
    expect(result.ok).toBe(false);
  });

  it("rejects money that is not whole sen (floating-point sen)", () => {
    const broken = structuredClone(backup);
    const item = { ...broken.data.items[0], price: 15.5 } as unknown as (typeof broken.data.items)[0];
    broken.data = { ...broken.data, items: [item] };
    const result = validateBackupText(JSON.stringify(broken), currentDataVersion());
    expect(result.ok).toBe(false);
  });

  it("rejects a bad date (not YYYY-MM-DD) and an impossible date (30 Feb)", () => {
    const broken1 = structuredClone(backup);
    broken1.data = {
      ...broken1.data,
      deals: [{ ...broken1.data.deals[0], date: "04-12-2026" }],
    };
    expect(validateBackupText(JSON.stringify(broken1), currentDataVersion()).ok).toBe(false);

    const broken2 = structuredClone(backup);
    broken2.data = {
      ...broken2.data,
      deals: [{ ...broken2.data.deals[0], date: "2026-02-30" }],
    };
    expect(validateBackupText(JSON.stringify(broken2), currentDataVersion()).ok).toBe(false);
  });

  it("rejects quantities outside 1-999", () => {
    const broken = structuredClone(backup);
    const line = { ...broken.data.deals[0].lines[0], qty: 0 };
    broken.data = {
      ...broken.data,
      deals: [{ ...broken.data.deals[0], lines: [line] }],
    };
    expect(validateBackupText(JSON.stringify(broken), currentDataVersion()).ok).toBe(false);
  });
});

describe("CSV export", () => {
  const sample = buildSampleData(TODAY);

  it("escapes commas, quotes and new lines", () => {
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("sales CSV starts with a BOM and has the exact header", () => {
    const csv = buildSalesCsv(sample.deals);
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    const header = csv.slice(1).split("\r\n")[0];
    expect(header).toBe(
      "date,time,deal_id,paid_to,owner,item,qty,unit_price_rm,line_total_rm,status,sample",
    );
  });

  it("orders CSV starts with a BOM and has the exact header", () => {
    const csv = buildOrdersCsv(sample.orders ?? []);
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    const header = csv.slice(1).split("\r\n")[0];
    expect(header).toBe(
      "date,time,order_id,item,qty,unit_cost_rm,line_total_rm,status,sample",
    );
  });

  it("writes money with a dot and 2 decimals", () => {
    const csv = buildSalesCsv(sample.deals);
    // Every unit_price/line_total cell matches "12.50" or "-0.50" style.
    const rows = csv.slice(1).split("\r\n").slice(1);
    for (const row of rows) {
      const cells = row.split(",");
      expect(cells[7]).toMatch(/^\d+\.\d{2}$/);
      expect(cells[8]).toMatch(/^\d+\.\d{2}$/);
    }
  });

  it("one row per deal line, with OK/VOID and yes/no sample flags", () => {
    const lineCount = sample.deals.reduce((sum, d) => sum + d.lines.length, 0);
    const csv = buildSalesCsv(sample.deals);
    const rows = csv.slice(1).split("\r\n").slice(1);
    expect(rows.length).toBe(lineCount);
    const voided = sample.deals.some((d) => d.voided);
    expect(voided).toBe(true); // sample data includes voided deals
    expect(csv).toContain("VOID");
    expect(csv).toContain("yes");
    // The sample flag is on every sample row.
    for (const row of rows) expect(row.endsWith(",no") || row.endsWith(",yes")).toBe(true);
  });

  it("uses dates from the ONE date helper (the stored YYYY-MM-DD keys)", () => {
    const csv = buildSalesCsv(sample.deals);
    const firstRow = csv.slice(1).split("\r\n")[1];
    const dateCell = firstRow.split(",")[0];
    // Same shape the helper produces.
    expect(dateCell).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // And building a key with the helper gives that shape too.
    expect(formatDate(new Date(2026, 11, 4))).toBe("2026-12-04");
  });
});

describe("storage date helper use", () => {
  it("sample data dates are built by formatDate (local, no UTC shift)", () => {
    const sample = buildSampleData(TODAY);
    const maxDate = sample.deals.reduce((max, d) => (d.date > max ? d.date : max), "");
    expect(maxDate).toBe(TODAY);
  });
});
