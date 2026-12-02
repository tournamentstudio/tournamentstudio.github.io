import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import {
  createParticipant,
  createTournament,
  type Tournament,
} from "../../src/domain/types";
import { generateStage, recordResult } from "../../src/engine";
import {
  applyPatch,
  decodePatch,
  exportArchive,
  hashDocument,
  importArchiveBundle,
  publicProjection,
} from "../../src/sharing";
import { selectWorkspaceSection } from "./workspace-navigation";

const vaultSecret = "test-only-direct-backup-secret";

async function saved(page: Page) {
  await expect(page.locator(".save-status")).toHaveText("Saved locally");
  await expect(page.locator(".workspace-fieldset")).not.toBeDisabled();
}

async function stored(page: Page, id: string) {
  return page.evaluate(async (tournamentId) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("TournaStudio");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{
        payload: Tournament;
        protected: boolean;
        lastBackupRevision?: number;
      }>((resolve, reject) => {
        const request = database
          .transaction("documents")
          .objectStore("documents")
          .get(tournamentId);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }, id);
}

async function fixture(page: Page) {
  let tournament = createTournament("Club backup / جام باشگاه", [
    createParticipant("Roma", 1),
    createParticipant("شیراز", 2),
    createParticipant("Madrid", 3),
    createParticipant("東京", 4),
  ]);
  tournament.description = "Private organizer notes for recovery";
  tournament = generateStage(tournament, tournament.stages[0].id);
  const match = tournament.matches.find((entry) => entry.status === "ready")!;
  tournament = recordResult(tournament, match.id, {
    scores: [6, 2],
    winnerIds: [match.slots[0].participantId!],
    outcome: "played",
    recordedAt: "2026-12-01T12:00:00Z",
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Import & restore", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Bring a tournament into your studio",
  });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "club.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(tournament)),
  });
  await dialog
    .getByRole("button", { name: "Preview import", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Save local copy", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await saved(page);
  return (await stored(page, tournament.id)).payload;
}

async function rename(page: Page, title: string) {
  await selectWorkspaceSection(page, "Settings");
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page
    .getByRole("button", { name: "Save settings", exact: true })
    .click();
  await saved(page);
}

async function openBackup(page: Page, title: string) {
  await page.getByRole("link", { name: "Storage health", exact: true }).click();
  const row = page.getByRole("row").filter({
    has: page.getByRole("button", { name: title, exact: true }),
  });
  await row
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  return page.getByRole("dialog", { name: "Download backup", exact: true });
}

async function downloadBackup(page: Page, dialog: Locator) {
  const downloading = page.waitForEvent("download");
  await dialog
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/-backup\.tourney$/);
  const bytes = await readFile((await download.path())!);
  await expect(
    dialog.getByText("Backup downloaded. Keep this file somewhere safe.", {
      exact: true,
    }),
  ).toBeVisible();
  return bytes;
}

async function updateAssistant(page: Page) {
  await selectWorkspaceSection(page, "Share Center");
  const assistant = page.locator(".transfer-guide");
  await assistant
    .getByLabel("What do you want to transfer?", { exact: true })
    .selectOption("update");
  return assistant;
}

test("downloads a complete backup directly from storage health with saved history", async ({
  page,
}) => {
  const initial = await fixture(page);
  await rename(page, "Updated club backup");
  const current = (await stored(page, initial.id)).payload;
  const dialog = await openBackup(page, current.title);
  await expect(
    dialog.getByLabel("Include revision history", { exact: true }),
  ).toBeChecked();
  await expect(
    dialog.getByLabel("Encrypt backup", { exact: true }),
  ).not.toBeChecked();
  const bytes = await downloadBackup(page, dialog);
  const archive = await importArchiveBundle(bytes);
  expect(await hashDocument(archive.tournament)).toBe(
    await hashDocument(current),
  );
  expect(archive.tournament.description).toBe(initial.description);
  expect(archive.tournament.matches).toEqual(initial.matches);
  expect(
    archive.revisions.map((revision) => revision.tournament.revision),
  ).toEqual([1, 2]);
  expect(archive.revisions[0].tournament.title).toBe(initial.title);
  expect(archive.revisions[1].tournament.title).toBe(current.title);
  await expect
    .poll(async () => (await stored(page, initial.id)).lastBackupRevision)
    .toBe(2);
  await dialog.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page).toHaveURL(/#\/storage$/);
  await expect(
    page.getByText("No backup recorded", { exact: true }),
  ).toHaveCount(0);
});

