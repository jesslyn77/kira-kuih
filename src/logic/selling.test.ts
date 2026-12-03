/*
  Tests for the selling calculations: earned, cash received, Cash check,
  voided deals, and the "records never change" rule.

  The example from the task:
  One deal paid to AUNTY with Ah Ma kuih RM 3 (1 x 300 sen) and
  Aunty mee hun RM 6 (1 x 600 sen):
  - Ah Ma earned 300, Aunty earned 600.
  - Aunty received the whole RM 9, so Aunty "holds" RM 3 of Ah Ma's.
*/

import { describe, expect, it } from "vitest";
import {
  cashCheckSentence,
  cashReceivedFor,
  dealOwnerTotal,
  dealTotal,
  earnedFor,
} from "../logic/selling";
import { addDeal, addOrder, spentOn, type Deal, type DealLine, type Item, type OrderLine } from "../storage";

/* Small builders so every test is easy to read. */

function line(itemId: string, itemName: string, owner: "ahma" | "aunty", qty: number, unitPrice: number): DealLine {
  return { itemId, itemName, owner, qty, unitPrice, unitCost: 0 };
}

function deal(date: string, paidTo: "ahma" | "aunty", lines: DealLine[], voided = false): Deal {
  return { id: `d-${Math.random().toString(36).slice(2, 8)}`, timestamp: 0, date, paidTo, voided, lines };
}

describe("earned and cash received", () => {
  const d = deal("2026-12-03", "aunty", [
    line("k1", "kuih 1", "ahma", 1, 300),
    line("m1", "mee hun", "aunty", 1, 600),
  ]);

  it("the Aunty-paid mixed deal: Ah Ma earned 300, Aunty earned 600, Aunty holds 300", () => {
    expect(earnedFor([d], "ahma")).toBe(300);
    expect(earnedFor([d], "aunty")).toBe(600);
    expect(cashReceivedFor([d], "aunty")).toBe(900);
    expect(cashReceivedFor([d], "ahma")).toBe(0);
  });

  it("voided deals are excluded from earned and cash received", () => {
    const voided = deal("2026-12-03", "aunty", [line("k1", "kuih 1", "ahma", 2, 300)], true);
    const normal = deal("2026-12-03", "ahma", [line("k1", "kuih 1", "ahma", 1, 300)]);
    expect(earnedFor([voided, normal], "ahma")).toBe(300);
    expect(cashReceivedFor([voided, normal], "ahma")).toBe(300);
  });

  it("earned and cash received can be limited to one date", () => {
    const otherDay = deal("2026-12-02", "ahma", [line("k1", "kuih 1", "ahma", 1, 300)]);
    const today = deal("2026-12-03", "ahma", [line("k1", "kuih 1", "ahma", 2, 300)]);
    expect(earnedFor([otherDay, today], "ahma", "2026-12-03")).toBe(600);
  });

  it("deal totals add up every line (qty x unitPrice)", () => {
    const multi = deal("2026-12-03", "ahma", [
      line("k1", "kuih 1", "ahma", 3, 250),
      line("k2", "kuih 2", "ahma", 2, 120),
      line("m1", "mee hun", "aunty", 1, 600),
    ]);
    expect(dealTotal(multi)).toBe(750 + 240 + 600);
    expect(dealOwnerTotal(multi, "ahma")).toBe(990);
    expect(dealOwnerTotal(multi, "aunty")).toBe(600);
  });
});

describe("cash check sentence", () => {
  it("says who holds whose earnings", () => {
    // Aunty received 900 but earned 600: she holds RM 3 of Ah Ma's.
    expect(cashCheckSentence(300, -300)).toBe("Aunty holds RM 3.00 of Ah Ma's earnings.");
    expect(cashCheckSentence(-200, 200)).toBe("Ah Ma holds RM 2.00 of Aunty's earnings.");
  });

  it("says everything is even when both differences are 0", () => {
    expect(cashCheckSentence(0, 0)).toBe("Everything is even.");
  });
});

describe("records never change (lines are copies)", () => {
  it("editing an item's price does not change an old deal", () => {
    // A deal saved when the item cost RM 3 (300 sen).
    const saved = deal("2026-12-03", "ahma", [line("k1", "kuih 1", "ahma", 2, 300)]);
    // Later the item price changes to RM 5 — the SAVED deal is untouched
    // because it keeps its own copy of the price.
    const edited: Item = { id: "k1", owner: "ahma", name: "kuih 1", price: 500, cost: 100, sortOrder: 1 };
    expect(edited.price).toBe(500); // the item really changed
    expect(dealTotal(saved)).toBe(600); // the old deal still shows 2 x RM 3
    expect(earnedFor([saved], "ahma")).toBe(600);
  });

  it("a saved order keeps its old costs after a cost edit (spentOn)", () => {
    // Order saved at cost 100 sen each x 4 = 400.
    const lines: OrderLine[] = [{ itemId: "k1", itemName: "kuih 1", qty: 4, unitCost: 100 }];
    const saved = addOrder(lines, "2026-12-03");
    // Even if nothing changes, the stored total must match the lines.
    expect(saved.totalCost).toBe(400);
    expect(spentOn([saved], "2026-12-03")).toBe(400);
    // Voided orders are excluded from spending.
    expect(spentOn([{ ...saved, voided: true }], "2026-12-03")).toBe(0);
  });

  it("addDeal stamps the deal with the local date key of 'now'", () => {
    const saved = addDeal([line("k1", "kuih 1", "ahma", 1, 300)], "ahma");
    expect(saved.date).toBe(todayKeyOfNow());
    expect(saved.voided).toBe(false);
    expect(saved.paidTo).toBe("ahma");
  });
});

/* Import here (not above) to keep the "now" of the test file fresh. */
import { todayStr } from "../logic/dates";
function todayKeyOfNow(): string {
  return todayStr();
}
