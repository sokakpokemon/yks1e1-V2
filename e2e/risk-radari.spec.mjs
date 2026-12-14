import { test, expect } from "@playwright/test";

/* E2E-SMOKE: gerçek tarayıcıda YALNIZ kullanıcı akışı.
   İç global (DB, saveDB, yenile, riskRadarHesapla ...) çağrısı YOK.
   Öğrenci ve öğretmen formdan eklenir; plan formunda öğrenci aramalı kutudan,
   öğretmen açılır listeden seçilir. Dersler formdan planlanır, durum "Gelmedi"
   butonuna tıklanarak işaretlenir. Sonra Risk Radarı kartındaki "Mesaj"
   butonuna tıklanır ve açılan wa.me URL'i ile "Son:" rozeti kontrol edilir. */
const OGRENCI = "E2E Öğrenci";
const OGRETMEN = "E2E Öğretmen";
const TEL = "0555 111 22 33";
const BEKLENEN_METIN = "Merhaba E2E Öğrenci, son 4 haftada 2 derse gelmedin. Birlikte bir plan yapalım.";

/* Takip modülü #f-ogrenci'yi gizleyip yerine aramalı kutu + sonuç listesi koyar.
   #f-ogretmen'i gizleyip yerine açılır liste koyar. Seçiciler bu görünür
   kontrolleri hedefler; gizli input'a doğrudan yazılmaz. */
const OGRENCI_ARAMA = '#planKart input[placeholder*="Öğrenci ara"]';
const OGRENCI_SONUC = "#planKart div[data-idx]";
const OGRETMEN_LISTE = "#f-ogretmen + select";

/* Gün farkı → YYYY-MM-DD (form date input biçimi). */
function gunOnce(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/* YYYY-MM-DD → GG.AA.YYYY (liste ve rozet biçimi). */
function trTarih(iso) {
  return iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4);
}

test("Risk Radarı: arayüzden girilen öğrenci için Mesaj butonu doğru WhatsApp URL'ini açar ve son mesaj rozeti düşer", async ({ page }) => {
  /* 1) window.open yakalanır: gerçek sekme açılmaz, URL kaydedilir. */
  await page.addInitScript(() => {
    window.__acilanUrl = [];
    window.open = function (url) {
      window.__acilanUrl.push(String(url));
      return null;
    };
  });

  await page.goto("/index.html");

  /* 2) Öğrenci formdan eklenir. Öğrenci ve veli telefonu AYNI: alıcı tipi hangisi
     seçilirse seçilsin wa.me numarası aynı olur. */
  await page.getByRole("button", { name: "Öğrenci & Sınıf" }).click();
  await page.fill("#o-ad", OGRENCI);
  await page.fill("#o-sinif", "12-E2E");
  await page.fill("#o-tel", TEL);
  await page.fill("#o-veli-tel", TEL);
  await page.getByRole("button", { name: "Öğrenciyi Kaydet" }).click();

  /* 3) Öğretmen formdan eklenir (MATEMATİK branşı: ders kaydı branş kuralını geçsin). */
  await page.getByRole("button", { name: "Öğretmen Tanımlama" }).click();
  await page.fill("#y-ad", OGRETMEN);
  await page.selectOption("#y-brans", "mat");
  await page.getByRole("button", { name: "Öğretmeni Kaydet" }).click();

  /* 4) Sayfa yenilenir: plan formundaki akıllı seçim listeleri açılışta bir kez
     doldurulur; yeni öğrenci/öğretmenin listeye girmesi için sayfa tazelenir. */
  await page.reload();

  /* 5) İki geçmiş ders formdan planlanır ve listeden "Gelmedi" işaretlenir.
     Geçmiş tarih için "Çakışmayı Yoksay" kutusu işaretlenir. */
  for (const gun of [3, 10]) {
    const tarih = gunOnce(gun);

    /* Akıllı seçim listesi 500 ms'lik yenilemeyle yeni öğrenciyi/öğretmeni alır. */
    await expect.poll(async () => {
      await page.fill(OGRENCI_ARAMA, OGRENCI);
      return page.locator(OGRENCI_SONUC).count();
    }, { timeout: 10000 }).toBeGreaterThan(0);
    await page.locator(OGRENCI_SONUC).filter({ hasText: OGRENCI }).first().click();

    await expect.poll(async () => {
      return page.locator(OGRETMEN_LISTE).evaluate((s, ad) => Array.from(s.options).some((o) => o.value === ad), OGRETMEN);
    }, { timeout: 10000 }).toBe(true);
    await page.selectOption(OGRETMEN_LISTE, OGRETMEN);

    await page.selectOption("#f-ders", "mat");
    await page.fill("#f-tarih", tarih);
    await page.selectOption("#f-saat", "15:30");
    await page.check("#f-yoksay");
    await page.click("#btnPlan");

    /* Ekranda görünen satır (gizli PDF tablosu hariç) bu tarihe ve bu öğrenciye ait olmalı:
       aynı tarihte başka bir ders varsa yanlış satıra tıklanmaz. */
    const satir = page.locator("#derslerBolum tr:visible").filter({ hasText: trTarih(tarih) }).filter({ hasText: OGRENCI }).first();
    await expect(satir).toBeVisible();
    const gelmedi = satir.getByRole("button", { name: "Öğrenci Gelmedi" });
    await gelmedi.click();
    await expect(gelmedi).toHaveAttribute("aria-pressed", "true");
  }

  /* 6) Risk Radarı kartı çıktı ve öğrenci satırında "Devamsızlık" rozeti var. */
  const riskSatir = page.locator("#riskRadarKart [data-risk-ogr]", { hasText: OGRENCI });
  await expect(riskSatir).toBeVisible();
  await expect(riskSatir).toContainText("Devamsızlık");

  /* 7) "Mesaj" butonuna gerçek tıklama. */
  await riskSatir.getByRole("button", { name: /Mesaj/ }).click();

  /* 8) Masaüstünde açılan URL: WhatsApp Web + uluslararası numara + riske özel metin. */
  const urller = await page.evaluate(() => window.__acilanUrl);
  expect(urller.length).toBe(1);
  expect(urller[0]).toBe("https://web.whatsapp.com/send?phone=905551112233&text=" + encodeURIComponent(BEKLENEN_METIN));

  /* 8b) Masaüstünde metin panoya kopyalanır; kullanıcı bildirim görür. */
  await expect(page.locator("#toastAlan")).toContainText("panoya kopyalandı");

  /* 9) Gönderim günlüğü yazıldı: satırda "Son: GG.AA.YYYY" rozeti görünür. */
  await expect(riskSatir).toContainText("Son: ");
});
