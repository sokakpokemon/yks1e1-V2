let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 18) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-gun-izgara-duzen.mjs kosan=" + __kosan + " beklenen=18"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-gun-izgara-duzen.mjs:" + __kosan + ":18"); } });
/* ks-gun-izgara-duzen.mjs — KS-GRID-DUZEN regresyon süiti.
   Kapsam: gunlukTablo + haftalikOgrtTablo + takip-sistem.js bosGunTabloHTML sabit tablo düzeni ·
   colgroup oranları (öğretmen 136px / Mola 56px / haftalık 104px) · sticky ilk kolon + koyu tema ·
   "yana kaydır" ipucu · th/td sözleşmeleri (13 th, sıra, Mola, min-width) · üç kopya + damga. */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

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
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(x) { this._s.add(x); }, remove(x) { this._s.delete(x); }, toggle() {}, contains(x) { return this._s.has(x); } },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], getContext: () => null,
    getAttribute: () => null, setAttribute() {}, innerHTML: ""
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
if (!globalThis.navigator) globalThis.navigator = {};

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-gun-izgara-duzen — sabit tablo düzeni + sticky ilk kolon ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo }; \n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo } = api;
t("boot hatasız (gunlukTablo + haftalikOgrtTablo)", typeof gunlukTablo === "function" && typeof haftalikOgrtTablo === "function");

const D = aktifDonemId();
const P0 = haftaBaslangiciD("2030-01-07");
const T = DB.ogretmenler[0];
const O = DB.ogrenciler[0];
DB.dersler = [{ id: "grid-1", ogrenciId: O.id, ogrenciAd: O.ad, dersId: "mat", ogretmenId: T.id, ogretmenAd: T.ad, tarih: P0, saat: "09:40", kod: "2", durum: "planlandi", donemId: D }];
DB.ekDersler = [];
DB.ogretmenler.forEach((x) => { x.avail = { sinif: {}, musait: [] }; });
ui.filtre = "gun"; ui.anchor = P0; ui.gunSecim = P0; ui.haftalikOgrtId = null;
const g = gunlukTablo();
const thead = g.slice(g.indexOf("<thead"), g.indexOf("</thead>")); /* KS-GRID-HIZALA: lejant "Mola" metni thead'den önce gelir */
const colBlok = (g.match(/<colgroup>[\s\S]*?<\/colgroup>/) || [""])[0];
const cols = colBlok.match(/<col\b[^>]*>/g) || [];
const sira = (thead.match(/>(1|2|3|4|Mola|5|6|7|8|9|10|11)</g) || []).map((x) => x.slice(1, -1));
const BEKLENEN_SIRA = ["1", "2", "3", "4", "Mola", "5", "6", "7", "8", "9", "10", "11"];

t("gunlukTablo: ks-gun-grid + min-width:800px + overflow-x-auto korunur",
  g.includes('<div class="ks-tablo-kaydir overflow-x-auto"><table class="ks-gun-grid w-full border-collapse text-center" style="min-width:800px">'));
t("gunlukTablo: colgroup 13 kolon — öğretmen 136px, Mola 56px, 11 saat eşit",
  cols.length === 13 && cols[0].includes('class="ks-col-ogrt"') && cols[5].includes('class="ks-col-mola"') &&
  cols.filter((c) => !c.includes("ks-col-")).length === 11 && cols.filter((c) => c.includes("ks-col-mola")).length === 1,
  "col sayısı=" + cols.length + " · " + cols.join(" "));
t("gunlukTablo: th sayısı 13 ve sıra 1,2,3,4,Mola,5..11 korunur",
  (thead.match(/<th\b/g) || []).length === 13 && JSON.stringify(sira) === JSON.stringify(BEKLENEN_SIRA), JSON.stringify(sira));
t("gunlukTablo: th min-width 120px + 12×72px korunur",
  thead.includes('style="min-width:120px"') && (thead.match(/style="min-width:72px"/g) || []).length === 12);
t("gunlukTablo: 'yana kaydır' ipucu tablodan önce ve no-print",
  g.includes('class="ks-yana-kaydir no-print" data-ks-yana-kaydir="1"') && g.includes("Saatler için yana kaydırın") &&
  g.indexOf('data-cizelge-baslik="1"') < g.indexOf("ks-yana-kaydir") && g.indexOf("ks-yana-kaydir") < g.indexOf("<table"));

t("CSS: table.ks-gun-grid table-layout fixed + width 100% + collapse",
  /table\.ks-gun-grid\s*\{[^}]*table-layout:\s*fixed\s*!important[^}]*width:\s*100%\s*!important[^}]*border-collapse:\s*collapse\s*!important/.test(html));
t("CSS: kolon oranları 136px / 56px / haftalık 104px",
  html.includes("table.ks-gun-grid col.ks-col-ogrt { width: 136px; }") &&
  html.includes("table.ks-gun-grid col.ks-col-mola { width: 56px; }") &&
  html.includes("table.ks-hafta-grid col.ks-col-ogrt { width: 104px; }"));
t("CSS: sticky ilk kolon th+td left 0, z-index 4/2, açık zemin + gölge",
  /table\.ks-gun-grid th:first-child,\s*table\.ks-gun-grid td:first-child\s*\{[^}]*position:\s*sticky[^}]*left:\s*0[^}]*box-shadow:/.test(html) &&
  /table\.ks-gun-grid thead th:first-child\s*\{[^}]*z-index:\s*4[^}]*background-color:\s*#f8fafc\s*!important/.test(html) &&
  /table\.ks-gun-grid tbody td:first-child\s*\{[^}]*z-index:\s*2[^}]*background-color:\s*#ffffff/.test(html));