test("backs up a locked vault only with its correct secret and keeps the archive encrypted", async ({
  page,
}) => {
  const initial = await fixture(page);
  await rename(page, "Private club backup");
  const current = (await stored(page, initial.id)).payload;
  await page.getByLabel("New vault secret", { exact: true }).fill(vaultSecret);
  await page
    .getByRole("button", { name: "Encrypt tournament & history", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Lock", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Lock", exact: true }).click();
  const dialog = await openBackup(page, "Protected tournament");
  await expect(
    dialog.getByLabel("Encrypt backup", { exact: true }),
  ).toHaveCount(0);
  await expect(
    dialog.getByLabel("Tournament password", { exact: true }),
  ).toBeVisible();
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await dialog
    .getByLabel("Tournament password", { exact: true })
    .fill("wrong-test-secret");
  await dialog
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "Incorrect secret or damaged encrypted data",
  );
  expect(downloads).toEqual([]);
  expect((await stored(page, initial.id)).lastBackupRevision).toBeUndefined();
  await dialog
    .getByLabel("Tournament password", { exact: true })
    .fill(vaultSecret);
  const bytes = await downloadBackup(page, dialog);
  const files = unzipSync(bytes);
  const manifest = JSON.parse(strFromU8(files["manifest.json"]));
  expect(manifest.encrypted).toBe(true);
  expect(manifest.document).toBe("encrypted.json");
  expect(files["tournament.json"]).toBeUndefined();
  const ciphertext = strFromU8(files["encrypted.json"]);
  expect(ciphertext).not.toContain(current.title);
  expect(ciphertext).not.toContain(initial.description);
  expect(ciphertext).not.toContain(vaultSecret);
  await expect(importArchiveBundle(bytes, "wrong-test-secret")).rejects.toThrow(
    "Incorrect secret or damaged encrypted data",
  );
  const archive = await importArchiveBundle(bytes, vaultSecret);
  expect(archive.tournament.title).toBe(current.title);
  expect(archive.tournament.matches).toEqual(current.matches);
  expect(archive.revisions).toHaveLength(2);
  const record = await stored(page, initial.id);
  expect(record.protected).toBe(true);
  expect(JSON.stringify(record)).not.toContain(initial.description);
  expect(JSON.stringify(record)).not.toContain(current.title);
  expect(JSON.stringify(record)).not.toContain(vaultSecret);
  await dialog.getByRole("button", { name: "Done", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Protected tournament", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Lock", exact: true }),
  ).toHaveCount(0);
});

test("canceling a prepared backup prevents a late download or backup record", async ({
  page,
}) => {
  const initial = await fixture(page);
  const dialog = await openBackup(page, initial.title);
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await page.evaluate(() => {
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = async (
      ...args: Parameters<SubtleCrypto["digest"]>
    ) => {
      const value = JSON.parse(new TextDecoder().decode(args[1])) as {
        format?: string;
      };
      const archive = value.format === "tournastudio-history-backup";
      if (archive) {
        document.documentElement.dataset.backupHashPending = "true";
        await new Promise<void>((resolve) => {
          document.addEventListener("release-backup-hash", () => resolve(), {
            once: true,
          });
        });
      }
      const result = await digest(...args);
      if (archive) {
        window.setTimeout(() => {
          document.documentElement.dataset.backupHashSettled = "true";
        }, 0);
      }
      return result;
    };
  });
  await dialog
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-backup-hash-pending",
    "true",
  );
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("release-backup-hash")),
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-backup-hash-settled",
    "true",
  );
  expect((await stored(page, initial.id)).lastBackupRevision).toBeUndefined();
  expect(downloads).toEqual([]);
  await expect(
    page.getByText("No backup recorded", { exact: true }),
  ).toBeVisible();
  await expect(dialog).not.toBeVisible();
});

test("a backup reminder downloads its listed tournament without opening the workspace", async ({
  page,
}) => {
  const initial = await fixture(page);
  await page.getByRole("link", { name: "Storage health", exact: true }).click();
  await page
    .getByLabel("Remind me to back up changed tournaments", { exact: true })
    .check();
  const reminders = page.locator(".backup-due-list");
  await expect(reminders).toContainText(initial.title);
  await reminders
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Download backup",
    exact: true,
  });
  const archive = await importArchiveBundle(await downloadBackup(page, dialog));
  expect(await hashDocument(archive.tournament)).toBe(
    await hashDocument(initial),
  );
  await expect(reminders).toHaveCount(0);
  await dialog.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page).toHaveURL(/#\/storage$/);
  await expect(
    page.getByText("No backup recorded", { exact: true }),
  ).toHaveCount(0);
});

