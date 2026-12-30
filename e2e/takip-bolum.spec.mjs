import { test, expect } from "@playwright/test";

/* E2E: Takip › "Bölümler" başlığı — master toggle: 9 sekme + içerik (#takipIcerik)
   tek başlık altında açılır-kapanır. Varsayılan kapalı; kapalıyken hem sekme çubuğu
   hem içerik gizlidir. Başlıkta aktif sekme adı görünür; tercih localStorage'da
   (yksTakipBolumAcik) hatırlanır; derin bağlantılar ikisini de otomatik açar. */
test.describe("Takip bölüm başlığı", () => {
  test("varsayılan kapalı + aktif sekme adı; aç → 9 sekme + içerik + sekme değişimi; kapat → ikisi de gizlenir, ad güncellenir; yenileme tercihi hatırlar", async ({ page }) => {
    await page.goto("/");
    const bar = page.locator("#takipBolumBar");
    const panel = page.locator("#takipSecimleri");
    const icerik = page.locator("#takipIcerik");
    const etiket = page.locator("#takipBolumAktif");

    /* (a) Açılış: çubuk kapalı, sekme çubuğu ve içerik gizli, başlıkta aktif sekme adı görünür. */
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(bar).toHaveAttribute("aria-controls", "takipSecimleri");
    await expect(bar).toContainText("Bölümler");
    await expect(etiket).toBeVisible();
    await expect(etiket).toHaveText("· Ders Yoklaması");
    await expect(panel).toBeHidden();
    await expect(icerik).toBeHidden();
    await expect(icerik).toHaveAttribute("hidden", "");

    /* (b) Başlığa tıkla → 9 sekme ve içerik görünür (aynı satır düzeni, taşma yok). */
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(icerik).toBeVisible();
    await expect(icerik).not.toHaveAttribute("hidden", "");
    await expect(page.locator("#takipSecimleri .takip-alt-btn")).toHaveCount(9);
    const gizli = await page.locator("#takipSecimleri .takip-alt-btn").evaluateAll((els) => els.filter((e) => e.getClientRects().length === 0).length);
    expect(gizli).toBe(0);
    await expect(etiket).toBeHidden();
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(tasma).toBeLessThanOrEqual(1);

    /* (c) Bir sekmeye tıkla → içerik değişir, sekme aktif olur. */
    await page.locator("#takip-raporlar").click();
    await expect(page.locator("#takip-raporlar")).toHaveClass(/aktif/);
    await expect(icerik).toBeVisible();
    await expect(icerik).toContainText("Raporlama ve Kayıt Merkezi");

    /* (d) Başlığı kapat → hem sekme çubuğu hem içerik gizlenir, başlıkta yeni aktif sekme adı görünür. */
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
    await expect(icerik).toBeHidden();
    await expect(icerik).toHaveAttribute("hidden", "");
    await expect(etiket).toBeVisible();
    await expect(etiket).toHaveText("· Rapor Merkezi");

    /* (e) Sayfayı yenile → kapalı tercihi hatırlanır. */
    await page.reload();
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
    await expect(icerik).toBeHidden();
    await expect(etiket).toHaveText("· Ders Yoklaması");

    /* Açık tercihi de hatırlanır. */
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await page.reload();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(icerik).toBeVisible();
    await expect(page.locator("#takipSecimleri .takip-alt-btn")).toHaveCount(9);
  });

  test("Genel Bakış → Eksik veli numarası: çubuk + içerik otomatik açılır, Rapor Merkezi sekmesi aktif olur", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#takipSecimleri")).toBeHidden();
    await expect(page.locator("#takipIcerik")).toBeHidden();

    await page.locator("#gbEksikVeliBtn").click();

    await expect(page.locator("#takipBolumBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#takipSecimleri")).toBeVisible();
    await expect(page.locator("#takipIcerik")).toBeVisible();
    await expect(page.locator("#takip-raporlar")).toHaveClass(/aktif/);
    await expect(page.locator("#rpKok")).toBeVisible();
    const aktifSekme = page.locator("#rpKok").getByRole("button", { name: "Eksik Veli Numarası" });
    await expect(aktifSekme).toBeVisible();
    await expect(aktifSekme).toHaveAttribute("aria-pressed", "true");
  });

  test("Genel Bakış → Geciken ödev: çubuk + içerik otomatik açılır, Ödevler sekmesi aktif olur", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#takipSecimleri")).toBeHidden();
    await expect(page.locator("#takipIcerik")).toBeHidden();

    await page.locator("#gbGecikenOdevBtn").click();

    await expect(page.locator("#takipBolumBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#takipSecimleri")).toBeVisible();
    await expect(page.locator("#takipIcerik")).toBeVisible();
    await expect(page.locator("#takip-odevler")).toHaveClass(/aktif/);
    const uzunluk = await page.locator("#takipIcerik").evaluate((el) => (el.textContent || "").length);
    expect(uzunluk).toBeGreaterThan(50);
  });
});
