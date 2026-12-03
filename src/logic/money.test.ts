/*
  Tests for money logic (sen parsing and display).
  Money rule: everything is whole sen, never floating-point maths.
*/

import { describe, expect, it } from "vitest";
import { formatMoney, parseRmToSen } from "../logic/money";

describe("parseRmToSen", () => {
  it("reads the required input formats", () => {
    expect(parseRmToSen("0.80")).toBe(80);
    expect(parseRmToSen("1.5")).toBe(150); // "1.5" means RM 1.50
    expect(parseRmToSen("12")).toBe(1200);
    expect(parseRmToSen(" 3.00 ")).toBe(300); // spaces around the number
  });

  it("allows typing RM in front, and decimals without trailing zero", () => {
    expect(parseRmToSen("RM 12.50")).toBe(1250);
    expect(parseRmToSen("0.05")).toBe(5);
    expect(parseRmToSen("7.99")).toBe(799);
  });

  it("rejects invalid text with null (the form then shows a message)", () => {
    expect(parseRmToSen("1,50")).toBeNull(); // comma is not accepted
    expect(parseRmToSen("abc")).toBeNull();
    expect(parseRmToSen("")).toBeNull();
    expect(parseRmToSen("   ")).toBeNull();
    expect(parseRmToSen("-1.00")).toBeNull(); // not negative allowed
    expect(parseRmToSen("1.234")).toBeNull(); // more than 2 decimals
    expect(parseRmToSen("1.")).toBeNull();
  });
});

describe("formatMoney", () => {
  it("shows sen as RM with 2 decimals", () => {
    expect(formatMoney(1250)).toBe("RM 12.50");
    expect(formatMoney(0)).toBe("RM 0.00");
    expect(formatMoney(80)).toBe("RM 0.80");
    expect(formatMoney(5)).toBe("RM 0.05");
  });

  it("shows negative amounts with a minus sign (Cash check differences)", () => {
    expect(formatMoney(-300)).toBe("-RM 3.00");
  });
});
