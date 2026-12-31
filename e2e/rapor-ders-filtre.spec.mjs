import { test, expect } from "@playwright/test";

/* E2E: Rapor Merkezi › Ders Listesi hızlı tarih çipleri ve Ders/Branş filtresi.
   Tarihler tarayıcıda todayKey() ile göreli üretilir (her gün kayıpsız):
   Pazartesi başlangıçlı hafta: Pzt gün 0, Çrş gün 2, Paz gün 6; önceki/sonraki hafta -7/+7. */
function fixture() {
  const bugun = todayKey();
  const hb = addDaysKey(bugun, -dowIdx(bugun)); /* bu haftanın Pazartesi'si */
  DB.ogrenciler = [
    { id: "o1", ad: "Ahmet Yıldız", sinif: "11EA1", numara: "001", tel: "", veliTel: "", anneTel: "", babaTel: "" },
    { id: "o2", ad: "Ayşe Demir", sinif: "12-B", numara: "002", tel: "", veliTel: "", anneTel: "", babaTel: "" }
  ];
  DB.ogretmenler = [
    { id: "t1", ad: "Selina Kutlu", brans: "mat" },
    { id: "t2", ad: "Veli Hoca", brans: "fiz" }
  ];
  const d = aktifDonemId();
  DB.dersler = [
    { id: "d1", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t1", ogretmenAd: "Selina Kutlu", dersId: "mat", tarih: addDaysKey(hb, 0), saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d2", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t1", ogretmenAd: "Selina Kutlu", dersId: "mat", tarih: addDaysKey(hb, 2), saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d3", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: addDaysKey(hb, 6), saat: "17:10", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d4", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t1", ogretmenAd: "Selina Kutlu", dersId: "mat", tarih: addDaysKey(hb, -7), saat: "10:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d },
    { id: "d5", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: addDaysKey(hb, 7), saat: "11:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: d }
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
  await expect(page.locator("#rpDers")).toBeVisible();
  await expect(page.locator("#rpBolum")).toContainText("Tüm Birebir Dersler");
}

test.describe("Rapor Merkezi › Ders Listesi — hızlı tarih çipleri + Ders filtresi", () => {
  test("1280: Bu hafta çipi → tarih inputları dolar → liste filtrelenir → Ders seç → liste daralır → Filtreleri Temizle", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await raporAc(page);

    const satirlar = page.locator("#rpBolum tbody tr");
    const bas = page.locator("#rpBas");
    const bit = page.locator("#rpBit");
    const buHafta = page.locator('[data-rp-hizli="bu-hafta"]');
    const buAy = page.locator('[data-rp-hizli="bu-ay"]');
    const son30 = page.locator('[data-rp-hizli="son-30"]');
    const ders = page.locator("#rpDers");

    /* Başlangıç: 5 kayıt, tarih inputları boş, çipler vurgusuz, Ders seçenekleri tekrarsız+alfabetik */
    await expect(satirlar).toHaveCount(5);
    await expect(page.locator("#rpBolum")).toContainText("5 kayıt");
    await expect(bas).toHaveValue("");
    await expect(bit).toHaveValue("");
    await expect(page.locator('#rpHizliTarih [aria-pressed="true"]')).toHaveCount(0);
    await expect(ders.locator("option")).toHaveText(["Tüm dersler", "Fizik", "Matematik"]);
    await expect(ders).toHaveValue("");

    /* Bu hafta: Pzt–Paz (tarayıcıdaki bugüne göre) dolar, vurgulanır, liste 3 kayda iner */
    const aralik = await page.evaluate(() => {
      const b = todayKey();
      const pzt = addDaysKey(b, -dowIdx(b));
      return { bas: pzt, bit: addDaysKey(pzt, 6) };
    });
    await buHafta.click();
    await expect(bas).toHaveValue(aralik.bas);
    await expect(bit).toHaveValue(aralik.bit);
    await expect(buHafta).toHaveAttribute("aria-pressed", "true");
    await expect(buAy).toHaveAttribute("aria-pressed", "false");
    await expect(son30).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("#rpBolum")).toContainText("3 kayıt");
    await expect(satirlar).toHaveCount(3);

    /* Ders filtresi (Matematik) seç: liste daralır (2 kayıt), çip vurgusu korunur (AND) */
    await ders.selectOption("mat");
    await expect(page.locator("#rpBolum")).toContainText("2 kayıt");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum tbody")).not.toContainText("Veli Hoca");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).toContainText("Selina Kutlu");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).toContainText("2 ders");
    await expect(page.locator('[data-rp-stat="ogretmen"]')).not.toContainText("Veli Hoca");
    await expect(buHafta).toHaveAttribute("aria-pressed", "true");

    /* Tarih inputu elle değişince çip vurgusu kalkar */
    const oncekiGun = await page.evaluate((k) => addDaysKey(k, -1), aralik.bas);
    await bas.fill(oncekiGun);
    await bas.dispatchEvent("change");
    await expect(bas).toHaveValue(oncekiGun);
    await expect(buHafta).toHaveAttribute("aria-pressed", "false");

    /* Filtreleri Temizle: tarihler, ders ve çipler sıfırlanır; 5 kayıt geri gelir */
    await page.getByRole("button", { name: /Filtreleri Temizle/ }).click();
    await expect(bas).toHaveValue("");
    await expect(bit).toHaveValue("");
    await expect(ders).toHaveValue("");
    await expect(page.locator('#rpHizliTarih [aria-pressed="true"]')).toHaveCount(0);
    await expect(satirlar).toHaveCount(5);
    await expect(page.locator("#rpBolum")).toContainText("5 kayıt");
    await expect(page.locator("#rpBolum tbody")).toContainText("Veli Hoca");
  });

  test("Bu ay / Son 30 gün çipleri ayın ilk günü ve bugünü doldurur; Ders filtresi tek başına listeyi daraltır", async ({ page }) => {
    await raporAc(page);
    const satirlar = page.locator("#rpBolum tbody tr");
    const bas = page.locator("#rpBas");
    const bit = page.locator("#rpBit");
    const ders = page.locator("#rpDers");

    const beklenen = await page.evaluate(() => {
      const b = todayKey();
      const d = fromKey(b);
      const ayBas = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01";
      const ayBit = addDaysKey(addDaysKey(ayBas, 32).slice(0, 8) + "01", -1);
      return { bugun: b, ayBas, ayBit, son30Bas: addDaysKey(b, -30) };
    });

    await page.locator('[data-rp-hizli="bu-ay"]').click();
    await expect(bas).toHaveValue(beklenen.ayBas);
    await expect(bit).toHaveValue(beklenen.ayBit);
    await expect(page.locator('[data-rp-hizli="bu-ay"]')).toHaveAttribute("aria-pressed", "true");

    await page.locator('[data-rp-hizli="son-30"]').click();
    await expect(bas).toHaveValue(beklenen.son30Bas);
    await expect(bit).toHaveValue(beklenen.bugun);
    await expect(page.locator('[data-rp-hizli="son-30"]')).toHaveAttribute("aria-pressed", "true");
    /* 31 günlük ayların son gününde "son 30 gün" ile "bu ay" aynı aralığa düşer; iki çip de aktif görünür. */
    const ayniAralik = beklenen.son30Bas === beklenen.ayBas && beklenen.bugun === beklenen.ayBit;
    await expect(page.locator('[data-rp-hizli="bu-ay"]')).toHaveAttribute("aria-pressed", ayniAralik ? "true" : "false");

    /* Temizle → Ders filtresi tek başına: Fizik 2 kayıt, Matematik 3 kayıt */
    await page.getByRole("button", { name: /Filtreleri Temizle/ }).click();
    await ders.selectOption("fiz");
    await expect(satirlar).toHaveCount(2);
    await expect(page.locator("#rpBolum tbody")).toContainText("Veli Hoca");
    await expect(page.locator("#rpBolum tbody")).not.toContainText("Selina Kutlu");
    await ders.selectOption("mat");
    await expect(satirlar).toHaveCount(3);
    await expect(page.locator("#rpBolum tbody")).toContainText("Selina Kutlu");
    await expect(page.locator("#rpBolum tbody")).not.toContainText("Veli Hoca");
    await ders.selectOption("");
    await expect(satirlar).toHaveCount(5);
  });
});
