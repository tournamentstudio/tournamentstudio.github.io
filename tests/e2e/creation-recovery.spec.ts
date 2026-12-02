import { expect, test, type Page } from "@playwright/test";
import { creationDraftKey } from "../../src/app/creation-draft";

test.beforeEach(({ page }) => {
  page.on("dialog", async (dialog) => {
    expect(dialog.type()).toBe("beforeunload");
    await dialog.accept();
  });
});

async function start(page: Page, title = "Setup recovery / جام باشگاه") {
  await page.goto("/#/create");
  await page.getByLabel("Tournament title", { exact: true }).fill(title);
}
async function storedDraft(page: Page) {
  return page.evaluate((key) => sessionStorage.getItem(key), creationDraftKey);
}

test("unfinished setup confirms cancellation and can stay open", async ({
  page,
}) => {
  await start(page);
  expect(await storedDraft(page)).toBeNull();
  await page
    .getByRole("button", { name: "Back to your desk", exact: true })
    .click();
  const confirm = page.getByRole("dialog", { name: "Leave this setup?" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByLabel("Tournament title", { exact: true }),
  ).toHaveValue("Setup recovery / جام باشگاه");
  await page
    .getByRole("button", { name: "Back to your desk", exact: true })
    .click();
  await confirm
    .getByRole("button", { name: "Leave setup", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/$/);
  expect(await storedDraft(page)).toBeNull();
});

test("opted-in setup resumes after reload and is removed before protected creation", async ({
  page,
}) => {
  await start(page);
  await page
    .getByLabel("Keep a setup draft in this tab", { exact: true })
    .check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const entrants = "Roma\nشیراز\nMadrid\n東京";
  await page
    .getByLabel("Or paste names, one per line", { exact: true })
    .fill(entrants);
  await expect(
    page.getByText("Setup draft saved", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("A setup draft is available in this tab.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Tournament title", { exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Resume setup", exact: true }).click();
  await expect(
    page.getByLabel("Or paste names, one per line", { exact: true }),
  ).toHaveValue(entrants);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByLabel("Keep this tournament in a protected vault", { exact: true })
    .check();
  expect(await storedDraft(page)).toBeNull();
  await expect(
    page.getByLabel("Keep a setup draft in this tab", { exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel("Vault secret", { exact: true })
    .fill("example-vault-secret");
  expect(await storedDraft(page)).toBeNull();
  await page
    .getByRole("button", { name: "Create tournament", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/t\/[^/]+$/);
  await expect(page.locator(".save-status")).toHaveText("Saved locally");
  const record = await page.evaluate(async () => {
    const request = indexedDB.open("TournaStudio");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<string>((resolve, reject) => {
        const read = db
          .transaction("documents")
          .objectStore("documents")
          .get(location.hash.split("/")[2]);
        read.onsuccess = () => resolve(JSON.stringify(read.result));
        read.onerror = () => reject(read.error);
      });
    } finally {
      db.close();
    }
  });
  expect(record).not.toContain("example-vault-secret");
  expect(record).not.toContain("Setup recovery");
  expect(record).not.toContain('"Roma"');
  expect(await storedDraft(page)).toBeNull();
});

test("unsupported setup data remains untouched until explicit discard", async ({
  page,
}) => {
  const raw = JSON.stringify({
    version: 9,
    setup: { title: "Unknown format" },
  });
  await page.addInitScript(
    ({ key, value }) => sessionStorage.setItem(key, value),
    { key: creationDraftKey, value: raw },
  );
  await page.goto("/#/create");
  await expect(
    page.getByText(
      "This saved setup cannot be restored. Discard it to start a new setup.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(await storedDraft(page)).toBe(raw);
  await page
    .getByRole("button", { name: "Discard draft", exact: true })
    .click();
  await expect(
    page.getByLabel("Tournament title", { exact: true }),
  ).toBeEnabled();
  expect(await storedDraft(page)).toBeNull();
});

test("inline format advice creates the selected groups and schedule defaults", async ({
  page,
}) => {
  await start(page, "Advice cup");
  await page
    .getByLabel("Keep a setup draft in this tab", { exact: true })
    .check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Participant count", { exact: true }).fill("18");
  await page.locator(".creation-advisor > summary").click();
  await page.getByLabel("Match minutes", { exact: true }).fill("20");
  await page.getByLabel("Playing resources", { exact: true }).fill("3");
  const groups = page.locator(".creation-advisor-options article").filter({
    has: page.getByRole("heading", {
      name: "Groups & pools + playoffs",
      exact: true,
    }),
  });
  await expect(groups).toContainText("39");
  await groups
    .getByRole("button", { name: "Use this format", exact: true })
    .click();
  await expect(
    page.getByLabel("Competition format", { exact: true }),
  ).toHaveValue("groups");
  await expect(
    page.getByLabel("Participant count", { exact: true }),
  ).toHaveValue("18");
  await expect(
    page.getByLabel("Number of groups", { exact: true }),
  ).toHaveValue("4");
  await expect(
    page.getByLabel("Add a knockout playoff stage", { exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Create tournament", exact: true })
    .click();
  await expect(page).toHaveURL(/#\/t\/[^/]+$/);
  await expect(page.locator(".save-status")).toHaveText("Saved locally");
  expect(await storedDraft(page)).toBeNull();
  const document = await page.evaluate(async () => {
    const request = indexedDB.open("TournaStudio");
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<import("../../src/domain/types").Tournament>(
        (resolve, reject) => {
          const read = db
            .transaction("documents")
            .objectStore("documents")
            .get(location.hash.split("/")[2]);
          read.onsuccess = () => resolve(read.result.payload);
          read.onerror = () => reject(read.error);
        },
      );
    } finally {
      db.close();
    }
  });
  expect(document.participants).toHaveLength(18);
  expect(document.stages).toHaveLength(2);
  expect(document.stages[0].config.groupCount).toBe(4);
  expect(document.matches).toHaveLength(32);
  expect(document.stages[1].sources).toEqual([
    { stageId: document.stages[0].id, count: 2, perGroup: true },
  ]);
  expect(document.schedule.matchMinutes).toBe(20);
  expect(document.schedule.resources).toHaveLength(3);
});

test("failed tournament creation retains the opted-in recovery draft", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === "documents")
        throw new DOMException(
          "Test storage quota reached",
          "QuotaExceededError",
        );
      return key === undefined
        ? original.call(this, value)
        : original.call(this, value, key);
    };
  });
  await start(page, "Recovery after failed creation");
  await page
    .getByLabel("Keep a setup draft in this tab", { exact: true })
    .check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect
    .poll(async () => JSON.parse((await storedDraft(page)) ?? "{}").setup?.step)
    .toBe(2);
  await page
    .getByRole("button", { name: "Create tournament", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/#\/create$/);
  expect(JSON.parse((await storedDraft(page))!).setup.title).toBe(
    "Recovery after failed creation",
  );
  await page.reload();
  await page.getByRole("button", { name: "Resume setup", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Theme and privacy", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".creation-summary h3")).toHaveText(
    "Recovery after failed creation",
  );
});
