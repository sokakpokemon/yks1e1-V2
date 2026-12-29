import { test, expect } from "@playwright/test";

/* E2E-WA-MODAL-DURUM: WhatsApp Bilgilendirmesi penceresinde taslak sekmeleri
   öğrenci listesini duruma göre filtreler (sekme × tarih × alıcı AND).
   Senaryolar:
     (a) Planı → yalnız planlandi (katılım boş) dersleri olan öğrenciler.
     (b) Yapıldı → yalnız yapildi + eski tamamlandi dersleri olan öğrenciler.
     (c) Katılmadı → yalnız katilmadi dersleri olanlar; eski iptal (katılım boş) görünmez.
     (d) Tarih pili + sekme AND: Salı + Yapıldı → yalnız o gün yapıldı işaretli dersler;
         satır etiketi gün etiketi, pencere haftası değil.
     (e) Boş durum: sekmede ders yoksa duruma + tarihe özel mesaj.
     (f) Seçili öğrenci: yeni listede varsa seçim + önizleme korunur; yoksa temizlenir. */

const OGRENCILER = [
  { id: "wa-o1", ad: "Ali Planlı", sinif: "12-A", tel: "05550000001", veliTel: "05550000011", anneTel: "", babaTel: "", numara: "101" },
  { id: "wa-o2", ad: "Ayşe Yapıldı", sinif: "12-A", tel: "05550000002", veliTel: "05550000012", anneTel: "", babaTel: "", numara: "102" },
  { id: "wa-o3", ad: "Mehmet Katılmadı", sinif: "12-A", tel: "05550000003", veliTel: "05550000013", anneTel: "", babaTel: "", numara: "103" },
  { id: "wa-o4", ad: "Kemal Eski Tam", sinif: "12-A", tel: "05550000004", veliTel: "05550000014", anneTel: "", babaTel: "", numara: "104" },
  { id: "wa-o5", ad: "Zeynep Eski İptal", sinif: "12-A", tel: "05550000005", veliTel: "05550000015", anneTel: "", babaTel: "", numara: "105" },
];

/* Fixture: bu haftanın Salı'sı ana gün; Pazartesi eski kayıtlar, Çarşamba yalnız plan. */
async function modalKur(page) {
  await page.goto("/index.html");
  await page.waitForFunction(() => typeof DB !== "undefined" && typeof waAc === "function");
  const gunler = await page.evaluate((ogrenciler) => {
    DB.ogrenciler = ogrenciler;
    DB.ogretmenler = [{ id: "wa-t1", ad: "Ali Hoca", brans: "MAT" }];
    const d = aktifDonemId();
    const bugun = todayKey();
    const sali = addDaysKey(bugun, 1 - dowIdx(bugun)); /* bu haftanın Salı'sı */
    const carsamba = addDaysKey(sali, 1);
    const pazartesi = addDaysKey(sali, -1);
    const ders = (id, oid, dersId, tarih, durum, katilim) => {
      const l = { id: id, donemId: d, ogrenciId: oid, ogrenciAd: (DB.ogrenciler.find((o) => o.id === oid) || {}).ad || "", dersId: dersId, konu: "", ogretmenId: "wa-t1", ogretmenAd: "Ali Hoca", tarih: tarih, saat: "15:30", kod: "8", durum: durum, olusturma: "" };
      if (katilim !== undefined) l.katilimDurumu = katilim;
      return l;
    };
    DB.dersler = [
      ders("wa-e2e-plan-ali", "wa-o1", "mat", sali, "planlandi"),
      ders("wa-e2e-plan-ayse", "wa-o2", "mat", sali, "planlandi"),
      ders("wa-e2e-plan-carsamba", "wa-o1", "mat", carsamba, "planlandi"),
      ders("wa-e2e-yap-ayse", "wa-o2", "fiz", sali, "tamamlandi", "yapildi"),
      ders("wa-e2e-eski-tam-kemal", "wa-o4", "tur", pazartesi, "tamamlandi"),
      Object.assign(ders("wa-e2e-gel-mehmet", "wa-o3", "kim", sali, "iptal", "katilmadi"), { katilimNotu: "hastaydı" }),
      ders("wa-e2e-eski-iptal-zeynep", "wa-o5", "biy", pazartesi, "iptal"),
    ];
    DB.istekler = []; DB.odevler = []; DB.denemeler = [];
    ui.filtre = "tumu"; ui.anchor = bugun; ui.waGun = "tumu"; ui.sayfaBoyut = 9999; ui.sayfa = 1;
    yenile();
    return { sali: sali, carsamba: carsamba, pazartesi: pazartesi, saliEtiket: waGunEtiket(sali), carsambaEtiket: waGunEtiket(carsamba), pencere: pencereAdi() };
  }, OGRENCILER);
  await page.locator('button[onclick="waAc()"]').first().click();
  await expect(page.locator("#waModal")).toBeVisible();
  return gunler;
}

