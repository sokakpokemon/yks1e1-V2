import { test, expect } from "@playwright/test";

/* E2E-GUN-IZGARA-DUZEN: KS-GRID-DUZEN gerçek tarayıcı layout doğrulaması.
   1280px: 13 kolon (öğretmen + 11 saat + Mola) tek ekranda; scrollWidth <= clientWidth.
   375px: sayfa taşmaz; ızgara içinde yatay kaydırma var; sticky öğretmen kolonu ve ipucu görünür.
   Koyu tema: sticky ilk kolon zemini/kenarlığı. Boş hafta: bosGunTabloHTML aynı düzeni kullanır. */

async function tabloAc(page) {
  await page.goto("/index.html");
  const tabloBtn = page.locator('[data-gun-gorunum-btn="tablo"]');
  if (await tabloBtn.count()) {
    await tabloBtn.first().click();
  } else {
    await page.locator("[data-gun-pil]").first().click();
    await page.locator('[data-gun-gorunum-btn="tablo"]').first().click();
  }
  await expect(page.locator("#derslerBolum table.ks-gun-grid").first()).toBeVisible();
  /* Geç boot tazelemeleri (takip-sistem.js 100/400 ms) bitsin: ızgara DOM'u sabitlensin. */
  await page.waitForTimeout(500);
}

/* Test saatini bugünün tarihinde sabit bir saate (yerel) sabitler; todayKey değişmez,
saate bağlı otomatik kaydırma davranışı her koşumda aynı olur. */
async function saatiSabitle(page, saat, dakika) {
  await page.addInitScript(({ h, m }) => {
    const GercekDate = Date;
    const taban = new GercekDate();
    taban.setHours(h, m, 0, 0);
    const tabanMs = taban.getTime();
    const basMs = GercekDate.now();
    class SabitDate extends GercekDate {
      constructor(...args) {
        if (args.length === 0) super(tabanMs + (GercekDate.now() - basMs));
        else super(...args);
      }
      static now() { return tabanMs + (GercekDate.now() - basMs); }
    }
    window.Date = SabitDate;
  }, { h: saat, m: dakika });
}

