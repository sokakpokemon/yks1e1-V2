let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 28) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-gun-izgara-duzen.mjs kosan=" + __kosan + " beklenen=28"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-gun-izgara-duzen.mjs:" + __kosan + ":28"); } });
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
  api = new Function(scripts + "\nreturn { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo, ksKaydirKaydirilinca, ksYanaKaydirIpucuGizle, ksKaydirKullaniciEtkilesimi, dersDetayAc, dersDetayKapat, ksHucreEnter, ksGunlukOtoKaydir }; \n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo, ksKaydirKaydirilinca, ksYanaKaydirIpucuGizle, ksKaydirKullaniciEtkilesimi, dersDetayAc, dersDetayKapat, ksHucreEnter } = api;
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
const ipucuSahte = { classList: { _s: new Set(), add(x) { this._s.add(x); }, contains(x) { return this._s.has(x); } } };
const kaydirSahte = { parentElement: { parentElement: { querySelector: (sel) => (sel === ".ks-yana-kaydir" ? ipucuSahte : null) } }, scrollLeft: 0 };
t("bosGunTabloHTML: aynı sabit düzen + colgroup + ipucu + min-width:800px",
  bosBlok.includes("var kolGrupY = '<colgroup><col class=\"ks-col-ogrt\">';") &&
  bosBlok.includes("slot.mola ? '<col class=\"ks-col-mola\">' : '<col>'") &&
  bosBlok.includes('<table class="ks-gun-grid w-full border-collapse text-center" style="min-width:800px">') &&
  bosBlok.includes('class="ks-yana-kaydir no-print"') && bosBlok.includes("Saatler için yana kaydırın"));

const esit = (a, b) => readFileSync(a, "utf8") === readFileSync(b, "utf8");
/* ---- C2/B4/B5/B1/B2: gölge + ipucu + hover + title + scope/caption + focus halkası ---- */
t("üç ızgarada thead th scope=col + gizli caption (sr-only, ekran okuyucuya açık)",
  (thead.match(/<th scope="col"/g) || []).length === 13 && (hThead.match(/<th scope="col"/g) || []).length === 13 &&
  g.includes('<caption class="sr-only">Günlük ders takvimi — 7 Ocak</caption>') &&
  h.includes('<caption class="sr-only">Haftalık öğretmen çizelgesi — 7 Ocak–13 Ocak</caption>') &&
  hThead.includes('<th scope="col" class="px-3 py-2 text-left border-r border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase" style="min-width:100px">Gün</th>') &&
  g.includes('<th scope="col" class="px-3 py-2 border-r border-slate-200 bg-slate-50" style="min-width:120px"><span class="sr-only">Öğretmen</span></th>') &&
  bosBlok.includes("'<caption class=\"sr-only\">Günlük ders takvimi — ' + escY(kisaTarihY(tarih)) + '</caption>'") &&
  bosBlok.includes('<th scope="col" class="px-3 py-2 border-r border-slate-200 bg-slate-50" style="min-width:120px"><span class="sr-only">Öğretmen</span></th>') &&
  bosBlok.includes("html += '<th scope=\"col\" class=\"px-2 py-2 border-r border-slate-200 ' + bg + '\" style=\"min-width:72px\">' +") &&
  html.includes(".sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }"),
  "g.th=" + (thead.match(/<th scope="col"/g) || []).length + " h.th=" + (hThead.match(/<th scope="col"/g) || []).length);
t("kaydırma gölgesi: sağ kenarda gölge öğesi (aria-hidden, yakalama dışı) üç ızgarada; CSS yalnız sağ",
  g.includes('<div class="ks-tablo-kaydir-sar"><div class="ks-tablo-kaydir overflow-x-auto"><table') &&
  h.includes('<div class="ks-tablo-kaydir-sar"><div class="ks-tablo-kaydir overflow-x-auto"><table') &&
  bosBlok.includes('<div class="ks-tablo-kaydir-sar"><div class="ks-tablo-kaydir overflow-x-auto"><table') &&
  (g.match(/ks-tablo-kaydir-golge/g) || []).length === 1 && (h.match(/ks-tablo-kaydir-golge/g) || []).length === 1 &&
  g.includes('<div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div>') &&
  h.includes('<div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div>') &&
  bosBlok.includes('<div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div>') &&
  /\.ks-tablo-kaydir-sar\s*\{\s*position:\s*relative;\s*\}/.test(html) &&
  /\.ks-tablo-kaydir-golge\s*\{[^}]*position:\s*absolute;[^}]*top:\s*0;[^}]*right:\s*0;[^}]*bottom:\s*0;[^}]*pointer-events:\s*none;/.test(html) &&
  !/\.ks-tablo-kaydir-golge\s*\{[^}]*left:/.test(html));
