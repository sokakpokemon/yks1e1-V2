import { test, expect } from "@playwright/test";

/* E2E-GUN-FILTRE: Haftalık Görünüm gün filtresi kullanıcı akışı.
   Yalnız arayüz: gün pilleri, sayaç, Hafta pili, Dün/Bugün/Yarın kısayolları,
   toplu işaretleme butonu, aylık görünümden güne geçiş ve mobil yatay şerit.
   Hazırlık verisi gerekmez: boş haftada da kontroller ve seçim davranışı aynıdır. */

const gunAdlari = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

function isoGun(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

test.describe("haftalık görünüm gün filtresi", () => {
  test("çoklu gün seçimi, sayaç, Hafta pili, kısayollar ve toplu işaretleme", async ({ page }) => {
    await page.goto("/index.html");

    /* Varsayılan: haftalık görünüm, seçim yok, sayaç yok. */
    await expect(page.getByRole("button", { name: "Haftalık Görünüm" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-gun-kisayol]")).toBeVisible();
    await expect(page.locator("[data-gun-pil]")).toHaveCount(7);
    await expect(page.locator("[data-gun-sayac]")).toHaveCount(0);

    /* İki gün seç: ikisi de aktif stil + aria-pressed, sayaç görünür. */
    const piller = page.locator("[data-gun-pil]");
    await piller.nth(0).click();
    await piller.nth(1).click();
    await expect(piller.nth(0)).toHaveAttribute("aria-pressed", "true");
    await expect(piller.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(piller.nth(1)).toHaveClass(/bg-teal-500/);
    await expect(piller.nth(2)).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("[data-gun-sayac]")).toBeVisible();
    await expect(page.locator("[data-gun-sayac]")).toContainText(/Seçili: 2 gün · \d+ ders/);

    /* Tekrar tıklama seçimden çıkarır. */
    await piller.nth(1).click();
    await expect(piller.nth(1)).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("[data-gun-sayac]")).toContainText(/Seçili: 1 gün · \d+ ders/);

    /* Hafta pili: tüm 7 günü seçer, tekrar tıklanınca temizler. */
    await page.locator("[data-hafta-pil]").click();
    for (let i = 0; i < 7; i++) await expect(piller.nth(i)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-gun-sayac]")).toContainText(/Seçili: 7 gün · \d+ ders/);
    await page.locator("[data-hafta-pil]").click();
    await expect(page.locator("[data-gun-sayac]")).toHaveCount(0);
    for (let i = 0; i < 7; i++) await expect(piller.nth(i)).toHaveAttribute("aria-pressed", "false");

    /* Bugün kısayolu: bugünün pili seçili, sayaç 1 gün. */
    const bugun = isoGun(new Date());
    await page.locator('[data-gun-kisayol-gun="0"]').click();
    await expect(page.locator(`[data-gun-pil="${bugun}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-gun-sayac]")).toContainText(/Seçili: 1 gün · \d+ ders/);

    /* Dün / Yarın kısayolları ilgili günü seçer ve hafta oku senkron kalır. */
    const dun = new Date(); dun.setDate(dun.getDate() - 1);
    const yarin = new Date(); yarin.setDate(yarin.getDate() + 1);
    await page.locator('[data-gun-kisayol-gun="-1"]').click();
    await expect(page.locator(`[data-gun-pil="${isoGun(dun)}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-gun-sayac]")).toContainText(/Seçili: 1 gün/);
    await page.locator('[data-gun-kisayol-gun="1"]').click();
    await expect(page.locator(`[data-gun-pil="${isoGun(yarin)}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-gun-sayac]")).toContainText(/Seçili: 1 gün/);
    /* Seçili pil etiketi hedef günün Türkçe kısa adını taşır. */
    const yarinPil = page.locator(`[data-gun-pil="${isoGun(yarin)}"]`);
    await expect(yarinPil).toContainText(gunAdlari[yarin.getDay()]);

    /* Seçim varken toplu işaretleme butonu kapsam menüsünü açar; "Seçili günler" seçili günlere çalışır. */
    const toplu = page.locator('[data-toplu-yapildi="1"]');
    await expect(toplu).toContainText("Seçili Günlerin Tüm Derslerini Yapıldı İşaretle");
    await toplu.click();
    await expect(page.locator('[data-toplu-menu="1"]')).toBeVisible();
    await page.locator('[data-toplu-kapsam="secili"]').click();
    await expect(page.locator("#toastAlan")).toContainText(/Seçili günler \d+ ders 'Yapıldı' işaretlendi|Seçili günler için işaretlenecek ders yok/);

    /* Seçimi temizle: etiket günlük ifadeye döner. */
    await page.locator("[data-hafta-pil]").click();
    await page.locator("[data-hafta-pil]").click();
    await expect(toplu).toContainText("Günün Tüm Derslerini Yapıldı İşaretle");
  });

  test("kapsam menüsü: Bu hafta işaretle → toast → Geri Al → dersler eski duruma döner", async ({ page }) => {
    await page.goto("/index.html");

    /* Haftalık kapsamdaki derslerin işlem öncesi durumları (aktif dönem). */
    const durumlar = () => page.evaluate(() => {
      const gun = todayKey();
      const bas = addDaysKey(gun, -dowIdx(gun));
      const son = addDaysKey(bas, 6);
      const hedef = (typeof aktifDonemId === "function") ? aktifDonemId() : DB.aktifDonemId;
      return (DB.dersler || []).filter((l) => l && (l.donemId || "donem-2026-2027") === hedef && l.tarih >= bas && l.tarih <= son)
        .map((l) => ({ id: l.id, durum: l.durum, katilimDurumu: l.katilimDurumu, varMi: Object.prototype.hasOwnProperty.call(l, "katilimDurumu") }))
        .sort((a, b) => a.id < b.id ? -1 : 1);
    });
    const once = await durumlar();
    expect(once.length).toBeGreaterThan(0);

    /* Kapsam menüsünü aç → Bu hafta (Pzt–Paz): onay modalı yok, işlem hemen uygulanır. */
    await page.locator('[data-toplu-yapildi="1"]').click();
    await expect(page.locator('[data-toplu-menu="1"]')).toBeVisible();
    await page.locator('[data-toplu-kapsam="buhafta"]').click();
    /* Onay/önizleme modalı açılmadı (aria-hidden=true kalır); işlem hemen uygulandı. */
    await expect(page.locator("#onayModal")).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("#topluAyModal")).toHaveAttribute("aria-hidden", "true");

    /* Toast + Geri Al düğmesi görünür. */
    const toast = page.locator("#toastAlan");
    await expect(toast).toContainText(/Bu hafta \d+ ders 'Yapıldı' işaretlendi/);
    await expect(toast.locator('[data-toast-geri-al="1"]')).toBeVisible();

    /* Planlandı dersler Yapıldı oldu; Gelmedi/iptal korundu. */
    const sonra = await durumlar();
    const eskiPlan = once.filter((x) => x.durum !== "iptal" && x.katilimDurumu !== "katilmadi" && x.durum !== "tamamlandi" && x.katilimDurumu !== "yapildi");
    expect(eskiPlan.length).toBeGreaterThan(0);
    for (const e of eskiPlan) {
      const s = sonra.find((x) => x.id === e.id);
      expect(s.durum).toBe("tamamlandi");
      expect(s.katilimDurumu).toBe("yapildi");
    }

    /* Geri Al: tüm dersler işlem öncesi duruma döner. */
    await toast.locator('[data-toast-geri-al="1"]').click();
    await expect(toast).toContainText(/Bu hafta işlemi geri alındı/);
    expect(await durumlar()).toEqual(once);
  });

  test("gün seç → Tablo değiştirici → günlük ızgara tablo görünür, Liste'ye dönüş", async ({ page }) => {
    await page.goto("/index.html");

    /* Bir gün seç: haftalık görünümde Liste | Tablo değiştirici görünür, varsayılan Liste. */
    await page.locator("[data-gun-pil]").nth(0).click();
    const degistirici = page.locator('[data-gun-gorunum="1"]');
    await expect(degistirici).toBeVisible();
    await expect(page.locator('[data-gun-gorunum-btn="liste"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-gun-gorunum-btn="tablo"]')).toHaveAttribute("aria-pressed", "false");

    /* Tablo: seçili günün öğretmen × saat ızgarası görünür, ekran listesi gizlenir. */
    await page.locator('[data-gun-gorunum-btn="tablo"]').click();
    await expect(page.locator('[data-gun-gorunum-btn="tablo"]')).toHaveAttribute("aria-pressed", "true");
    const izgara = page.locator('[data-gun-izgara="1"]');
    await expect(izgara).toBeVisible();
    await expect(izgara.locator("table").first()).toBeVisible();
    await expect(page.locator('[data-gun-liste="1"]')).toHaveCount(0);

    /* Liste'ye dönüş: tarihli liste tablosu geri gelir, ızgara kapanır. */
    await page.locator('[data-gun-gorunum-btn="liste"]').click();
    await expect(page.locator('[data-gun-gorunum-btn="liste"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-gun-liste="1"]')).toBeVisible();
    await expect(page.locator('[data-gun-izgara="1"]')).toHaveCount(0);
  });

  test("gün seç → Tablo → tüm slotları kapalı öğretmenin adı DOM'da yok", async ({ page }) => {
    await page.goto("/index.html");

    /* İlk gün (Pazartesi) seçilecek: FATMA KURT'un o günkü derslerini kaldır,
       tüm saat slotlarını Kapalı yap ve Sınıf Dersi kayıtlarını temizle. */
    const gun = await page.locator("[data-gun-pil]").nth(0).getAttribute("data-gun-pil");
    await page.evaluate((gunKey) => {
      DB.dersler = DB.dersler.filter((l) => !(l.ogretmenAd === "FATMA KURT" && l.tarih === gunKey));
      DB.ekDersler = (DB.ekDersler || []).filter((l) => !(l.ogretmenAd === "FATMA KURT" && l.tarih === gunKey));
      const t = DB.ogretmenler.find((x) => x.ad === "FATMA KURT");
      t.avail = { sinif: {}, musait: KISA_KOD.map((s) => dowIdx(gunKey) + "-" + s.no) };
      saveDB();
      renderDersler();
    }, gun);

    await page.locator("[data-gun-pil]").nth(0).click();
    await page.locator('[data-gun-gorunum-btn="tablo"]').click();
    const izgara = page.locator('[data-gun-izgara="1"]');
    await expect(izgara).toBeVisible();
    await expect(izgara.locator("table").first()).toBeVisible();
    await expect(izgara).not.toContainText("FATMA KURT");
  });

  test("aylık görünümden güne geçiş kısayolları ve pilleri gizler, günü açar", async ({ page }) => {
    await page.goto("/index.html");

    await page.getByRole("button", { name: "Aylık Görünüm" }).click();
    await expect(page.locator("[data-ay-takvim]")).toBeVisible();
    await expect(page.locator("[data-gun-kisayol]")).toHaveCount(0);
    await expect(page.locator("[data-gun-pilleri]")).toHaveCount(0);

    /* Aylık ızgaradaki ilk gün kutusuna tıkla: gün listesi açılır, kısayol/piller yok. */
    await page.locator("[data-ay-takvim] button").first().click();
    await expect(page.getByRole("button", { name: "Haftalık Görünüm" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-gun-kisayol]")).toHaveCount(0);
    await expect(page.locator("[data-gun-pilleri]")).toHaveCount(0);
  });

  test("telefonda gün pilleri ve kısayollar tek satırda yatay kaydırılır", async ({ page }) => {
    /* Görünüm sayfa yüklenmeden önce telefon genişliğine alınır: ölçüm, yükleme sonrası
       ikinci bir yerleşim değişimine (resize) denk gelmez. */
    await page.setViewportSize({ width: 412, height: 915 });
    await page.goto("/index.html");
    const pillerKabi = page.locator("[data-gun-pilleri]");
    await expect(pillerKabi).toBeVisible();
    await expect(page.locator("[data-gun-kisayol]")).toBeVisible();
    await expect(page.locator("[data-gun-pil]")).toHaveCount(7);
    /* Ölçüm öncesi yerleşimin oturmasını bekle: stiller uygulanmış, fontlar yüklenmiş,
       iki kare çizilmiş olmalı. Aksi halde genişlik/taşma ölçümü geçici değer okur. */
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });

    const stil = await page.evaluate(() => {
      const oku = (sel) => {
        const k = document.querySelector(sel);
        if (!k) return null;
        const s = getComputedStyle(k);
        return { wrap: s.flexWrap, overflowX: s.overflowX };
      };
      return { piller: oku("[data-gun-pilleri]"), kisayol: oku("[data-gun-kisayol]") };
    });
    expect(stil.piller).toEqual({ wrap: "nowrap", overflowX: "auto" });
    expect(stil.kisayol).toEqual({ wrap: "nowrap", overflowX: "auto" });

    /* Tüm gün pilleri aynı satırda (y farkı yok) ve satır yatayda taşar (kaydırılır).
       Sayısal ölçümler poll ile okunur: yerleşim gecikirse kısa bekleme sonrası tekrar ölçülür,
       eşik ve doğrulanan davranış aynen korunur. */
    const yFarki = () => page.locator("[data-gun-pil]").evaluateAll((dugumler) => {
      const y = dugumler.map((d) => d.getBoundingClientRect().top);
      return Math.max(...y) - Math.min(...y);
    });
    await expect.poll(yFarki).toBeLessThanOrEqual(8);
    await expect.poll(() => pillerKabi.evaluate((k) => k.scrollWidth > k.clientWidth)).toBe(true);
  });
});