test.describe("KS-GRID-DUZEN ızgara yerleşimi", () => {
  test("1280px: 11 saat + Mola + öğretmen kolonu tek ekranda, taşma yok", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await tabloAc(page);

    const sonuc = await page.evaluate(() => {
      const tables = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].filter((t) => t.offsetParent !== null);
      return {
        vw: window.innerWidth,
        docW: document.documentElement.scrollWidth,
        rows: tables.map((t) => {
          const box = t.parentElement;
          const br = box.getBoundingClientRect();
          const ths = [...t.querySelectorAll("thead tr:first-child th")];
          const first = ths[0].getBoundingClientRect();
          const mola = ths[5].getBoundingClientRect();
          const last = ths[ths.length - 1].getBoundingClientRect();
          const hint = t.closest(".rounded-2xl").querySelector(".ks-yana-kaydir");
          return {
            cols: ths.length,
            lastText: ths[ths.length - 1].innerText.replace(/\s+/g, " ").trim(),
            layout: getComputedStyle(t).tableLayout,
            boxClientW: box.clientWidth,
            boxScrollW: box.scrollWidth,
            firstW: Math.round(first.width),
            molaW: Math.round(mola.width),
            lastLeft: Math.round(last.left),
            lastRight: Math.round(last.right),
            boxLeft: Math.round(br.left),
            boxRight: Math.round(br.right),
            hintDisplay: hint ? getComputedStyle(hint).display : null
          };
        })
      };
    });

    expect(sonuc.rows.length).toBeGreaterThan(0);
    expect(sonuc.docW).toBeLessThanOrEqual(sonuc.vw);
    for (const r of sonuc.rows) {
      expect(r.cols).toBe(13);
      expect(r.layout).toBe("fixed");
      expect(r.boxScrollW).toBeLessThanOrEqual(r.boxClientW);
      expect(r.lastText).toContain("11");
      expect(r.lastText).toContain("18:00");
      expect(r.lastLeft).toBeGreaterThanOrEqual(r.boxLeft - 1);
      expect(r.lastRight).toBeLessThanOrEqual(r.boxRight + 1);
      expect(r.firstW).toBeGreaterThanOrEqual(135);
      expect(r.firstW).toBeLessThanOrEqual(137);
      expect(r.molaW).toBeGreaterThanOrEqual(55);
      expect(r.molaW).toBeLessThanOrEqual(57);
      expect(r.hintDisplay).toBe("none");
    }
    await expect(page.locator("#derslerBolum table.ks-gun-grid").first().locator("thead th").last()).toBeVisible();
    await expect(page.locator("#derslerBolum table.ks-gun-grid").first().locator("thead th").last()).toContainText("18:00");
    await expect(page.locator(".ks-yana-kaydir").first()).toBeHidden();
  });

  test("375px: sayfa taşmaz, iç kaydırma var, sticky öğretmen kolonu ve ipucu görünür", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await tabloAc(page);

    const ilk = await page.evaluate(() => {
      const t = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].find((x) => x.offsetParent !== null);
      const box = t.parentElement;
      const th = t.querySelector("thead th:first-child");
      const td = t.querySelector("tbody td:first-child");
      const hint = t.closest(".rounded-2xl").querySelector(".ks-yana-kaydir");
      return {
        vw: window.innerWidth,
        docW: document.documentElement.scrollWidth,
        bodyW: document.body.scrollWidth,
        boxClientW: box.clientWidth,
        boxScrollW: box.scrollWidth,
        overflowX: getComputedStyle(box).overflowX,
        thPos: getComputedStyle(th).position,
        tdPos: getComputedStyle(td).position,
        thLeft: getComputedStyle(th).left,
        tdLeft: getComputedStyle(td).left,
        hintDisplay: hint ? getComputedStyle(hint).display : null,
        hintText: hint ? hint.innerText : ""
      };
    });

    expect(ilk.docW).toBeLessThanOrEqual(ilk.vw);
    expect(ilk.bodyW).toBeLessThanOrEqual(ilk.vw);
    expect(ilk.boxScrollW).toBeGreaterThan(ilk.boxClientW);
    expect(ilk.overflowX).toBe("auto");
    expect(ilk.thPos).toBe("sticky");
    expect(ilk.tdPos).toBe("sticky");
    expect(ilk.thLeft).toBe("0px");
    expect(ilk.tdLeft).toBe("0px");
    expect(ilk.hintDisplay).toBe("flex");
    expect(ilk.hintText).toContain("yana kaydırın");
    await expect(page.locator(".ks-yana-kaydir").first()).toBeVisible();

    const kaydirma = await page.evaluate(() => {
      const t = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].find((x) => x.offsetParent !== null);
      const box = t.parentElement;
      box.scrollLeft = box.scrollWidth;
      const br = box.getBoundingClientRect();
      const th = t.querySelector("thead th:first-child").getBoundingClientRect();
      const td = t.querySelector("tbody td:first-child").getBoundingClientRect();
      const last = t.querySelector("thead th:last-child").getBoundingClientRect();
      return {
        scrollLeft: box.scrollLeft,
        maxScroll: box.scrollWidth - box.clientWidth,
        thLeftAfter: Math.round(th.left - br.left),
        tdLeftAfter: Math.round(td.left - br.left),
        lastVisible: last.left >= br.left - 1 && last.right <= br.right + 1
      };
    });
    expect(kaydirma.scrollLeft).toBeGreaterThan(0);
    expect(kaydirma.scrollLeft).toBe(kaydirma.maxScroll);
    expect(Math.abs(kaydirma.thLeftAfter)).toBeLessThanOrEqual(1);
    expect(Math.abs(kaydirma.tdLeftAfter)).toBeLessThanOrEqual(1);
    expect(kaydirma.lastVisible).toBe(true);
  });

  test("375px: sağ kaydırma gölgesi aria-hidden; ipucu programatik kaydırmada kalır, ilk kullanıcı kaydırmasında gizlenir", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await tabloAc(page);

    const golge = await page.evaluate(() => {
      const kart = [...document.querySelectorAll("#derslerBolum [data-izgara-kart]")].find((k) => k.offsetParent !== null);
      const box = kart.querySelector(".ks-tablo-kaydir");
      const gol = kart.querySelector(".ks-tablo-kaydir-golge");
      if (!gol) return { varMi: false };
      const br = box.getBoundingClientRect(), gr = gol.getBoundingClientRect();
      return {
        varMi: true,
        aria: gol.getAttribute("aria-hidden"),
        display: getComputedStyle(gol).display,
        sagFark: Math.abs(br.right - gr.right),
        solFark: gr.left - br.left,
        genislik: gr.width,
        boxW: br.width
      };
    });
    expect(golge.varMi).toBe(true);
    expect(golge.aria).toBe("true");
    expect(golge.display).not.toBe("none");
    expect(golge.sagFark).toBeLessThanOrEqual(2);
    expect(golge.solFark).toBeGreaterThan(golge.boxW - 30);
    expect(golge.genislik).toBeGreaterThan(0);

    const kart = page.locator("#derslerBolum [data-izgara-kart]:visible").first();
    const hint = kart.locator(".ks-yana-kaydir");
    await expect(hint).toBeVisible();

    /* programatik kaydırma (kullanıcı etkileşimi yok) → ipucu görünür kalır */
    await page.evaluate(() => {
      const t = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].find((x) => x.offsetParent !== null);
      t.parentElement.scrollLeft = 120;
    });
    await page.waitForTimeout(150);
    await expect(hint).toBeVisible();
    await page.evaluate(() => {
      const t = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].find((x) => x.offsetParent !== null);
      t.parentElement.scrollLeft = 0;
    });
    await page.waitForTimeout(100);

    /* ilk gerçek kullanıcı yatay kaydırması → ipucu gizlenir.
       hover(): kutuyu görünür alana kaydırır ve fare gerçekten kutu üstünde (hit-target) durur. */
    const kutuLoc = kart.locator(".ks-tablo-kaydir");
    await kutuLoc.hover();
    await page.mouse.wheel(240, 0);
    await page.waitForFunction(() => {
      const t = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].find((x) => x.offsetParent !== null);
      return t && t.parentElement.scrollLeft > 0;
    });
    await expect(hint).toBeHidden();
  });

  test("koyu temada sticky ilk kolon zemini ve kenarlığı", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await tabloAc(page);
    const renk = await page.evaluate(() => {
      document.documentElement.setAttribute("data-tema", "koyu");
      const t = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].find((x) => x.offsetParent !== null);
      const th = t.querySelector("thead th:first-child");
      const td = t.querySelector("tbody td:first-child");
      const sth = getComputedStyle(th), std = getComputedStyle(td);
      return {
        thBg: sth.backgroundColor,
        tdBg: std.backgroundColor,
        thBorder: sth.borderRightColor,
        tdBorder: std.borderRightColor,
        thShadow: sth.boxShadow,
        tdBgAlpha: std.backgroundColor
      };
    });
    expect(renk.thBg).toBe("rgb(22, 35, 58)");
    expect(renk.tdBg).toBe("rgb(17, 28, 46)");
    expect(renk.thBorder).toBe("rgb(38, 54, 79)");
    expect(renk.tdBorder).toBe("rgb(38, 54, 79)");
    expect(renk.thShadow).not.toBe("none");
  });

  test("boş haftada bosGunTabloHTML ızgarası 1280'te taşmaz, 375'te iç kaydırılır", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/index.html");
    await page.evaluate(() => {
      ui.filtre = "hafta";
      ui.anchor = "2030-01-07";
      ui.gunGorunum = "tablo";
      ui.gunSecim = null;
      ui.gunSecimler = [];
      renderDersler();
    });
    await expect(page.locator("#derslerBolum table.ks-gun-grid").first()).toBeVisible();

    const genis = await page.evaluate(() => {
      const tables = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].filter((t) => t.offsetParent !== null);
      return {
        count: tables.length,
        rows: tables.map((t) => {
          const box = t.parentElement;
          const hint = t.closest(".rounded-2xl").querySelector(".ks-yana-kaydir");
          return {
            cls: t.className,
            cols: t.querySelectorAll("thead th").length,
            colgroup: t.querySelectorAll("colgroup col").length,
            boxClientW: box.clientWidth,
            boxScrollW: box.scrollWidth,
            hintDisplay: hint ? getComputedStyle(hint).display : null
          };
        })
      };
    });
    expect(genis.count).toBeGreaterThan(0);
    for (const r of genis.rows) {
      expect(r.cls).toContain("ks-gun-grid");
      expect(r.cols).toBe(13);
      expect(r.colgroup).toBe(13);
      expect(r.boxScrollW).toBeLessThanOrEqual(r.boxClientW);
      expect(r.hintDisplay).toBe("none");
    }

    await page.setViewportSize({ width: 375, height: 812 });
    const dar = await page.evaluate(() => {
      const t = [...document.querySelectorAll("#derslerBolum table.ks-gun-grid")].find((x) => x.offsetParent !== null);
      const box = t.parentElement;
      const hint = t.closest(".rounded-2xl").querySelector(".ks-yana-kaydir");
      return {
        vw: window.innerWidth,
        docW: document.documentElement.scrollWidth,
        boxClientW: box.clientWidth,
        boxScrollW: box.scrollWidth,
        hintDisplay: hint ? getComputedStyle(hint).display : null
      };
    });
    expect(dar.docW).toBeLessThanOrEqual(dar.vw);
    expect(dar.boxScrollW).toBeGreaterThan(dar.boxClientW);
    expect(dar.hintDisplay).toBe("flex");
  });

  test("375px: dolu hücre detay butonu modal açar; Enter/Space ile de açılır; Escape ve dış tıklama kapatır", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/index.html");
    await page.waitForTimeout(500); /* takip-sistem.js geç boot tazelemeleri (100/400 ms) bitsin */
    const bugun = await page.evaluate(() => todayKey());
    const dersId = await page.evaluate((bugun) => {
      const T = DB.ogretmenler[0];
      const O = DB.ogrenciler[0];
      const id = "e2e-detay-" + Date.now();
      DB.dersler.push({
        id, donemId: aktifDonemId(), ogrenciId: O.id, ogrenciAd: O.ad,
        dersId: Object.keys(DERS)[0], konu: "E2E Konu", ogretmenId: T.id, ogretmenAd: T.ad,
        tarih: bugun, saat: KISA_KOD[1].b, kod: KISA_KOD[1].no, durum: "planlandi", olusturma: todayKey()
      });
      ui.cizelgeKilitli = false;
      ui.filtre = "gun"; ui.anchor = bugun; ui.gunSecim = bugun; ui.haftalikOgrtId = null;
      renderDersler();
      return id;
    }, bugun);

    const hucre = page.locator(`#derslerBolum td[data-durum="dolu"][onkeydown*="${dersId}"]`).first();
    await expect(hucre).toBeVisible();
    await expect(hucre).toHaveAttribute("tabindex", "0");
    const btn = hucre.locator(".ks-hucre-detay-btn");
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute("aria-label", "Ders detayı");
    await expect(btn).toHaveAttribute("draggable", "false");
    await expect(btn).toHaveAttribute("data-izgara-yakala-disi", "1");
    const btnBox = await btn.boundingBox();
    expect(btnBox.width).toBeGreaterThanOrEqual(24);
    expect(btnBox.height).toBeGreaterThanOrEqual(24);

    await btn.click();
    const modal = page.locator("#dersDetayModal");
    await expect(modal).toBeVisible();
    await expect(page.locator("#dersDetayIcerik")).toContainText("E2E Konu");
    await expect(modal).not.toContainText("Kilitli");

    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();

    await hucre.focus();
    await page.keyboard.press("Enter");
    await expect(modal).toBeVisible();
    await modal.locator(".absolute.inset-0").click({ position: { x: 5, y: 5 } });
    await expect(modal).toBeHidden();

    await hucre.focus();
    await page.keyboard.press("Space");
    await expect(modal).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();
  });

  test("375px: boş gün hücresi Enter/Space ile seçilir (form dolar) ve aria-label anlamlıdır", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/index.html");
    await page.waitForTimeout(500); /* takip-sistem.js geç boot tazelemeleri (100/400 ms) bitsin */
    const bosTarih = "2031-02-03";
    await page.evaluate((tarih) => {
      ui.cizelgeKilitli = false;
      ui.filtre = "gun"; ui.anchor = tarih; ui.gunSecim = tarih; ui.haftalikOgrtId = null;
      renderDersler();
    }, bosTarih);
    const bosTd = page.locator('#derslerBolum table.ks-gun-grid td.dnd-bos[tabindex="0"]').first();
    await expect(bosTd).toBeVisible();
    await expect(bosTd).toHaveAttribute("role", "button");
    await expect(bosTd).toHaveAttribute("data-durum", "bos");
    await expect(bosTd).toHaveAttribute("aria-label", "Boş hücre — ders seç");
    await expect(bosTd.locator(".sr-only")).toHaveText("Boş");

    const ilkSaat = await bosTd.getAttribute("data-drop-saat");
    expect(ilkSaat).toBeTruthy();
    await bosTd.focus();
    await page.keyboard.press("Enter");
    const sonra = await page.evaluate(() => ({
      ogr: document.getElementById("f-ogretmen").value,
      tarih: document.getElementById("f-tarih").value,
      saat: document.getElementById("f-saat").value
    }));
    expect(sonra.ogr).not.toBe("");
    expect(sonra.tarih).toBe(bosTarih);
    expect(sonra.saat).toBe(ilkSaat);

    const ikinci = page.locator(`#derslerBolum table.ks-gun-grid td.dnd-bos[tabindex="0"][data-drop-saat]:not([data-drop-saat="${ilkSaat}"])`).first();
    const ikinciSaat = await ikinci.getAttribute("data-drop-saat");
    await ikinci.focus();
    await page.keyboard.press("Space");
    const saat2 = await page.evaluate(() => document.getElementById("f-saat").value);
    expect(saat2).toBe(ikinciSaat);
    expect(saat2).not.toBe(ilkSaat);
  });

  test("375px: bugün görünümünde açılışta mevcut/gelecek saate otomatik kaydırılır; ipucu görünür kalır; tekrar render kaydırmaz", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    /* TARIH-BAGIMSIZ: saat 14:05'e sabit (sabah/gece koşumunda hedef kolon değişmesin). */
    await saatiSabitle(page, 14, 5);
    await page.goto("/index.html");
    await page.waitForTimeout(500); /* takip-sistem.js geç boot tazelemeleri (100/400 ms) bitsin */
    const bugun = await page.evaluate(() => todayKey());
    await page.evaluate((bugun) => {
      const T = DB.ogretmenler[0];
      const O = DB.ogrenciler[0];
      DB.dersler.push({
        id: "e2e-c3-" + Date.now(), donemId: aktifDonemId(), ogrenciId: O.id, ogrenciAd: O.ad,
        dersId: Object.keys(DERS)[0], konu: "E2E C3", ogretmenId: T.id, ogretmenAd: T.ad,
        tarih: bugun, saat: KISA_KOD[1].b, kod: KISA_KOD[1].no, durum: "planlandi", olusturma: todayKey()
      });
    }, bugun);
    await page.locator('[data-gun-gorunum-btn="tablo"]').first().click();
    await expect(page.locator(`#derslerBolum [data-izgara-kart="gunluk"][data-izgara-tarih="${bugun}"]`)).toBeVisible();

    const ilk = await page.evaluate((bugun) => {
      const kart = document.querySelector(`#derslerBolum [data-izgara-kart="gunluk"][data-izgara-tarih="${bugun}"]`);
      const box = kart.querySelector(".ks-tablo-kaydir");
      const ths = [...kart.querySelectorAll("thead th")];
      const simdi = new Date();
      const dk = simdi.getHours() * 60 + simdi.getMinutes();
      let sira = KISA_KOD.length - 1;
      for (let i = 0; i < KISA_KOD.length; i++) {
        const p = KISA_KOD[i].e.split(":");
        if (dk <= (+p[0]) * 60 + (+p[1])) { sira = i; break; }
      }
      const thPos = sira < 4 ? sira : sira + 1;
      const th = ths[thPos + 1];
      const br = box.getBoundingClientRect(), tr = th.getBoundingClientRect();
      const hint = kart.querySelector(".ks-yana-kaydir");
      return {
        scrollLeft: box.scrollLeft,
        max: box.scrollWidth - box.clientWidth,
        thText: th.innerText.replace(/\s+/g, " ").trim(),
        thVisible: tr.left >= br.left - 1 && tr.right <= br.right + 1,
        hintDisplay: hint ? getComputedStyle(hint).display : null,
        ipucuGizli: hint ? hint.classList.contains("ks-ipucu-gizli") : null
      };
    }, bugun);
    expect(ilk.max).toBeGreaterThan(0);
    expect(ilk.scrollLeft).toBeGreaterThan(0);
    expect(ilk.thVisible).toBe(true);
    expect(ilk.thText.length).toBeGreaterThan(0);
    expect(ilk.hintDisplay).toBe("flex");
    expect(ilk.ipucuGizli).toBe(false);
    await expect(page.locator(".ks-yana-kaydir").first()).toBeVisible();

    const tekrar = await page.evaluate((bugun) => {
      const kart = document.querySelector(`#derslerBolum [data-izgara-kart="gunluk"][data-izgara-tarih="${bugun}"]`);
      kart.querySelector(".ks-tablo-kaydir").scrollLeft = 0;
      renderDersler();
      const kart2 = document.querySelector(`#derslerBolum [data-izgara-kart="gunluk"][data-izgara-tarih="${bugun}"]`);
      return kart2.querySelector(".ks-tablo-kaydir").scrollLeft;
    }, bugun);
    expect(tekrar).toBe(0);
  });

  test("1280px: bugün görünümünde taşma yok, otomatik kaydırma yapılmaz", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/index.html");
    await page.waitForTimeout(500); /* takip-sistem.js geç boot tazelemeleri (100/400 ms) bitsin */
    const bugun = await page.evaluate(() => todayKey());
    await page.evaluate((bugun) => {
      const T = DB.ogretmenler[0];
      const O = DB.ogrenciler[0];
      DB.dersler.push({
        id: "e2e-c3-" + Date.now(), donemId: aktifDonemId(), ogrenciId: O.id, ogrenciAd: O.ad,
        dersId: Object.keys(DERS)[0], konu: "E2E C3", ogretmenId: T.id, ogretmenAd: T.ad,
        tarih: bugun, saat: KISA_KOD[1].b, kod: KISA_KOD[1].no, durum: "planlandi", olusturma: todayKey()
      });
    }, bugun);
    await page.locator('[data-gun-gorunum-btn="tablo"]').first().click();
    const sonuc = await page.evaluate((bugun) => {
      const kart = document.querySelector(`#derslerBolum [data-izgara-kart="gunluk"][data-izgara-tarih="${bugun}"]`);
      const box = kart.querySelector(".ks-tablo-kaydir");
      return { scrollLeft: box.scrollLeft, max: box.scrollWidth - box.clientWidth };
    }, bugun);
    expect(sonuc.max).toBeLessThanOrEqual(1);
    expect(sonuc.scrollLeft).toBe(0);
  });

  test("1280px: günlük tabloda sürükle-bırak ders taşır; dragstart tetiklenir; detay butonu sürükleme başlatmaz", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1100 });
    await page.goto("/index.html");
    await page.waitForTimeout(1600); /* takip-sistem.js geç boot tazelemeleri (100/400/1200 ms) bitsin */
    const bugun = await page.evaluate(() => todayKey());
    const dersId = await page.evaluate((bugun) => {
      const T = DB.ogretmenler[0];
      const O = DB.ogrenciler[0];
      /* Aynı gün aynı öğretmenin derslerini temizle: tek ders + boş hedef hücre garanti. */
      DB.dersler = DB.dersler.filter((l) => !(l.ogretmenId === T.id && l.tarih === bugun));
      DB.ekDersler = (DB.ekDersler || []).filter((l) => !(l.ogretmenId === T.id && l.tarih === bugun));
      T.avail = { sinif: {}, musait: [] }; /* kaynak slot taşındıktan sonra boş "+" hücresi olarak çizilsin */
      const id = "e2e-gunluk-drag-" + Date.now();
      DB.dersler.push({
        id, donemId: aktifDonemId(), ogrenciId: O.id, ogrenciAd: O.ad,
        dersId: Object.keys(DERS)[0], konu: "E2E Sürükle", ogretmenId: T.id, ogretmenAd: T.ad,
        tarih: bugun, saat: KISA_KOD[0].b, kod: KISA_KOD[0].no, durum: "planlandi", olusturma: todayKey()
      });
      ui.cizelgeKilitli = false;
      ui.filtre = "gun"; ui.anchor = bugun; ui.gunSecim = bugun; ui.gunSecimler = [bugun];
      ui.haftalikOgrtId = null;
      renderDersler();
      window.__dsDragSayisi = 0;
      document.addEventListener("dragstart", () => { window.__dsDragSayisi++; }, true);
      return id;
    }, bugun);

    const hucreBul = () => page.locator(`#derslerBolum [data-izgara-kart="gunluk"] td[draggable="true"][onkeydown*="${dersId}"]`).first();
    let src = hucreBul();
    await expect(src).toBeVisible();
    await expect(src).toHaveAttribute("draggable", "true");
    expect(await src.getAttribute("ondragstart")).toContain("dersDrag(event, '" + dersId + "')");
    await src.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    const dst = src.locator("xpath=ancestor::tr").locator("td.dnd-bos[ondrop]").first();
    const hedefSaat = await dst.getAttribute("data-drop-saat");
    expect(hedefSaat).toBeTruthy();
    await dst.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);

    const srcIdx = await src.evaluate((el) => el.cellIndex);
    const dstIdx = await dst.evaluate((el) => el.cellIndex);
    const sb = await src.boundingBox();
    const db = await dst.boundingBox();
    await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
    await page.mouse.down();
    await page.mouse.move(sb.x + sb.width / 2 + 8, sb.y + sb.height / 2, { steps: 4 });
    await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => page.evaluate((id) => (DB.dersler.find((l) => l.id === id) || {}).saat, dersId)).toBe(hedefSaat);
    expect(await page.evaluate(() => window.__dsDragSayisi)).toBeGreaterThanOrEqual(1);

    /* Arayüz sayfa YENİLENMEDEN güncellenir: ders kartı hedef hücreye geçti, kaynak hücre boşaldı. */
    const tabloHucre = (idx) => page.evaluate(({ dersId, idx }) => {
      const kart = document.querySelector('#derslerBolum [data-izgara-kart="gunluk"]');
      const dolu = kart ? kart.querySelector(`td[onkeydown*="${dersId}"]`) : null;
      if (!dolu) return { var: false };
      const satir = dolu.parentElement;
      const hucre = satir.children[idx];
      return {
        var: true,
        doluIdx: dolu.cellIndex,
        doluMetin: (dolu.textContent || "").trim(),
        doluDraggable: dolu.getAttribute("draggable"),
        hucreBos: !!(hucre && hucre.classList.contains("dnd-bos") && hucre.getAttribute("data-drop-saat")),
        hucreDersYok: !((hucre && hucre.getAttribute("onkeydown")) || "").includes(dersId)
      };
    }, { dersId, idx });
    /* Hedef hücre (dstIdx) artık ders kartı; içerik öğrenci adını taşır. */
    await expect.poll(async () => (await tabloHucre(dstIdx)).doluIdx).toBe(dstIdx);
    const hedefDurum = await tabloHucre(dstIdx);
    expect(hedefDurum.doluDraggable).toBe("true");
    expect(hedefDurum.doluMetin.length).toBeGreaterThan(0);
    /* Kaynak hücre (srcIdx) boş "+" drop-zone oldu. */
    const kaynakDurum = await tabloHucre(srcIdx);
    expect(kaynakDurum.doluIdx).toBe(dstIdx);
    expect(kaynakDurum.hucreDersYok).toBe(true);
    expect(kaynakDurum.hucreBos).toBe(true);
    /* Sayfa yenilenmedi: aynı belge içinde drag sayacı ve DB duruyor. */
    expect(await page.evaluate(() => window.__dsDragSayisi)).toBeGreaterThanOrEqual(1);

    /* Taşındıktan sonra aynı dersin kartında: detay butonuna TIKLAMA sürükleme tetiklemez, modal açar. */
    src = hucreBul();
    await expect(src).toBeVisible();
    await src.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    const btn = src.locator(".ks-hucre-detay-btn");
    await expect(btn).toHaveAttribute("draggable", "false");
    expect(await btn.getAttribute("onpointerdown")).toContain("stopPropagation()");
    await page.evaluate(() => { window.__dsDragSayisi = 0; });
    await btn.click();
    const modal = page.locator("#dersDetayModal");
    await expect(modal).toBeVisible();
    expect(await page.evaluate(() => window.__dsDragSayisi)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();

    /* Buton üzerinden sürükleme denemesi: kartı taşımaz (buton sürükleme kaynağı değil). */
    const bos = src.locator("xpath=ancestor::tr").locator("td.dnd-bos[ondrop]").first();
    const bb = await btn.boundingBox();
    const bdb = await bos.boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.mouse.down();
    await page.mouse.move(bb.x + bb.width / 2 + 10, bb.y + bb.height / 2 + 6, { steps: 4 });
    await page.mouse.move(bdb.x + bdb.width / 2, bdb.y + bdb.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => window.__dsDragSayisi)).toBe(0);
    expect(await page.evaluate((id) => (DB.dersler.find((l) => l.id === id) || {}).saat, dersId)).toBe(hedefSaat);
  });
});
