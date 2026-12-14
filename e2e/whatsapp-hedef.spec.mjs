import { test, expect, devices } from "@playwright/test";
import { riskSatiriHazirla } from "./risk-hazirlik.mjs";
import { BEKLENEN_METIN } from "./risk-hazirlik.mjs";

/* E2E-WA-HEDEF: aynı kullanıcı akışı iki farklı cihazda koşar.
   Telefonda (Android tarayıcı taklidi) wa.me açılır.
   Bilgisayarda WhatsApp Web açılır ve mesaj panoya kopyalanır.
   Cihaz kararı uygulamanın kendi kodundadır (waMobilMi); test bunu arayüzden görür. */
const WA_ME = "https://wa.me/905551112233?text=" + encodeURIComponent(BEKLENEN_METIN);
const WA_WEB = "https://web.whatsapp.com/send?phone=905551112233&text=" + encodeURIComponent(BEKLENEN_METIN);

/* Pixel 7: Android kullanıcı aracısı, dokunmatik ekran, 412×915 görünüm.
   defaultBrowserType çıkarılır: describe içinde tarayıcı tipi değiştirilemez.
   isMobile kapalı: Chromium'un "sayfayı sığdır" yakınlaştırması düzeni 806 px'e
   genişletiyor; görünüm yine telefon genişliğine indirilir (aşağıda). */
const { defaultBrowserType: _tarayici, ...PIXEL7 } = devices["Pixel 7"];
const TELEFON_GENISLIK = PIXEL7.viewport;

/* Kurulum (öğrenci + öğretmen + iki ders) 30 s'lik varsayılan sınırı zorluyor;
   bu dosyadaki iki test de aynı kurulumu yapar. */
test.describe.configure({ timeout: 180000 });

test.describe("telefon (Android tarayıcı taklidi)", () => {
  /* Hazırlık geniş ekranda yapılır: plan formu telefonda yeniden çizilirken
     alanlar kararsız kalıyor. Mesaj butonuna basıldığı an telefon görünümüdür. */
  test.use({ ...PIXEL7, isMobile: false, viewport: { width: 1280, height: 900 } });

  test("Mesaj butonu telefonda wa.me bağlantısı açar", async ({ page }) => {
    const riskSatir = await riskSatiriHazirla(page);

    /* Telefon taklidi gerçekten etkin: uygulama mobil cihazı görmeli. */
    const ua = await page.evaluate(() => window.navigator.userAgent);
    expect(ua).toContain("Android");

    /* Telefon genişliğine geç: düzen telefonda çizilir, cihaz kararı değişmez. */
    await page.setViewportSize(TELEFON_GENISLIK);
    await expect(riskSatir).toBeVisible();

    await riskSatir.getByRole("button", { name: /Mesaj/ }).click();

    const urller = await page.evaluate(() => window.__acilanUrl);
    expect(urller.length).toBe(1);
    expect(urller[0]).toBe(WA_ME);

    /* Telefonda pano uyarısı çıkmaz: mesaj WhatsApp uygulamasında hazır açılır. */
    await expect(page.locator("#toastAlan")).not.toContainText("panoya kopyalandı");
    await expect(riskSatir).toContainText("Son: ");
  });
});

test.describe("bilgisayar (masaüstü Chromium)", () => {
  test("Mesaj butonu bilgisayarda WhatsApp Web bağlantısı açar ve metni panoya kopyalar", async ({ page }) => {
    const riskSatir = await riskSatiriHazirla(page);

    const ua = await page.evaluate(() => window.navigator.userAgent);
    expect(ua).not.toContain("Android");

    await riskSatir.getByRole("button", { name: /Mesaj/ }).click();

    const urller = await page.evaluate(() => window.__acilanUrl);
    expect(urller.length).toBe(1);
    expect(urller[0]).toBe(WA_WEB);
    await expect(page.locator("#toastAlan")).toContainText("panoya kopyalandı");
  });
});
