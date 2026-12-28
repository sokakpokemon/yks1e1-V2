import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

/* E2E: Yedek al / yedekten yükle akışı.
   1) Yedek Al: .json dosyası iner, zarf (uygulama/sürüm/veri) doğru, Son Yedek zamanı kaydedilir.
   2) Yedekten Veri Yükle: onay modalı → veri değişir → toast + localStorage güncellenir.
   3) Yanlış uygulama/sürüm zarfı ve bozuk JSON reddedilir; veri değişmez, modal açılmaz.
   4) Otomatik Yedekten Geri Yükle (IndexedDB): onay → veri geri gelir. */
function ornekVeri(etiket) {
  const oid = "yd-o-" + etiket, tid = "yd-t-" + etiket, did = "yd-d-" + etiket;
  return {
    kurulus: "2026-12-01",
    ksVer: 2,
    donemler: [{ id: "donem-2026-2027", ad: "2026/2027", aktif: true }],
    aktifDonemId: "donem-2026-2027",
    sinifProgDonemId: "donem-2026-2027",
    ogretmenler: [{ id: tid, ad: "Yedek Hoca " + etiket, brans: "mat", avail: { sinif: {}, musait: [] } }],
    ogrenciler: [{ id: oid, ad: "Yedek Öğrenci " + etiket, sinif: "12-Y", numara: "777", tel: "", veliTel: "05551112233", anneTel: "", babaTel: "" }],
    sinifProg: {}, sinifIds: {}, sinifProgDonemler: {}, istekler: [], ekDersler: [], denemeler: [],
    dersler: [{
      id: did, ogrenciId: oid, ogrenciAd: "Yedek Öğrenci " + etiket, ogretmenId: tid, ogretmenAd: "Yedek Hoca " + etiket,
      dersId: "mat", tarih: "2026-12-20", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: "donem-2026-2027"
    }]
  };
}
function zarf(veri, ek) {
  return JSON.stringify(Object.assign({ uygulama: "YKS Birebir Takip", surum: 1, tarih: new Date().toISOString(), veri }, ek || {}));
}
async function ayarlariAc(page) {
  await page.goto("/index.html");
  await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.ogrenciler));
  await page.locator("#donemRozet").click();
  await expect(page.locator("#yonetim-ayarIcerik")).toBeVisible();
}

