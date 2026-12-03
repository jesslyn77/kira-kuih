/*
  Tests for date keys.
  A day is the calendar day on the DEVICE's local clock, 00:00–23:59.
  The test dates are built from local date parts (new Date(y, m, d, h, min)),
  never from UTC strings, so these tests pass in any time zone.
*/

import { describe, expect, it } from "vitest";
import { formatDate, todayStr } from "../logic/dates";

describe("formatDate (local date keys)", () => {
  it("6:00 AM stays on the same day", () => {
    // A pasar sale made early in the morning.
    const earlyMorning = new Date(2026, 11, 3, 6, 0); // 2026-12-03 06:00 local
    expect(formatDate(earlyMorning)).toBe("2026-12-03");
  });

  it("23:59 (last minute of the day) stays on the same day", () => {
    const lastMinute = new Date(2026, 11, 3, 23, 59);
    expect(formatDate(lastMinute)).toBe("2026-12-03");
  });

  it("midnight 00:00 belongs to the NEW day", () => {
    const midnight = new Date(2026, 11, 4, 0, 0);
    expect(formatDate(midnight)).toBe("2026-12-04");
  });

  it("pads month and day to two digits", () => {
    const d = new Date(2026, 0, 7, 10, 30); // 7 Jan 2026
    expect(formatDate(d)).toBe("2026-01-07");
  });
});

describe("todayStr", () => {
  it("gives today's local date key, same as formatDate(now)", () => {
    expect(todayStr()).toBe(formatDate(new Date()));
  });
});
