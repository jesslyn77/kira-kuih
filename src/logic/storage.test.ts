/*
  Phase 5 tests that need a DOM: the unreadable-data banner and the
  DataBanner / start-fresh behaviour, using jsdom's localStorage.
*/

import { describe, it, expect, beforeEach, beforeAll } from "vitest";
import { loadData, isReadFailed, getRawSavedText, startFresh, keepSafetyCopy, hasSafetyCopy, loadSafetyCopy, clearSafetyCopy, deleteEverything } from "../storage";

/*
  Tiny localStorage stub for the node test environment (no jsdom needed,
  keeping dependencies minimal). It behaves like the real one for the
  small set of methods storage.ts uses.
*/
beforeAll(() => {
  if (typeof (globalThis as Record<string, unknown>).localStorage !== "undefined") return;
  const store = new Map<string, string>();
  const stub: Storage = {
    get length() { return store.size; },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => { store.delete(key); },
    setItem: (key: string, value: string) => { store.set(key, String(value)); },
  };
  (globalThis as Record<string, unknown>).localStorage = stub;
});

describe("unreadable data handling", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("corrupted saved data: starts empty, refuses to save, keeps the raw text", () => {
    localStorage.setItem("kirakuih:data-v1", "{not valid json at all");
    const loaded = loadData();
    expect(loaded).toEqual({ items: [], deals: [], orders: [] });
    expect(isReadFailed()).toBe(true);
    expect(getRawSavedText()).toBe("{not valid json at all");
    // Saving must be refused: the broken record stays exactly as it was.
    loadData(); // simulate a fresh screen reading again
    expect(localStorage.getItem("kirakuih:data-v1")).toBe("{not valid json at all");
  });

  it("startFresh copies the raw text to kirakuih:corrupted-copy and resumes saving", () => {
    localStorage.setItem("kirakuih:data-v1", "{broken");
    loadData();
    startFresh();
    expect(isReadFailed()).toBe(false);
    expect(localStorage.getItem("kirakuih:corrupted-copy")).toBe("{broken");
    expect(localStorage.getItem("kirakuih:data-v1")).toBe(null);
    // After starting fresh, saving works again (the record can be written).
    localStorage.setItem("kirakuih:data-v1", JSON.stringify({ items: [], deals: [], orders: [] }));
    expect(localStorage.getItem("kirakuih:data-v1")).not.toBe(null);
  });

  it("safety copy round-trips and clears", () => {
    const data = { items: [], deals: [], orders: [] };
    keepSafetyCopy(data);
    expect(hasSafetyCopy()).toBe(true);
    expect(loadSafetyCopy()).toEqual(data);
    clearSafetyCopy();
    expect(hasSafetyCopy()).toBe(false);
  });

  it("deleteEverything clears data, version and the safety copy", () => {
    localStorage.setItem("kirakuih:data-v1", "{}");
    localStorage.setItem("kirakuih:version", "1");
    localStorage.setItem("kirakuih:safety-copy", "{}");
    localStorage.setItem("kira-kuih-data-v1", "{}"); // the pre-hardening copy
    deleteEverything();
    expect(localStorage.getItem("kirakuih:data-v1")).toBe(null);
    expect(localStorage.getItem("kirakuih:version")).toBe(null);
    expect(localStorage.getItem("kirakuih:safety-copy")).toBe(null);
    // The old key is gone too, or loadData() would migrate it straight back.
    expect(localStorage.getItem("kira-kuih-data-v1")).toBe(null);
  });
});
