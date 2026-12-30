import { test, expect } from "@playwright/test";

/* E2E: Yönetim üstü kalıcı Genel Bakış şeridi + Ayarlar gruplama başlıkları.
   Senaryo: Yönetim görünür → şerit görünür → sayaçlar/uyarlar görünür →
   hızlı aksiyon (Yeni dönem) tetiklenir → dönem rozeti Dönem Yönetimi'ne gider. */
test.describe("Yönetim Genel Bakış şeridi", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#genelBakisSerit")).toBeVisible();
  });

  test("şerit görünür; dönem rozeti, sayaçlar, uyarılar ve hızlı aksiyonlar yerinde", async ({ page }) => {
    await expect(page.locator("#gbDonemRozet")).toBeVisible();
    await expect(page.locator("#gbDonemRozetYazi")).toHaveText(/\d{4}\/\d{4}/);
    await expect(page.locator("#gbOgrenciSayac")).toBeVisible();
    await expect(page.locator("#gbOgretmenSayac")).toBeVisible();
    await expect(page.locator("#gbSinifSayac")).toBeVisible();
    await expect(page.locator("#gbEksikVeliBtn")).toContainText("Eksik veli numarası");
    await expect(page.locator("#gbGecikenOdevBtn")).toContainText("Geciken ödev");
    await expect(page.locator("#gbSonYedekBtn")).toContainText("Son yedek");
    await expect(page.locator("#gbAksiyonYedek")).toBeVisible();
    await expect(page.locator("#gbAksiyonYukle")).toBeVisible();
    await expect(page.locator("#gbAksiyonYeniDonem")).toBeVisible();
    await expect(page.locator("#gbAksiyonKopya")).toBeVisible();
    /* Şerit accordion'a gömülü DEĞİL, alt sekme çubuğunun üstünde kalıcı */
    await expect(page.locator("#genelBakisSerit")).not.toHaveAttribute("aria-expanded", /.*/);
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(tasma).toBeLessThanOrEqual(1);
  });

  test("sınıf sayacı Sınıf panelini açar (sınıf seçici + program ızgarası)", async ({ page }) => {
    await page.locator("#gbSinifBtn").click();
    await expect(page.locator("#yonetim-sinifBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-sinifIcerik")).toBeVisible();
    await expect(page.locator("#sinifSec")).toBeVisible();
    await expect(page.locator("#yeniSinifAd")).toBeVisible();
    await expect(page.locator("#yonetim-ogrenciBar")).toHaveAttribute("aria-expanded", "false");
  });

  test("hızlı aksiyon 'Yeni dönem' yeni dönemi oluşturur ve rozeti günceller", async ({ page }) => {
    await page.locator("#gbAksiyonYeniDonem").click();
    await expect(page.locator("#toastAlan")).toContainText("2027/2028 dönemi oluşturuldu");
    await expect(page.locator("#gbDonemRozetYazi")).toHaveText("2027/2028");
  });

  test("dönem rozeti Ayarlar › Dönem Yönetimi kartına gider; gruplama başlıkları ve accordion çalışır", async ({ page }) => {
    await page.locator("#gbDonemRozet").click();
    await expect(page.locator("#donemYonetimiKart")).toBeVisible();
    await expect(page.locator('[data-ayar-grup="veri-yonetimi"]')).toContainText("Veri Yönetimi");
    await expect(page.locator('[data-ayar-grup="program-tanimlama"]')).toContainText("Program Tanımlama");
    /* WhatsApp Mesaj Taslakları kartı Veri Yönetimi başlığından sonra, Program Tanımlama başlığından önce */
    await expect(page.locator("#waSablonKart")).toBeVisible();
    const waGrupSirada = await page.evaluate(() => {
      const vy = document.querySelector('[data-ayar-grup="veri-yonetimi"]');
      const pt = document.querySelector('[data-ayar-grup="program-tanimlama"]');
      const wa = document.getElementById("waSablonKart");
      const sonra = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      return sonra(vy, wa) && sonra(wa, pt);
    });
    expect(waGrupSirada).toBe(true);
    /* Mevcut accordion davranışı bozulmadı */
    const bar = page.locator("#ayar-excel-csvBar");
    await expect(bar).toHaveAttribute("aria-expanded", "false");
    await bar.click();
    await expect(bar).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#ayar-excel-csvIcerik")).toBeVisible();
  });
});
