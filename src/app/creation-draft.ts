import { z } from "zod";
import type { AdvisorPlan } from "./advisor-plans";
import type { FormatId } from "../domain/types";
import { formats } from "../engine/formats";

export const creationDraftKey = "tournastudio-creation-draft-v1";
export const creationDraftLimit = 200_000;
const format = z.custom<FormatId>((value) =>
  formats.some((entry) => entry.id === value),
);
const plan = z
  .object({
    format,
    count: z.number().int().min(2).max(512),
    groupCount: z.number().int().min(1).max(128),
    rounds: z.number().int().min(1).max(100),
    playoffs: z.boolean(),
    qualifiers: z.number().int().min(1).max(512),
    matchMinutes: z.number().min(1).max(1440),
    resources: z.number().int().min(1).max(64),
  })
  .strict();
const setup = z
  .object({
    step: z.number().int().min(0).max(2),
    title: z.string().max(180),
    sport: z.string().min(1).max(100),
    format,
    formatChosen: z.boolean(),
    countInput: z.string().max(64),
    playoffs: z.boolean(),
    names: z.string().max(131_072),
    theme: z.string().min(1).max(100),
    groupInput: z.string().max(64),
    rounds: z.number().finite().min(-1_000_000).max(1_000_000),
    advanced: z.boolean(),
    seed: z.string().max(256),
    random: z.boolean(),
    savedSportId: z.string().max(160),
    advisorPlan: plan.optional(),
  })
  .strict();
const envelope = z
  .object({
    version: z.literal(1),
    updatedAt: z.iso.datetime(),
    setup,
  })
  .strict();

export type CreationSetupDraft = z.infer<typeof setup> & {
  advisorPlan?: AdvisorPlan;
};
export type CreationDraft = z.infer<typeof envelope>;
export type CreationDraftRead =
  | { kind: "empty" }
  | { kind: "available"; draft: CreationDraft }
  | { kind: "invalid" }
  | { kind: "unavailable" };
type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readCreationDraft(storage?: DraftStorage): CreationDraftRead {
  try {
    const value = (storage ?? globalThis.sessionStorage).getItem(
      creationDraftKey,
    );
    if (value === null) return { kind: "empty" };
    if (value.length > creationDraftLimit) return { kind: "invalid" };
    const parsed = envelope.safeParse(JSON.parse(value));
    return parsed.success
      ? { kind: "available", draft: parsed.data }
      : { kind: "invalid" };
  } catch (error) {
    return error instanceof SyntaxError
      ? { kind: "invalid" }
      : { kind: "unavailable" };
  }
}

export function writeCreationDraft(
  value: CreationSetupDraft,
  storage?: DraftStorage,
): void {
  const encoded = JSON.stringify(
    envelope.parse({
      version: 1,
      updatedAt: new Date().toISOString(),
      setup: value,
    }),
  );
  if (encoded.length > creationDraftLimit)
    throw new Error("The setup draft is too large to save.");
  (storage ?? globalThis.sessionStorage).setItem(creationDraftKey, encoded);
}

export function clearCreationDraft(storage?: DraftStorage): void {
  (storage ?? globalThis.sessionStorage).removeItem(creationDraftKey);
}
