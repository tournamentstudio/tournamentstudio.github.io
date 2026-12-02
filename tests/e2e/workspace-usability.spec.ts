import { expect, test, type Page } from "@playwright/test";
import {
  createParticipant,
  createTournament,
  type Tournament,
} from "../../src/domain/types";
import { generateStage } from "../../src/engine";
import { selectWorkspaceSection } from "./workspace-navigation";

function fixture() {
  let doc = createTournament(
    "Court day / روز مسابقه",
    ["Roma", "Cedar", "شیراز", "Atlas"].map((name, index) =>
      createParticipant(name, index + 1),
    ),
    "round-robin",
  );
  doc.timezone = "America/Los_Angeles";
  doc = generateStage(doc, doc.stages[0].id);
  doc.schedule.resources = [
    { id: "a", name: "Court A" },
    { id: "b", name: "Court B" },
  ];
  doc.matches.forEach((match, index) => {
    match.referee = index % 2 ? "Ref B" : "Ref A";
    match.resourceId = index % 2 ? "b" : "a";
    match.scheduledAt = `2026-12-02T${String(23 - index).padStart(2, "0")}:00:00Z`;
  });
  return doc;
}
async function open(page: Page, doc: Tournament) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Import & restore", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "court-day.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(doc)),
  });
  await dialog
    .getByRole("button", { name: "Preview import", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Save local copy", exact: true })
    .click();
  await expect(page.locator(".workspace-fieldset")).toBeEnabled();
}
async function stored(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("TournaStudio");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<unknown>((resolve, reject) => {
        const request = db
          .transaction("documents")
          .objectStore("documents")
          .get(location.hash.split("/")[2]);
        request.onsuccess = () => resolve(request.result.payload);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
}
test("grouped navigation and match filters survive reload without editing the tournament", async ({
  page,
}) => {
  const doc = fixture();
  await open(page, doc);
  const before = await stored(page);
  const picker = page.getByTestId("workspace-section-select");
  await expect(picker.locator("optgroup")).toHaveCount(4);
  await expect(picker.locator("option")).toHaveCount(16);
  await expect(page.locator(".workspace-tabs button")).toHaveCount(5);
  await selectWorkspaceSection(page, "Matches");
  await page.locator(".match-desk-filters > summary").click();
  await page.getByLabel("Court or resource", { exact: true }).selectOption("a");
  await page.getByLabel("Referee", { exact: true }).selectOption("Ref A");
  await page.getByLabel("Scheduled date", { exact: true }).fill("2026-12-02");
  await page.getByLabel("Start time", { exact: true }).fill("10:00");
  await page.getByLabel("End time", { exact: true }).fill("16:00");
  await page
    .getByLabel("Match order", { exact: true })
    .selectOption("schedule");
  await expect(page.locator(".match-tile")).toHaveCount(3);
  await expect(page.locator(".match-tile time").first()).toHaveAttribute(
    "datetime",
    /2026-12-02/,
  );
  const expectedTimes = [
    "2026-12-02T19:00:00Z",
    "2026-12-02T21:00:00Z",
    "2026-12-02T23:00:00Z",
  ];
  expect(
    await page
      .locator(".match-tile time")
      .evaluateAll((items) =>
        items.map((item) => item.getAttribute("datetime")),
      ),
  ).toEqual(expectedTimes);
  await page.reload();
  await expect(picker).toHaveValue("matches");
  await expect(
    page.getByLabel("Court or resource", { exact: true }),
  ).toHaveValue("a");
  await expect(page.getByLabel("Match order", { exact: true })).toHaveValue(
    "schedule",
  );
  await expect(page.locator(".match-tile")).toHaveCount(3);
  expect(await stored(page)).toEqual(before);
  await page.getByTestId("language-select").selectOption("fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
});
test("protected tournaments do not retain private match searches or referee filters", async ({
  page,
}) => {
  const doc = fixture();
  await open(page, doc);
  await selectWorkspaceSection(page, "Matches");
  await page.getByLabel("Search matches", { exact: true }).fill("Roma");
  await selectWorkspaceSection(page, "Settings");
  await page
    .getByLabel("New vault secret", { exact: true })
    .fill("synthetic-view-test-secret");
  await page
    .getByRole("button", { name: "Encrypt tournament & history", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Lock tournament now", exact: true }),
  ).toBeVisible();
  await selectWorkspaceSection(page, "Matches");
  await page
    .getByLabel("Search matches", { exact: true })
    .fill("Private search");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("tournastudio-workspace-views-v1"),
    ),
  ).toBeNull();
});
test("advanced draw sections keep optional controls collapsed and expose enabled settings", async ({
  page,
}) => {
  const doc = createTournament(
    "Draw review",
    Array.from({ length: 8 }, (_, index) =>
      createParticipant(`Team ${index + 1}`, index + 1),
    ),
  );
  await open(page, doc);
  await page.getByTestId("workspace-section-select").selectOption("structure");
  await page
    .getByRole("button", { name: "Configure knockout draw", exact: true })
    .click();
  const groups = page.locator(".draw-option-group");
  await expect(groups).toHaveCount(5);
  await expect(groups.locator(":scope > summary")).toHaveText([
    "Seed pots",
    "Region and organization",
    "Geographic distance",
    "Venues",
    "Seeds and BYEs",
  ]);
  await expect(
    page.getByText("No extra restrictions", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Protected seed positions", { exact: true }),
  ).not.toBeVisible();
  const summary = groups
    .locator(":scope > summary")
    .filter({ hasText: "Seeds and BYEs" });
  await summary.focus();
  await summary.press("Enter");
  await page.getByLabel("Protected seed positions", { exact: true }).fill("2");
  await expect(page.locator(".draw-settings-summary")).toContainText(
    "Protected positions",
  );
  await page.getByLabel("Protected seed positions", { exact: true }).fill("0");
  await expect(
    page.getByLabel("Protected seed positions", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Protected seed positions", { exact: true }).fill("2");
  await summary.press("Enter");
  await expect(
    page.getByLabel("Protected seed positions", { exact: true }),
  ).not.toBeVisible();
  await expect(page.locator(".draw-settings-summary")).toContainText(
    "Protected positions",
  );
});
