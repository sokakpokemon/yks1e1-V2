let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 36) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-gun-izgara-okunurluk.mjs kosan=" + __kosan + " beklenen=36"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-gun-izgara-okunurluk.mjs:" + __kosan + ":36"); } });
/* ks-gun-izgara-okunurluk.mjs — KS-GRID-OKUNURLUK regresyon süiti.
   Kapsam (üç ızgara: gunlukTablo, haftalikOgrtTablo, bosGunTabloHTML):
     1) adSoyadAyir birimi (son kelime = soyad; tek kelime; tireli soyisim; görsel ad)
     2) Ortak hücre birebirHucreHTML: ad üstte / soyad altta iki satır (günlük + haftalık aynı kaynak)
     3) Sınıf kodu kendi bloğunda; asla ortadan kırılmaz (overflow-wrap:anywhere YALNIZ ad metninde)
     4) Sola hizalama + Mola gövde hücresi boş nötr şerit (bilgi başlıkta bir kez; yeşil mola YOK)
     5) Boş hücre "+": kilitliyken YOK; kilit açıkken hover'da görünür + aria-label (+ bosGun kaynağı)
     6) Öğretmen satır adları iki satır + bosGunTabloHTML kendi kaynağında aynı kurallar
     7) kisaAdlik hücrede uygulanmaz (fonksiyon/eşikler korunur) + üç kopya + damga + test.mjs kaydı.
   app.js'e YAZMAZ; yalnız okur ve render fonksiyonlarını çağırır. */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const takipSrc = readFileSync("takip-sistem.js", "utf8");
const scripts = [appKaynak, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])].join("\n;\n");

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