const satir = (page, id) => page.locator(`#waIcerik [data-wa-satir="${id}"]`);

test.describe("WhatsApp modalı durum filtreleri", () => {
  test("(a) Planı sekmesi yalnız planlandi dersleri olan öğrencileri gösterir", async ({ page }) => {
    await modalKur(page);
    await page.locator('#waTaslakBar button[data-taslak="plan"]').click();
    await expect(satir(page, "wa-o1")).toBeVisible();
    await expect(satir(page, "wa-o2")).toBeVisible();
    await expect(satir(page, "wa-o3")).toHaveCount(0);
    await expect(satir(page, "wa-o4")).toHaveCount(0);
    await expect(satir(page, "wa-o5")).toHaveCount(0);
    await expect(page.locator('#waTaslakBar button[data-taslak="plan"]')).toHaveClass(/bg-green-500/);
    /* Sayaç, ikon ve aria-pressed: metin/veri/ikon üzerinden doğrulanır. */
    const planBtn = page.locator('#waTaslakBar button[data-taslak="plan"]');
    const yapBtn = page.locator('#waTaslakBar button[data-taslak="yapildi"]');
    const gelBtn = page.locator('#waTaslakBar button[data-taslak="katilmadi"]');
    await expect(planBtn).toContainText("Birebir Ders Planı (2)");
    await expect(yapBtn).toContainText("Birebir Ders Yapıldı (2)");
    await expect(gelBtn).toContainText("Birebir Derse Katılmadı (1)");
    await expect(planBtn).toContainText("•");
    await expect(yapBtn).toContainText("✓");
    await expect(gelBtn).toContainText("×");
    await expect(planBtn).toHaveAttribute("aria-pressed", "true");
    await expect(yapBtn).toHaveAttribute("aria-pressed", "false");
    await expect(gelBtn).toHaveAttribute("aria-pressed", "false");
  });

  test("(b) Yapıldı sekmesi yalnız yapildi + eski tamamlandi dersleri olanları gösterir", async ({ page }) => {
    await modalKur(page);
    await page.locator('#waTaslakBar button[data-taslak="yapildi"]').click();
    await expect(satir(page, "wa-o2")).toBeVisible();
    await expect(satir(page, "wa-o4")).toBeVisible();
    await expect(satir(page, "wa-o1")).toHaveCount(0);
    await expect(satir(page, "wa-o3")).toHaveCount(0);
    await expect(satir(page, "wa-o5")).toHaveCount(0);
    await expect(satir(page, "wa-o4")).toContainText("1 ders");
    await expect(page.locator('#waTaslakBar button[data-taslak="yapildi"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('#waTaslakBar button[data-taslak="plan"]')).toHaveAttribute("aria-pressed", "false");
  });

  test("(c) Katılmadı sekmesi yalnız katilmadi dersleri olanları gösterir; eski iptal görünmez", async ({ page }) => {
    await modalKur(page);
    await page.locator('#waTaslakBar button[data-taslak="katilmadi"]').click();
    await expect(satir(page, "wa-o3")).toBeVisible();
    await expect(satir(page, "wa-o3")).toContainText("1 ders");
    await expect(satir(page, "wa-o1")).toHaveCount(0);
    await expect(satir(page, "wa-o2")).toHaveCount(0);
    await expect(satir(page, "wa-o4")).toHaveCount(0);
    await expect(satir(page, "wa-o5")).toHaveCount(0);
    await expect(page.locator("#waIcerik")).not.toContainText("Zeynep Eski İptal");
    await expect(page.locator('#waTaslakBar button[data-taslak="katilmadi"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('#waTaslakBar button[data-taslak="katilmadi"]')).toContainText("Birebir Derse Katılmadı (1)");
    /* Katılmadı satırında katılım notu görünür. */
    await expect(satir(page, "wa-o3")).toContainText("Not: hastaydı");
  });

  test("(d) Tarih pili + sekme AND: Salı + Yapıldı; satır etiketi gün etiketi", async ({ page }) => {
    const g = await modalKur(page);
    await page.locator('#waTaslakBar button[data-taslak="yapildi"]').click();
    await page.locator(`#waGunBar button[data-gun="${g.sali}"]`).click();
    await expect(satir(page, "wa-o2")).toBeVisible();
    await expect(satir(page, "wa-o4")).toHaveCount(0); /* Pazartesi eski tamamlandi → Salı'da yok */
    await expect(satir(page, "wa-o1")).toHaveCount(0);
    await expect(satir(page, "wa-o3")).toHaveCount(0);
    const metin = await satir(page, "wa-o2").innerText();
    expect(metin).toContain("1 ders · " + g.saliEtiket);
    if (g.pencere && g.pencere !== g.saliEtiket) expect(metin).not.toContain(g.pencere);
    await expect(page.locator("#waAlt")).toContainText(g.saliEtiket);
  });

  test("(e) Boş durum: sekme + tarih aralığına özel mesaj görünür", async ({ page }) => {
    const g = await modalKur(page);
    await page.locator('#waTaslakBar button[data-taslak="plan"]').click();
    await page.locator(`#waGunBar button[data-gun="${g.carsamba}"]`).click();
    await expect(satir(page, "wa-o1")).toBeVisible();
    await page.locator('#waTaslakBar button[data-taslak="yapildi"]').click();
    await expect(page.locator("#waIcerik [data-wa-satir]")).toHaveCount(0);
    await expect(page.locator("#waIcerik")).toContainText("bilgilendirilecek ders yok");
    await expect(page.locator("#waIcerik")).toContainText("Birebir Ders Yapıldı");
    await expect(page.locator("#waIcerik")).toContainText(g.carsambaEtiket);
    /* Sayaç 0 ise gösterilmez; boş sekmede "(0)" yok. */
    await expect(page.locator('#waTaslakBar button[data-taslak="yapildi"]')).not.toContainText("(");
  });

  test("(f) Sekme değişimi: listede kalan öğrencide seçim korunur, olmayanda temizlenir", async ({ page }) => {
    await modalKur(page);
    await page.locator('#waTaslakBar button[data-taslak="plan"]').click();
    /* Ayşe Planı'da da var → Yapıldı'ya geçince seçim korunur, önizleme yeni sekmeye döner. */
    await satir(page, "wa-o2").locator('button[title="Mesaj önizlemesi"]').click();
    await expect(page.locator("#waOnizlemeBaslik")).toHaveText("Ayşe Yapıldı");
    await expect(page.locator("#waOnizlemeMetin")).toContainText("Birebir ders programın");
    expect(await page.evaluate(() => waAktifOgrenciId)).toBe("wa-o2");
    await page.locator('#waTaslakBar button[data-taslak="yapildi"]').click();
    expect(await page.evaluate(() => waAktifOgrenciId)).toBe("wa-o2");
    await expect(page.locator("#waOnizlemeMetin")).toContainText("birebir dersi yapıldı");
    await expect(page.locator('#waTaslakBar button[data-taslak="yapildi"]')).toHaveAttribute("aria-pressed", "true");
    /* Katılmadı'da Ayşe yok → seçim temizlenir, başlangıç mesajı döner. */
    await page.locator('#waTaslakBar button[data-taslak="katilmadi"]').click();
    expect(await page.evaluate(() => waAktifOgrenciId)).toBe(null);
    await expect(page.locator("#waOnizlemeBaslik")).toHaveText("");
    await expect(page.locator("#waOnizlemeMetin")).toHaveText("Önizlemek için bir öğrenci seçin");
  });
});
