import { test, expect } from "@playwright/test";

/* E2E: Öğrenci paneli arama + sınıf filtresi.
   Akış: Öğrenci paneli açılır → sınıf filtresinden 11EA1 seçilir → yalnız o sınıfın
   öğrencileri görünür → arama kutusuna Ahmet yazılır → yalnız 11EA1 içindeki Ahmet kalır
   → eşleşme yok mesajı → Filtreleri Temizle → tüm liste geri gelir. */
test.describe("Öğrenci paneli — arama + sınıf filtresi", () => {
  test("11EA1 filtresi + Ahmet araması kesişir; eşleşme yok mesajı; Filtreleri Temizle", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => typeof DB !== "undefined" && Array.isArray(DB.ogrenciler));

    await page.evaluate(() => {
      DB.ogrenciler = [
        { id: "ea-1", ad: "Ahmet Yıldız", sinif: "11EA1", numara: "001", tel: "05551112233", veliTel: "05551112233", anneTel: "05551112233", babaTel: "" },
        { id: "ea-2", ad: "Ayşe Demir", sinif: "11EA1", numara: "002", tel: "", veliTel: "05552223344", anneTel: "05552223344", babaTel: "" },
        { id: "ea-3", ad: "Ahmet Kaya", sinif: "12-B", numara: "003", tel: "05553334455", veliTel: "", anneTel: "", babaTel: "" },
        { id: "ea-4", ad: "Mehmet Can", sinif: "", numara: "004", tel: "", veliTel: "05554445566", anneTel: "05554445566", babaTel: "" }
      ];
      DB.dersler = [];
      yenile();
    });

    await page.locator("#yonetim-ogrenciBar").click();
    const icerik = page.locator("#yonetim-ogrenciIcerik");
    await expect(icerik).toBeVisible();

    /* Araç çubuğu: arama + sınıf filtresi + sayaç */
    await expect(page.locator("#ogrListeArama")).toBeVisible();
    await expect(page.locator("#ogrListeArama")).toHaveAttribute("placeholder", "Öğrenci ara...");
    await expect(page.locator("#ogrListeSayac")).toHaveText("4 öğrenci");
    await expect(page.locator("#ogrSinifFiltre option")).toHaveText(["Tüm Sınıflar", "11EA1", "12-B", "Sınıfı boş"]);

    /* 1) Sınıf filtresi: 11EA1 → yalnız o sınıfın öğrencileri */
    await page.locator("#ogrSinifFiltre").selectOption("11EA1");
    await expect(page.locator("#ogrListeSayac")).toHaveText("2 / 4 öğrenci");
    await expect(icerik).toContainText("Ahmet Yıldız");
    await expect(icerik).toContainText("Ayşe Demir");
    await expect(icerik).not.toContainText("Ahmet Kaya");
    await expect(icerik).not.toContainText("Mehmet Can");

    /* 2) Arama + sınıf birlikte (AND): 11EA1 içindeki Ahmet kalır */
    await page.locator("#ogrListeArama").fill("Ahmet");
    await expect(page.locator("#ogrListeSayac")).toHaveText("1 / 4 öğrenci");
    await expect(icerik).toContainText("Ahmet Yıldız");
    await expect(icerik).not.toContainText("Ahmet Kaya");
    await expect(icerik).not.toContainText("Ayşe Demir");

    /* 3) Eşleşme yok → mesaj */
    await page.locator("#ogrListeArama").fill("zzzz");
    await expect(page.locator("#ogrListeSayac")).toHaveText("0 / 4 öğrenci");
    await expect(page.locator("#ogrListeBos")).toHaveText("Eşleşen öğrenci yok.");

    /* 4) Filtreleri Temizle → arama + sınıf sıfırlanır, tüm liste */
    await page.locator("#ogrFiltreTemizle").click();
    await expect(page.locator("#ogrListeSayac")).toHaveText("4 öğrenci");
    await expect(page.locator("#ogrListeArama")).toHaveValue("");
    await expect(page.locator("#ogrSinifFiltre")).toHaveValue("");
    for (const ad of ["Ahmet Yıldız", "Ayşe Demir", "Ahmet Kaya", "Mehmet Can"]) {
      await expect(icerik).toContainText(ad);
    }
  });
});
