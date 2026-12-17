import { test, expect } from "@playwright/test";

/* E2E: Ayarlar kartlarındaki ortak accordion deseni.
   Gerçek tarayıcıda görünürlük + aria + klavye (Enter/Space) davranışını doğrular. */
const IDS = [
  "ayar-wa-sablon",
  "ayar-excel-csv",
  "ayar-aylik-excel",
  "ayar-cakisma",
  "ayar-dis-liste",
  "mukerrer-bolum",
  "ayar-bakim"
];

test.describe("Ayarlar accordion", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.locator("#donemRozet").click();
    await expect(page.locator("#ayar-wa-sablonBar")).toBeVisible();
  });

  test("Ayarlar kartları varsayılan kapalı; tıklayınca açılır, tekrar tıklayınca kapanır", async ({ page }) => {
    test.setTimeout(60000); /* 7 kart × aç/kapa: animasyon beklemesi 30 sn sınırını aşabiliyor */
    for (const id of IDS) {
      const bar = page.locator("#" + id + "Bar");
      const panel = page.locator("#" + id + "Icerik");
      await expect(bar).toHaveAttribute("aria-expanded", "false");
      await expect(bar).toHaveAttribute("aria-controls", id + "Icerik");
      await expect(panel).toBeHidden();

      await bar.click();
      await expect(bar).toHaveAttribute("aria-expanded", "true");
      await expect(panel).toBeVisible();

      await bar.click();
      await expect(bar).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();
    }

    /* hidden içerikte de DOM'da kalır */
    await expect(page.locator("#wa-sablon-giris")).toHaveCount(1);
    await expect(page.locator("#csvDosyaInput")).toHaveCount(1);
    await expect(page.locator("#disListeInput")).toHaveCount(1);
    await expect(page.locator("#mukerrerKok button", { hasText: "Mükerrerleri Tara" })).toHaveCount(1);
  });

  test("klavye ile Enter/Space açar ve kapatır; başlık gerçek <button>", async ({ page }) => {
    const bar = page.locator("#ayar-excel-csvBar");
    const panel = page.locator("#ayar-excel-csvIcerik");

    expect(await bar.evaluate((el) => el.tagName)).toBe("BUTTON");
    expect(await bar.evaluate((el) => el.getAttribute("type"))).toBe("button");

    await bar.focus();
    await page.keyboard.press("Enter");
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();

    await page.keyboard.press("Space");
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();

    await page.keyboard.press("Space");
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
  });

  test("Detaylı Analiz ortak yardımcıyı kullanır: aria-controls + hidden + aç/kapa", async ({ page }) => {
    const bar = page.locator("#analizBar");
    const panel = page.locator("#analizIcerik");

    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(bar).toHaveAttribute("aria-controls", "analizIcerik");
    await expect(panel).toBeHidden();
    expect(await bar.evaluate((el) => el.tagName)).toBe("BUTTON");

    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("En çok ders alan öğrenciler");

    await bar.focus();
    await page.keyboard.press("Enter");
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
  });
});
