import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { createParticipant, createTournament } from "../domain/types";
import { db, repository } from "../persistence";
import {
  decodeCode,
  decodePatch,
  encodeCode,
  exportArchive,
  publicProjection,
} from "./index";
import { readRecipientCopy, verifyRecipientCopy } from "./recipient-copy";
import { prepareTransfer } from "./transfer";

afterEach(async () => {
  await db.documents.clear();
  await db.snapshots.clear();
});
async function fixture() {
  const doc = createTournament("Club cup", [
    createParticipant("Roma", 1),
    createParticipant("شیراز", 2),
  ]);
  doc.description = "Private organizer note";
  const base = await repository.create(doc);
  const current = await repository.save(
    { ...base, title: "Club cup results" },
    base.revision,
    "Update title",
  );
  return { base, current };
}

describe("recipient copy selection", () => {
  it("reads public JSON and text links without importing or replacing a tournament", async () => {
    const { base } = await fixture();
    const before = await db.documents.count();
    const json = await readRecipientCopy(
      new File([JSON.stringify(publicProjection(base))], "copy.json"),
    );
    expect(json.id).toBe(base.id);
    expect(json.description).toBe("");
    const link = `https://example.com/#/open/${encodeURIComponent(await encodeCode(base))}`;
    const text = await readRecipientCopy(new File([link], "copy.txt"));
    expect(text.participants.map((entrant) => entrant.name)).toEqual([
      "Roma",
      "شیراز",
    ]);
    expect(await db.documents.count()).toBe(before);
  });
  it("supports encrypted archives and rejects an incorrect secret", async () => {
    const { base } = await fixture();
    const archive = new File(
      [new Uint8Array(await exportArchive(base, "test only backup phrase"))],
      "copy.tourney",
    );
    await expect(
      readRecipientCopy(archive, "incorrect test phrase"),
    ).rejects.toThrow();
    expect(
      (await readRecipientCopy(archive, "test only backup phrase")).description,
    ).toBe(base.description);
  });
  it("preserves snapshot links inside JSON fields as document content", async () => {
    const { base } = await fixture();
    const document = {
      ...base,
      description: "Earlier copy: https://example.com/#/open/TS1:reference",
    };
    const imported = await readRecipientCopy(
      new File([JSON.stringify(document)], "copy.json"),
    );
    expect(imported.description).toBe(document.description);
    expect(imported.matches).toEqual(document.matches);
  });
  it("matches actual public content and seals an update to that exact base", async () => {
    const { base, current } = await fixture();
    const reference = await decodeCode(await encodeCode(base));
    const selected = await verifyRecipientCopy(current, reference, base, false);
    const prepared = await prepareTransfer(current, {
      purpose: "update",
      privateData: false,
      method: "code",
      baseRevision: selected.revision,
      baseHash: selected.hash,
    });
    expect(prepared.kind).toBe("code");
    if (prepared.kind !== "code") throw new Error("Expected an update code.");
    expect((await decodePatch(prepared.code)).baseHash).toBe(selected.hash);
    await expect(
      prepareTransfer(current, {
        purpose: "update",
        privateData: false,
        method: "code",
        baseRevision: selected.revision,
        baseHash: "x".repeat(43),
      }),
    ).rejects.toThrow("no longer matches");
  });
  it("rejects different tournaments, current revisions, edited copies and mismatched privacy", async () => {
    const { base, current } = await fixture();
    const reference = await decodeCode(await encodeCode(base));
    await expect(
      verifyRecipientCopy(
        current,
        { ...reference, id: "other-cup" },
        base,
        false,
      ),
    ).rejects.toThrow("earlier copy");
    await expect(
      verifyRecipientCopy(current, current, base, false),
    ).rejects.toThrow("earlier saved revision");
    await expect(
      verifyRecipientCopy(
        current,
        { ...reference, title: "Changed locally" },
        base,
        false,
      ),
    ).rejects.toThrow("differs");
    await expect(
      verifyRecipientCopy(current, base, base, false),
    ).rejects.toThrow("privacy");
    await expect(
      verifyRecipientCopy(current, reference, base, true),
    ).rejects.toThrow("privacy");
    expect(
      (await verifyRecipientCopy(current, base, base, true)).revision,
    ).toBe(base.revision);
  });
  it("rejects oversized, unsupported and damaged input", async () => {
    await expect(
      readRecipientCopy(
        new File([new Uint8Array(12 * 1024 * 1024 + 1)], "large.json"),
      ),
    ).rejects.toThrow("12 MB");
    await expect(
      readRecipientCopy(new File(["{}"], "code.html")),
    ).rejects.toThrow("Choose a .tourney");
    await expect(
      readRecipientCopy(new File(["damaged"], "copy.tourney")),
    ).rejects.toThrow();
    await expect(
      readRecipientCopy(new File(["{}"], "copy.json")),
    ).rejects.toThrow();
  });
});
