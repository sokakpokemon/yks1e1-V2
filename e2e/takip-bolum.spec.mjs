import { test, expect } from "@playwright/test";

/* E2E: Takip › "Bölümler" başlığı — 9 sekme tek başlık altında açılır-kapanır çubuk.
   Varsayılan kapalı; kapalıyken başlıkta aktif sekme adı görünür; tercih localStorage'da
   (yksTakipBolumAcik) hatırlanır; derin bağlantılar çubuğu otomatik açar. */
test.describe("Takip bölüm başlığı", () => {
  test("varsayılan kapalı + aktif sekme adı; aç → 9 sekme + sekme değişimi; kapat → ad güncellenir; yenileme tercihi hatırlar", async ({ page }) => {
    await page.goto("/");
    const bar = page.locator("#takipBolumBar");
    const panel = page.locator("#takipSecimleri");
    const etiket = page.locator("#takipBolumAktif");

    /* (a) Açılış: çubuk kapalı, başlıkta aktif sekme adı görünür. */
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(bar).toHaveAttribute("aria-controls", "takipSecimleri");
    await expect(bar).toContainText("Bölümler");
    await expect(etiket).toBeVisible();
    await expect(etiket).toHaveText("· Ders Yoklaması");
    await expect(panel).toBeHidden();

    /* (b) Başlığa tıkla → 9 sekme görünür (aynı satır düzeni, taşma yok). */
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(page.locator("#takipSecimleri .takip-alt-btn")).toHaveCount(9);
    const gizli = await page.locator("#takipSecimleri .takip-alt-btn").evaluateAll((els) => els.filter((e) => e.getClientRects().length === 0).length);
    expect(gizli).toBe(0);
    await expect(etiket).toBeHidden();
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(tasma).toBeLessThanOrEqual(1);

    /* (c) Bir sekmeye tıkla → içerik değişir, sekme aktif olur. */
    await page.locator("#takip-raporlar").click();
    await expect(page.locator("#takip-raporlar")).toHaveClass(/aktif/);
    await expect(page.locator("#takipIcerik")).toContainText("Raporlama ve Kayıt Merkezi");

    /* (d) Başlığı kapat → çubuk gizlenir, başlıkta yeni aktif sekme adı görünür. */
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
    await expect(etiket).toBeVisible();
    await expect(etiket).toHaveText("· Rapor Merkezi");

    /* (e) Sayfayı yenile → kapalı tercihi hatırlanır. */
    await page.reload();
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
    await expect(etiket).toHaveText("· Ders Yoklaması");

    /* Açık tercihi de hatırlanır. */
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await page.reload();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(page.locator("#takipSecimleri .takip-alt-btn")).toHaveCount(9);
  });

  test("Genel Bakış → Eksik veli numarası: çubuk otomatik açılır, Rapor Merkezi sekmesi aktif olur", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#takipSecimleri")).toBeHidden();

    await page.locator("#gbEksikVeliBtn").click();

    await expect(page.locator("#takipBolumBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#takipSecimleri")).toBeVisible();
    await expect(page.locator("#takip-raporlar")).toHaveClass(/aktif/);
    await expect(page.locator("#rpKok")).toBeVisible();
  });

  test("Genel Bakış → Geciken ödev: çubuk otomatik açılır, Ödevler sekmesi aktif olur", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#takipSecimleri")).toBeHidden();

    await page.locator("#gbGecikenOdevBtn").click();

    await expect(page.locator("#takipBolumBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#takipSecimleri")).toBeVisible();
    await expect(page.locator("#takip-odevler")).toHaveClass(/aktif/);
    const uzunluk = await page.locator("#takipIcerik").evaluate((el) => (el.textContent || "").length);
    expect(uzunluk).toBeGreaterThan(50);
  });
});
