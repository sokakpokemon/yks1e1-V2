import { test, expect } from "@playwright/test";

/* E2E: Takip › Deneme Sınavı ekranındaki "Yeni Deneme Ekle" accordion'ı.
   Form kapalı gelir; grafik ve liste açıktır. Form açılıp kayıt yapılınca
   kayıt listede görünür ve form art arda kayıt için açık kalır. */
test.describe("Deneme Sınavı form accordion", () => {
  test("form kapalı gelir; açılır, kayıt eklenir, form açık kalır", async ({ page }) => {
    await page.goto("/");
    /* TAKIP-BOLUM: sekme çubuğu varsayılan kapalı → önce başlık açılır, sonra sekmeye tıklanır. */
    await page.locator("#takipBolumBar").click();
    await expect(page.locator("#takipSecimleri")).toBeVisible();
    await page.locator("#takip-denemeler").click();

    const bar = page.locator("#deneme-formBar");
    const panel = page.locator("#deneme-formIcerik");

    /* Varsayılan: form kapalı; grafik ve liste görünür. */
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(bar).toHaveAttribute("aria-controls", "deneme-formIcerik");
    await expect(panel).toBeHidden();
    await expect(page.locator("#__dsGrafikKutu")).toBeVisible();
    await expect(page.locator("#__dsListeKutu")).toBeVisible();
    expect(await bar.evaluate((el) => el.tagName)).toBe("BUTTON");

    /* Formu aç: alanlar görünür. */
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(page.locator("#__dsTarih")).toBeVisible();
    await expect(page.locator("#__dsAd")).toBeVisible();
    await expect(page.locator("#__dsTur")).toBeVisible();
    await expect(page.locator("#__dsOgr")).toBeVisible();

    /* Bir deneme kaydet. Sınav türü seçimi ekranı yeniden çizer; önce o seçilir. */
    await page.locator("#__dsTur").selectOption("tyt");
    await expect(panel).toBeVisible();
    await page.locator("#__dsTarih").fill("2026-12-10");
    await page.locator("#__dsAd").fill("E2E Deneme Kaydı");
    await page.locator("#__dsOgr").selectOption({ index: 0 });
    await page.locator("#__ds-d0-dogru").fill("30");
    await page.locator("#__ds-d0-yanlis").fill("10");
    await page.getByRole("button", { name: /Denemeyi Kaydet/ }).click();

    /* Başarı bildirimi + liste satırı. */
    await expect(page.locator("#toastAlan")).toContainText("Deneme kaydedildi");
    await expect(page.locator("#__dsListeKutu")).toContainText("E2E Deneme Kaydı");
    await expect(page.locator("#__dsListeKutu")).toContainText("27.5");

    /* Form açık kalır; alanlar temizlenir (art arda kayıt). */
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(page.locator("#__dsAd")).toBeVisible();
    await expect(page.locator("#__dsAd")).toHaveValue("");
    await expect(page.locator("#__dsGrafikKutu")).toBeVisible();
  });
});