test("verifies a recipient file before producing an applicable update and rejects a divergent copy", async ({
  page,
}) => {
  const initial = await fixture(page);
  const recipient = publicProjection(initial);
  const bytes = await exportArchive(recipient);
  await rename(page, "Updated recipient cup");
  const current = (await stored(page, initial.id)).payload;
  const assistant = await updateAssistant(page);
  const create = assistant.getByRole("button", {
    name: "Create update code",
    exact: true,
  });
  await expect(create).toBeDisabled();
  await assistant
    .getByLabel("Recipient's previous copy", { exact: true })
    .setInputFiles({
      name: "recipient.tourney",
      mimeType: "application/octet-stream",
      buffer: Buffer.from(bytes),
    });
  await assistant
    .getByRole("button", { name: "Check previous copy", exact: true })
    .click();
  await expect(assistant.getByText(/^Verified revision 1 from /)).toBeVisible();
  await create.click();
  const code = page.getByLabel("Portable code", { exact: true });
  await expect(code).toHaveValue(/^TSP1:/);
  const patch = await decodePatch(await code.inputValue());
  expect(patch.baseRevision).toBe(initial.revision);
  expect(patch.baseHash).toBe(await hashDocument(recipient));
  const updated = await applyPatch(recipient, patch);
  expect(await hashDocument(updated)).toBe(
    await hashDocument(publicProjection(current)),
  );
  expect(updated.description).toBe("");
  const divergent = { ...recipient, title: "Recipient made a local edit" };
  await assistant
    .getByLabel("Recipient's previous copy", { exact: true })
    .setInputFiles({
      name: "divergent.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(divergent)),
    });
  await expect(code).toHaveCount(0);
  await expect(create).toBeDisabled();
  await assistant
    .getByRole("button", { name: "Check previous copy", exact: true })
    .click();
  await expect(assistant.getByRole("alert")).toContainText(
    "This copy differs from the saved revision or selected privacy.",
  );
  await expect(assistant.getByText(/^Verified revision /)).toHaveCount(0);
  await expect(create).toBeDisabled();
  expect((await stored(page, initial.id)).payload.title).toBe(current.title);
});

test("a pending recipient file check cannot replace a newer manual revision choice", async ({
  page,
}) => {
  const initial = await fixture(page);
  await rename(page, "Revision two club");
  const second = (await stored(page, initial.id)).payload;
  await rename(page, "Revision three club");
  const assistant = await updateAssistant(page);
  await page.evaluate(() => {
    const original = Blob.prototype.text;
    let first = true;
    Blob.prototype.text = async function () {
      if (!first) return original.call(this);
      first = false;
      document.documentElement.dataset.recipientReadPending = "true";
      await new Promise<void>((resolve) => {
        document.addEventListener("release-recipient-read", () => resolve(), {
          once: true,
        });
      });
      const text = await original.call(this);
      document.documentElement.dataset.recipientReadFinished = "true";
      return text;
    };
  });
  await assistant
    .getByLabel("Recipient's previous copy", { exact: true })
    .setInputFiles({
      name: "old-copy.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(publicProjection(initial))),
    });
  await assistant
    .getByRole("button", { name: "Check previous copy", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-recipient-read-pending",
    "true",
  );
  await assistant
    .locator("summary")
    .filter({ hasText: "Enter a revision number instead" })
    .click();
  const revision = assistant.getByLabel("Recipient's current revision", {
    exact: true,
  });
  await revision.fill("2");
  await page.evaluate(() =>
    document.dispatchEvent(new Event("release-recipient-read")),
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-recipient-read-finished",
    "true",
  );
  await expect(revision).toHaveValue("2");
  await expect(assistant.getByText(/^Verified revision /)).toHaveCount(0);
  await assistant
    .getByRole("button", { name: "Create update code", exact: true })
    .click();
  const code = page.getByLabel("Portable code", { exact: true });
  await expect(code).toHaveValue(/^TSP1:/);
  const patch = await decodePatch(await code.inputValue());
  expect(patch.baseRevision).toBe(2);
  expect(patch.targetRevision).toBe(3);
  expect(patch.baseHash).toBe(await hashDocument(publicProjection(second)));
});

test("a recipient file stays verified when another local tab saves a newer revision", async ({
  page,
}) => {
  const initial = await fixture(page);
  const recipient = publicProjection(initial);
  const recipientHash = await hashDocument(recipient);
  await rename(page, "Results before the next round");
  const assistant = await updateAssistant(page);
  await assistant
    .getByLabel("Recipient's previous copy", { exact: true })
    .setInputFiles({
      name: "recipient.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(recipient)),
    });
  await assistant
    .getByRole("button", { name: "Check previous copy", exact: true })
    .click();
  const verified = assistant.getByText(/^Verified revision 1 from /);
  await expect(verified).toBeVisible();
  const create = assistant.getByRole("button", {
    name: "Create update code",
    exact: true,
  });
  await create.click();
  const code = page.getByLabel("Portable code", { exact: true });
  await expect(code).toHaveValue(/^TSP1:/);
  expect((await decodePatch(await code.inputValue())).targetRevision).toBe(2);

  const editor = await page.context().newPage();
  try {
    await editor.goto(`/#/t/${initial.id}`);
    await saved(editor);
    await rename(editor, "Results from another local tab");
    const current = (await stored(editor, initial.id)).payload;
    expect(current.revision).toBe(3);
    await page.bringToFront();
    await expect(page.locator(".workspace-title h1")).toHaveText(current.title);
    await expect(code).toHaveCount(0);
    await expect(verified).toBeVisible();
    await expect(create).toBeEnabled();
    await create.click();
    await expect(code).toHaveValue(/^TSP1:/);
    const patch = await decodePatch(await code.inputValue());
    expect(patch.baseRevision).toBe(1);
    expect(patch.baseHash).toBe(recipientHash);
    expect(patch.targetRevision).toBe(3);
    expect(await hashDocument(await applyPatch(recipient, patch))).toBe(
      await hashDocument(publicProjection(current)),
    );
  } finally {
    await editor.close();
  }
});
