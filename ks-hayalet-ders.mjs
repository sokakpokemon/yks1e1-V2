let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 15) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-hayalet-ders.mjs kosan=" + __kosan + " beklenen=15"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-hayalet-ders.mjs:" + __kosan + ":15"); } });
/* ks-hayalet-ders.mjs — HAYALET-DERS-YAMASI regresyon süiti.
   Sorun: sınıf programında slot (G-K) duruyor ama arkasında geçerli ders kaydı yok
   (öğretmenin avail.sinif["G-K"] = sınıfAd kaydı silinmiş/eksik) → hücre renkli,
   içi boş ve tıklanamıyordu.
   Kapsam: geçerlilik kaynağı · hayalet temizliği (DB + Kapalı işareti) · grid render
   (hayalet beyaz) · togSinif hayalet koruması · toast tek bildirim + 3 saniye ·
   kilit uyarısının yalnız geçerli derste kalması · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const takipSrc = readFileSync("takip-sistem.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };

const reg = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null, _eklenen: 0,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    appendChild() { e._eklenen++; }, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], getContext: () => null,
    innerHTML: ""
  };
  reg[id] = e;
  return e;
};
for (const m of html.matchAll(/id="([^"]+)"/g)) el(m[1]);
global.document = {
  getElementById: (i) => reg[i] || null,
  addEventListener() {}, removeEventListener() {},
  createElement: () => el("anon" + Math.random()),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll() { return []; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-hayalet-ders — sınıf programı hayalet (orphaned) ders kaydı ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, gridTablo, togSinif, yenile, slotDersKaynagiVarMi, sinifHayaletTemizle, aktifDonemId };")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const DB = api.DB, ui = api.ui;
t("boot hatasız (app.js + gerçek DB)", true);

const SINIF = "12 DİL"; /* seed: 1-1 ve 2-1 slotlarında öğretmen kaydı YOK (hayalet) */
const prog0 = DB.sinifProg[SINIF] || [];
t("12 DİL: öğretmensiz (hayalet) slot 1-1 programda", prog0.includes("1-1"), JSON.stringify(prog0));
t("slotDersKaynagiVarMi: hayalet slot false", api.slotDersKaynagiVarMi(SINIF, "1-1") === false);
t("slotDersKaynagiVarMi: gerçek ders slotu true", api.slotDersKaynagiVarMi(SINIF, "4-1") === true);

/* GÖREV 2 — render: yalnız geçerli ders renkli; hayalet hücre beyaz */
const gridHTML = api.gridTablo("togSinif('12 DİL')", prog0, "sinif", SINIF);
t("gridTablo: yalnız 3 geçerli hücre renkli (bg-blue-200)", (gridHTML.match(/bg-blue-200/g) || []).length === 3, String((gridHTML.match(/bg-blue-200/g) || []).length));
t("gridTablo: hayalet hücreler 'Boş' (74 hücre)", (gridHTML.match(/· Boş/g) || []).length === 74, String((gridHTML.match(/· Boş/g) || []).length));

/* GÖREV 1 — veri temizliği: DB + Kapalı işareti */
DB.sinifKapali = { [SINIF]: { "1-1": "KAPALI", "0-1": "KAPALI" } };
const silinen = api.sinifHayaletTemizle(SINIF);
t("sinifHayaletTemizle: hayalet slotlar DB.sinifProg'tan silindi", silinen === 2 && !DB.sinifProg[SINIF].includes("1-1") && !DB.sinifProg[SINIF].includes("2-1"), "silinen=" + silinen);
t("sinifHayaletTemizle: dönem haritası identity korunur", DB.sinifProg === DB.sinifProgDonemler[api.aktifDonemId()]);
t("sinifHayaletTemizle: ikinci koşu 0 (idempotent)", api.sinifHayaletTemizle(SINIF) === 0);
t("sinifHayaletTemizle: hayalet 'Kapalı' işareti silindi, geçerli kaldı", !DB.sinifKapali[SINIF]["1-1"] && DB.sinifKapali[SINIF]["0-1"] === "KAPALI", JSON.stringify(DB.sinifKapali));

/* GÖREV 3 — tıklama: hayalet silinir, hayalet üretilmez */
ui.cizelgeKilitli = false;
DB.sinifProg[SINIF].push("5-1");
try { api.togSinif(SINIF, 5, 1); } catch (e) { /* render stub sınırı */ }
t("togSinif: hayalet slotu veritabanından siler", !DB.sinifProg[SINIF].includes("5-1"));
try { api.togSinif(SINIF, 6, 3); } catch (e) { /* render stub sınırı */ }
t("togSinif: öğretmensiz boş hücreye yeni hayalet kayıt AÇMAZ", !DB.sinifProg[SINIF].includes("6-3"));

/* GÖREV 4 — toast: tek bildirim + 3 saniye */
t("toast: eski bildirim temizlenir + 3 saniyede kapanır", appSrc.includes('alan.querySelectorAll ? alan.querySelectorAll(".toast")') && appSrc.includes("}, 2700);"));

/* Kilit uyarısı yalnız GERÇEK ders için */
t("takip-sistem.js: kilit uyarısı hayalet veride gösterilmez", takipSrc.includes("window.slotDersKaynagiVarMi") && takipSrc.includes("Bu hücrede ders var, değiştirilemez"));

const tm = readFileSync("test.mjs", "utf8");
t("ks-hayalet-ders.mjs test.mjs'te tam 1 kez", (tm.match(/ks-hayalet-ders\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
