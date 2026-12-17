let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 30) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-ogrenci-detay.mjs kosan=" + __kosan + " beklenen=30"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-ogrenci-detay.mjs:" + __kosan + ":30"); } });
/* ks-ogrenci-detay.mjs — OGRENCI-DETAY (Öğrenci Detay Sayfası) regresyon süiti.
   Kapsam: kayıt seçimi (aktif dönem + grup üyeleri) · sıralama (yeni → eski) ·
   özet sayıları ve katılım oranı · salt-okunur HTML · modal / Escape · liste göz ikonu ·
   boş sınıf hücresi yönlendirmesi · üç index.html kopyası · süit kaydı. */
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
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {},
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
  /* index.html takip IIFE'si .takip-alt-btn boşsa erken döner → sahte düğüm (deneme detayı tanımları yüklensin). */
  querySelectorAll() { return [el("sahte" + Math.random())]; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-ogrenci-detay — Öğrenci Detay Sayfası (salt-okunur) ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, MODAL_IDLERI, ogrenciBirebirKayitlari, ogrenciDetayOzet, ogrenciDetayIcerikHTML, ogrenciDetayAc, ogrenciDetayKapat, ogrenciTab, aktifDonemId, katlaToggle, katlaAcinca };\n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
const DB = api.DB;
t("boot hatasız (app.js + gerçek DB)", true);

