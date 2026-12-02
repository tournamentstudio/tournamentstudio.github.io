import { expect, test, type Page } from "@playwright/test";
import {
  createParticipant,
  createTournament,
  type Tournament,
} from "../../src/domain/types";
import { generateStage } from "../../src/engine";
import { selectWorkspaceSection } from "./workspace-navigation";

function fixture(aggregate = false) {
  const draft = createTournament(
    "Scorekeeper review",
    ["Cedar سرو", "Atlas اطلس", "North شمال", "South جنوب"].map((name, index) =>
      createParticipant(name, index + 1),
    ),
  );
  if (aggregate)
    draft.stages[0].config.aggregate = {
      version: 1,
      legs: 2,
      tieBreak: "manual",
    };
  return generateStage(draft, draft.stages[0].id);
}

async function open(page: Page, doc: Tournament) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Import & restore", exact: true })
    .click();
  const importer = page.getByRole("dialog");
  await importer
    .locator('input[type="file"]')
    .setInputFiles({
      name: "scorekeeper.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(doc)),
    });
  await importer
    .getByRole("button", { name: "Preview import", exact: true })
    .click();
  await importer
    .getByRole("button", { name: "Save local copy", exact: true })
    .click();
  await expect(page.locator(".save-status")).toHaveText("Saved locally");
  await selectWorkspaceSection(page, "Matches");
}

async function stored(page: Page, id: string): Promise<Tournament> {
  return page.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("TournaStudio");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<Tournament>((resolve, reject) => {
        const request = db
          .transaction("documents")
          .objectStore("documents")
          .get(id);
        request.onsuccess = () => resolve(request.result.payload);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, id);
}

test("saving and advancing waits for the database write", async ({ page }) => {
  const doc = fixture();
  await open(page, doc);
  await page.locator(".match-tile.ready").first().click();
  const dialog = page.getByRole("dialog", {
    name: "Enter result",
    exact: true,
  });
  const firstLabel = await dialog
    .locator(".score-entry input")
    .first()
    .getAttribute("aria-label");
  await dialog.locator(".score-entry input").first().fill("7");
  await dialog.locator(".score-entry input").nth(1).fill("2");
  await page.evaluate(() => {
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    let first = true;
    crypto.subtle.digest = async (
      ...args: Parameters<SubtleCrypto["digest"]>
    ) => {
      if (first) {
        first = false;
        document.documentElement.dataset.scoreSavePending = "true";
        await new Promise<void>((resolve) =>
          document.addEventListener("release-score-save", () => resolve(), {
            once: true,
          }),
        );
      }
      return digest(...args);
    };
  });
  await dialog
    .getByRole("button", { name: "Save and next match", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-score-save-pending",
    "true",
  );
  await expect(dialog.locator(".score-entry input").first()).toHaveAttribute(
    "aria-label",
    firstLabel!,
  );
  await expect(
    dialog.getByRole("button", { name: "Save and next match", exact: true }),
  ).toBeDisabled();
  expect(
    (await stored(page, doc.id)).matches.filter((match) => match.result),
  ).toHaveLength(0);
  await page.evaluate(() =>
    document.dispatchEvent(new Event("release-score-save")),
  );
  await expect(
    dialog.locator(".score-entry input").first(),
  ).not.toHaveAttribute("aria-label", firstLabel!);
  await expect(page.locator(".save-status")).toHaveText("Saved locally");
  expect(
    (await stored(page, doc.id)).matches.filter((match) => match.result),
  ).toHaveLength(1);
});

test("a failed save keeps the score draft and retries before advancing", async ({
  page,
}) => {
  const doc = fixture();
  await open(page, doc);
  await page.locator(".match-tile.ready").first().click();
  const dialog = page.getByRole("dialog", {
    name: "Enter result",
    exact: true,
  });
  const firstLabel = await dialog
    .locator(".score-entry input")
    .first()
    .getAttribute("aria-label");
  await dialog.locator(".score-entry input").first().fill("8");
  await dialog.locator(".score-entry input").nth(1).fill("3");
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === "documents")
        throw new DOMException(
          "Test storage quota reached",
          "QuotaExceededError",
        );
      return key === undefined
        ? put.call(this, value)
        : put.call(this, value, key);
    };
    document.addEventListener(
      "restore-score-writes",
      () => {
        IDBObjectStore.prototype.put = put;
      },
      { once: true },
    );
  });
  await dialog
    .getByRole("button", { name: "Save and next match", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "The result was not saved.",
  );
  await expect(dialog.locator(".score-entry input").first()).toHaveValue("8");
  await expect(dialog.locator(".score-entry input").first()).toHaveAttribute(
    "aria-label",
    firstLabel!,
  );
  expect(
    (await stored(page, doc.id)).matches.filter((match) => match.result),
  ).toHaveLength(0);
  await page.evaluate(() =>
    document.dispatchEvent(new Event("restore-score-writes")),
  );
  await dialog
    .getByRole("button", { name: "Save and next match", exact: true })
    .click();
  await expect(
    dialog.locator(".score-entry input").first(),
  ).not.toHaveAttribute("aria-label", firstLabel!);
  expect(
    (await stored(page, doc.id)).matches.filter((match) => match.result),
  ).toHaveLength(1);
});

