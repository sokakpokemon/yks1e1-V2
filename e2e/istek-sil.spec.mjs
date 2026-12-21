import { test, expect } from "@playwright/test";

/* E2E-ISTEK-SIL: İstek Havuzu'nda silme akışı.
   1280px ve 375px: havuz kartında sil butonu görünür · onay modalı açılır · onay sonrası kart kaybolur ·
   DB.istekler'den kalkar · toast görünür · sayfada yatay taşma yok. */

for (const vp of [{ w: 1280, h: 900 }, { w: 375, h: 812 }]) {
  test.describe(`İstek Havuzu silme ${vp.w}px`, () => {
    test("kartta sil butonu görünür, onay modalı açılır, onay sonrası kart kaybolur, taşma yok", async ({ page }) => {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto("/index.html");
      await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.istekler));
      if (await page.evaluate(() => DB.istekler.length === 0)) {
        await page.evaluate(() => {
          DB.istekler.push({ id: "e2e-istek-sil", ogrenciId: DB.ogrenciler[0].id, ogrenciAd: DB.ogrenciler[0].ad, dersId: "mat", konu: "Limit", durum: "bekliyor", olusturma: todayKey(), saat: "15:30", donemId: DB.aktifDonemId });
          renderHavuz();
        });
      }

      const kart = page.locator("#havuzBolum .istek-kart[data-istek]").first();
      await expect(kart).toBeVisible();
      const id = await kart.getAttribute("data-istek");
      const silBtn = kart.locator('button[onclick^="istekSil"]');
      await expect(silBtn).toBeVisible();
      await expect(silBtn).toHaveAttribute("aria-label", "İsteği sil");

      /* Taşma yok (sil butonu dahil kart içinde kalır). */
      const tasma = await page.evaluate(() => ({ docW: document.documentElement.scrollWidth, vw: window.innerWidth }));
      expect(tasma.docW).toBeLessThanOrEqual(tasma.vw);

      await silBtn.click();
      await expect(page.locator("#onayModal")).toBeVisible();
      await expect(page.locator("#onayMetin")).toHaveText("Bu isteği silmek istediğinize emin misiniz?");
      /* Onay öncesi kayıt duruyor. */
      expect(await page.evaluate((i) => DB.istekler.some((r) => r.id === i), id)).toBe(true);

      await page.locator("#onayButon").click();
      await expect(page.locator("#onayModal")).toBeHidden();
      await expect(page.locator(`#havuzBolum .istek-kart[data-istek="${id}"]`)).toHaveCount(0);
      expect(await page.evaluate((i) => DB.istekler.some((r) => r.id === i), id)).toBe(false);
      await expect(page.locator("#toastAlan")).toContainText("İstek silindi");

      const sonTasma = await page.evaluate(() => ({ docW: document.documentElement.scrollWidth, vw: window.innerWidth }));
      expect(sonTasma.docW).toBeLessThanOrEqual(sonTasma.vw);
    });
  });
}
