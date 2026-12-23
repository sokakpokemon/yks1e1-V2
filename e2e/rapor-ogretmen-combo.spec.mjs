import { test, expect } from "@playwright/test";

/* E2E: Rapor Merkezi › Ders Listesi öğretmen filtresi (aramalı combobox).
   Akış: ad/branş/telefon yaz → açılır sonuç listesinden seç → tablo + istatistik kartları filtrelenir
   → Tüm öğretmenler / × / Filtreleri Temizle → tüm liste geri gelir.
   Klavye: ↑/↓ gezinme, Enter seçme, Esc kapatma; dışarı tıklama kapatır. 375px'te taşma yok. */
function fixture() {
  DB.ogrenciler = [
    { id: "o1", ad: "Ahmet Yıldız", sinif: "11EA1", numara: "001", tel: "", veliTel: "", anneTel: "", babaTel: "" },
    { id: "o2", ad: "Ayşe Demir", sinif: "12-B", numara: "002", tel: "", veliTel: "", anneTel: "", babaTel: "" },
    { id: "o3", ad: "Mehmet Kaya", sinif: "11EA1", numara: "123", tel: "", veliTel: "", anneTel: "", babaTel: "" }
  ];
  DB.ogretmenler = [
    { id: "t1", ad: "Selina Kutlu", brans: "mat", tel: "05551112233" },
    { id: "t2", ad: "Veli Hoca", brans: "fiz", tel: "05552223344" },
    { id: "t3", ad: "Ali Hoca", brans: "kim", tel: "" },
    { id: "t4", ad: "Zeynep Demir", brans: "biy", tel: "" }
  ];
  const d = aktifDonemId();
  DB.dersler = [
    { id: "d1", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t1", ogretmenAd: "Selina Kutlu", dersId: "mat", tarih: "2026-12-14", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d2", ogrenciId: "o3", ogrenciAd: "Mehmet Kaya", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: "2026-12-15", saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d3", ogrenciId: "o3", ogrenciAd: "Mehmet Kaya", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: "2026-12-16", saat: "16:20", durum: "tamamlandi", katilimDurumu: "gelmedi", donemId: d },
    { id: "d4", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t1", ogretmenAd: "Selina Kutlu", dersId: "mat", tarih: "2026-12-17", saat: "17:10", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d5", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t3", ogretmenAd: "Ali Hoca", dersId: "kim", tarih: "2026-12-18", saat: "10:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d6", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t4", ogretmenAd: "Zeynep Demir", dersId: "biy", tarih: "2026-12-19", saat: "11:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d }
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
  await expect(page.locator("#rpOgrtArama")).toBeVisible();
  await expect(page.locator("#rpBolum")).toContainText("Tüm Birebir Dersler");
}

test.describe("Rapor Merkezi › Ders Listesi — öğretmen combobox", () => {
  test("1280: ad/branş araması → sonuçtan seç → tablo ve istatistikler filtrelenir → Tüm öğretmenler", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await raporAc(page);

    const inp = page.locator("#rpOgrtArama");
    const liste = page.locator("#rpOgrtListe");
    const satirlar = page.locator("#rpBolum tbody tr");
    const ogrStat = page.locator('[data-rp-stat="ogrenci"]');
    const ogrtStat = page.locator('[data-rp-stat="ogretmen"]');

    await expect(inp).toHaveAttribute("role", "combobox");
    await expect(inp).toHaveAttribute("aria-haspopup", "listbox");
    await expect(inp).toHaveAttribute("aria-controls", "rpOgrtListe");
    await expect(inp).toHaveAttribute("aria-expanded", "false");
    await expect(liste).toHaveAttribute("role", "listbox");
    await expect(liste.locator('[role="option"]').first()).toHaveAttribute("id", "rpOgrtListe-opt-0");
    await expect(liste).toBeHidden();
    await expect(satirlar).toHaveCount(6);

    /* Açılış: tüm öğretmenler + 'Tüm öğretmenler' seçeneği, kısa bilgi ad · branş */
    await inp.click();
    await expect(liste).toBeVisible();
    await expect(inp).toHaveAttribute("aria-expanded", "true");
    await expect(liste).toContainText("Tüm öğretmenler");
    await expect(liste).toContainText("Selina Kutlu · Matematik");
    await expect(liste).toContainText("Zeynep Demir · Biyoloji");

    /* Ad araması: liste filtrelenir */
    await inp.fill("selina");
    await expect(liste).toBeVisible();
    await expect(liste).toContainText("Selina Kutlu · Matematik");
    await expect(liste).not.toContainText("Veli Hoca");
    await expect(liste).not.toContainText("Ali Hoca");

    /* Sonuçtan seç: filtre uygulanır, liste kapanır */
    await liste.locator("[data-rp-ogrt-secim]").filter({ hasText: "Selina Kutlu" }).click();
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("Selina Kutlu");
    await expect(inp).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum tbody")).toContainText("Selina Kutlu");
    await expect(page.locator("#rpBolum tbody")).not.toContainText("Veli Hoca");
    await expect(page.locator("#rpBolum tbody")).not.toContainText("Ali Hoca");

    /* İstatistik kartları seçili filtreyle aynı çıktı */
    await expect(ogrtStat).toContainText("Selina Kutlu");
    await expect(ogrtStat).toContainText("2 ders");
    await expect(ogrtStat).not.toContainText("Veli Hoca");
    await expect(ogrStat).toContainText("Ahmet Yıldız");
    await expect(ogrStat).toContainText("Ayşe Demir");
    await expect(ogrStat).not.toContainText("Mehmet Kaya");

    /* Tüm öğretmenler: filtre kalkar, tüm liste + istatistikler geri gelir */
    await inp.click();
    await expect(liste).toBeVisible();
    await expect(liste).toContainText("Selina Kutlu · Matematik");
    await liste.locator("[data-rp-ogrt-secim]").filter({ hasText: "Tüm öğretmenler" }).click();
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("");
    await expect(page.locator("#rpBolum")).toContainText("6 kayıt");
    await expect(satirlar).toHaveCount(6);
    await expect(page.locator("#rpBolum tbody")).toContainText("Veli Hoca");
    await expect(page.locator("#rpBolum tbody")).toContainText("Zeynep Demir");
    await expect(ogrtStat).toContainText("Selina Kutlu");
    await expect(ogrtStat).toContainText("Veli Hoca");
    await expect(ogrStat).toContainText("Mehmet Kaya");
  });

  test("branş/telefon araması, × ile temizleme, Filtreleri Temizle ve eşleşme yok durumu", async ({ page }) => {
    await raporAc(page);
    const inp = page.locator("#rpOgrtArama");
    const liste = page.locator("#rpOgrtListe");
    const satirlar = page.locator("#rpBolum tbody tr");
    const temizle = page.locator("#rpOgrtTemizleBtn");

    /* Branş araması: matematik → Selina */
    await inp.click();
    await inp.fill("matematik");
    await expect(liste).toContainText("Selina Kutlu · Matematik");
    await expect(liste).not.toContainText("Veli Hoca");
    await expect(liste).not.toContainText("Zeynep Demir");

    /* Telefon araması: +90 555 222 33 44 → Veli Hoca */
    await inp.fill("+90 555 222 33 44");
    await expect(liste).toContainText("Veli Hoca · Fizik");
    await expect(liste).not.toContainText("Selina Kutlu");
    await liste.locator("[data-rp-ogrt-secim]").filter({ hasText: "Veli Hoca" }).click();
    await expect(inp).toHaveValue("Veli Hoca");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).toContainText("Veli Hoca");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).toContainText("2 ders");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).not.toContainText("Selina Kutlu");

    /* × temizleme: filtre kalkar, tüm liste geri gelir */
    await expect(temizle).toBeVisible();
    await temizle.click();
    await expect(inp).toHaveValue("");
    await expect(liste).toBeHidden();
    await expect(satirlar).toHaveCount(6);
    await expect(temizle).toBeHidden();

    /* Eşleşme yok + Tüm öğretmenler seçeneği */
    await inp.click();
    await inp.fill("zzzz");
    await expect(liste).toContainText("Eşleşen öğretmen yok");
    await expect(liste).toContainText("Tüm öğretmenler");
    await liste.locator("[data-rp-ogrt-secim]").filter({ hasText: "Tüm öğretmenler" }).click();
    await expect(inp).toHaveValue("");
    await expect(satirlar).toHaveCount(6);

    /* Filtreleri Temizle: seçili öğretmen + diğer filtreleri sıfırlar */
    await inp.click();
    await inp.fill("ali");
    await liste.locator("[data-rp-ogrt-secim]").filter({ hasText: "Ali Hoca" }).click();
    await expect(satirlar).toHaveCount(1);
    await page.getByRole("button", { name: /Filtreleri Temizle/ }).click();
    await expect(inp).toHaveValue("");
    await expect(satirlar).toHaveCount(6);
    await expect(page.locator("#rpBolum")).toContainText("6 kayıt");
  });

  test("klavye: ↑/↓ ile gezinme, Enter ile seçme, Esc ve dışarı tıklama ile kapatma", async ({ page }) => {
    await raporAc(page);
    const inp = page.locator("#rpOgrtArama");
    const liste = page.locator("#rpOgrtListe");
    const satirlar = page.locator("#rpBolum tbody tr");

    /* "hoca" → Ali Hoca (ilk sonuç aktif) → ↓ Veli Hoca → Enter seçer */
    await inp.click();
    await inp.fill("hoca");
    await expect(liste).toBeVisible();
    await expect(inp).toHaveAttribute("aria-activedescendant", "rpOgrtListe-opt-1");
    await page.keyboard.press("End");
    await expect(liste.locator('[data-rp-ogrt-secim][aria-selected="true"]')).toContainText("Veli Hoca");
    await expect(inp).toHaveAttribute("aria-activedescendant", "rpOgrtListe-opt-2");
    await page.keyboard.press("Home");
    await expect(liste.locator('[data-rp-ogrt-secim][aria-selected="true"]')).toContainText("Tüm öğretmenler");
    await expect(inp).toHaveAttribute("aria-activedescendant", "rpOgrtListe-opt-0");
    await page.keyboard.press("ArrowDown");
    await expect(liste.locator('[data-rp-ogrt-secim][aria-selected="true"]')).toContainText("Ali Hoca");
    await page.keyboard.press("ArrowDown");
    await expect(liste.locator('[data-rp-ogrt-secim][aria-selected="true"]')).toContainText("Veli Hoca");
    await page.keyboard.press("Enter");
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("Veli Hoca");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");

    /* × sonrası ↑ → Tüm öğretmenler → Enter filtreyi kaldırır */
    await page.locator("#rpOgrtTemizleBtn").click();
    await expect(satirlar).toHaveCount(6);
    await inp.click();
    await inp.fill("hoca");
    await page.keyboard.press("ArrowUp");
    await expect(liste.locator('[data-rp-ogrt-secim][aria-selected="true"]')).toContainText("Tüm öğretmenler");
    await page.keyboard.press("Enter");
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("");
    await expect(satirlar).toHaveCount(6);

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
    const inp = page.locator("#rpOgrtArama");
    const liste = page.locator("#rpOgrtListe");
    const satirlar = page.locator("#rpBolum tbody tr");
    const olc = () => page.evaluate(() => {
      const l = document.querySelector("#rpOgrtListe").getBoundingClientRect();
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

    await inp.fill("matematik");
    await expect(liste).toContainText("Selina Kutlu · Matematik");
    await expect(liste).not.toContainText("Veli Hoca");
    m = await olc();
    expect(m.docW).toBeLessThanOrEqual(m.winW + 1);
    expect(m.left).toBeGreaterThanOrEqual(-1);
    expect(m.right).toBeLessThanOrEqual(m.winW + 1);

    await liste.locator("[data-rp-ogrt-secim]").filter({ hasText: "Selina Kutlu" }).click();
    await expect(liste).toBeHidden();
    await expect(inp).toHaveValue("Selina Kutlu");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");
    m = await olc();
    expect(m.docW).toBeLessThanOrEqual(m.winW + 1);

    await page.locator("#rpOgrtTemizleBtn").click();
    await expect(inp).toHaveValue("");
    await expect(satirlar).toHaveCount(6);
    await expect(page.locator("#rpBolum")).toContainText("6 kayıt");
    m = await olc();
    expect(m.docW).toBeLessThanOrEqual(m.winW + 1);
  });
});
