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
});
