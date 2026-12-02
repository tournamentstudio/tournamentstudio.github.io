import { expect, type Page } from "@playwright/test";

export async function selectWorkspaceSection(
  page: Page,
  name: string | RegExp,
) {
  const picker = page.getByTestId("workspace-section-select");
  await expect(picker).toBeVisible();
  if (typeof name === "string") {
    await picker.selectOption({ label: name });
  } else {
    const option = picker.getByRole("option", { name });
    await expect(option).toHaveCount(1);
    await picker.selectOption((await option.getAttribute("value"))!);
  }
  if ((await picker.inputValue()) === "structure") {
    await expect(page.locator(".structure-studio")).toBeVisible();
    if (await page.locator(".draw-option-group").count())
      await openDrawSections(page);
  }
}

export async function openDrawSections(page: Page) {
  const groups = page.locator(".draw-option-group");
  await expect(groups).toHaveCount(5);
  for (const group of await groups.all()) {
    if ((await group.getAttribute("open")) === null)
      await group.locator(":scope > summary").click();
  }
}

export async function selectWorkspaceSectionWithKeyboard(
  page: Page,
  name: string,
) {
  const picker = page.getByTestId("workspace-section-select");
  const options = await picker.locator("option").allTextContents();
  const index = options.indexOf(name);
  expect(index).toBeGreaterThanOrEqual(0);
  const value = await picker.locator("option").nth(index).getAttribute("value");
  await picker.focus();
  await picker.press("Home");
  for (let step = 0; step < index; step++) await picker.press("ArrowDown");
  await picker.press("Enter");
  await expect(picker).toHaveValue(value!);
}