/* ---- Kontrollü veri: o1 öğrencisi (aktif dönem + eski dönem + grup üyeliği) ---- */
const D = api.aktifDonemId();
DB.ogrenciler = [
  { id: "o1", ad: "Ali Veli", sinif: "12-A", tel: "05001112233", veliTel: "05004445566" }
];
DB.dersler = [
  { id: "x1", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", konu: "Türev", tarih: "2026-11-10", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "x2", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "MEHMET T", dersId: "fiz", konu: "Kuvvet", tarih: "2026-11-10", saat: "17:00", durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "x3", ogrenciId: "o2", ogrenciAd: "Zeynep A", ogrenciIds: ["o1"], ogretmenAd: "AYŞE K", dersId: "mat", konu: "Limit", tarih: "2026-11-12", saat: "10:00", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "x4", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "kim", konu: "Mol", tarih: "2026-12-01", saat: "09:00", durum: "planlandi", katilimDurumu: null, donemId: D },
  { id: "x5", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", konu: "Eski Dönem", tarih: "2025-05-01", saat: "09:00", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: "donem-2025-2026" },
  { id: "x6", ogrenciId: "o9", ogrenciAd: "Başka Öğrenci", ogretmenAd: "AYŞE K", dersId: "mat", konu: "Yabancı", tarih: "2026-12-02", saat: "11:00", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D }
];

const liste = api.ogrenciBirebirKayitlari("o1");
const idler = liste.map(l => l.id);
t("ogrenciBirebirKayitlari: kayıt sayısı 4 (aktif dönem)", liste.length === 4, JSON.stringify(idler));
t("ogrenciBirebirKayitlari: başka öğrencinin kaydı GİRMEZ", idler.indexOf("x6") < 0, JSON.stringify(idler));
t("ogrenciBirebirKayitlari: grup üyesi (ogrenciIds) sayılır", idler.indexOf("x3") >= 0, JSON.stringify(idler));
t("ogrenciBirebirKayitlari: en yeniden eskiye sıralı", idler.join(",") === "x4,x3,x2,x1", JSON.stringify(idler));
t("ogrenciBirebirKayitlari: yalnız aktif dönem kaydı", idler.indexOf("x5") < 0, JSON.stringify(idler));

const oz = api.ogrenciDetayOzet("o1");
t("ogrenciDetayOzet: toplam 4", oz.toplam === 4, String(oz.toplam));
t("ogrenciDetayOzet: katıldı 2 · katılmadı 1", oz.katildi === 2 && oz.katilmadi === 1, oz.katildi + "/" + oz.katilmadi);
t("ogrenciDetayOzet: oran %67", oz.oran === 67, String(oz.oran));
const ozBos = api.ogrenciDetayOzet("o9-yok");
t("ogrenciDetayOzet: kaydı olmayan öğrenci oran 0", ozBos.toplam === 0 && ozBos.oran === 0, JSON.stringify({ toplam: ozBos.toplam, oran: ozBos.oran }));

const detayHTML = api.ogrenciDetayIcerikHTML("o1");
const kartlar = ["Toplam Birebir Ders", "Katıldığı Ders", "Katılmadığı Ders", "Katılım Oranı", "Öğrenci Telefonu", "Veli Telefonu"];
t("ogrenciDetayIcerikHTML: altı özet kartı var", kartlar.every(k => detayHTML.includes(k)), kartlar.filter(k => !detayHTML.includes(k)).join(", "));
/* OGR-NUMARA: numara yoksa başlık altında gizli; varsa başlık altında küçük metin (6 kart korunur) */
t("ogrenciDetayIcerikHTML: numara yokken gizli (6 kart korunur)", !detayHTML.includes("Numara:") && kartlar.every(k => detayHTML.includes(k)));
DB.ogrenciler.find(o => o.id === "o1").numara = "007";
const detayNum = api.ogrenciDetayIcerikHTML("o1");
t("ogrenciDetayIcerikHTML: numara varsa başlık altında görünür ('Numara: 007'), 6 kart korunur", detayNum.includes("Numara: 007") && kartlar.every(k => detayNum.includes(k)) && detayNum.indexOf("Numara: 007") < detayNum.indexOf("Toplam Birebir Ders"));
DB.ogrenciler.find(o => o.id === "o1").numara = "";
const sira = ["Mol", "Limit", "Kuvvet", "Türev"].map(k => detayHTML.indexOf(k));
t("ogrenciDetayIcerikHTML: tablo en yeniden eskiye", sira.every((v, i) => v >= 0 && (i === 0 || v > sira[i - 1])), JSON.stringify(sira));
t("ogrenciDetayIcerikHTML: ders/öğretmen/konu/durum yazılır",
  detayHTML.includes("MATEMATİK") && detayHTML.includes("AYŞE K") && detayHTML.includes("Türev") &&
  detayHTML.includes("Katıldı") && detayHTML.includes("Katılmadı") && detayHTML.includes("İşaretlenmedi"));
t("ogrenciDetayIcerikHTML: salt-okunur (input/select yok)", !/<(input|textarea|select)\b/i.test(detayHTML), String((detayHTML.match(/<(input|textarea|select)\b/gi) || []).length));

/* ---- KATLA: Öğrenci Detay accordion bölümleri ---- */
t("Öğrenci Detay accordion varsayılanları: Birebir açık, Ödev ve Deneme kapalı",
  api.ui.katla["detay-birebir"] === true && api.ui.katla["detay-odev"] === false && api.ui.katla["detay-deneme"] === false,
  JSON.stringify({ birebir: api.ui.katla["detay-birebir"], odev: api.ui.katla["detay-odev"], deneme: api.ui.katla["detay-deneme"] }));
t("Birebir Ders Geçmişi açık: gerçek button + aria-expanded=true + aria-controls + panel hidden YOK",
  detayHTML.includes('<button type="button" id="detay-birebirBar" aria-expanded="true" aria-controls="detay-birebirIcerik"') &&
  detayHTML.includes('<div id="detay-birebirIcerik">') && detayHTML.includes("Türev"));
t("Ödev Geçmişi kapalı: aria-expanded=false + panel hidden + chevron rotate-180 + içerik DOM'da",
  detayHTML.includes('<button type="button" id="detay-odevBar" aria-expanded="false" aria-controls="detay-odevIcerik"') &&
  detayHTML.includes('<div id="detay-odevIcerik" hidden>') &&
  /id="detay-odevOk" class="[^"]*rotate-180/.test(detayHTML) &&
  detayHTML.includes("Bu öğrenciye verilmiş ödev yok."));
DB.denemeler = [
  { id: "dn1", tarih: "2026-11-20", ad: "Kasım TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 90 },
  { id: "dn2", tarih: "2026-12-04", ad: "Aralık AYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "ayt", dersler: [], toplamNet: 44.5 }
];
const detayDeneme = api.ogrenciDetayIcerikHTML("o1");
t("Deneme Sınavları kapalı: aria-expanded=false + panel hidden + grafik/özet içerik DOM'da",
  detayDeneme.includes('<button type="button" id="detay-denemeBar" aria-expanded="false" aria-controls="detay-denemeIcerik"') &&
  detayDeneme.includes('<div id="detay-denemeIcerik" hidden>') &&
  detayDeneme.includes('id="__dsOgrGrafik"') && detayDeneme.includes("Net Gelişim Grafiği") &&
  detayDeneme.includes("Son 3 Ortalama"));
t("Bölüm başlıklarında özet rozet var (bilgi kaybı yok)",
  detayHTML.includes("Ödev Geçmişi") && detayHTML.includes("0 kayıt · 0 yapıldı · 0 yapılmadı") &&
  detayHTML.includes("Birebir Ders Geçmişi") && detayHTML.includes("4 kayıt · en yeni önce") &&
  detayDeneme.includes("Deneme Sınavları") && detayDeneme.includes("2 kayıt · TYT 1 · AYT 1") &&
  detayDeneme.includes("TYT son ortalama 90") && detayDeneme.includes("AYT son ortalama 44.5"));
let grafikCagri = 0;
const gercekCiz = W.__dsOgrGrafikCiz;
W.__dsOgrGrafikCiz = () => { grafikCagri++; };
const fake = {
  "detay-denemeBar": { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } },
  "detay-denemeIcerik": { hidden: true, attrs: { hidden: "" }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } },
  "detay-denemeOk": { classes: new Set(["rotate-180"]), classList: { toggle(c, f) { if (f) fake["detay-denemeOk"].classes.add(c); else fake["detay-denemeOk"].classes.delete(c); } } }
};
const gercekGet = global.document.getElementById;
global.document.getElementById = (id) => fake[id] || gercekGet(id);
api.katlaToggle("detay-deneme");
const detayAcik = api.ui.katla["detay-deneme"] === true && fake["detay-denemeBar"].attrs["aria-expanded"] === "true" && fake["detay-denemeIcerik"].hidden === false && !("hidden" in fake["detay-denemeIcerik"].attrs) && !fake["detay-denemeOk"].classes.has("rotate-180");
const acilistaBir = grafikCagri === 1;
api.katlaToggle("detay-deneme");
const detayKapali = api.ui.katla["detay-deneme"] === false && fake["detay-denemeBar"].attrs["aria-expanded"] === "false" && fake["detay-denemeIcerik"].hidden === true && "hidden" in fake["detay-denemeIcerik"].attrs && fake["detay-denemeOk"].classes.has("rotate-180");
const kapanistaYok = grafikCagri === 1;
global.document.getElementById = gercekGet;
W.__dsOgrGrafikCiz = gercekCiz;
t("katlaToggle('detay-deneme') açar: aria-expanded=true · panel görünür · chevron düz · grafik hook 1 kez çizer", detayAcik && acilistaBir, JSON.stringify({ detayAcik, grafikCagri }));
t("katlaToggle('detay-deneme') kapatır: aria-expanded=false · panel hidden · chevron rotate-180 · hook tekrar çalışmaz", detayKapali && kapanistaYok, JSON.stringify({ detayKapali, grafikCagri }));
let ozelHook = 0;
api.katlaAcinca("t-hook", () => { ozelHook++; });
api.ui.katla["t-hook"] = false;
api.katlaToggle("t-hook"); api.katlaToggle("t-hook"); api.katlaToggle("t-hook");
t("katlaAcinca opsiyonel hook: yalnız açılışlarda çağrılır (2 açılış → 2)", ozelHook === 2, String(ozelHook));
t("ogrenciDetayAc: grafik yalnız panel açıkken çizilir; açılış hook'u katlaAcinca ile bağlı",
  /if \(ui\.katla && ui\.katla\["detay-deneme"\] === true && typeof window\.__dsOgrGrafikCiz === "function"\)/.test(appSrc) &&
  /katlaAcinca\("detay-deneme"/.test(appSrc));

const escapeDali = /if \(id === "ogrenciDetayModal"\) \{[^}]*ogrenciDetayKapat\(\)/.test(appSrc);
t("modal: MODAL_IDLERI'de ve Escape ile kapanır", api.MODAL_IDLERI.indexOf("ogrenciDetayModal") >= 0 && escapeDali);

let tabHTML = "";
try { tabHTML = api.ogrenciTab(); } catch (e) { tabHTML = ""; }
t("ogrenciTab: her satırda göz (detay) ikonu",
  tabHTML.includes("ogrenciDetayAc('o1')") && tabHTML.includes("fa-eye") && tabHTML.includes("Öğrenci detayını görüntüle"));

const YONLENDIRME = "Sınıf Dersi atamak için Öğretmen Tanımlama çizelgesini kullanın.";
t("boş hücre tıklaması: Öğretmen Tanımlama yönlendirmesi", appSrc.includes(YONLENDIRME) && takipSrc.includes(YONLENDIRME));

const kopyalar = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
t("index.html üç kopyada detay modalı + yazdırma gizlemesi",
  kopyalar.every(s => s.includes('id="ogrenciDetayModal"') && s.includes("ogrenciDetayKapat()") && s.includes("#ogrenciDetayModal")));

const tm = readFileSync("test.mjs", "utf8");
t("ks-ogrenci-detay.mjs test.mjs'te tam 1 kez", (tm.match(/ks-ogrenci-detay\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
