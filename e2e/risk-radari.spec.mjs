import { test, expect } from "@playwright/test";
import { BEKLENEN_METIN, riskSatiriHazirla } from "./risk-hazirlik.mjs";

/* E2E-SMOKE: gerçek tarayıcıda YALNIZ kullanıcı akışı.
   Hazırlık (öğrenci + öğretmen + iki devamsızlık) e2e/risk-hazirlik.mjs içinde;
   iç global (DB, saveDB, yenile, riskRadarHesapla ...) çağrısı YOK.
   Sonra Risk Radarı kartındaki "Mesaj" butonuna tıklanır ve açılan WhatsApp Web
   URL'i, panoya kopyalama bildirimi ve "Son:" rozeti kontrol edilir. */
test("Risk Radarı: arayüzden girilen öğrenci için Mesaj butonu doğru WhatsApp URL'ini açar ve son mesaj rozeti düşer", async ({ page }) => {
  /* 1) Hazırlık: veriler formdan girilir, risk satırı çizilir. */
  const riskSatir = await riskSatiriHazirla(page);

  /* 2) "Mesaj" butonuna gerçek tıklama. */
  await riskSatir.getByRole("button", { name: /Mesaj/ }).click();

  /* 3) Masaüstünde açılan URL: WhatsApp Web + uluslararası numara + riske özel metin. */
  const urller = await page.evaluate(() => window.__acilanUrl);
  expect(urller.length).toBe(1);
  expect(urller[0]).toBe("https://web.whatsapp.com/send?phone=905551112233&text=" + encodeURIComponent(BEKLENEN_METIN));

  /* 3b) Masaüstünde metin panoya kopyalanır; kullanıcı bildirim görür. */
  await expect(page.locator("#toastAlan")).toContainText("panoya kopyalandı");

  /* 4) Gönderim günlüğü yazıldı: satırda "Son: GG.AA.YYYY" rozeti görünür. */
  await expect(riskSatir).toContainText("Son: ");
});
