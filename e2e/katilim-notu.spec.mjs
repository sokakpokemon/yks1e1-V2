import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

/* E2E-KATILIM-NOTU: Öğrenci Gelmedi açıklama notu.
   1280px ve 375px: Gelmedi işaretle → not modalı açılır → not gir/Kaydet → satırda görünür →
   Rapor Merkezi Ders Listesi tablosunda ve CSV'de not görünür → durum Yapıldı'ya çevrilince not kaybolur.
   Sayfada yatay taşma yok. */

function fixture() {
  DB.ogrenciler = [
    { id: "o1", ad: "Ahmet Yıldız", sinif: "11-A", tel: "", veliTel: "05551112233", anneTel: "", babaTel: "", numara: "001" },
    { id: "o2", ad: "Ayşe Demir", sinif: "12-B", tel: "", veliTel: "05552223344", anneTel: "", babaTel: "", numara: "002" }
  ];
  DB.ogretmenler = [{ id: "t1", ad: "Ali Hoca", brans: "MAT" }];
  const d = aktifDonemId();
  const bugun = todayKey();
  DB.dersler = [
    { id: "kn-e2e-1", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t1", ogretmenAd: "Ali Hoca", dersId: "mat", tarih: bugun, saat: "15:30", kod: "8", durum: "planlandi", katilimDurumu: null, katilimNotu: "", donemId: d },
    { id: "kn-e2e-2", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t1", ogretmenAd: "Ali Hoca", dersId: "fiz", tarih: bugun, saat: "16:20", kod: "9", durum: "tamamlandi", katilimDurumu: "yapildi", katilimNotu: "", donemId: d }
  ];
  DB.istekler = []; DB.odevler = []; DB.denemeler = [];
  ui.filtre = "tumu"; ui.gunSecim = null; ui.sayfaBoyut = 9999; ui.sayfa = 1; ui.aramaMetni = "";
  yenile();
}

for (const vp of [{ w: 1280, h: 900 }, { w: 375, h: 812 }]) {
  test.describe(`Katılım notu ${vp.w}px`, () => {
    test("Gelmedi → not modalı → not satırda ve raporda/CSV'de görünür → Yapıldı'da kaybolur, taşma yok", async ({ page }) => {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto("/index.html");
      await page.waitForFunction(() => typeof DB !== "undefined" && typeof yenile === "function");
      await page.evaluate(fixture);

      const satir = page.locator('#derslerBolum tr:has(button[onclick*="kn-e2e-1"])').first();
      const gelmediBtn = page.locator('button[data-durum3="gelmedi"][onclick*="kn-e2e-1"]').first();

      /* Gelmedi tıklanınca durum hemen işaretlenir ve not modalı açılır. */
      await gelmediBtn.click();
      await expect(page.locator("#katilimNotModal")).toBeVisible();
      await expect(page.locator("#katilimNotBaslik")).toHaveText("Öğrenci Gelmedi — Açıklama");
      await expect(page.locator('label[for="katilimNotInput"]')).toHaveText("Açıklama (isteğe bağlı)");
      expect(await page.evaluate(() => {
        const l = DB.dersler.find((x) => x.id === "kn-e2e-1");
        return l.durum === "iptal" && l.katilimDurumu === "katilmadi";
      })).toBe(true);

      /* Dış tıklama kapatır; not boş kalır. */
      await page.locator("#katilimNotModal > div.absolute").click({ position: { x: 5, y: 5 } });
      await expect(page.locator("#katilimNotModal")).toBeHidden();
      expect(await page.evaluate(() => DB.dersler.find((x) => x.id === "kn-e2e-1").katilimNotu)).toBe("");

      /* Gelmedi'ye tekrar tıkla → not gir → Kaydet. */
      await gelmediBtn.click();
      await expect(page.locator("#katilimNotModal")).toBeVisible();
      await page.locator("#katilimNotInput").fill("hastaydı");
      await page.locator("#katilimNotKaydetBtn").click();
      await expect(page.locator("#katilimNotModal")).toBeHidden();
      expect(await page.evaluate(() => DB.dersler.find((x) => x.id === "kn-e2e-1").katilimNotu)).toBe("hastaydı");

      /* Satırda not göstergesi görünür; tıklanınca modal düzenlemeye açılır. */
      const notBtn = page.locator('button[data-katilim-not="1"][onclick*="kn-e2e-1"]');
      await expect(notBtn).toBeVisible();
      await expect(notBtn).toContainText("hastaydı");
      await notBtn.click();
      await expect(page.locator("#katilimNotModal")).toBeVisible();
      await expect(page.locator("#katilimNotInput")).toHaveValue("hastaydı");
      /* Escape ile kapanır. */
      await page.keyboard.press("Escape");
      await expect(page.locator("#katilimNotModal")).toBeHidden();

      /* Rapor Merkezi › Ders Listesi tablosunda not görünür. */
      await page.locator("#takipBolumBar").click();
      await page.locator("#takip-raporlar").click();
      await expect(page.locator("#rpBolum tbody")).toContainText("hastaydı");
      await expect(page.locator('#rpBolum [data-rp-not="1"]')).toContainText("hastaydı");

      /* CSV çıktısında Açıklama sütunu ve not değeri var (gerçek indirme). */
      const [indirme] = await Promise.all([
        page.waitForEvent("download"),
        page.locator('button[onclick="window.__rpCsvIndir()"]').click()
      ]);
      const csvYol = await indirme.path();
      const csv = readFileSync(csvYol, "utf8");
      const satirlar = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
      expect(satirlar[0].split(";")[5]).toBe("Açıklama");
      expect(satirlar.some((s) => s.includes("Öğrenci Gelmedi") && s.endsWith(";hastaydı"))).toBe(true);
      const tasmaRp = await page.evaluate(() => ({ docW: document.documentElement.scrollWidth, vw: window.innerWidth }));
      expect(tasmaRp.docW).toBeLessThanOrEqual(tasmaRp.vw);

      /* Ders Planla'ya dön: durum Yapıldı'ya çevrilince not kaybolur. */
      await page.locator("#takipBolumBar").click();
      const yapildiBtn = page.locator('button[data-durum3="yapildi"][onclick*="kn-e2e-1"]').first();
      await expect(yapildiBtn).toBeVisible();
      await yapildiBtn.click();
      expect(await page.evaluate(() => DB.dersler.find((x) => x.id === "kn-e2e-1").katilimNotu)).toBe("");
      await expect(page.locator('#derslerBolum button[data-katilim-not="1"][onclick*="kn-e2e-1"]')).toHaveCount(0);
      await expect(page.locator("#derslerBolum")).not.toContainText("hastaydı");

      const tasma = await page.evaluate(() => ({ docW: document.documentElement.scrollWidth, vw: window.innerWidth }));
      expect(tasma.docW).toBeLessThanOrEqual(tasma.vw);
    });
  });
}
