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

    /* ilk gerçek kullanıcı yatay kaydırması → ipucu gizlenir */
    const kutuLoc = kart.locator(".ks-tablo-kaydir");
    await kutuLoc.scrollIntoViewIfNeeded();
    const kutu = await kutuLoc.boundingBox();
    const fareY = Math.max(20, Math.min(780, kutu.y + Math.min(120, kutu.height / 2)));
    await page.mouse.move(kutu.x + kutu.width / 2, fareY);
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
});
