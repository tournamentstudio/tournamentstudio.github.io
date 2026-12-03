import { expect, test } from "@playwright/test";
import { createParticipant, createTournament } from "../../src/domain/types";
import { generateStage } from "../../src/engine";
import { applySport } from "../../src/sports";

for (const locale of ["en", "fa", "ar", "hi", "bn", "ja", "ko"]) {
  for (const multi of [false, true]) {
    test(`${locale}: ${multi ? "multi-entrant" : "two-entrant"} scores align with unequal name lengths`, async ({
      page,
    }) => {
      let doc = createTournament(
        "Club championship / جام دوستانه",
        [
          "North university باشگاه دانشگاه تهران",
          "Atlas اطلس",
          "Cedar",
          "University club / 大学クラブ",
          "South",
        ]
          .slice(0, multi ? 5 : 2)
          .map((name, index) => createParticipant(name, index + 1)),
        multi ? "free-for-all" : "single-elimination",
      );
      if (!multi) doc = applySport(doc, "volleyball");
      doc = generateStage(doc, doc.stages[0].id);
      await page.goto("/");
      await page
        .getByRole("button", { name: "Import & restore", exact: true })
        .click();
      const importer = page.getByRole("dialog");
      await importer.locator('input[type="file"]').setInputFiles({
        name: "club.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(doc)),
      });
      await importer
        .getByRole("button", { name: "Preview import", exact: true })
        .click();
      await importer
        .getByRole("button", { name: "Save local copy", exact: true })
        .click();
      await expect(importer).not.toBeVisible();
      await page.getByTestId("language-select").selectOption(locale);
      await page
        .getByTestId("workspace-section-select")
        .selectOption("matches");
      await page.locator("button.match-tile").first().click();
      const scores = page.getByRole("dialog").locator(".score-entry");
      await expect(scores.locator("input")).toHaveCount(multi ? 5 : 2);
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => document.fonts.ready);
        const layout = await scores.evaluate((element) => {
          const style = getComputedStyle(element);
          const columns =
            style.display === "grid"
              ? style.gridTemplateColumns.split(" ").length
              : 2;
          const cards = [
            ...element.querySelectorAll<HTMLElement>(".score-side"),
          ].map((card) => {
            const input = card.querySelector("input")!.getBoundingClientRect();
            const name = card.querySelector("bdi")!;
            return {
              top: card.getBoundingClientRect().top,
              inputTop: input.top,
              inputBottom: input.bottom,
              nameFits: name.scrollWidth <= name.clientWidth + 2,
            };
          });
          return { columns, cards };
        });
        for (
          let index = 0;
          index < layout.cards.length;
          index += layout.columns
        ) {
          const row = layout.cards.slice(index, index + layout.columns);
          for (const key of ["top", "inputTop", "inputBottom"] as const) {
            const positions = row.map((card) => card[key]);
            expect(
              Math.max(...positions) - Math.min(...positions),
              `${locale} ${width}px ${key}`,
            ).toBeLessThanOrEqual(1);
          }
          expect(row.every((card) => card.nameFits)).toBe(true);
        }
      }
    });
  }
}