t("CSS: koyu temada sticky zemin ve kenarlık (#16233a / #111c2e / #26364f)",
  html.includes('html[data-tema="koyu"] table.ks-gun-grid thead th { background-color: #16233a !important; border-right-color: #26364f !important; }') &&
  html.includes('html[data-tema="koyu"] table.ks-gun-grid tbody td:first-child { background-color: #111c2e !important; border-right-color: #26364f !important; }'));
t("CSS: ipucu varsayılan gizli, <=851px flex",
  /\.ks-yana-kaydir\s*\{[^}]*display:\s*none/.test(html) && /@media \(max-width: 851px\)\s*\{\s*\.ks-yana-kaydir\s*\{\s*display:\s*flex;\s*\}\s*\}/.test(html));
t("CSS: hücre içi — ad/soyad dikey + ortada, sınıf kodu nowrap + ellipsis (ortadan kırılma YOK)",
  html.includes("table.ks-gun-grid td .ks-adsoyad { display: flex; flex-direction: column; align-items: center; min-width: 0; text-align: center; }") &&
  html.includes("table.ks-gun-grid td .ks-adsoyad .ks-ad { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; max-width: 100%; overflow: hidden; white-space: normal; overflow-wrap: anywhere; text-align: center; }") &&
  html.includes("table.ks-gun-grid td .ks-adsoyad .ks-soyad { display: block; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }") &&
  html.includes("table.ks-gun-grid td .truncate.whitespace-nowrap { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal; }") &&
  !html.includes("td .birebir-etiket span.whitespace-nowrap") && !html.includes("table.ks-gun-grid td { overflow-wrap: anywhere; }"));

ui.filtre = "hafta"; ui.anchor = P0; ui.gunSecim = ""; ui.haftalikOgrtId = T.id;
const h = haftalikOgrtTablo();
const hThead = h.slice(h.indexOf("<thead"), h.indexOf("</thead>")); /* KS-GRID-HIZALA: lejant "Mola" metni thead'den önce gelir */
const hCols = ((h.match(/<colgroup>[\s\S]*?<\/colgroup>/) || [""])[0].match(/<col\b[^>]*>/g) || []);
const hSira = (hThead.match(/>(1|2|3|4|Mola|5|6|7|8|9|10|11)</g) || []).map((x) => x.slice(1, -1));
t("haftalikOgrtTablo: ks-gun-grid ks-hafta-grid + min-width:800px + colgroup 13 + ipucu",
  h.includes('<table class="ks-gun-grid ks-hafta-grid w-full border-collapse" style="min-width:800px">') &&
  hCols.length === 13 && hCols[0].includes('class="ks-col-ogrt"') && hCols[5].includes('class="ks-col-mola"') &&
  h.includes('class="ks-yana-kaydir no-print"') && h.includes("Saatler için yana kaydırın"));
t("haftalikOgrtTablo: th 13 ve sıra 1,2,3,4,Mola,5..11 korunur",
  (hThead.match(/<th\b/g) || []).length === 13 && JSON.stringify(hSira) === JSON.stringify(BEKLENEN_SIRA), JSON.stringify(hSira));

const bosBlok = takipSrc.slice(takipSrc.indexOf("function bosGunTabloHTML"), takipSrc.indexOf("window.__bosGunHucreSec"));
t("bosGunTabloHTML: aynı sabit düzen + colgroup + ipucu + min-width:800px",
  bosBlok.includes("var kolGrupY = '<colgroup><col class=\"ks-col-ogrt\">';") &&
  bosBlok.includes("slot.mola ? '<col class=\"ks-col-mola\">' : '<col>'") &&
  bosBlok.includes('<table class="ks-gun-grid w-full border-collapse text-center" style="min-width:800px">') &&
  bosBlok.includes('class="ks-yana-kaydir no-print"') && bosBlok.includes("Saatler için yana kaydırın"));

const esit = (a, b) => readFileSync(a, "utf8") === readFileSync(b, "utf8");
t("üç kopya: app.js, takip-sistem.js, index.html byte-birebir",
  esit("app.js", "public/app.js") && esit("app.js", "isolate/app.js") &&
  esit("takip-sistem.js", "public/takip-sistem.js") && esit("takip-sistem.js", "isolate/takip-sistem.js") &&
  esit("index.html", "public/index.html") && esit("index.html", "isolate/index.html"));
const sha16 = (f) => createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 16);
const app16 = sha16("app.js"), tak16 = sha16("takip-sistem.js");
const idxKopya = ["index.html", "public/index.html", "isolate/index.html"].map((f) => readFileSync(f, "utf8"));
t("üç index.html: KS-GRID-DUZEN CSS bloğu ve güncel ?v= damgaları",
  idxKopya.every((x) => x.includes("KS-GRID-DUZEN") && x.includes('src="app.js?v=' + app16 + '"') && x.includes('src="takip-sistem.js?v=' + tak16 + '"')));
const tm = readFileSync("test.mjs", "utf8");
t("ks-gun-izgara-duzen.mjs test.mjs'te tam 1 kez", (tm.match(/ks-gun-izgara-duzen\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
