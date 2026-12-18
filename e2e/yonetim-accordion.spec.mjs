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
    /* Yeni Öğrenci formu varsayılan kapalı accordion; başlık tıklanınca açılır. */
    await expect(page.locator("#yonetim-ogrenci-formBar")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#o-ad")).toBeHidden();
    await page.locator("#yonetim-ogrenci-formBar").click();
    await expect(page.locator("#yonetim-ogrenci-formBar")).toHaveAttribute("aria-expanded", "true");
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

  test("Öğrenci paneli: form kapalı accordion + kayıt sonrası açık/alanlar boş + 16+ satır + tek sayaç", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.ogrenciler));
    await page.evaluate(() => {
      DB.ogrenciler = Array.from({ length: 20 }, (_, i) => ({
        id: "ea-" + (i + 1),
        ad: "Öğrenci " + (i + 1),
        sinif: i % 2 ? "11EA1" : "12-B",
        numara: String(i + 1).padStart(3, "0"),
        tel: "0555111" + String(1000 + i),
        veliTel: "0555111" + String(1000 + i),
        anneTel: "0555111" + String(1000 + i),
        babaTel: ""
      }));
      DB.dersler = [];
      yenile();
    });
    await page.locator("#yonetim-ogrenciBar").click();
    await expect(page.locator("#yonetim-ogrenciIcerik")).toBeVisible();

    /* 1) Form varsayılan kapalı accordion (katlaHTML) */
    const formBar = page.locator("#yonetim-ogrenci-formBar");
    await expect(formBar).toContainText("Yeni Öğrenci");
    await expect(formBar).toHaveAttribute("aria-expanded", "false");
    await expect(formBar).toHaveAttribute("aria-controls", "yonetim-ogrenci-formIcerik");
    await expect(page.locator("#yonetim-ogrenci-formIcerik")).toBeHidden();
    await expect(page.locator("#o-ad")).toBeHidden();

    /* 2) Başlık tıklanınca açılır; kompakt 2 sütun */
    await formBar.click();
    await expect(formBar).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-ogrenci-formIcerik")).toBeVisible();
    await expect(page.locator("#o-ad")).toBeVisible();
    await expect(page.locator("#o-sinif")).toBeVisible();
    await expect(page.locator("#o-tel")).toBeVisible();
    await expect(page.locator("#o-veli-tel")).toBeVisible();

    /* 3) Kayıt sonrası form açık kalır, alanlar temizlenir */
    await page.fill("#o-ad", "Yeni Kayıt");
    await page.fill("#o-sinif", "12-E2E");
    await page.fill("#o-numara", "099");
    await page.fill("#o-tel", "05559998877");
    await page.fill("#o-veli-tel", "05559998866");
    await page.getByRole("button", { name: "Öğrenciyi Kaydet" }).click();
    await expect(formBar).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-ogrenci-formIcerik")).toBeVisible();
    await expect(page.locator("#o-ad")).toBeVisible();
    await expect(page.locator("#o-ad")).toHaveValue("");
    await expect(page.locator("#o-sinif")).toHaveValue("");
    await expect(page.locator("#o-numara")).toHaveValue("");
    await expect(page.locator("#o-tel")).toHaveValue("");
    await expect(page.locator("#o-veli-tel")).toHaveValue("");
    await expect(page.locator("#ogrListeSayac")).toHaveText("21 öğrenci");
    await expect(page.locator("#yonetim-ogrenciIcerik")).toContainText("Yeni Kayıt");

    /* 4) Sayaç tek yerde: yalnız araç çubuğunda */
    await expect(page.locator("#ogrListeSayac")).toHaveCount(1);
    const baslikAlani = await page.evaluate(() => {
      const h = [...document.querySelectorAll("#yonetim-ogrenciIcerik h4")].find((x) => x.textContent.includes("Kayıtlı Öğrenciler"));
      return h ? h.parentElement.textContent : "";
    });
    expect(baslikAlani).not.toMatch(/öğrenci\s*$/);

    /* 5) Liste kapsayıcısı en az 16 satır gösterir (clientHeight / satır adımı) */
    const olcum = await page.evaluate(() => {
      const kutu = document.querySelector("#ogrArac").nextElementSibling;
      const satirlar = [...kutu.children];
      const ilk = satirlar[0].getBoundingClientRect();
      const ikinci = satirlar[1].getBoundingClientRect();
      const adim = ikinci.top - ilk.top;
      const kutuR = kutu.getBoundingClientRect();
      const tamGorunen = satirlar.filter((s) => { const r = s.getBoundingClientRect(); return r.top >= kutuR.top - 0.5 && r.bottom <= kutuR.bottom + 0.5; }).length;
      return { clientHeight: kutu.clientHeight, scrollHeight: kutu.scrollHeight, satirYuksekligi: ilk.height, adim, tamGorunen, sinif: kutu.className };
    });
    /* Kök index.html'de Tailwind JIT yok; sınıf sözleşmesi + ölçüm birlikte doğrulanır (dist'te overflow-y:auto ve 800px ölçüldü). */
    expect(olcum.sinif).toContain("overflow-y-auto");
    expect(olcum.sinif).toContain("h-[800px]");
    expect(olcum.tamGorunen).toBeGreaterThanOrEqual(16);
    expect(olcum.clientHeight / olcum.adim).toBeGreaterThanOrEqual(16);
  });

  test("şerit tıklaması accordion üzerinden çalışır: dönem rozeti → Ayarlar + Dönem Yönetimi kartı", async ({ page }) => {
    await page.locator("#gbDonemRozet").click();
    await expect(page.locator("#yonetim-ayarBar")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#yonetim-ayarIcerik")).toBeVisible();
    await expect(page.locator("#donemYonetimiKart")).toBeVisible();
    await expect(page.locator("#yonetim-ogretmenBar")).toHaveAttribute("aria-expanded", "false");
  });
});
