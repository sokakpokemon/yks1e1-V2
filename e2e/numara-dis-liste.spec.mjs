import { test, expect } from "@playwright/test";

/* E2E: Dış Liste Yükle — 6 sütunlu yeni format (Numara + Ad + Soyad + Sinif + Ogrenci_Ceptel + Veli_Ceptel).
   Akış: aynı isimli iki öğrenci (farklı sınıf) içe aktarılır → numara rozetleri görünür →
   ikinci dosyada 12-B öğrencisi numara + veli telefonu ile güncellenir → 11-A etkilenmez. */
async function ayarDisListeAc(page) {
  const bar = page.locator("#ayar-dis-listeBar");
  if (!(await bar.isVisible())) await page.locator("#donemRozet").click();
  await expect(bar).toBeVisible();
  if ((await bar.getAttribute("aria-expanded")) !== "true") await bar.click();
  await expect(page.locator("#disListeKok")).toBeVisible();
}

test.describe("Dış Liste — 6 sütun + numara", () => {
  test("8 sütunlu değil 6 sütunlu CSV: önizleme + içe aktarma; aynı isim farklı sınıf güncellenir; numara görünür", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.ogrenciler));
    await ayarDisListeAc(page);

    /* 1) İlk dosya: aynı ad-soyad iki farklı sınıfta, numaraları 001 ve 002 */
    const csv1 = [
      "Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel",
      "001,E2E Ahmet,Yıldız,11-A,,",
      "002,E2E Ahmet,Yıldız,12-B,,"
    ].join("\n") + "\n";
    await page.locator("#disListeInput").setInputFiles({ name: "e2e-numara-1.csv", mimeType: "text/csv", buffer: Buffer.from(csv1, "utf8") });

    const kok = page.locator("#disListeKok");
    const tablo = kok.locator("table");
    await expect(tablo).toBeVisible();
    await expect(tablo.locator("thead")).toContainText("Numara");
    await expect(tablo.locator("tbody tr")).toHaveCount(2);
    await expect(tablo.locator("tbody tr").nth(0)).toContainText("001");
    await expect(tablo.locator("tbody tr").nth(0)).toContainText("Yeni");
    await expect(tablo.locator("tbody tr").nth(1)).toContainText("002");
    await expect(tablo.locator("tbody tr").nth(1)).toContainText("12-B");

    await kok.locator("button", { hasText: "İçe aktar" }).click();

    await expect.poll(async () => page.evaluate(() =>
      DB.ogrenciler.filter((o) => o.ad === "E2E Ahmet Yıldız").map((o) => o.sinif + "|" + o.numara).sort().join(",")
    )).toBe("11-A|001,12-B|002");

    /* 2) İkinci dosya: 12-B Ahmet güncellenir (numara 002 + veli telefonu); 11-A dokunulmaz */
    await ayarDisListeAc(page);
    const csv2 = [
      "Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel",
      "002,E2E Ahmet,Yıldız,12-B,,05551112233"
    ].join("\n") + "\n";
    await page.locator("#disListeInput").setInputFiles({ name: "e2e-numara-2.csv", mimeType: "text/csv", buffer: Buffer.from(csv2, "utf8") });

    await expect(tablo.locator("tbody tr")).toHaveCount(1);
    await expect(tablo.locator("tbody tr").nth(0)).toContainText("Güncellenecek");
    await expect(tablo.locator("tbody tr").nth(0)).toContainText("002");
    await kok.locator("button", { hasText: "İçe aktar" }).click();

    const ogrenciler = await page.evaluate(() =>
      DB.ogrenciler.filter((o) => o.ad === "E2E Ahmet Yıldız").map((o) => ({ id: o.id, sinif: o.sinif, numara: o.numara, veliTel: o.veliTel, tel: o.tel }))
    );
    expect(ogrenciler.length).toBe(2);
    const a11 = ogrenciler.find((o) => o.sinif === "11-A");
    const a12 = ogrenciler.find((o) => o.sinif === "12-B");
    expect(a11).toMatchObject({ numara: "001", veliTel: "" });
    expect(a12).toMatchObject({ numara: "002", veliTel: "05551112233" });

    /* 3) Öğrenci listesinde numara rozeti görünür (iki farklı sınıf, iki ayrı rozet) */
    await page.locator("#yonetim-ogrenciBar").click();
    const icerik = page.locator("#yonetim-ogrenciIcerik");
    await expect(icerik).toBeVisible();
    await expect(icerik.locator("[title='Öğrenci numarası']", { hasText: "001" })).toHaveCount(1);
    await expect(icerik.locator("[title='Öğrenci numarası']", { hasText: "002" })).toHaveCount(1);
    await expect(icerik).toContainText("E2E Ahmet Yıldız");

    /* 4) Öğrenci detayında başlık altında numara görünür */
    await page.evaluate((id) => ogrenciDetayAc(id), a12.id);
    await expect(page.locator("#ogrenciDetayModal")).toBeVisible();
    await expect(page.locator("#ogrenciDetayIcerik")).toContainText("Numara: 002");
  });

  test("normalize eşleşme: eski ID güncellenir (yeni kayıt açılmaz); mükerrer birleştirme + Geri Al", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.ogrenciler));

    /* Eski kayıtlar: farklı yazım (AHMET YILDIZ / 11EA1) + numarasız; ders kayıtları bu ID'lere bağlı.
       MEHMET KAYA ayrıca mükerrer kayıt (Mehmet Kaya / 12.B / 000123) içerir. */
    await page.evaluate(() => {
      DB.ogrenciler = [
        { id: "e2e-eski-1", ad: "AHMET YILDIZ", sinif: "11EA1", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" },
        { id: "e2e-eski-2", ad: "MEHMET KAYA", sinif: "12-B", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" },
        { id: "e2e-mukerrer-3", ad: "Mehmet Kaya", sinif: "12.B", numara: "000123", tel: "05550000000", veliTel: "", anneTel: "", babaTel: "" }
      ];
      DB.dersler = [
        { id: "e2e-ders-1", ogrenciId: "e2e-eski-1", ogrenciAd: "AHMET YILDIZ", dersId: "mat", tarih: "2030-01-07", saat: "15:30", durum: "planlandi", donemId: DB.aktifDonemId },
        { id: "e2e-ders-2", ogrenciId: "e2e-eski-2", ogrenciAd: "MEHMET KAYA", dersId: "mat", tarih: "2030-01-08", saat: "16:20", durum: "planlandi", donemId: DB.aktifDonemId }
      ];
      yenile();
    });

    /* 1) Dış Liste: numara 1 + sinif 11-EA-1 + Ahmet Yıldız → eski kayıt (AHMET YILDIZ / 11EA1) güncellenir */
    await ayarDisListeAc(page);
    const csv = [
      "Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel",
      "1,Ahmet,Yıldız,11-EA-1,05551112233,"
    ].join("\n") + "\n";
    await page.locator("#disListeInput").setInputFiles({ name: "e2e-eslesme.csv", mimeType: "text/csv", buffer: Buffer.from(csv, "utf8") });
    const kok = page.locator("#disListeKok");
    await expect(kok.locator("tbody tr").nth(0)).toContainText("Güncellenecek");
    await kok.locator("button", { hasText: "İçe aktar" }).click();

    await expect.poll(async () => page.evaluate(() => {
      const o = DB.ogrenciler.filter((x) => x.id === "e2e-eski-1")[0];
      const d = DB.dersler.filter((x) => x.id === "e2e-ders-1")[0];
      return o && d ? [DB.ogrenciler.length, o.id, o.ad, o.sinif, o.numara, o.tel, d.ogrenciId, d.ogrenciAd].join("|") : "yok";
    })).toBe("3|e2e-eski-1|Ahmet Yıldız|11-EA-1|1|05551112233|e2e-eski-1|Ahmet Yıldız");

    /* 2) Mükerrer Öğrencileri Birleştir: kart → Tara → rapor → Birleştir → onay */
    const mbar = page.locator("#mukerrer-bolumBar");
    await expect(mbar).toBeVisible();
    if ((await mbar.getAttribute("aria-expanded")) !== "true") await mbar.click();
    await page.locator("#mukerrerKok button", { hasText: "Mükerrerleri Tara" }).click();
    await expect(page.locator("#mukerrerKok")).toContainText("1 mükerrer bulundu; 1 kayıt birleştirilecek (numara taşınacak), 1 kayıt silinecek.");
    await page.locator("#mukerrerKok button", { hasText: /^Birleştir$/ }).click();
    await expect(page.locator("#onayModal")).toBeVisible();
    await expect(page.locator("#onayMetin")).toContainText("1 mükerrer bulundu; 1 kayıt birleştirilecek (numara taşınacak), 1 kayıt silinecek.");
    await page.locator("#onayButon").click();

    await expect.poll(async () => page.evaluate(() => {
      const o = DB.ogrenciler.filter((x) => x.id === "e2e-eski-2")[0];
      const d = DB.dersler.filter((x) => x.id === "e2e-ders-2")[0];
      return [DB.ogrenciler.length, DB.ogrenciler.some((x) => x.id === "e2e-mukerrer-3"), o ? o.numara : "yok", d ? d.ogrenciId : "yok"].join("|");
    })).toBe("2|false|000123|e2e-eski-2");

    /* 3) Toast'taki Geri Al mükerrerleri ve eski numarayı geri getirir */
    const geriAl = page.locator("#toastAlan [data-toast-geri-al='1']");
    await expect(geriAl).toBeVisible();
    await geriAl.click();
    await expect.poll(async () => page.evaluate(() => {
      const o = DB.ogrenciler.filter((x) => x.id === "e2e-eski-2")[0];
      return [DB.ogrenciler.length, DB.ogrenciler.some((x) => x.id === "e2e-mukerrer-3"), o ? o.numara : "yok"].join("|");
    })).toBe("3|true|");
  });
});
