import { test, expect } from "@playwright/test";

/* E2E: Rapor Merkezi › Ders Listesi öğrenci filtresi (aramalı combobox).
   Akış: ad/numara yaz → açılır sonuç listesinden seç → tablo + istatistik kartları filtrelenir
   → Filtreleri Temizle / × / Tüm öğrenciler → tüm liste geri gelir.
   Klavye: ↑/↓ gezinme, Enter seçme, Esc kapatma; dışarı tıklama kapatır. 375px'te taşma yok. */
function fixture() {
  DB.ogrenciler = [
    { id: "o1", ad: "Ahmet Yıldız", sinif: "11EA1", numara: "001", tel: "05551112233", veliTel: "", anneTel: "", babaTel: "" },
    { id: "o2", ad: "Ayşe Demir", sinif: "12-B", numara: "002", tel: "", veliTel: "05552223344", anneTel: "05552223344", babaTel: "" },
    { id: "o3", ad: "Mehmet Kaya", sinif: "11EA1", numara: "123", tel: "05553334455", veliTel: "", anneTel: "", babaTel: "" },
    { id: "o4", ad: "Zeynep Çelik", sinif: "10-A", numara: "", tel: "05004445566", veliTel: "", anneTel: "", babaTel: "" }
  ];
  DB.ogretmenler = [{ id: "t1", ad: "Ali Hoca" }, { id: "t2", ad: "Veli Hoca" }];
  const d = aktifDonemId();
  DB.dersler = [
    { id: "d1", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t1", ogretmenAd: "Ali Hoca", dersId: "mat", tarih: "2026-12-14", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d2", ogrenciId: "o3", ogrenciAd: "Mehmet Kaya", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: "2026-12-15", saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d3", ogrenciId: "o3", ogrenciAd: "Mehmet Kaya", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: "2026-12-16", saat: "16:20", durum: "tamamlandi", katilimDurumu: "gelmedi", donemId: d },
    { id: "d4", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t1", ogretmenAd: "Ali Hoca", dersId: "mat", tarih: "2026-12-17", saat: "17:10", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d }
  ];
  DB.odevler = []; DB.denemeler = [];
  yenile();
}

async function raporAc(page) {
  await page.goto("/");
  await page.waitForFunction(() => typeof DB !== "undefined" && typeof yenile === "function");
  await page.evaluate(fixture);
  await page.locator("#takipBolumBar").click();
  await page.locator("#takip-raporlar").click();
  await expect(page.locator("#rpOgrArama")).toBeVisible();
  await expect(page.locator("#rpBolum")).toContainText("Tüm Birebir Dersler");
}

test.describe("Rapor Merkezi › Ders Listesi — öğrenci combobox", () => {
  test("1280: ad araması → sonuçtan seç → tablo ve istatistikler filtrelenir → Filtreleri Temizle", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await raporAc(page);

    const inp = page.locator("#rpOgrArama");
    const liste = page.locator("#rpOgrListe");
    const satirlar = page.locator("#rpBolum tbody tr");
    const ogrStat = page.locator('[data-rp-stat="ogrenci"]');
    const ogrtStat = page.locator('[data-rp-stat="ogretmen"]');

    await expect(inp).toHaveAttribute("role", "combobox");
    await expect(inp).toHaveAttribute("aria-haspopup", "listbox");
    await expect(inp).toHaveAttribute("aria-controls", "rpOgrListe");
    await expect(inp).toHaveAttribute("aria-expanded", "false");
    await expect(liste).toHaveAttribute("role", "listbox");
    await expect(liste.locator('[role="option"]').first()).toHaveAttribute("id", "rpOgrListe-opt-0");
    await expect(liste).toBeHidden();
    await expect(satirlar).toHaveCount(4);

    /* Açılış: tüm öğrenciler + 'Tüm öğrenciler' seçeneği */
    await inp.click();
    await expect(liste).toBeVisible();
    await expect(inp).toHaveAttribute("aria-expanded", "true");
    await expect(liste).toContainText("Tüm öğrenciler");
    await expect(liste).toContainText("001 · Ahmet Yıldız · 11EA1");
    await expect(liste).toContainText("Zeynep Çelik · 10-A");

    /* Ad araması: liste filtrelenir */
    await inp.fill("mehmet");
    await expect(liste).toBeVisible();
    await expect(liste).toContainText("123 · Mehmet Kaya · 11EA1");
    await expect(liste).not.toContainText("Ahmet Yıldız");
    await expect(liste).not.toContainText("Ayşe Demir");

    /* Sonuçtan seç: filtre uygulanır, liste kapanır */
    await liste.locator("[data-rp-ogr-secim]").filter({ hasText: "Mehmet Kaya" }).click();
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("Mehmet Kaya");
    await expect(inp).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum tbody")).toContainText("Mehmet Kaya");
    await expect(page.locator("#rpBolum tbody")).not.toContainText("Ahmet Yıldız");
    await expect(page.locator("#rpBolum tbody")).not.toContainText("Ayşe Demir");

    /* İstatistik kartları seçili filtreyle aynı çıktı */
    await expect(ogrtStat).toContainText("Veli Hoca");
    await expect(ogrtStat).toContainText("2 ders");
    await expect(ogrtStat).not.toContainText("Ali Hoca");
    await expect(ogrStat).toContainText("Mehmet Kaya");
    await expect(ogrStat).toContainText("2 ders");
    await expect(ogrStat).not.toContainText("Ahmet Yıldız");
    await expect(ogrStat).not.toContainText("Ayşe Demir");

    /* Filtreleri Temizle: tüm liste + istatistikler geri gelir */
    await page.getByRole("button", { name: /Filtreleri Temizle/ }).click();
    await expect(inp).toHaveValue("");
    await expect(liste).toBeHidden();
    await expect(page.locator("#rpBolum")).toContainText("4 kayıt");
    await expect(satirlar).toHaveCount(4);
    await expect(page.locator("#rpBolum tbody")).toContainText("Ahmet Yıldız");
    await expect(page.locator("#rpBolum tbody")).toContainText("Ayşe Demir");
    await expect(ogrtStat).toContainText("Ali Hoca");
    await expect(ogrtStat).toContainText("Veli Hoca");
    await expect(ogrStat).toContainText("Ahmet Yıldız");
    await expect(ogrStat).toContainText("Mehmet Kaya");
  });

  test("numara/sınıf/telefon araması, × ile temizleme ve Tüm öğrenciler seçeneği", async ({ page }) => {
    await raporAc(page);
    const inp = page.locator("#rpOgrArama");
    const liste = page.locator("#rpOgrListe");
    const satirlar = page.locator("#rpBolum tbody tr");
    const temizle = page.locator("#rpOgrTemizleBtn");

    /* Numara (numaraNorm): 001 → 001 numaralı Ahmet */
    await inp.click();
    await inp.fill("001");
    await expect(liste).toContainText("001 · Ahmet Yıldız · 11EA1");
    await expect(liste).not.toContainText("Mehmet Kaya");
    await expect(liste).not.toContainText("Ayşe Demir");
    await liste.locator("[data-rp-ogr-secim]").filter({ hasText: "Ahmet Yıldız" }).click();
    await expect(inp).toHaveValue("Ahmet Yıldız");
    await expect(satirlar).toHaveCount(1);
    await expect(page.locator('[data-rp-stat="ogretmen"]')).toContainText("Ali Hoca");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).toContainText("1 ders");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).not.toContainText("Veli Hoca");
    await expect(page.locator('[data-rp-stat="ogrenci"]')).toContainText("Ahmet Yıldız");
    await expect(page.locator('[data-rp-stat="ogrenci"]')).toContainText("1 ders");

    /* × temizleme: filtre kalkar, tüm liste geri gelir */
    await expect(temizle).toBeVisible();
    await temizle.click();
    await expect(inp).toHaveValue("");
    await expect(liste).toBeHidden();
    await expect(satirlar).toHaveCount(4);
    await expect(temizle).toBeHidden();

    /* Sınıf: 11ea1 → Ahmet + Mehmet */
    await inp.click();
    await inp.fill("11ea1");
    await expect(liste).toContainText("Ahmet Yıldız");
    await expect(liste).toContainText("Mehmet Kaya");
    await expect(liste).not.toContainText("Ayşe Demir");
    await expect(liste).not.toContainText("Zeynep Çelik");

    /* Telefon (telNorm): 0555 333 → Mehmet */
    await inp.fill("0555 333");
    await expect(liste).toContainText("123 · Mehmet Kaya · 11EA1");
    await expect(liste).not.toContainText("Ahmet Yıldız");
    await liste.locator("[data-rp-ogr-secim]").filter({ hasText: "Mehmet Kaya" }).click();
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");

    /* Eşleşme yok + Tüm öğrenciler seçeneği ile temizleme */
    await inp.click();
    await inp.fill("zzzz");
    await expect(liste).toContainText("Eşleşen öğrenci yok");
    await expect(liste).toContainText("Tüm öğrenciler");
    await liste.locator("[data-rp-ogr-secim]").filter({ hasText: "Tüm öğrenciler" }).click();
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("");
    await expect(satirlar).toHaveCount(4);
    await expect(page.locator("#rpBolum")).toContainText("4 kayıt");
  });

  test("klavye: ↑/↓ ile gezinme, Enter ile seçme, Esc ve dışarı tıklama ile kapatma", async ({ page }) => {
    await raporAc(page);
    const inp = page.locator("#rpOgrArama");
    const liste = page.locator("#rpOgrListe");
    const satirlar = page.locator("#rpBolum tbody tr");

    /* 11ea1 → Ahmet (ilk sonuç aktif) → ↓ Mehmet → Enter seçer */
    await inp.click();
    await inp.fill("11ea1");
    await expect(liste).toBeVisible();
    await expect(inp).toHaveAttribute("aria-activedescendant", "rpOgrListe-opt-1");
    await page.keyboard.press("End");
    await expect(liste.locator('[data-rp-ogr-secim][aria-selected="true"]')).toContainText("Mehmet Kaya");
    await expect(inp).toHaveAttribute("aria-activedescendant", "rpOgrListe-opt-2");
    await page.keyboard.press("Home");
    await expect(liste.locator('[data-rp-ogr-secim][aria-selected="true"]')).toContainText("Tüm öğrenciler");
    await expect(inp).toHaveAttribute("aria-activedescendant", "rpOgrListe-opt-0");
    await page.keyboard.press("ArrowDown");
    await expect(liste.locator('[data-rp-ogr-secim][aria-selected="true"]')).toContainText("Ahmet Yıldız");
    await page.keyboard.press("ArrowDown");
    await expect(liste.locator('[data-rp-ogr-secim][aria-selected="true"]')).toContainText("Mehmet Kaya");
    await page.keyboard.press("Enter");
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("Mehmet Kaya");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");

    /* ↑ → Tüm öğrenciler → Enter filtreyi kaldırır */
    await page.locator("#rpOgrTemizleBtn").click();
    await expect(satirlar).toHaveCount(4);
    await inp.click();
    await inp.fill("11ea1");
    await page.keyboard.press("ArrowUp");
    await expect(liste.locator('[data-rp-ogr-secim][aria-selected="true"]')).toContainText("Tüm öğrenciler");
    await page.keyboard.press("Enter");
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("");
    await expect(satirlar).toHaveCount(4);

    /* Esc kapatır */
    await inp.click();
    await expect(liste).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(liste).toBeHidden();
    await expect(inp).toHaveAttribute("aria-expanded", "false");

    /* Tab ile çıkınca kapanır */
    await inp.click();
    await expect(liste).toBeVisible();
    await inp.focus();
    await page.keyboard.press("Tab");
    await expect(liste).toBeHidden();
    await expect(inp).toHaveAttribute("aria-expanded", "false");

    /* Dışarı tıklama kapatır */
    await inp.click();
    await expect(liste).toBeVisible();
    await page.locator("#rpBolum h4").first().click({ position: { x: 8, y: 8 } });
    await expect(liste).toBeHidden();
    await expect(inp).toHaveAttribute("aria-expanded", "false");
  });

  test("375px: açılış, filtre, seçim ve temizlemede taşma yok; liste ekran içinde kalır", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await raporAc(page);
    const inp = page.locator("#rpOgrArama");
    const liste = page.locator("#rpOgrListe");
    const satirlar = page.locator("#rpBolum tbody tr");
    const olc = () => page.evaluate(() => {
      const l = document.querySelector("#rpOgrListe").getBoundingClientRect();
      return { docW: document.documentElement.scrollWidth, winW: window.innerWidth, left: l.left, right: l.right, width: l.width };
    });

    await inp.scrollIntoViewIfNeeded();
    await inp.click();
    await expect(liste).toBeVisible();
    let m = await olc();
    expect(m.docW).toBeLessThanOrEqual(m.winW + 1);
    expect(m.left).toBeGreaterThanOrEqual(-1);
    expect(m.right).toBeLessThanOrEqual(m.winW + 1);
    expect(m.width).toBeGreaterThan(60);

    await inp.fill("0555 333");
    await expect(liste).toContainText("123 · Mehmet Kaya · 11EA1");
    await expect(liste).not.toContainText("Ahmet Yıldız");
    m = await olc();
    expect(m.docW).toBeLessThanOrEqual(m.winW + 1);
    expect(m.left).toBeGreaterThanOrEqual(-1);
    expect(m.right).toBeLessThanOrEqual(m.winW + 1);

    await liste.locator("[data-rp-ogr-secim]").filter({ hasText: "Mehmet Kaya" }).click();
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("Mehmet Kaya");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");
    m = await olc();
    expect(m.docW).toBeLessThanOrEqual(m.winW + 1);

    await page.locator("#rpOgrTemizleBtn").click();
    await expect(inp).toHaveValue("");
    await expect(satirlar).toHaveCount(4);
    await expect(page.locator("#rpBolum")).toContainText("4 kayıt");
    m = await olc();
    expect(m.docW).toBeLessThanOrEqual(m.winW + 1);
  });
});
