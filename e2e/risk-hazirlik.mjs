import { expect } from "@playwright/test";

/* E2E ORTAK HAZIRLIK: iki spec de aynı kullanıcı akışını kullanır.
   YALNIZ arayüz: iç global (DB, saveDB, yenile, riskRadarHesapla ...) çağrısı YOK.
   Öğrenci ve öğretmen formdan eklenir; plan formunda öğrenci aramalı kutudan,
   öğretmen açılır listeden seçilir. Dersler formdan planlanır, durum "Gelmedi"
   butonuna tıklanarak işaretlenir. Sonunda Risk Radarı satırı döndürülür. */
export const OGRENCI = "E2E Öğrenci";
export const OGRETMEN = "E2E Öğretmen";
export const TEL = "0555 111 22 33";
export const BEKLENEN_METIN = "Merhaba E2E Öğrenci, son 4 haftada 2 derse gelmedin. Birlikte bir plan yapalım.";
export const BEKLENEN_RISK_SATIRI = "#riskRadarKart [data-risk-ogr]";

/* Takip modülü #f-ogrenci'yi gizleyip yerine aramalı kutu + sonuç listesi koyar.
   #f-ogretmen'i gizleyip yerine açılır liste koyar. Seçiciler bu görünür
   kontrolleri hedefler; gizli input'a doğrudan yazılmaz. */
const OGRENCI_ARAMA = '#planKart input[placeholder*="Öğrenci ara"]';
const OGRENCI_SONUC = "#planKart div[data-idx]";
const OGRETMEN_LISTE = "#f-ogretmen + select";

/* Gün farkı → YYYY-MM-DD (form date input biçimi). */
export function gunOnce(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/* YYYY-MM-DD → GG.AA.YYYY (liste ve rozet biçimi). */
export function trTarih(iso) {
  return iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4);
}

/* window.open yakalanır: gerçek sekme açılmaz, URL kaydedilir.
   addInitScript sayfa yüklenmeden önce çalışır; her test bunu kendisi çağırır. */
export function acilanUrlYakala(page) {
  return page.addInitScript(() => {
    window.__acilanUrl = [];
    window.open = function (url) {
      window.__acilanUrl.push(String(url));
      return null;
    };
  });
}

export async function riskSatiriHazirla(page) {
  await acilanUrlYakala(page);

  await page.goto("/index.html");

  /* Öğrenci formdan eklenir. Öğrenci ve veli telefonu AYNI: alıcı tipi hangisi
     seçilirse seçilsin numara aynı olur. */
  await page.locator("#yonetim-ogrenciBar").click();
  /* Yeni Öğrenci formu varsayılan kapalı accordion: önce başlığa tıkla. */
  await page.locator("#yonetim-ogrenci-formBar").click();
  await expect(page.locator("#o-ad")).toBeVisible();
  await page.fill("#o-ad", OGRENCI);
  await page.fill("#o-sinif", "12-E2E");
  await page.fill("#o-tel", TEL);
  await page.fill("#o-veli-tel", TEL);
  await page.getByRole("button", { name: "Öğrenciyi Kaydet" }).click();

  /* Öğretmen formdan eklenir (MATEMATİK branşı: ders kaydı branş kuralını geçsin). */
  await page.getByRole("button", { name: "Öğretmen Tanımlama" }).click();
  await page.fill("#y-ad", OGRETMEN);
  await page.selectOption("#y-brans", "mat");
  await page.getByRole("button", { name: "Öğretmeni Kaydet" }).click();

  /* Sayfa yenilenir: plan formundaki akıllı seçim listeleri açılışta bir kez
     doldurulur; yeni öğrenci/öğretmenin listeye girmesi için sayfa tazelenir. */
  await page.reload();

  /* İki geçmiş ders formdan planlanır ve listeden "Gelmedi" işaretlenir.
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
    /* KATILIM-NOTU: Gelmedi seçimi işaretlendikten sonra açıklama notu modalı açılır;
       bu akış not girmez — Atla ile kapatılır. */
    await expect(page.locator("#katilimNotModal")).toBeVisible();
    await page.locator("#katilimNotAtlaBtn").click();
    await expect(page.locator("#katilimNotModal")).toBeHidden();
  }

  /* Risk Radarı kartı çıktı ve öğrenci satırında "Devamsızlık" rozeti var. */
  const riskSatir = page.locator(BEKLENEN_RISK_SATIRI, { hasText: OGRENCI });
  await expect(riskSatir).toBeVisible();
  await expect(riskSatir).toContainText("Devamsızlık");
  return riskSatir;
}
