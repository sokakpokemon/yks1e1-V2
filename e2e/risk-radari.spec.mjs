import { test, expect } from "@playwright/test";

/* E2E-SMOKE: gerçek tarayıcıda DOM + WhatsApp URL kontrolü.
   Kaynak-metin süitlerinin (ks-*.mjs) göremediği yer: kart gerçekten çiziliyor mu,
   "Mesaj" butonuna tıklanınca doğru wa.me URL'i açılıyor mu, günlük rozeti çıkıyor mu. */
const OGRENCI = "e2e-risk-1";
const TEL = "0555 111 22 33";
const BEKLENEN_METIN = "Merhaba E2E Öğrenci, son 4 haftada 2 derse gelmedin. Birlikte bir plan yapalım.";

test("Risk Radarı: Mesaj butonu doğru wa.me URL'ini açar ve son mesaj rozeti düşer", async ({ page }) => {
  /* 1) window.open yakalanır: gerçek sekme açılmaz, URL kaydedilir. */
  await page.addInitScript(() => {
    window.__acilanUrl = [];
    window.open = function (url) {
      window.__acilanUrl.push(String(url));
      return null;
    };
  });

  await page.goto("/index.html");

  /* 2) İki devamsızlık + telefonu olan öğrenci eklenir; uygulama kendi API'siyle yenilenir. */
  const riskliSayi = await page.evaluate(({ id, tel }) => {
    const gun = (n) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };
    const donem = aktifDonemId();
    DB.ogrenciler.push({ id: id, ad: "E2E Öğrenci", sinif: "12-E2E", tel: tel });
    [
      { id: "e2e-d1", gun: 3 },
      { id: "e2e-d2", gun: 10 }
    ].forEach(function (x) {
      DB.dersler.push({
        id: x.id, ogrenciId: id, ogrenciAd: "E2E Öğrenci", dersId: "mat",
        tarih: gun(x.gun), saat: "15:00", durum: "iptal", katilimDurumu: "katilmadi", donemId: donem
      });
    });
    saveDB();
    yenile();
    return riskRadarHesapla().filter(function (r) { return r.ogrenciId === id; }).length;
  }, { id: OGRENCI, tel: TEL });

  expect(riskliSayi).toBe(1);

  /* 3) Satır gerçekten DOM'da ve üç nedeni var. */
  const satir = page.locator('[data-risk-ogr="' + OGRENCI + '"]');
  await expect(satir).toBeVisible();
  await expect(satir).toContainText("Devamsızlık");

  /* 4) "Mesaj" butonuna gerçek tıklama. */
  await satir.getByRole("button", { name: /Mesaj/ }).click();

  /* 5) Açılan URL: wa.me + uluslararası numara + riske özel metin. */
  const urller = await page.evaluate(() => window.__acilanUrl);
  expect(urller.length).toBe(1);
  expect(urller[0]).toBe("https://wa.me/905551112233?text=" + encodeURIComponent(BEKLENEN_METIN));

  /* 6) Gönderim günlüğü yazıldı: satırda "Son: GG.AA.YYYY" rozeti görünür. */
  await expect(satir).toContainText("Son: ");
});
