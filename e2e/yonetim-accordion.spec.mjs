import { test, expect } from "@playwright/test";

/* E2E: Yönetim 5 alanı exclusive accordion (YONETIM-ACCORDION).
   Öğretmen · Öğrenci · Sınıf · Ek Ders · Ayarlar. Varsayılan hepsi kapalı · başlıkta kısa özet ·
   bir başlık açılınca diğerleri kapanır · Genel Bakış şeridi accordion dışında kalır ·
   şerit tıklaması paneli açar. */
const PANELLER = ["ogretmen", "ogrenci", "sinif", "ekders", "ayar"];

test.describe("Yönetim accordion", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#yonetim-ogretmenBar")).toBeVisible();
  });

  test("5 başlık varsayılan kapalı; başlık özetleri görünür; şerit dışarıda", async ({ page }) => {
    for (const ad of PANELLER) {
      const bar = page.locator("#yonetim-" + ad + "Bar");
      await expect(bar).toHaveAttribute("aria-expanded", "false");
      await expect(bar).toHaveAttribute("aria-controls", "yonetim-" + ad + "Icerik");
      await expect(page.locator("#yonetim-" + ad + "Icerik")).toBeHidden();
    }
    const ogretmenBar = page.locator("#yonetim-ogretmenBar");
    await expect(ogretmenBar).toContainText("Öğretmen Tanımlama");
    await expect(ogretmenBar).toContainText(/\d+ öğretmen/);
    const ogrenciBar = page.locator("#yonetim-ogrenciBar");
    await expect(ogrenciBar).toContainText("Öğrenci");
    await expect(ogrenciBar).toContainText(/\d+ öğrenci/);
    await expect(ogrenciBar).not.toContainText("Sınıf");
    const sinifBar = page.locator("#yonetim-sinifBar");
    await expect(sinifBar).toContainText("Sınıf");
    await expect(sinifBar).toContainText(/\d+ sınıf/);
    const ekdersBar = page.locator("#yonetim-ekdersBar");
    await expect(ekdersBar).toContainText("Ek Ders");
    await expect(ekdersBar).toContainText(/\d+ kayıt/);
    const ayarBar = page.locator("#yonetim-ayarBar");
    await expect(ayarBar).toContainText("Ayarlar & Yedekleme");
    await expect(ayarBar).toContainText("Son yedek:");
    /* Genel Bakış şeridi accordion'a gömülü DEĞİL */
    await expect(page.locator("#genelBakisSerit")).toBeVisible();
    await expect(page.locator("#genelBakisSerit")).not.toHaveAttribute("aria-expanded", /.*/);
  });

  test("başlığa tıkla → panel açılır; başka başlığa tıkla → önceki kapanır (exclusive); tekrar tıkla → kapanır", async ({ page }) => {
    await page.locator("#yonetim-ogrenciBar").click();
    await expect(page.locator("#yonetim-ogrenciBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-ogrenciIcerik")).toBeVisible();
    await expect(page.locator("#o-ad")).toBeVisible();
    await expect(page.locator("#sinifSec")).toHaveCount(0);

    await page.locator("#yonetim-sinifBar").click();
    await expect(page.locator("#yonetim-sinifBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-sinifIcerik")).toBeVisible();
    await expect(page.locator("#sinifSec")).toBeVisible();
    await expect(page.locator("#yonetim-ogrenciBar")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#yonetim-ogrenciIcerik")).toBeHidden();

    await page.locator("#yonetim-ayarBar").click();
    await expect(page.locator("#yonetim-ayarBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-ayarIcerik")).toBeVisible();
    await expect(page.locator("#yonetim-sinifBar")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#yonetim-sinifIcerik")).toBeHidden();

    await page.locator("#yonetim-ekdersBar").click();
    await expect(page.locator("#yonetim-ekdersBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-ekdersIcerik")).toBeVisible();
    await expect(page.locator("#yonetim-ayarBar")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#yonetim-ayarIcerik")).toBeHidden();

    await page.locator("#yonetim-ekdersBar").click();
    await expect(page.locator("#yonetim-ekdersBar")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#yonetim-ekdersIcerik")).toBeHidden();
  });

  test("şerit tıklaması accordion üzerinden çalışır: dönem rozeti → Ayarlar + Dönem Yönetimi kartı", async ({ page }) => {
    await page.locator("#gbDonemRozet").click();
    await expect(page.locator("#yonetim-ayarBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-ayarIcerik")).toBeVisible();
    await expect(page.locator("#donemYonetimiKart")).toBeVisible();
    await expect(page.locator("#yonetim-ogretmenBar")).toHaveAttribute("aria-expanded", "false");
  });
});