console.log("=== ks-gun-izgara-okunurluk — ad/soyad iki satır + sınıf kodu + Mola + boş hücre ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo, birebirHucreHTML, adSoyadAyir, adSoyadSatirlari, kisaAdlik, MAX_SOYAD_HARF, MAX_AD_UZUNLUK }; \n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo, adSoyadAyir, kisaAdlik, MAX_SOYAD_HARF, MAX_AD_UZUNLUK } = api;

/* ---------- 1) adSoyadAyir birimi ---------- */
console.log("1) adSoyadAyir birimi:");
const a1 = adSoyadAyir("Bedia Sade");
t("adSoyadAyir: iki kelimeli ad → ad + soyad", a1.ad === "Bedia" && a1.soyad === "Sade", JSON.stringify(a1));
const a2 = adSoyadAyir("Mehmet Ali Kızılırmak");
t("adSoyadAyir: çift ad → son kelime soyad (Mehmet Ali Kızılırmak)", a2.ad === "Mehmet Ali" && a2.soyad === "Kızılırmak", JSON.stringify(a2));
const a3 = adSoyadAyir("Ecrin");
t("adSoyadAyir: tek kelimeli isim → soyad boş (ikinci satır açılmaz)", a3.ad === "Ecrin" && a3.soyad === "", JSON.stringify(a3));
const a4 = adSoyadAyir("Ali Aydın-Öztürk");
t("adSoyadAyir: tireli soyisim tek kelime kalır (Ali Aydın-Öztürk)", a4.ad === "Ali" && a4.soyad === "Aydın-Öztürk", JSON.stringify(a4));
const a5 = adSoyadAyir("KARDELEN SENA DİZMEN");
t("adSoyadAyir: görsel ad normalize (HAM 'KARDELEN SENA DİZMEN' → Kardelen Sena / Dizmen)", a5.ad === "Kardelen Sena" && a5.soyad === "Dizmen", JSON.stringify(a5));

/* ---------- Fixture ---------- */
const D = aktifDonemId();
const P0 = haftaBaslangiciD("2030-01-07"); /* Pazartesi */
const T1 = DB.ogretmenler[0], T2 = DB.ogretmenler[1];
DB.ogretmenler.forEach((x) => { x.avail = { sinif: {}, musait: [] }; });
const SIFT = { id: "ok-cift", ad: "KARDELEN SENA DİZMEN", sinif: "MEZUN SAY 3", tel: "" };
const SIKIAD = { id: "ok-ikiad", ad: "Mehmet Ali Kızılırmak", sinif: "11SAYCAL", tel: "" };
const STEK = { id: "ok-tek", ad: "Ecrin", sinif: "11 SAY 1", tel: "" };
const STIRE = { id: "ok-tire", ad: "Ali Aydın-Öztürk", sinif: "MEZUNSAY3", tel: "" };
const SUZUN = { id: "ok-uzun", ad: "Abdurrahman", sinif: "", tel: "" };
DB.ogrenciler.push(SIFT, SIKIAD, STEK, STIRE, SUZUN);
const mkDers = (id, o, saat, kod, sira) => ({ id, donemId: D, ogrenciId: o.id, ogrenciAd: o.ad, dersId: "mat", konu: "", ogretmenId: T1.id, ogretmenAd: T1.ad, tarih: P0, saat, kod, durum: "planlandi", olusturma: "2026-09-01", sira });
DB.dersler = [
  mkDers("ok-d1", SIFT, "09:40", "2", 1),
  mkDers("ok-d2", SIKIAD, "10:30", "3", 2),
  mkDers("ok-d3", STEK, "11:20", "4", 3),
  mkDers("ok-d4", STIRE, "13:00", "5", 4),
  mkDers("ok-d5", SUZUN, "13:50", "6", 5)
];
DB.ekDersler = [];

ui.cizelgeKilitli = false; /* kilit açık: drop-zone + görünür davranışı test edilir */
ui.filtre = "gun"; ui.anchor = P0; ui.gunSecim = P0; ui.haftalikOgrtId = null;
const gi = gunlukTablo();
ui.filtre = "hafta"; ui.anchor = P0; ui.gunSecim = ""; ui.gunSecimler = []; ui.haftalikOgrtId = T1.id;
const hi = haftalikOgrtTablo();

const tdAl = (h, anahtar) => { const i = h.indexOf(anahtar); if (i < 0) return ""; const b = h.lastIndexOf("<td", i); const e = h.indexOf("</td>", i); return h.slice(b, e < 0 ? h.length : e + 5); };
const uyeBlok = (h, baslik) => { const i = h.indexOf('<div class="ks-adsoyad min-w-0" title="' + baslik + '">'); if (i < 0) return ""; const j = h.indexOf("</div>", i); return h.slice(i, j + 6); };
const AD_CLS = "text-[12px] font-semibold normal-case tracking-normal text-slate-800";

/* ---------- 2) Ortak hücre: ad üstte / soyad altta ---------- */
console.log("2) Ortak hücre (birebirHucreHTML) — günlük + haftalık:");
const bolge = (fn) => { const i = appKaynak.indexOf(fn); const j = appKaynak.indexOf("\nfunction ", i + 10); return appKaynak.slice(i, j < 0 ? appKaynak.length : j); };
const gunlukBolge = bolge("function gunlukTablo() {");
const haftalikBolge = bolge("function haftalikOgrtTablo() {");
t("ortak render: gunlukTablo ve haftalikOgrtTablo aynı birebirHucreHTML'i çağırır (tek kaynak)",
  gunlukBolge.includes("birebirHucreHTML(ders, ogrenci, ders.ogrenciAd || \"\", sinif, durumRenkG)") &&
  haftalikBolge.includes("birebirHucreHTML(ders, ogrenci, ogrenciAd, sinif, durumRenk)") &&
  (appKaynak.match(/function birebirHucreHTML\(/g) || []).length === 1);
t("birebir hücre title: 'Dolu — bu hücreye bırakılamaz' (günlük + haftalık aynı; eski 'Dolu — kilitli' yok)",
  gi.includes('title="Dolu — bu hücreye bırakılamaz"') && hi.includes('title="Dolu — bu hücreye bırakılamaz"') &&
  !gi.includes('title="Dolu — kilitli"') && !hi.includes('title="Dolu — kilitli"') && !appKaynak.includes('title="Dolu — kilitli"'));
const ciftG = uyeBlok(gi, SIFT.ad), ciftH = uyeBlok(hi, SIFT.ad);
t("gunlukTablo: iki satır — ks-ad 'Kardelen Sena' üstte, ks-soyad 'Dizmen' altta",
  ciftG.includes('<span class="ks-ad ' + AD_CLS + '">Kardelen Sena</span> <span class="ks-soyad ' + AD_CLS + '">Dizmen</span>'), ciftG.slice(0, 240));
t("haftalikOgrtTablo: aynı öğrenci hücresi günlükle BİREBİR aynı (üye bloğu)", ciftG.length > 0 && ciftG === ciftH, "g=" + ciftG.length + " h=" + ciftH.length);
const tekG = uyeBlok(gi, STEK.ad), tekH = uyeBlok(hi, STEK.ad);
t("gunlukTablo: tek kelimeli isimde soyad spanı YOK (Ecrin tek satır)",
  tekG.includes('<span class="ks-ad ' + AD_CLS + '">Ecrin</span>') && !tekG.includes("ks-soyad"), tekG.slice(0, 200));
t("haftalikOgrtTablo: tek kelimeli isimde soyad spanı YOK (Ecrin tek satır)",
  tekH.includes('<span class="ks-ad ' + AD_CLS + '">Ecrin</span>') && !tekH.includes("ks-soyad"), tekH.slice(0, 200));
const ikiG = uyeBlok(gi, SIKIAD.ad), ikiH = uyeBlok(hi, SIKIAD.ad);
t("gunlukTablo: çift ad + uzun soyad iki satır (Mehmet Ali / Kızılırmak) + tam ad title'da",
  ikiG.includes('title="Mehmet Ali Kızılırmak"') &&
  ikiG.includes('<span class="ks-ad ' + AD_CLS + '">Mehmet Ali</span> <span class="ks-soyad ' + AD_CLS + '">Kızılırmak</span>') &&
  !ikiG.includes(">Mehmet Ali K.<"), ikiG.slice(0, 240));
t("haftalikOgrtTablo: çift ad + uzun soyad iki satır (Mehmet Ali / Kızılırmak)",
  ikiH.includes('<span class="ks-ad ' + AD_CLS + '">Mehmet Ali</span> <span class="ks-soyad ' + AD_CLS + '">Kızılırmak</span>') && ikiH === ikiG, ikiH.slice(0, 240));
const tireG = uyeBlok(gi, STIRE.ad);
t("tireli soyisim tek soyad spanında (Aydın-Öztürk bölünmez)",
  tireG.includes('<span class="ks-ad ' + AD_CLS + '">Ali</span> <span class="ks-soyad ' + AD_CLS + '">Aydın-Öztürk</span>') &&
  (tireG.match(/ks-soyad/g) || []).length === 1, tireG.slice(0, 220));

/* ---------- 3) Sınıf kodu kendi bloğu + CSS kırılma kuralları ---------- */
console.log("3) Sınıf kodu bloğu ve CSS kırılma kuralları:");
t("sınıf kodu kendi bloğunda ve ad/soyaddan sonra (ks-sinif; MEZUN SAY 3 uzun kod → ks-sinif-uzun)",
  ciftG.includes('</span><span class="ks-sinif ks-sinif-uzun text-[11px] font-medium text-slate-500" title="MEZUN SAY 3">MEZUN SAY 3</span>'), ciftG.slice(-220));
t("uzun sınıf kodu 1 kademe küçük (ks-sinif-uzun → 10px): 11SAYCAL uzun, 11 SAY 1 normal",
  ikiG.includes('class="ks-sinif ks-sinif-uzun text-[11px] font-medium text-slate-500" title="11SAYCAL">11SAYCAL</span>') &&
  tekG.includes('class="ks-sinif text-[11px] font-medium text-slate-500" title="11 SAY 1">11 SAY 1</span>') &&
  !tekG.includes("ks-sinif-uzun") &&
  html.includes("table.ks-gun-grid td .ks-adsoyad .ks-sinif-uzun { font-size: 10px; line-height: 1.25; }"), ikiG.slice(-260) + " | " + tekG.slice(-220));
const adaRule = (html.match(/table\.ks-gun-grid td \.ks-adsoyad \.ks-ad \{[^}]*\}/) || [""])[0];
const soyadRule = (html.match(/table\.ks-gun-grid td \.ks-adsoyad \.ks-soyad \{[^}]*\}/) || [""])[0];
const sinifRule = (html.match(/table\.ks-gun-grid td \.ks-adsoyad \.ks-sinif \{[^}]*\}/) || [""])[0];
t("CSS: overflow-wrap:anywhere YALNIZ .ks-ad üzerinde (td geneli + sınıf kodu + soyad YOK)",
  adaRule.includes("overflow-wrap: anywhere") &&
  !soyadRule.includes("overflow-wrap") && !sinifRule.includes("overflow-wrap") &&
  !html.includes("table.ks-gun-grid td { overflow-wrap: anywhere; }") &&
  !html.includes("td .birebir-etiket span.whitespace-nowrap"),
  "ad=" + adaRule + " · soyad=" + soyadRule + " · sinif=" + sinifRule);
