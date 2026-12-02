import { describe, expect, it } from "vitest";
import { createParticipant, createTournament } from "../domain/types";
import { generateStage } from "../engine";
import {
  aggregateMatchDraft,
  createMatchDraftStore,
  matchDraftSource,
  recoverMatchDraft,
  sameMatchDraft,
  standardMatchDraft,
  type MatchDraft,
} from "./match-drafts";

function fixture() {
  const initial = createTournament(
    "Draft cup",
    ["North", "South", "East", "West"].map((name, index) =>
      createParticipant(name, index + 1),
    ),
  );
  const doc = generateStage(initial, initial.stages[0].id);
  const match = doc.matches.find((item) => item.status === "ready")!;
  const baseline = standardMatchDraft(doc, match);
  const draft: MatchDraft = {
    source: matchDraftSource(doc, match),
    revision: doc.revision,
    names: ["North", "West"],
    entrantIds: match.slots.map((slot) => slot.participantId!),
    metricDefinitions: [],
    values: { ...baseline, scores: [9, 4], notes: "Local referee note" },
  };
  return { doc, match, baseline, draft };
}

describe("workspace match drafts", () => {
  it("isolates stored values from the editor and returned snapshots", () => {
    const { match, draft } = fixture();
    const store = createMatchDraftStore();
    store.set(match.id, draft);
    draft.names[0] = "Changed";
    if (draft.values.kind === "standard") draft.values.scores[0] = 100;
    const returned = store.get(match.id)!;
    returned.names[0] = "Other";
    expect(store.get(match.id)?.names[0]).toBe("North");
    expect(store.get(match.id)?.values).toMatchObject({ scores: [9, 4] });
  });

  it("reports actual additions, edits and removals without repeated notifications", () => {
    const { match, draft } = fixture();
    const store = createMatchDraftStore();
    const sizes: number[] = [];
    const unsubscribe = store.subscribe(() => sizes.push(store.size()));
    store.set(match.id, draft);
    store.set(match.id, structuredClone(draft));
    store.delete("missing");
    store.delete(match.id);
    store.clear();
    unsubscribe();
    store.set(match.id, draft);
    expect(sizes).toEqual([1, 0]);
  });

  it("purges every private value when the workspace store is cleared", () => {
    const { match, draft } = fixture();
    const store = createMatchDraftStore();
    store.set(match.id, draft);
    store.set("another", draft);
    store.clear();
    expect(store.size()).toBe(0);
    expect(store.get(match.id)).toBeUndefined();
    expect(store.get("another")).toBeUndefined();
  });

  it("restores a matching draft without changing the official document", () => {
    const { doc, match, draft, baseline } = fixture();
    const before = JSON.stringify(doc);
    const recovered = recoverMatchDraft(
      draft,
      matchDraftSource(doc, match),
      baseline,
    );
    expect(recovered.restored).toBe(true);
    expect(recovered.conflict).toBeUndefined();
    expect(recovered.values.scores).toEqual([9, 4]);
    expect(match.result).toBeUndefined();
    expect(JSON.stringify(doc)).toBe(before);
  });

  it("keeps a changed-source draft for review without applying its values", () => {
    const { draft, baseline } = fixture();
    const recovered = recoverMatchDraft(
      draft,
      "different match evidence",
      baseline,
    );
    expect(recovered.conflict).toEqual(draft);
    expect(recovered.values).toEqual(baseline);
    expect(recovered.restored).toBe(false);
  });

  it("does not replay a draft after its exact values were saved by a retry", () => {
    const { draft } = fixture();
    const recovered = recoverMatchDraft(
      draft,
      "new confirmed revision",
      draft.values,
    );
    expect(recovered.values).toEqual(draft.values);
    expect(recovered.conflict).toBeUndefined();
    expect(recovered.restored).toBe(false);
  });

  it("keeps unrelated revision and stage-status updates compatible", () => {
    const { doc, match } = fixture();
    const source = matchDraftSource(doc, match);
    doc.revision += 1;
    doc.revisionHash = "later";
    doc.stages[0].status = "active";
    const other = doc.matches.find((item) => item.id !== match.id)!;
    other.notes = "Other match";
    expect(matchDraftSource(doc, match)).toBe(source);
  });

  it.each(["names", "slots", "rules", "results", "format"] as const)(
    "detects changed %s before recovery",
    (kind) => {
      const { doc, match } = fixture();
      const source = matchDraftSource(doc, match);
      if (kind === "names")
        doc.participants.find(
          (item) => item.id === match.slots[0].participantId,
        )!.name = "Replacement";
      if (kind === "slots") match.slots.reverse();
      if (kind === "rules") doc.rules.bestOf = 7;
      if (kind === "results") match.liveScores = [3, 1];
      if (kind === "format") doc.stages[0].format = "round-robin";
      expect(matchDraftSource(doc, match)).not.toBe(source);
    },
  );

  it("distinguishes incomplete numeric drafts from null measurements", () => {
    expect(sameMatchDraft({ score: NaN }, { score: null })).toBe(false);
    expect(sameMatchDraft({ score: NaN }, { score: NaN })).toBe(true);
    expect(sameMatchDraft({ score: Infinity }, { score: -Infinity })).toBe(
      false,
    );
  });

  it("retains aggregate legs and rulings in an independent draft", () => {
    const { match } = fixture();
    match.aggregateProgress = [
      [4, 2],
      [1, 3],
    ];
    match.referee = "Table referee";
    const baseline = aggregateMatchDraft(match);
    expect(baseline).toMatchObject({
      kind: "aggregate",
      legs: [
        [4, 2],
        [1, 3],
      ],
      referee: "Table referee",
    });
  });
});