t("yana kaydırma ipucu ilk kullanıcı yatay kaydırmasında gizlenir; programatik kaydırmada gizlenmez",
  ksKaydirKaydirilinca(kaydirSahte, 120) === false && !ipucuSahte.classList.contains("ks-ipucu-gizli") &&
  ksYanaKaydirIpucuGizle(kaydirSahte) === true && ipucuSahte.classList.contains("ks-ipucu-gizli") &&
  (function () {
    const ip2 = { classList: { _s: new Set(), add(x) { this._s.add(x); }, contains(x) { return this._s.has(x); } } };
    const k2 = { parentElement: { parentElement: { querySelector: (sel) => (sel === ".ks-yana-kaydir" ? ip2 : null) } }, scrollLeft: 0 };
    ksKaydirKullaniciEtkilesimi();
    const sifir = ksKaydirKaydirilinca(k2, 0);
    const evet = ksKaydirKaydirilinca(k2, 80);
    return sifir === false && evet === true && ip2.classList.contains("ks-ipucu-gizli");
  })() &&
  html.includes(".ks-yana-kaydir.ks-ipucu-gizli { display: none !important; }") &&
  appSrc.includes('document.addEventListener("pointerdown"') && appSrc.includes('document.addEventListener("wheel"') &&
  appSrc.includes("ksKaydirKaydirilinca(el, el.scrollLeft)") &&
  takipSrc.includes('data-ks-yana-kaydir="1"'),
  "kullanıcı bayrağı olmadan programatik scrollLeft ipucunu gizlememeli");
t("günlük birebir td'de hover:bg-blue-50 yok; açık tema satır hover var; koyu tema hover korunur",
  !g.includes("hover:bg-blue-50") && !/<td class="px-1\.5 py-2 border-r border-slate-200 hover:bg-blue-50/.test(appSrc) &&
  appSrc.includes("html += '<td class=\"px-1.5 py-2 border-r border-slate-200\"' +") &&
  html.includes("table.ks-gun-grid tbody tr:hover { background-color: #f1f5f9 !important; }") &&
  html.includes("table.ks-gun-grid tbody tr:hover td:first-child { background-color: #f1f5f9; }") &&
  html.includes('html[data-tema="koyu"] table.ks-gun-grid tbody tr:hover { background-color: #16233a !important; }') &&
  html.includes('html[data-tema="koyu"] table.ks-gun-grid tbody tr:hover td:first-child { background-color: #16233a !important; }'));
t("kart içi butonlarda :focus-visible halkası (2px teal, outline-offset 2px)",
  html.includes("[data-cizelge-kilit-btn]:focus-visible,") && html.includes("[data-izgara-kopyala]:focus-visible,") &&
  html.includes("[data-izgara-indir]:focus-visible,") && html.includes(".ks-lejant-btn:focus-visible,") &&
  html.includes(".ks-gunluk-kart-btn:focus-visible,\n  .ks-hucre-detay-btn:focus-visible { outline: 2px solid #14b8a6; outline-offset: 2px; }") &&
  appSrc.includes('class="ks-gunluk-kart-btn w-6 h-6 rounded-full'));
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