t("CSS: sınıf kodu ve chip nowrap + ellipsis (ortadan kırılmaz)",
  sinifRule.includes("white-space: nowrap") && sinifRule.includes("overflow: hidden") && sinifRule.includes("text-overflow: ellipsis") &&
  html.includes("table.ks-gun-grid td .truncate.whitespace-nowrap { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal; }") &&
  !/table\.ks-gun-grid td \.ks-sinif[^{]*\{[^}]*white-space:\s*normal/.test(html));
t("CSS: ad en çok 2 satır (line-clamp) + soyad tek satır → en çok 3 satır",
  adaRule.includes("-webkit-line-clamp: 2") && adaRule.includes("-webkit-box-orient: vertical") && adaRule.includes("overflow: hidden") &&
  soyadRule.includes("white-space: nowrap") && soyadRule.includes("text-overflow: ellipsis"));

/* ---------- 4) Hizalama + Mola ---------- */
console.log("4) Hizalama ve Mola kolonu (üç ızgara):");
t("CSS: ks-adsoyad ortaya hizalı (text-align: center) — günlük + haftalık aynı",
  html.includes("table.ks-gun-grid td .ks-adsoyad { display: flex; flex-direction: column; align-items: center; min-width: 0; text-align: center; }") &&
  html.includes("table.ks-gun-grid td .ks-konu { white-space: normal; overflow-wrap: anywhere; text-align: center; }") &&
  ciftG.startsWith('<div class="ks-adsoyad min-w-0"'));
const giThead = gi.slice(0, gi.indexOf("</thead>")), giBody = gi.slice(gi.indexOf("<tbody>"));
t("gunlukTablo: Mola gövde hücreleri boş nötr şerit (tbody'de Mola metni YOK; başlıkta Mola / 12:00 / 13:00 VAR)",
  giThead.includes(">Mola<") && giThead.includes(">12:00<") && giThead.includes(">13:00<") &&
  gi.includes('<td class="ks-mola-td px-1.5 py-2 border-r border-slate-200" aria-hidden="true" data-durum="kapali"></td>') &&
  !giBody.includes(">Mola<") && !giBody.includes("12:00-13:00"),
  "molaTd=" + (giBody.match(/ks-mola-td/g) || []).length);
const hiThead = hi.slice(0, hi.indexOf("</thead>")), hiBody = hi.slice(hi.indexOf("<tbody>"));
t("haftalikOgrtTablo: Mola gövde hücreleri boş nötr şerit (tbody'de Mola metni YOK; başlıkta Mola / 12:00 / 13:00 VAR)",
  hiThead.includes(">Mola<") && hiThead.includes(">12:00<") && hiThead.includes(">13:00<") &&
  hi.includes('<td class="ks-mola-td px-1.5 py-1.5 text-center border-l border-slate-100" aria-hidden="true" data-durum="kapali"></td>') &&
  !hiBody.includes(">Mola<") && !hiBody.includes("12:00-13:00"),
  "molaTd=" + (hiBody.match(/ks-mola-td/g) || []).length);
const bosBlok = takipSrc.slice(takipSrc.indexOf("function bosGunTabloHTML"), takipSrc.indexOf("window.__bosGunHucreSec"));
t("üç ızgara: Mola gövdesi boş (ks-mola-td; günlük + haftalık + bosGunTabloHTML kaynağı)",
  (giBody.match(/class="ks-mola-td/g) || []).length >= 1 && (hiBody.match(/class="ks-mola-td/g) || []).length >= 1 &&
  bosBlok.includes("html += '<td class=\"ks-mola-td px-1.5 py-2 border-r border-slate-200\" aria-hidden=\"true\" data-durum=\"kapali\"></td>';") &&
  bosBlok.includes("slot.mola ? \"ks-mola-th bg-slate-200\" : \"bg-slate-50\"") &&
  !bosBlok.includes("bg-emerald-50/60") && !bosBlok.includes(">Mola</div>"));
t("CSS: Mola rengi nötr gri (açık + koyu tema), yeşil mola kuralı YOK",
  html.includes("table.ks-gun-grid thead th.ks-mola-th { background-color: #e2e8f0 !important; }") &&
  html.includes("table.ks-gun-grid tbody td.ks-mola-td { background-color: #f1f5f9 !important; }") &&
  html.includes("html[data-tema=\"koyu\"] table.ks-gun-grid thead th.ks-mola-th { background-color: #1e293b !important; border-right-color: #26364f !important; }") &&
  html.includes("html[data-tema=\"koyu\"] table.ks-gun-grid tbody td.ks-mola-td { background-color: #16233a !important; border-right-color: #26364f !important; }") &&
  !html.includes("table.ks-gun-grid thead th.bg-emerald-200") && !giThead.includes("bg-emerald-200") && !hiThead.includes("bg-emerald-200"));

/* ---------- 5) Boş hücre "+" ---------- */
console.log("5) Boş hücre + işareti (kilit açık / kilitli):");
const MOLA_YOK = 'data-drop-saat="12:00"';
t("gunlukTablo (kilit açık): boş hücrede ks-bos-arti + aria-hidden + aria-label + drop handler",
  gi.includes('<td class="dnd-bos px-1.5 py-2 border-r border-slate-200 transition-colors" data-durum="bos"' +
    ' data-drop-ogrt="' + T1.id + '" data-drop-gun="0" data-drop-saat="08:50"' +
    ' ondragover="istekDragOver(event, this)" ondragleave="istekDragLeave(this)" ondrop="istekBurak(event, this, \'' + T1.id + '\', \'' + P0 + '\', \'08:50\')" title="Boş saat — ders kartını ya da havuz isteğini bırakın" aria-label="Boş saat — ders kartını ya da havuz isteğini bırakın">' +
    '<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>') &&
  giBody.includes('ondrop="istekBurak(event, this,') && !gi.includes(MOLA_YOK));
ui.cizelgeKilitli = true;
ui.filtre = "gun"; ui.gunSecim = P0; ui.anchor = P0; ui.haftalikOgrtId = null;
const giK = gunlukTablo();
ui.filtre = "hafta"; ui.gunSecim = ""; ui.anchor = P0; ui.haftalikOgrtId = T1.id;
const hiK = haftalikOgrtTablo();
ui.cizelgeKilitli = false;
const giKBody = giK.slice(giK.indexOf("<tbody>")), hiKBody = hiK.slice(hiK.indexOf("<tbody>"));
t("gunlukTablo (kilitli): boş hücrede + YOK, drop handler YOK, aria-label + title VAR",
  (giKBody.match(/>\+<\/span>/g) || []).length === 0 && !giKBody.includes("ondrop=") &&
  giKBody.includes('data-durum="kilitli"') &&
  giKBody.includes('aria-label="Boş saat — çizelge kilitli, düzenlemek için kilidi açın"><span class="sr-only">Kilitli</span></td>') &&
  giKBody.includes('title="Çizelge kilitli — düzenlemek için kilidi açın"'),
  "plus=" + (giKBody.match(/>\+<\/span>/g) || []).length);
t("haftalikOgrtTablo (kilit açık): boş hücrede ks-bos-arti + aria-hidden + aria-label + drop handler",
  hi.includes('<td class="dnd-bos px-1.5 py-1.5 text-center border-l border-slate-100 transition-colors" data-durum="bos"' +
    ' data-drop-ogrt="' + T1.id + '" data-drop-gun="0" data-drop-saat="08:50"' +
    ' ondragover="istekDragOver(event, this)" ondragleave="istekDragLeave(this)" ondrop="istekBurak(event, this, \'' + T1.id + '\', \'' + P0 + '\', \'08:50\')" title="Boş saat — havuzdan istek kartı sürükleyip bırakın" aria-label="Boş saat — havuzdan istek kartı sürükleyip bırakın">' +
    '<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>') &&
  hiBody.includes('ondrop="istekBurak(event, this,') && !hi.includes(MOLA_YOK));
t("haftalikOgrtTablo (kilitli): boş hücrede + YOK, drop handler YOK, aria-label + title VAR",
  (hiKBody.match(/>\+<\/span>/g) || []).length === 0 && !hiKBody.includes("ondrop=") &&
  hiKBody.includes('data-durum="kilitli"') &&
  hiKBody.includes('aria-label="Boş saat — çizelge kilitli, düzenlemek için kilidi açın"><span class="sr-only">Kilitli</span></td>') &&
  hiKBody.includes('title="Çizelge kilitli — düzenlemek için kilidi açın"'),
  "plus=" + (hiKBody.match(/>\+<\/span>/g) || []).length);
t("CSS: boş hücre + varsayılan gizli, satır/alan hover'ında görünür, dokunmatikte (hover: none) görünür",
  html.includes("table.ks-gun-grid td.dnd-bos .ks-bos-arti { opacity: 0; transition: opacity .12s ease; }") &&
  html.includes("table.ks-gun-grid tbody tr:hover td.dnd-bos .ks-bos-arti,") &&
  html.includes("table.ks-gun-grid td.dnd-bos:hover .ks-bos-arti { opacity: 1; }") &&
  html.includes("@media (hover: none) { table.ks-gun-grid td.dnd-bos .ks-bos-arti { opacity: 1; } }"));
const bosHucreBlok = takipSrc.slice(takipSrc.indexOf("function bosHucre("), takipSrc.indexOf("function tumSlotKapaliMi"));
t("bosGunTabloHTML kaynağı: boş hücrede ks-bos-arti + aria-hidden + aria-label (kilit mekanizması yok → açık davranış)",
  bosHucreBlok.includes('data-durum="bos"') && bosHucreBlok.includes('tabindex="0" role="button"') &&
  bosHucreBlok.includes('aria-label="Boş hücre — ders seç"') &&
  bosHucreBlok.includes('<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>') &&
  bosHucreBlok.includes('ondrop="istekBurak(event, this,') && !bosBlok.includes("onclick=\"__bosGunHucreSec"));
t("app.js: her '+' spanı ks-bos-arti + aria-hidden taşır (kilitli dalda çıplak '+' YOK)",
  (appKaynak.match(/>\+<\/span>/g) || []).length === 3 &&
  (appKaynak.match(/ks-bos-arti[^>]*aria-hidden="true">\+<\/span>/g) || []).length === 3 &&
  !appKaynak.includes('<span class="text-[11px] text-slate-300 select-none">+</span>'),
  "arti=" + (appKaynak.match(/ks-bos-arti/g) || []).length);

/* ---------- 6) Öğretmen adları + bosGun + kisaAdlik ---------- */
console.log("6) Öğretmen adları, bosGunTabloHTML ve kisaAdlik:");
const ogrtBaslik1 = 'uppercase leading-tight" title="' + T1.ad + '">';
const ogrtBaslik2 = 'uppercase leading-tight" title="' + T2.ad + '">';
t("gunlukTablo öğretmen adı ve Boş satırlarında ad/soyad iki satır (ks-adsoyad + title tam ad)",
  gi.includes('<div class="ks-adsoyad text-left text-[12px] font-black text-slate-800 ' + ogrtBaslik1 + '<span class="ks-ad">') &&
  /<div class="ks-adsoyad text-left text-\[12px\] font-black text-slate-800 uppercase leading-tight" title="[^"]+"><span class="ks-ad">[^<]+<\/span> <span class="ks-soyad">[^<]+<\/span><\/div>/.test(gi) &&
  gi.includes('<div class="ks-adsoyad text-left text-[12px] font-black text-slate-500 ' + ogrtBaslik2 + '<span class="ks-ad">'), (function () { const i = gi.indexOf(ogrtBaslik2); return i < 0 ? "yok" : gi.slice(i - 120, i + 160); })());
