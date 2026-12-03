import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import {
  createParticipant,
  createTournament,
  type Locale,
} from "../../src/domain/types";
import { generateStage, recordResult } from "../../src/engine";
import {
  localeCodes,
  localeDirection,
  localeTag,
} from "../../src/i18n/locales";

const catalogs = Object.fromEntries(
  localeCodes
    .filter((locale) => locale !== "en" && locale !== "fa")
    .map((locale) => [
      locale,
      JSON.parse(readFileSync(`src/i18n/catalogs/${locale}.json`, "utf8")),
    ]),
) as Record<string, Record<string, string>>;
function label(locale: Locale, en: string, fa: string) {
  if (locale === "en") return en;
  return locale === "fa" ? fa : catalogs[locale][en];
}

async function importTournament(page: Page) {
  let doc = createTournament(
    "Coppa del club / جام دوستانه",
    ["Roma باشگاه", "Madrid سرو", "North شمال", "South جنوب"].map(
      (name, index) => createParticipant(name, index + 1),
    ),
    "round-robin",
  );
  doc = generateStage(doc, doc.stages[0].id);
  const match = doc.matches[0];
  doc = recordResult(doc, match.id, {
    outcome: "played",
    scores: [13, 7],
    winnerIds: [match.slots[0].participantId!],
    recordedAt: "2026-12-02T20:00:00Z",
  });
  doc.revision = 3;
  await page.goto("/");
  await page
    .getByRole("button", { name: "Import & restore", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "club.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(doc)),
  });
  await dialog
    .getByRole("button", { name: "Preview import", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Save local copy", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".save-status")).toHaveText("Saved locally");
  return doc.participants.find(
    (participant) => participant.id === match.slots[0].participantId,
  )!.name;
}

async function storedDocument(page: Page) {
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

async function selectedTextFits(select: Locator) {
  const measurement = await select.evaluate((node: HTMLSelectElement) => {
    const style = getComputedStyle(node);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    return {
      text: node.selectedOptions[0].text,
      textWidth: context.measureText(node.selectedOptions[0].text).width,
      available:
        node.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight) -
        20,
    };
  });
  expect(measurement.textWidth, measurement.text).toBeLessThanOrEqual(
    measurement.available,
  );
}

for (const locale of localeCodes) {
  test(`${locale}: sharing choices fit and explain their scope without changing saved results`, async ({
    page,
  }) => {
    const winnerName = await importTournament(page);
    const before = await storedDocument(page);
    await page.getByTestId("language-select").selectOption(locale);
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      localeDirection(locale),
    );
    await expect(
      page.locator(".workspace-heading .game-identity"),
    ).toContainText(label(locale, "Generic competition", "رقابت عمومی"));
    await page
      .getByTestId("workspace-section-select")
      .selectOption("structure");
    await expect(page.locator(".structure-graph-toolbar")).toContainText(
      `${label(locale, "Stages", "مراحل")}: ${new Intl.NumberFormat(localeTag(locale)).format(1)}`,
    );
    await expect(page.locator(".stage-node").first()).toContainText(
      `${label(locale, "Matches", "دیدارها")}: ${new Intl.NumberFormat(localeTag(locale)).format(6)}`,
    );
    await page.getByTestId("workspace-section-select").selectOption("share");
    const guide = page.locator(".transfer-guide");
    const purpose = guide.getByLabel(
      label(
        locale,
        "What do you want to transfer?",
        "چه چیزی را منتقل می‌کنید؟",
      ),
      { exact: true },
    );
    const privacy = guide.getByLabel(
      label(locale, "Transfer privacy", "اطلاعات ارسالی"),
      { exact: true },
    );
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => document.fonts.ready);
      for (const [value, en, fa] of [
        ["snapshot", "Current tournament and results", "مسابقات و نتایج فعلی"],
        [
          "recipe",
          "Tournament setup without names or results",
          "تنظیمات مسابقات بدون نام و نتیجه",
        ],
        ["update", "Changes since an earlier revision", "تغییرها از نسخه قبلی"],
        ["backup", "A backup for myself", "پشتیبان برای خودم"],
      ]) {
        await purpose.selectOption(value);
        await expect(purpose).toHaveAccessibleDescription(
          label(locale, en, fa),
        );
        await selectedTextFits(purpose);
      }
      await purpose.selectOption("snapshot");
      for (const [value, en, fa] of [
        [
          "public",
          "For spectators: results and schedule",
          "برای تماشاگر: نتایج و برنامه",
        ],
        [
          "private",
          "For an organizer: all private details",
          "برای برگزارکننده: همه جزئیات خصوصی",
        ],
      ]) {
        await privacy.selectOption(value);
        await expect(privacy).toHaveAccessibleDescription(
          label(locale, en, fa),
        );
        await selectedTextFits(privacy);
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
    }
    await page
      .getByTestId("workspace-section-select")
      .selectOption("standings");
    const table = page.locator(".standings-frame table").first();
    await expect(table).toBeVisible();
    const headers = await table.locator("thead th").allTextContents();
    const winner = table.locator("tbody tr").filter({ hasText: winnerName });
    for (const [heading, value] of [
      [label(locale, "For", "زده"), 13],
      [label(locale, "Against", "خورده"), 7],
    ] as const) {
      const column = headers.indexOf(heading);
      expect(column, heading).toBeGreaterThanOrEqual(0);
      await expect(winner.locator("td, th").nth(column)).toHaveText(
        new Intl.NumberFormat(localeTag(locale)).format(value),
      );
    }
    await page.getByTestId("workspace-section-select").selectOption("theme");
    const alignment = page.getByLabel(
      label(locale, "Text alignment", "چیدمان متن"),
      { exact: true },
    );
    await expect(alignment.locator('option[value="start"]')).toHaveText(
      label(locale, "Text start", "ابتدای متن"),
    );
    await expect(alignment.locator('option[value="end"]')).toHaveText(
      label(locale, "Text end", "انتهای متن"),
    );
    await expect(alignment).toHaveValue("start");
    await page.getByTestId("language-select").selectOption("en");
    await page.reload();
    await expect(page.locator(".workspace-fieldset")).toBeEnabled();
    expect(await storedDocument(page)).toEqual(before);
  });
}