/* ---- B3/B5-2/B2-2/C3: hücre durumu + detay modalı + boş gün klavye + otomatik kaydırma ---- */
t("B3: üç ızgarada hücrelerde data-durum değerleri (dolu/bos/kapali/sinif/kilitli)",
  (function () {
    ui.cizelgeKilitli = false;
    var yedekAvail = JSON.parse(JSON.stringify(DB.ogretmenler[0].avail || {}));
    DB.ogretmenler[0].avail = { sinif: { "0-1": "9-A" }, musait: [] };
    ui.filtre = "gun"; ui.anchor = P0; ui.gunSecim = P0; ui.haftalikOgrtId = null;
    var gD = gunlukTablo();
    ui.filtre = "hafta"; ui.anchor = P0; ui.gunSecim = ""; ui.haftalikOgrtId = T.id;
    var hD = haftalikOgrtTablo();
    DB.ogretmenler[0].avail = yedekAvail;
    return gD.includes('data-durum="dolu"') && gD.includes('data-durum="bos"') && gD.includes('data-durum="kapali"') && gD.includes('data-durum="sinif"') &&
      hD.includes('data-durum="dolu"') && hD.includes('data-durum="bos"') && hD.includes('data-durum="kapali"') && hD.includes('data-durum="sinif"') &&
      bosBlok.includes('data-durum="bos"') && bosBlok.includes('data-durum="kapali"') && bosBlok.includes('data-durum="sinif"') &&
      /data-durum="kilitli"/.test(appSrc) && !/data-durum="kilitli"/.test(bosBlok) &&
      (appSrc + takipSrc).match(/data-durum="[^"+\']*"/g).every(function (x) { return ["bos", "kilitli", "dolu", "kapali", "sinif"].indexOf(x.slice(12, -1)) >= 0; });
  })());
t("B3: boş/kilitli boş hücrede sr-only 'Boş'/'Kilitli'; Mola aria-hidden korunur (üç ızgara)",
  (function () {
    ui.cizelgeKilitli = false;
    ui.filtre = "gun"; ui.anchor = P0; ui.gunSecim = P0; ui.haftalikOgrtId = null;
    var gB = gunlukTablo();
    ui.cizelgeKilitli = true;
    var gKB = gunlukTablo();
    ui.cizelgeKilitli = false;
    ui.filtre = "hafta"; ui.anchor = P0; ui.gunSecim = ""; ui.haftalikOgrtId = T.id;
    var hB = haftalikOgrtTablo();
    ui.cizelgeKilitli = true;
    var hKB = haftalikOgrtTablo();
    ui.cizelgeKilitli = false;
    var bosHucreBlok = takipSrc.slice(takipSrc.indexOf("function bosHucre("), takipSrc.indexOf("function tumSlotKapaliMi"));
    return gB.includes('<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>') &&
      hB.includes('<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>') &&
      gKB.includes('data-durum="kilitli"') && gKB.includes('<span class="sr-only">Kilitli</span></td>') &&
      hKB.includes('data-durum="kilitli"') && hKB.includes('<span class="sr-only">Kilitli</span></td>') &&
      gB.includes('<td class="ks-mola-td px-1.5 py-2 border-r border-slate-200" aria-hidden="true" data-durum="kapali"></td>') &&
      hB.includes('<td class="ks-mola-td px-1.5 py-1.5 text-center border-l border-slate-100" aria-hidden="true" data-durum="kapali"></td>') &&
      bosBlok.includes('aria-hidden=\"true\" data-durum=\"kapali\"></td>') &&
      bosHucreBlok.includes('<span class="sr-only">Boş</span></td>') &&
      !gB.replace(/<span class="sr-only">Boş<\/span><\/td>/g, "").includes('<span class="sr-only">Boş</span>');
  })());
t("B5/2: dolu hücrede 'Ders detayı' butonu (aria-label, draggable=false, stopPropagation, yakalama dışı) + td Enter/Space + modal",
  (function () {
    ui.filtre = "gun"; ui.anchor = P0; ui.gunSecim = P0; ui.haftalikOgrtId = null;
    var gE = gunlukTablo();
    ui.filtre = "hafta"; ui.anchor = P0; ui.gunSecim = ""; ui.haftalikOgrtId = T.id;
    var hE = haftalikOgrtTablo();
    var btn = '<button type="button" class="ks-hucre-detay-btn" data-izgara-yakala-disi="1" aria-label="Ders detayı" title="Ders detayı" draggable="false" onpointerdown="event.stopPropagation()" onmousedown="event.stopPropagation()" onclick="event.stopPropagation();event.preventDefault();dersDetayAc(\'grid-1\')">';
    var tdAttr = 'data-durum="dolu" tabindex="0" onkeydown="ksHucreEnter(event, \'grid-1\')"';
    return gE.includes(btn) && hE.includes(btn) && gE.includes(tdAttr) && hE.includes(tdAttr) &&
      !btn.includes("Kilitli") && gE.includes('title="Dolu — bu hücreye bırakılamaz"') && hE.includes('title="Dolu — bu hücreye bırakılamaz"') &&
      typeof dersDetayAc === "function" && typeof dersDetayKapat === "function" && typeof ksHucreEnter === "function" &&
      appSrc.includes('MODAL_IDLERI = ["onayModal", "katilimNotModal", "waModal", "pngModal", "ogrenciDetayModal", "odWaModal", "veliHaftaModal", "komutPaletiModal", "topluAyModal", "dersDetayModal"]') &&
      appSrc.includes('if (id === "dersDetayModal") { if (typeof dersDetayKapat === "function") dersDetayKapat(); return; }') &&
      html.includes('id="dersDetayModal"') && html.includes('onclick="dersDetayKapat()"') && html.includes('id="dersDetayIcerik"') &&
      html.includes("[data-cizelge-kilit-btn]:focus-visible,") && html.includes(".ks-hucre-detay-btn:focus-visible { outline: 2px solid #14b8a6; outline-offset: 2px; }") &&
      html.includes("table.ks-gun-grid td .ks-hucre-detay-btn { position: absolute; top: 1px; right: 1px; width: 26px; height: 26px;") &&
      html.includes("table.ks-gun-grid td[tabindex]:focus-visible { outline: 2px solid #14b8a6; outline-offset: -2px; }") &&
      appSrc.includes(`data-durum="dolu" tabindex="0" onkeydown="ksHucreEnter(event, \\'' + esc(ekDers.id) + '\\')"`) &&
      ksHucreEnter({ target: 1, currentTarget: 2, key: "Enter", preventDefault() {} }, "grid-1") === undefined;
  })());
t("B2/2: boş gün hücresi klavye erişimi — tabindex=0, role=button, Enter/Space, aria-label 'Boş hücre — ders seç'",
  (function () {
    var b = takipSrc.slice(takipSrc.indexOf("function bosHucre("), takipSrc.indexOf("function tumSlotKapaliMi"));
    return b.includes('tabindex="0" role="button"') && b.includes("onkeydown=") &&
      b.includes("event.key===\\'Enter\\'||event.key===\\' \\'") &&
      b.includes("__bosGunHucreSec(") && b.includes('aria-label="Boş hücre — ders seç"') &&
      b.includes('data-durum="bos"') && b.includes('onclick="__bosGunHucreSec(') &&
      b.includes("data-drop-ogrt=") && b.includes("ondrop=\"istekBurak(event, this,") &&
      b.includes('<span class="sr-only">Boş</span></td>');
  })());
t("C3: bugün görünümü otomatik kaydırma — yalnız taşmada mevcut saate ortalar, bir kez; ipucu gizlenmez",
  (function () {
    var eskiQSA = global.document.querySelectorAll;
    var ipucu = { classList: { _s: new Set(), add: function (x) { this._s.add(x); }, contains: function (x) { return this._s.has(x); } } };
    var genis = false;
    var thler = Array.from({ length: 13 }, function (_, i) { return { getBoundingClientRect: function () { return { left: 100 + i * 60, width: 60 }; } }; });
    var kaydir = {
      get scrollWidth() { return genis ? 800 : 300; },
      clientWidth: 300, scrollLeft: 0,
      getBoundingClientRect: function () { return { left: 0, width: 300 }; },
      parentElement: { parentElement: { querySelector: function (sel) { return sel === ".ks-yana-kaydir" ? ipucu : null; } } }
    };
    var kart = { querySelector: function (sel) { return sel === ".ks-tablo-kaydir" ? kaydir : null; }, querySelectorAll: function () { return thler; } };
    global.document.querySelectorAll = function () { return [kart]; };
    api.ksGunlukOtoKaydir();
    var tasmasiz = kaydir.scrollLeft;
    genis = true;
    api.ksGunlukOtoKaydir();
    var ilk = kaydir.scrollLeft;
    var ipucuGizlendi = ksKaydirKaydirilinca(kaydir, kaydir.scrollLeft);
    kaydir.scrollLeft = 0;
    api.ksGunlukOtoKaydir();
    var ikinci = kaydir.scrollLeft;
    global.document.querySelectorAll = eskiQSA;
    return tasmasiz === 0 && ilk > 0 && ikinci === 0 && ipucuGizlendi === false && !ipucu.classList.contains("ks-ipucu-gizli") &&
      appSrc.includes("ksGunlukOtoKaydir();") && appSrc.includes("ksGunlukOtoKaydirTarih === bugun") &&
      appSrc.includes('#derslerBolum [data-izgara-kart="gunluk"][data-izgara-tarih="');
  })());

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