const helperBlok = takipSrc.slice(takipSrc.indexOf("function adSoyadParcala("), takipSrc.indexOf("function bosGunTabloHTML"));
t("bosGunTabloHTML: öğretmen adı adSoyadHtml ile iki satır (kaynak; ortak birebirHucreHTML kullanmaz)",
  bosBlok.includes("adSoyadHtml(t.ad,") && helperBlok.includes("ks-adsoyad") && helperBlok.includes("ks-ad") && helperBlok.includes("ks-soyad") &&
  helperBlok.includes("function adSoyadParcala") && helperBlok.includes("window.adSoyadAyir") && !bosBlok.includes("birebirHucreHTML"));
t("gunlukTablo: kisaAdlik kısaltması hücrede UYGULANMAZ (tam soyad iki satır; kisaAdlik fonksiyonu KORUNDU)",
  ikiG.includes(">Kızılırmak</span>") && !ikiG.includes("Mehmet Ali K.") && !ciftG.includes("Kardelen Sena D.") &&
  kisaAdlik("Ahmet Kızılırmak") === "Ahmet K." && MAX_SOYAD_HARF === 10 && MAX_AD_UZUNLUK === 22);
const esit = (a, b) => readFileSync(a, "utf8") === readFileSync(b, "utf8");
const sha16 = (f) => createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 16);
const app16 = sha16("app.js"), tak16 = sha16("takip-sistem.js");
const idxKopya = ["index.html", "public/index.html", "isolate/index.html"].map((f) => readFileSync(f, "utf8"));
t("üç kopya (app.js + takip-sistem.js + index.html) byte-birebir ve güncel damga",
  esit("app.js", "public/app.js") && esit("app.js", "isolate/app.js") &&
  esit("takip-sistem.js", "public/takip-sistem.js") && esit("takip-sistem.js", "isolate/takip-sistem.js") &&
  esit("index.html", "public/index.html") && esit("index.html", "isolate/index.html") &&
  idxKopya.every((x) => x.includes("KS-GRID-OKUNURLUK") && x.includes('src="app.js?v=' + app16 + '"') && x.includes('src="takip-sistem.js?v=' + tak16 + '"')));
t("bu süit test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-gun-izgara-okunurluk\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
