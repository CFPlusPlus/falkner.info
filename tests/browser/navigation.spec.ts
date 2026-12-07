import { expect, test } from "@playwright/test";

test("Im Querformat lässt sich Kontakt im gesperrten Menü erscrollen und öffnen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menü öffnen" }).click();
  const dialog = page.getByRole("dialog", { name: "Navigation" });
  const contact = dialog.getByRole("link", { name: /^Kontakt/ });
  await expect(contact).not.toBeInViewport();
  const scrollY = await page.evaluate(() => window.scrollY);
  await dialog.getByRole("link", { name: /^Über/ }).hover();
  await page.mouse.wheel(0, 700);
  await expect(contact).toBeInViewport({ ratio: 1 });
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  await contact.click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(dialog).toBeHidden();
  await expect(page.locator("#contact-title")).toBeInViewport();
});

test("Markenlink und Menübutton zeigen im Kontrastmodus den Tastaturfokus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Zum Inhalt springen" }),
  ).toBeFocused();
  for (const control of [
    page.getByRole("link", { name: /^falkner\.info/ }),
    page.getByRole("button", { name: "Menü öffnen" }),
  ]) {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS("outline-style", "solid");
    expect(
      await control.evaluate((el) =>
        parseFloat(getComputedStyle(el).outlineWidth),
      ),
    ).toBeGreaterThan(0);
  }
});

test.describe("Mobile Navigation ohne JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });

  test("Alle Abschnittslinks sind erreichbar und Kontakt führt zum Ziel", async ({
    page,
  }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    const nav = header.getByRole("navigation", { name: "Navigation" });
    for (const name of [
      "Über",
      "Projekte",
      "Interessen",
      "Bilder",
      "Kontakt",
    ]) {
      await expect(nav.getByRole("link", { name, exact: true })).toBeInViewport(
        { ratio: 1 },
      );
    }
    await expect(header.getByRole("button")).toHaveCount(0);
    await nav.getByRole("link", { name: "Kontakt" }).click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator("#contact-title")).toBeInViewport();
  });
});

test("Über ist als aktueller Abschnitt markiert und verliert die Markierung im Hero", async ({
  page,
}) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  const about = header.getByRole("link", { name: "Über", exact: true });
  await page
    .locator("#about")
    .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await expect(about).toHaveAttribute("data-active", "true");
  await expect(about).toHaveAttribute("aria-current", "location");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(
    header.locator('[data-active="true"], [aria-current]'),
  ).toHaveCount(0);
});
