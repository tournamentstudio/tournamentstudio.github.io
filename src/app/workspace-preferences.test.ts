import { describe, expect, it } from "vitest";
import {
  defaultWorkspacePreferences,
  loadWorkspacePreferences,
  saveWorkspacePreferences,
} from "./workspace-preferences";

function memory() {
  const entries = new Map<string, string>();
  return {
    entries,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
    removeItem: (key: string) => {
      entries.delete(key);
    },
  };
}
describe("workspace view preferences", () => {
  it("restores a tournament's working context independently", () => {
    const storage = memory();
    const value = {
      ...defaultWorkspacePreferences,
      tab: "matches" as const,
      search: "Roma / شیراز",
      resourceId: "court-2",
      date: "2026-12-02",
      fromTime: "09:30",
      order: "schedule" as const,
    };
    saveWorkspacePreferences("one", value, false, storage);
    expect(loadWorkspacePreferences("one", false, storage)).toEqual(value);
    expect(loadWorkspacePreferences("two", false, storage)).toEqual(
      defaultWorkspacePreferences,
    );
  });
  it("does not read protected context and removes previous public preferences", () => {
    const storage = memory();
    saveWorkspacePreferences(
      "one",
      {
        ...defaultWorkspacePreferences,
        search: "Private entrant",
        referee: "Referee name",
      },
      false,
      storage,
    );
    expect(loadWorkspacePreferences("one", true, storage)).toEqual(
      defaultWorkspacePreferences,
    );
    saveWorkspacePreferences(
      "one",
      { ...defaultWorkspacePreferences, search: "Vault entrant" },
      true,
      storage,
    );
    expect(storage.entries.size).toBe(0);
    expect(loadWorkspacePreferences("one", false, storage)).toEqual(
      defaultWorkspacePreferences,
    );
  });
  it("bounds retained tournaments and keeps the most recent selection", () => {
    const storage = memory();
    for (let index = 0; index < 60; index++)
      saveWorkspacePreferences(
        String(index),
        { ...defaultWorkspacePreferences, tab: "standings" },
        false,
        storage,
      );
    expect(loadWorkspacePreferences("0", false, storage).tab).toBe("overview");
    expect(loadWorkspacePreferences("59", false, storage).tab).toBe(
      "standings",
    );
    expect(JSON.parse([...storage.entries.values()][0]).entries).toHaveLength(
      50,
    );
  });
  it("removes a damaged cache when protecting a tournament", () => {
    const storage = memory();
    saveWorkspacePreferences(
      "one",
      defaultWorkspacePreferences,
      false,
      storage,
    );
    const key = [...storage.entries.keys()][0];
    storage.setItem(key, '{"private search": "unfinished');
    saveWorkspacePreferences("one", defaultWorkspacePreferences, true, storage);
    expect(storage.entries.size).toBe(0);
  });
  it.each([
    "{broken",
    JSON.stringify({ version: 2, entries: [] }),
    "x".repeat(100001),
  ])("ignores malformed or unsupported storage", (raw) => {
    const storage = memory();
    storage.getItem = () => raw;
    expect(loadWorkspacePreferences("one", false, storage)).toEqual(
      defaultWorkspacePreferences,
    );
  });
  it("rejects oversized fields, invalid sections and invalid clock values", () => {
    for (const patch of [
      { search: "x".repeat(241) },
      { tab: "unknown" },
      { fromTime: "29:00" },
      { order: "random" },
    ]) {
      const storage = memory();
      storage.getItem = () =>
        JSON.stringify({
          version: 1,
          entries: [
            { id: "one", value: { ...defaultWorkspacePreferences, ...patch } },
          ],
        });
      expect(loadWorkspacePreferences("one", false, storage)).toEqual(
        defaultWorkspacePreferences,
      );
    }
  });
  it("keeps ordinary work available when browser storage is denied", () => {
    const denied = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    };
    expect(loadWorkspacePreferences("one", false, denied)).toEqual(
      defaultWorkspacePreferences,
    );
    expect(() =>
      saveWorkspacePreferences(
        "one",
        defaultWorkspacePreferences,
        false,
        denied,
      ),
    ).not.toThrow();
  });
});
