import { describe, expect, it } from "vitest";
import {
  clearCreationDraft,
  creationDraftKey,
  creationDraftLimit,
  readCreationDraft,
  writeCreationDraft,
  type CreationSetupDraft,
} from "./creation-draft";
import { advisorPlans } from "./advisor-plans";

function fixture(): CreationSetupDraft {
  return {
    step: 1,
    title: "جام باشگاه / Club cup",
    sport: "petanque",
    format: "round-robin",
    formatChosen: true,
    countInput: "4",
    playoffs: false,
    names: "شیراز\nRoma\nMadrid\n東京",
    theme: "minimal-light",
    groupInput: "2",
    rounds: 5,
    advanced: false,
    seed: "club-seed",
    random: false,
    savedSportId: "",
  };
}
function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

describe("opt-in creation draft storage", () => {
  it("roundtrips Unicode setup and the selected advisor plan", () => {
    const target = storage(),
      setup = fixture();
    setup.advisorPlan = advisorPlans(4, 20, 2)[0].plan;
    writeCreationDraft(setup, target);
    const result = readCreationDraft(target);
    expect(result.kind).toBe("available");
    if (result.kind === "available") {
      expect(result.draft.setup).toEqual(setup);
      expect(Number.isFinite(Date.parse(result.draft.updatedAt))).toBe(true);
    }
    clearCreationDraft(target);
    expect(readCreationDraft(target)).toEqual({ kind: "empty" });
  });
  it("preserves editable invalid numeric drafts without approving creation", () => {
    const target = storage(),
      setup = fixture();
    setup.countInput = "2.5";
    setup.groupInput = "";
    setup.rounds = 0;
    writeCreationDraft(setup, target);
    const result = readCreationDraft(target);
    expect(result.kind === "available" && result.draft.setup).toEqual(setup);
  });
  it.each(["secret", "password", "protectedMode", "privateNotes"])(
    "refuses unexpected %s fields instead of serializing them",
    (key) => {
      const target = storage();
      expect(() =>
        writeCreationDraft({ ...fixture(), [key]: "fixture-only" }, target),
      ).toThrow();
      expect(target.getItem(creationDraftKey)).toBeNull();
    },
  );
  it.each([
    "{broken",
    JSON.stringify({ version: 2, setup: fixture() }),
    JSON.stringify({ version: 1, updatedAt: "bad time", setup: fixture() }),
    JSON.stringify({
      version: 1,
      updatedAt: new Date().toISOString(),
      setup: { ...fixture(), format: "unknown" },
    }),
    JSON.stringify({
      version: 1,
      updatedAt: new Date().toISOString(),
      setup: { ...fixture(), step: 9 },
    }),
    "x".repeat(creationDraftLimit + 1),
  ])("rejects damaged or unsupported data without rewriting it", (value) => {
    const target = storage();
    target.setItem(creationDraftKey, value);
    expect(readCreationDraft(target)).toEqual({ kind: "invalid" });
    expect(target.getItem(creationDraftKey)).toBe(value);
  });
  it("reports storage failure and never claims a save succeeded", () => {
    const failure = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    const target = { getItem: failure, setItem: failure, removeItem: failure };
    expect(readCreationDraft(target)).toEqual({ kind: "unavailable" });
    expect(() => writeCreationDraft(fixture(), target)).toThrow();
    expect(() => clearCreationDraft(target)).toThrow();
  });
});
