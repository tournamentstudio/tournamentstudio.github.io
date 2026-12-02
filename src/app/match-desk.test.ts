import { describe, expect, it } from "vitest";
import { createParticipant, createTournament } from "../domain/types";
import { generateStage, recordResult } from "../engine";
import { filterMatchDesk, matchDeskBooking, nextDeskMatch } from "./match-desk";
import { defaultWorkspacePreferences } from "./workspace-preferences";

function fixture() {
  const doc = createTournament(
    "Court day",
    ["Işık", "Roma", "شیراز", "Cedar"].map((name, index) =>
      createParticipant(name, index + 1),
    ),
  );
  doc.timezone = "America/Los_Angeles";
  doc.schedule.resources = [
    { id: "a", name: "Court A" },
    { id: "b", name: "Court B" },
  ];
  return generateStage(doc, doc.stages[0].id);
}
describe("match desk views", () => {
  it("retains the original round order unless schedule order is selected", () => {
    const doc = fixture();
    doc.matches[0].scheduledAt = "2026-12-02T20:00:00Z";
    doc.matches[1].scheduledAt = "2026-12-02T18:00:00Z";
    const before = structuredClone(doc);
    const filters = { ...defaultWorkspacePreferences, filter: "all" as const };
    expect(filterMatchDesk(doc, filters, "en").map((m) => m.id)).toEqual(
      doc.matches.map((m) => m.id),
    );
    expect(
      filterMatchDesk(doc, { ...filters, order: "schedule" }, "en").map(
        (m) => m.id,
      ),
    ).toEqual([doc.matches[1].id, doc.matches[0].id, doc.matches[2].id]);
    expect(doc).toEqual(before);
  });
  it("combines stage, venue, referee, date and clock filters in the tournament timezone", () => {
    const doc = fixture();
    Object.assign(doc.matches[0], {
      scheduledAt: "2026-12-02T01:00:00Z",
      resourceId: "a",
      referee: "Ref A",
    });
    Object.assign(doc.matches[1], {
      scheduledAt: "2026-12-02T01:30:00Z",
      resourceId: "b",
      referee: "Ref B",
    });
    const filters = {
      ...defaultWorkspacePreferences,
      matchStageId: doc.stages[0].id,
      resourceId: "a",
      referee: "Ref A",
      date: "2026-12-01",
      fromTime: "16:30",
      toTime: "17:30",
    };
    expect(filterMatchDesk(doc, filters, "en").map((m) => m.id)).toEqual([
      doc.matches[0].id,
    ]);
    expect(
      filterMatchDesk(doc, { ...filters, date: "2026-12-02" }, "en"),
    ).toEqual([]);
    expect(
      filterMatchDesk(doc, { ...filters, fromTime: "18:00" }, "en"),
    ).toEqual([]);
  });
  it("requires date and venue to match the same aggregate booking", () => {
    const doc = fixture();
    const match = doc.matches[0];
    match.resourceId = "a";
    match.legSchedule = [
      { leg: 1, scheduledAt: "2026-12-02T18:00:00Z", resourceId: "a" },
      { leg: 2, scheduledAt: "2026-12-03T19:00:00Z", resourceId: "b" },
    ];
    const filters = {
      ...defaultWorkspacePreferences,
      date: "2026-12-03",
      resourceId: "b",
    };
    expect(filterMatchDesk(doc, filters, "en").map((m) => m.id)).toEqual([
      match.id,
    ]);
    expect(matchDeskBooking(match, doc.timezone, filters)?.scheduledAt).toBe(
      "2026-12-03T19:00:00Z",
    );
    expect(filterMatchDesk(doc, { ...filters, resourceId: "a" }, "en")).toEqual(
      [],
    );
  });
  it("keeps participant search locale-aware and excludes unready matches from the next scorecard", () => {
    const doc = fixture();
    const filters = { ...defaultWorkspacePreferences, search: "ışık" };
    expect(filterMatchDesk(doc, filters, "tr")).toHaveLength(1);
    expect(filterMatchDesk(doc, filters, "en")).toHaveLength(0);
    expect(
      nextDeskMatch(doc, doc.matches[0].id, defaultWorkspacePreferences, "en")
        ?.id,
    ).toBe(doc.matches[1].id);
    expect(
      nextDeskMatch(doc, doc.matches[0].id, filters, "tr"),
    ).toBeUndefined();
  });
  it("finds newly advanced matches only from the confirmed result document", () => {
    let doc = fixture();
    const semifinalIds = doc.matches
      .filter((match) => match.status === "ready")
      .map((match) => match.id);
    for (const id of semifinalIds) {
      const match = doc.matches.find((m) => m.id === id)!;
      doc = recordResult(doc, id, {
        outcome: "played",
        scores: [2, 0],
        winnerIds: [match.slots[0].participantId!],
        recordedAt: "2026-12-02T20:00:00Z",
      });
    }
    const next = nextDeskMatch(
      doc,
      semifinalIds[1],
      defaultWorkspacePreferences,
      "en",
    );
    expect(next?.round).toBe(2);
    expect(next?.status).toBe("ready");
    expect(
      nextDeskMatch(
        doc,
        semifinalIds[1],
        { ...defaultWorkspacePreferences, filter: "completed" },
        "en",
      ),
    ).toBeUndefined();
  });
  it("continues after the saved match before returning to earlier unplayed matches", () => {
    let doc = createTournament(
      "Round robin",
      ["A", "B", "C", "D"].map((name, index) =>
        createParticipant(name, index + 1),
      ),
      "round-robin",
    );
    doc = generateStage(doc, doc.stages[0].id);
    const current = doc.matches[2];
    doc = recordResult(doc, current.id, {
      outcome: "played",
      scores: [2, 0],
      winnerIds: [current.slots[0].participantId!],
      recordedAt: "2026-12-02T20:00:00Z",
    });
    expect(
      nextDeskMatch(doc, current.id, defaultWorkspacePreferences, "en")?.id,
    ).toBe(doc.matches[3].id);
    expect(
      nextDeskMatch(
        doc,
        doc.matches.at(-1)!.id,
        defaultWorkspacePreferences,
        "en",
      )?.id,
    ).toBe(doc.matches[0].id);
  });
});
