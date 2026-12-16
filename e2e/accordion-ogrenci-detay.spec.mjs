import { test, expect } from "@playwright/test";

/* E2E: Öğrenci Detay accordion bölümleri + Net Gelişim Grafiği yeniden çizimi.
   Deneme paneli kapalıyken grafik çizilmez; panel açılınca hook grafiği görünür
   canvas'ta yeniden çizer ve Chart.getChart(canvas) canlı bir örnek döndürür. */
test.describe("Öğrenci Detay accordion", () => {
  test("bölümler varsayılan açık/kapalı; Deneme Sınavları açılınca grafik çizilir", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => typeof ogrenciDetayAc === "function" && typeof DB !== "undefined" && DB.ogrenciler && DB.ogrenciler.length > 0);

    await page.evaluate(() => {
      const o = DB.ogrenciler[0];
      DB.denemeler = [
        { id: "e2e-n1", tarih: "2026-11-20", ad: "E2E TYT 1", ogrenciId: o.id, ogrenciAd: o.ad, tur: "tyt", dersler: [], toplamNet: 60 },
        { id: "e2e-n2", tarih: "2026-12-04", ad: "E2E TYT 2", ogrenciId: o.id, ogrenciAd: o.ad, tur: "tyt", dersler: [], toplamNet: 85 }
      ];
      if (typeof saveDB === "function") saveDB();
      ogrenciDetayAc(o.id);
    });

    const birebirBar = page.locator("#detay-birebirBar");
    const odevBar = page.locator("#detay-odevBar");
    const denemeBar = page.locator("#detay-denemeBar");
    const denemePanel = page.locator("#detay-denemeIcerik");

    /* Varsayılan: Birebir açık; Ödev ve Deneme kapalı. */
    await expect(birebirBar).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#detay-birebirIcerik")).toBeVisible();
    await expect(odevBar).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#detay-odevIcerik")).toBeHidden();
    await expect(denemeBar).toHaveAttribute("aria-expanded", "false");
    await expect(denemeBar).toHaveAttribute("aria-controls", "detay-denemeIcerik");
    await expect(denemePanel).toBeHidden();
    expect(await denemeBar.evaluate((el) => el.tagName)).toBe("BUTTON");

    /* Deneme Sınavları'nı aç: panel görünür, canvas ölçülür, Chart örneği canlı. */
    await denemeBar.click();
    await expect(denemeBar).toHaveAttribute("aria-expanded", "true");
    await expect(denemePanel).toBeVisible();
    const canvas = page.locator("#__dsOgrGrafik");
    await expect(canvas).toBeVisible();

    await expect.poll(async () => page.evaluate(() => {
      const cv = document.getElementById("__dsOgrGrafik");
      if (!cv || typeof Chart === "undefined") return false;
      const r = cv.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && cv.width > 0 && cv.height > 0 && !!Chart.getChart(cv);
    }), { timeout: 10000 }).toBe(true);

    /* Tekrar tıklayınca kapanır (panel hidden, grafik hook'u kapanışta çalışmaz). */
    await denemeBar.click();
    await expect(denemeBar).toHaveAttribute("aria-expanded", "false");
    await expect(denemePanel).toBeHidden();
  });
});