for (const aggregate of [false, true])
  test(`${aggregate ? "aggregate" : "standard"} drafts survive closing but require confirmation before leaving`, async ({
    page,
  }) => {
    const doc = fixture(aggregate);
    await open(page, doc);
    await page.locator(".match-tile.ready").first().click();
    const dialog = page.getByRole("dialog", {
      name: "Enter result",
      exact: true,
    });
    const input = aggregate
      ? dialog.getByRole("spinbutton").first()
      : dialog.locator(".score-entry input").first();
    await input.fill("9");
    await dialog.press("Escape");
    await expect(
      dialog.getByText("This result has unsaved edits.", { exact: true }),
    ).toBeVisible();
    await dialog
      .getByRole("button", { name: "Keep draft and close", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    expect(
      (await stored(page, doc.id)).matches.filter((match) => match.result),
    ).toHaveLength(0);
    await page.getByRole("link", { name: "Home", exact: true }).click();
    const leave = page.getByRole("dialog", {
      name: "Leave unfinished work?",
      exact: true,
    });
    await expect(leave).toBeVisible();
    await leave.getByRole("button", { name: "Cancel", exact: true }).click();
    await selectWorkspaceSection(page, "Standings");
    await selectWorkspaceSection(page, "Matches");
    await page.locator(".match-tile.ready").first().click();
    await expect(
      dialog.getByText(
        "Draft restored. These scores are not official until you save the result.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(input).toHaveValue("9");
    await dialog.press("Escape");
    await dialog
      .locator(".match-draft-exit")
      .getByRole("button", { name: "Discard edits", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole("link", { name: "Home", exact: true }).click();
    await expect(page).toHaveURL(/#\/$/);
  });

test("protected match drafts never enter browser storage and disappear on lock", async ({
  page,
}) => {
  const doc = fixture();
  await open(page, doc);
  await selectWorkspaceSection(page, "Settings");
  const secret = `test-only-${crypto.randomUUID()}`;
  await page.getByLabel("New vault secret", { exact: true }).fill(secret);
  await page
    .getByRole("button", { name: "Encrypt tournament & history", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Lock", exact: true }),
  ).toBeVisible();
  await selectWorkspaceSection(page, "Matches");
  await page.locator(".match-tile.ready").first().click();
  const dialog = page.getByRole("dialog", {
    name: "Enter result",
    exact: true,
  });
  await dialog.locator(".score-entry input").first().fill("9");
  await dialog
    .getByText("Sets, referee, and private notes", { exact: true })
    .click();
  const privateNote = "Unsubmitted private referee note";
  await dialog
    .getByLabel("Private organizer notes", { exact: true })
    .fill(privateNote);
  await dialog.press("Escape");
  await dialog
    .getByRole("button", { name: "Keep draft and close", exact: true })
    .click();
  const browserStorage = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("TournaStudio");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const records = await Promise.all(
        [...db.objectStoreNames].map(
          (name) =>
            new Promise((resolve, reject) => {
              const request = db.transaction(name).objectStore(name).getAll();
              request.onsuccess = () => resolve(request.result);
              request.onerror = () => reject(request.error);
            }),
        ),
      );
      return JSON.stringify({
        local: { ...localStorage },
        session: { ...sessionStorage },
        records,
      });
    } finally {
      db.close();
    }
  });
  expect(browserStorage).not.toContain(privateNote);
  expect(browserStorage).not.toContain(secret);
  await page.getByRole("button", { name: "Lock", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: doc.title, exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Protected tournament", exact: true })
    .click();
  const unlock = page.getByRole("dialog", {
    name: "Unlock your tournament",
    exact: true,
  });
  await unlock.getByLabel("Vault secret", { exact: true }).fill(secret);
  await unlock
    .getByRole("button", { name: "Unlock tournament", exact: true })
    .click();
  await expect(unlock).toHaveCount(0);
  await selectWorkspaceSection(page, "Matches");
  await page.locator(".match-tile.ready").first().click();
  await expect(dialog.locator(".score-entry input").first()).toHaveValue("0");
  await expect(
    dialog.getByText(
      "Draft restored. These scores are not official until you save the result.",
      { exact: true },
    ),
  ).toHaveCount(0);
});
