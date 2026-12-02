import type { Match, Outcome, Tournament } from "../domain/types";
import type { MetricDefinition, MetricValues } from "../scoring/metrics";

export interface StandardMatchDraft {
  kind: "standard";
  scores: number[];
  outcome: Outcome;
  winner: string;
  sets: string;
  notes: string;
  referee: string;
  recordFairPlay: boolean;
  fairPlay: number[];
  metrics: MetricValues;
}

export interface AggregateMatchDraft {
  kind: "aggregate";
  legs: number[][];
  outcome: Outcome;
  winner: string;
  notes: string;
  referee: string;
}

export type MatchDraftValues = StandardMatchDraft | AggregateMatchDraft;
export interface MatchDraft {
  source: string;
  revision: number;
  names: string[];
  entrantIds: string[];
  metricDefinitions: MetricDefinition[];
  values: MatchDraftValues;
}

export interface MatchDraftStore {
  get: (matchId: string) => MatchDraft | undefined;
  set: (matchId: string, draft: MatchDraft) => void;
  delete: (matchId: string) => void;
  clear: () => void;
  size: () => number;
  subscribe: (listener: () => void) => () => void;
}

function comparable(value: unknown): string {
  return JSON.stringify(value, (_, item: unknown) =>
    typeof item === "number" && !Number.isFinite(item)
      ? { draftNumber: String(item) }
      : item,
  );
}

export function sameMatchDraft(a: unknown, b: unknown): boolean {
  return comparable(a) === comparable(b);
}

export function recoverMatchDraft<T extends MatchDraftValues>(
  saved: MatchDraft | undefined,
  source: string,
  baseline: T,
) {
  const compatible =
    saved?.source === source && saved.values.kind === baseline.kind;
  const alreadySaved = saved && sameMatchDraft(saved.values, baseline);
  return {
    values: structuredClone(compatible ? (saved.values as T) : baseline),
    conflict: saved && !compatible && !alreadySaved ? saved : undefined,
    restored: Boolean(compatible && !alreadySaved),
  };
}

/** This store belongs to one open workspace and never writes browser storage. */
export function createMatchDraftStore(): MatchDraftStore {
  const drafts = new Map<string, MatchDraft>();
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((listener) => listener());
  return {
    get: (id) => {
      const draft = drafts.get(id);
      return draft ? structuredClone(draft) : undefined;
    },
    set: (id, draft) => {
      if (sameMatchDraft(drafts.get(id), draft)) return;
      drafts.set(id, structuredClone(draft));
      changed();
    },
    delete: (id) => {
      if (drafts.delete(id)) changed();
    },
    clear: () => {
      if (!drafts.size) return;
      drafts.clear();
      changed();
    },
    size: () => drafts.size,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function matchDraftSource(doc: Tournament, match: Match): string {
  const stage = doc.stages.find((item) => item.id === match.stageId);
  return JSON.stringify({
    tournament: doc.id,
    match,
    rules: doc.rules,
    stage: stage && {
      id: stage.id,
      format: stage.format,
      config: stage.config,
    },
    entrants: match.slots.map((slot) => {
      const participant = doc.participants.find(
        (entrant) => entrant.id === slot.participantId,
      );
      return (
        participant && {
          id: participant.id,
          name: participant.name,
          status: participant.status,
        }
      );
    }),
  });
}

export function standardMatchDraft(
  doc: Tournament,
  match: Match,
): StandardMatchDraft {
  const manual =
    doc.rules.scoring === "manual" ||
    ["forfeit", "walkover", "no-show", "disqualified"].includes(
      match.result?.outcome ?? "",
    );
  return {
    kind: "standard",
    scores:
      match.result?.scores ?? match.liveScores ?? match.slots.map(() => 0),
    outcome: match.result?.outcome ?? "played",
    winner: manual ? (match.result?.winnerIds[0] ?? "") : "",
    sets: (match.result?.sets ?? []).map((set) => set.join(":")).join("\n"),
    notes: match.notes ?? "",
    referee: match.referee ?? "",
    recordFairPlay:
      Boolean(match.result?.fairPlay) ||
      doc.rules.tieBreakers.includes("fair-play"),
    fairPlay: match.result?.fairPlay ?? match.slots.map(() => 0),
    metrics: match.result?.metrics ?? {},
  };
}

export function aggregateMatchDraft(match: Match): AggregateMatchDraft {
  return {
    kind: "aggregate",
    legs: match.result?.legs ?? match.aggregateProgress ?? [[0, 0]],
    winner:
      match.result?.aggregateTiebreakWinnerId ??
      match.result?.winnerIds[0] ??
      "",
    outcome: match.result?.outcome ?? "played",
    notes: match.notes ?? "",
    referee: match.referee ?? "",
  };
}