test.describe("Yedek al / yedekten yükle", () => {
  test("Yedek Al: JSON iner, zarf doğru, Son Yedek kaydedilir", async ({ page }) => {
    await ayarlariAc(page);
    const btn = page.getByRole("button", { name: /Sistem Verilerini Bilgisayara Yedekle/ });
    const [download] = await Promise.all([page.waitForEvent("download"), btn.click()]);
    expect(download.suggestedFilename()).toMatch(/^yks-birebir-yedek-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}\.json$/);
    const paket = JSON.parse(readFileSync(await download.path(), "utf8"));
    expect(paket.uygulama).toBe("YKS Birebir Takip");
    expect(paket.surum).toBe(1);
    expect(Array.isArray(paket.veri.dersler)).toBe(true);
    const dbDers = await page.evaluate(() => DB.dersler.length);
    expect(paket.veri.dersler.length).toBe(dbDers);
    const sonYedek = await page.evaluate(() => localStorage.getItem("yksOto_sonYedek_v1"));
    expect(sonYedek).toBeTruthy();
    expect(Number.isFinite(Date.parse(sonYedek))).toBe(true);
    /* Yeniden açılışta Arşiv Durumu "Henüz yedek alınmadı" göstermez. */
    await ayarlariAc(page);
    await expect(page.locator("#yonetim-ayarIcerik")).not.toContainText("Henüz yedek alınmadı");
    await expect(page.locator("#yonetim-ayarIcerik")).toContainText("Son Yedek:");
  });

  test("Yedekten Veri Yükle: onay modalı → veri değişir → toast + localStorage", async ({ page }) => {
    await page.goto("/index.html");
    await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.ogrenciler));
    const icerik = zarf(ornekVeri("A"));
    await page.setInputFiles("#dosyaYukle", { name: "yedek-a.json", mimeType: "application/json", buffer: Buffer.from(icerik) });
    await expect(page.locator("#onayModal")).toBeVisible();
    await expect(page.locator("#onayMetin")).toContainText("Yedek dosyası yüklenecek");
    await expect(page.locator("#onayMetin")).toContainText("mevcut verileriniz bununla değiştirilecek");
    await expect(page.locator("#onayMetin")).toContainText("OTO-YEDEK");
    expect(await page.evaluate(() => DB.ogrenciler.some((o) => o.id === "yd-o-A"))).toBe(false);
    /* Onaydan sonra mevcut veri önce OTO-YEDEK dosyası olarak iner. */
    const [oto] = await Promise.all([page.waitForEvent("download"), page.locator("#onayButon").click()]);
    expect(oto.suggestedFilename()).toMatch(/^OTO-YEDEK-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}\.json$/);
    await expect(page.locator("#onayModal")).toBeHidden();
    await expect(page.locator("#toastAlan")).toContainText("Arşiv başarıyla yüklendi");
    const sonuc = await page.evaluate(() => ({
      ogr: DB.ogrenciler.some((o) => o.id === "yd-o-A" && o.ad === "Yedek Öğrenci A"),
      ders: DB.dersler.some((d) => d.id === "yd-d-A"),
      ls: JSON.parse(localStorage.getItem(LS_KEY)).ogrenciler.some((o) => o.id === "yd-o-A")
    }));
    expect(sonuc).toEqual({ ogr: true, ders: true, ls: true });
  });

  test("Yanlış zarf / bozuk JSON reddedilir; veri değişmez, modal açılmaz", async ({ page }) => {
    await page.goto("/index.html");
    await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.ogrenciler));
    const once = await page.evaluate(() => JSON.stringify(DB));

    await page.setInputFiles("#dosyaYukle", { name: "baska.json", mimeType: "application/json", buffer: Buffer.from(zarf(ornekVeri("B"), { uygulama: "Başka Uygulama" })) });
    await expect(page.locator("#toastAlan")).toContainText("bu uygulamaya ait değil veya sürümü desteklenmiyor");
    await expect(page.locator("#onayModal")).toBeHidden();

    await page.setInputFiles("#dosyaYukle", { name: "surum.json", mimeType: "application/json", buffer: Buffer.from(zarf(ornekVeri("C"), { surum: 2 })) });
    await expect(page.locator("#toastAlan")).toContainText("bu uygulamaya ait değil veya sürümü desteklenmiyor");
    await expect(page.locator("#onayModal")).toBeHidden();

    await page.setInputFiles("#dosyaYukle", { name: "bozuk.json", mimeType: "application/json", buffer: Buffer.from("{bozuk json") });
    await expect(page.locator("#toastAlan")).toContainText("Dosya okunamadı");
    await expect(page.locator("#onayModal")).toBeHidden();

    expect(await page.evaluate(() => JSON.stringify(DB))).toBe(once);
  });

  test("Otomatik Yedekten Geri Yükle: IndexedDB kaydı onayla geri gelir", async ({ page }) => {
    await ayarlariAc(page);
    const veri = ornekVeri("OTO");
    await page.evaluate(async (v) => {
      await new Promise((res, rej) => {
        const req = indexedDB.open("yksOto_yedekDB", 1);
        req.onupgradeneeded = (e) => { const db = e.target.result; if (!db.objectStoreNames.contains("yedekler")) db.createObjectStore("yedekler", { keyPath: "tarih" }); };
        req.onerror = () => rej(req.error);
        req.onsuccess = (e) => {
          const db = e.target.result;
          const tx = db.transaction("yedekler", "readwrite");
          tx.objectStore("yedekler").put({ tarih: "2999-01-01T00:00:00.000Z", uygulama: "YKS Birebir Takip", surum: 1, veri: v, ozet: { ders: 1, ogrenci: 1, ogretmen: 1 } });
          tx.oncomplete = () => { db.close(); res(); };
          tx.onerror = () => rej(tx.error);
        };
      });
    }, veri);
    await page.getByRole("button", { name: /Otomatik Yedekten Geri Yükle/ }).click();
    await expect(page.locator("#onayModal")).toBeVisible();
    await expect(page.locator("#onayBaslik")).toHaveText("Otomatik Yedekten Geri Yükle");
    await page.locator("#onayButon").click();
    await expect(page.locator("#onayModal")).toBeHidden();
    await expect(page.locator("#toastAlan")).toContainText("Otomatik yedek başarıyla geri yüklendi");
    expect(await page.evaluate(() => DB.ogrenciler.some((o) => o.id === "yd-o-OTO") && DB.dersler.some((d) => d.id === "yd-d-OTO"))).toBe(true);
  });
});
