let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 22) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-grup-uyesi-gorunum.mjs kosan=" + __kosan + " beklenen=22"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-grup-uyesi-gorunum.mjs:" + __kosan + ":22"); } });
/* ks-grup-uyesi-gorunum.mjs — GRUP-UYESI-GORUNUM regresyon süiti.
   Somut örnek: Zeynep Kaya (grup üyesi) → 1 tekil + 5 grup dersi = 6 ders.
   Kapsam: dersOgrenciyeAitMi yardımcısı · Öğrenci Detayı (toplam/geçmiş/özet kartları) ·
   Öğrenci listesi 'N ders' sayacı · Ders Planla araması (grup üyesi + mükerrer yok) ·
   Rapor Merkezi Ders Listesi / Devamsızlık / CSV / Özel Rapor CSV · Veli Özeti (haftalık + aylık) ·
   Risk Radarı · Komut Paleti · Karne · takip-sistem.js (Analiz) · üç kopya senkronu. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const takipSrc = readFileSync("takip-sistem.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };

const reg = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
    getContext: () => null, hasAttribute: () => false, contains: () => false,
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
  querySelector: () => null,
  querySelectorAll() { return [el("sahte" + Math.random())]; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };
global.Chart.defaults = {};

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-grup-uyesi-gorunum — Grup Üyesi Ders Görünürlüğü (1 tekil + 5 grup = 6) ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, LS_KEY, aktifDonemId, todayKey, addDaysKey, dersOgrenciyeAitMi, dersAramaUygula, ogrenciBirebirKayitlari, ogrenciDetayOzet, ogrenciDetayIcerikHTML, ogrenciTab, veliOzetHesap, veliOzetMesaji, ayRaporDersleri, ayRaporHTML, karneVerisi, csvKayitSatiri, riskRadarHesapla, komutPaletiGruplari };\n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
const DB = api.DB;

/* ---- Kontrollü veri: Zeynep (o2) = 1 tekil + 5 grup; grup ana öğrencisi Ali (o1), diğer üye Emre (o3) ---- */
function fixtureKur() {
  const D = api.aktifDonemId();
  DB.ogrenciler = [
    { id: "o1", ad: "Ali Veli", sinif: "12-A" },
    { id: "o2", ad: "Zeynep Kaya", sinif: "11-B" },
    { id: "o3", ad: "Emre Demir", sinif: "12-A" }
  ];
  const dersler = [
    { id: "t1", donemId: D, ogrenciId: "o2", ogrenciAd: "Zeynep Kaya", ogretmenId: "h1", ogretmenAd: "AYŞE K", dersId: "mat", konu: "Tekil Türev", tarih: "2026-12-07", saat: "15:30", kod: "8", durum: "tamamlandi", katilimDurumu: "yapildi", olusturma: "2026-12-01" }
  ];
  const tarihler = ["2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"];
  const katilim = ["yapildi", "yapildi", "yapildi", "katilmadi", "katilmadi"];
  tarihler.forEach((tar, i) => dersler.push({
    id: "g" + (i + 1), donemId: D, ogrenciId: "o1", ogrenciAd: "Ali Veli", ogrenciIds: ["o2", "o3"],
    ogretmenId: "h1", ogretmenAd: "AYŞE K", dersId: "mat", konu: "Grup Limit " + (i + 1),
    tarih: tar, saat: "16:20", kod: "9", durum: "tamamlandi", katilimDurumu: katilim[i], olusturma: "2026-12-01"
  }));
  DB.dersler = dersler;
  DB.istekler = []; DB.odevler = []; DB.denemeler = []; DB.ekDersler = [];
  return D;
}
let D = fixtureKur();
t("boot hatasız (app.js + yardımcı yüzeyi)", typeof api.dersOgrenciyeAitMi === "function" && typeof W.__rpEkran === "function");

/* ---- 1) Ortak yardımcı ---- */
const tekil = DB.dersler[0], grup = DB.dersler[1];
t("dersOgrenciyeAitMi: ana öğrenci + grup üyesi true, yabancı/boş/bozuk false",
  api.dersOgrenciyeAitMi(tekil, "o2") === true &&
  api.dersOgrenciyeAitMi(grup, "o1") === true && api.dersOgrenciyeAitMi(grup, "o2") === true && api.dersOgrenciyeAitMi(grup, "o3") === true &&
  api.dersOgrenciyeAitMi(grup, "o-yok") === false && api.dersOgrenciyeAitMi(null, "o2") === false &&
  api.dersOgrenciyeAitMi({ ogrenciIds: "bozuk" }, "o2") === false && api.dersOgrenciyeAitMi(tekil, "") === false);

/* ---- 2) Öğrenci Detayı ---- */
const kayitlar = api.ogrenciBirebirKayitlari("o2");
const ozet = api.ogrenciDetayOzet("o2");
const detayHTML = api.ogrenciDetayIcerikHTML("o2");
t("Öğrenci Detayı: 1 tekil + 5 grup → toplam 6, geçmiş 6 kayıt",
  kayitlar.length === 6 && ozet.toplam === 6 && /Toplam Birebir Ders[\s\S]{0,320}>6</.test(detayHTML) &&
  detayHTML.includes("6 kayıt · en yeni önce") &&
  (detayHTML.match(/<tr class="border-t border-slate-100 align-top">/g) || []).length === 6,
  "kayit=" + kayitlar.length + " ozet=" + ozet.toplam);
t("Öğrenci Detayı: özet kartları grup derslerini içerir (katıldı 4 · katılmadı 2 · oran %67)",
  ozet.katildi === 4 && ozet.katilmadi === 2 && ozet.oran === 67 &&
  /Katıldığı Ders[\s\S]{0,320}>4</.test(detayHTML) && /Katılmadığı Ders[\s\S]{0,320}>2</.test(detayHTML) &&
  /Katılım Oranı[\s\S]{0,320}>%67</.test(detayHTML),
  JSON.stringify({ katildi: ozet.katildi, katilmadi: ozet.katilmadi, oran: ozet.oran }));

/* ---- 3) Öğrenci listesi ders sayacı ---- */
api.ui.ogrenciArama = ""; api.ui.ogrenciSinifFiltre = "";
const tabHTML = api.ogrenciTab();
const zeynepSatir = tabHTML.slice(tabHTML.indexOf("Zeynep Kaya"), tabHTML.indexOf("Zeynep Kaya") + 700);
const aliSatir = tabHTML.slice(tabHTML.indexOf("Ali Veli"), tabHTML.indexOf("Ali Veli") + 700);
t("Öğrenci listesi 'N ders' sayacı: grup üyesi Zeynep 6 ders, ana öğrenci Ali 5 ders",
  zeynepSatir.includes("· 6 ders") && aliSatir.includes("· 5 ders") && (tabHTML.match(/· 6 ders/g) || []).length === 1);
api.ui.ogrenciArama = "zey";
const tabArama = api.ogrenciTab();
api.ui.ogrenciArama = "";
t("Öğrenci arama sonuçlarında 'N ders' sayacı: 'zey' → Zeynep Kaya · 6 ders",
  tabArama.includes("Zeynep Kaya") && tabArama.includes("· 6 ders") && !tabArama.includes("Ali Veli"));

/* ---- 4) Ders Planla araması (grup üyesi filtresi) ---- */
api.ui.aramaMetni = "zeynep";
const aranan = api.dersAramaUygula(DB.dersler);
api.ui.aramaMetni = "emre";
const arananEmre = api.dersAramaUygula(DB.dersler);
api.ui.aramaMetni = "";
const tumu = api.dersAramaUygula(DB.dersler);
t("Ders Planla/Haftalık araması: grup üyesi adıyla ders görünür (Zeynep 6 · Emre 5 grup)",
  aranan.length === 6 && arananEmre.length === 5 && arananEmre.every(l => l.ogrenciIds && l.ogrenciIds.indexOf("o3") >= 0));
t("Ders Planla/Haftalık: filtre yokken (tüm öğrenciler) her ders bir kez — mükerrer satır yok",
  tumu.length === 6 && new Set(tumu.map(l => l.id)).size === 6);

/* ---- 5) Rapor Merkezi: Ders Listesi / Devamsızlık / CSV ---- */
const RP = W.__rpDurum;
RP.bolum = "liste"; RP.ogretmen = ""; RP.sinif = ""; RP.bas = ""; RP.bit = ""; RP.durum = "tumu"; RP.ogrenci = "o2";
const rpGrup = W.__rpEkran();
RP.ogrenci = "";
const rpTum = W.__rpEkran();
t("Rapor Merkezi Ders Listesi: grup üyesi filtresinde ders görünür (6 kayıt + grup tarihleri)",
  rpGrup.includes("6 kayıt") && rpGrup.includes("08.12.2026") && rpGrup.includes("12.12.2026") &&
  rpGrup.includes("Ali Veli, Zeynep Kaya, Emre Demir"), rpGrup.slice(0, 160));
t("Rapor Merkezi Ders Listesi: 'Tüm öğrenciler' filtresinde grup dersi TAM 1 kez (mükerrer yok)",
  rpTum.includes("6 kayıt") && (rpTum.match(/08\.12\.2026/g) || []).length === 1 && (rpTum.match(/12\.12\.2026/g) || []).length === 1);
RP.sinif = "11-B"; RP.ogrenci = "";
const rpSinifGrup = W.__rpEkran();
RP.sinif = "";
t("Rapor Merkezi Ders Listesi sınıf filtresi: grup üyesinin sınıfı (11-B) seçilince grup dersi görünür",
  rpSinifGrup.includes("6 kayıt") && rpSinifGrup.includes("08.12.2026"));
RP.bolum = "devamsizlik"; RP.donem = "buDonem"; RP.ogrenci = "";
const devamHTML = W.__rpEkran();
const zRow = devamHTML.split("<tr").filter(x => x.includes("Zeynep Kaya"))[0] || "";
t("Rapor Merkezi Devamsızlık Raporu: grup üyesi toplam 6 · katıldı 4 · katılmadı 2 · %67",
  zRow.includes('tabular-nums">6</td>') && zRow.includes('tabular-nums">4</span>') &&
  zRow.includes('tabular-nums">2</span>') && zRow.includes('tabular-nums">%67</span>'), zRow.slice(0, 240));

let csvIcerik = "";
const eskiBlob = global.Blob, eskiURL = global.URL;
global.Blob = function (parts) { csvIcerik = (parts || []).map(String).join(""); };
global.URL = { createObjectURL: () => "blob:test", revokeObjectURL() {} };
RP.bolum = "liste"; RP.durum = "tumu"; RP.ogrenci = "o2";
W.__rpCsvIndir();
const csvGrupSatir = csvIcerik.split(/\r?\n/).map(s => s.replace(/^\uFEFF/, "").trim()).filter(Boolean);
t("Rapor Merkezi CSV: grup üyesi filtresinde 6 ders satırı (grup dersleri + ogrenciIds dahil)",
  csvGrupSatir.length === 7 && csvIcerik.includes("2026-12-08") && csvIcerik.includes("Zeynep Kaya") && csvIcerik.includes("Ali Veli, Zeynep Kaya, Emre Demir"),
  "satir=" + csvGrupSatir.length);
RP.ogrenci = "";
csvIcerik = "";
W.__rpCsvIndir();
const csvTumSatir = csvIcerik.split(/\r?\n/).map(s => s.replace(/^\uFEFF/, "").trim()).filter(Boolean);
t("Rapor Merkezi CSV: 'Tüm öğrenciler' filtresinde grup dersi TAM 1 kez",
  csvTumSatir.length === 7 && (csvIcerik.match(/2026-12-08/g) || []).length === 1, "satir=" + csvTumSatir.length);

/* ---- 6) Özel Rapor CSV (üye başına satır) ---- */
store[api.LS_KEY] = JSON.stringify({ ogrenciler: DB.ogrenciler, dersler: DB.dersler, odevler: [], sinavYoklamalari: {}, gorusmeler: [] });
RP.ozel = { birebir: true, odev: false, sinav: false, gorusme: false, sadeceYapilan: false, bas: "", bit: "" };
csvIcerik = "";
W.__rpOzelCsv();
t("Özel Rapor CSV: grup dersi her üye için satıra girer (Zeynep 6 satır · toplam 16 birebir satır)",
  (csvIcerik.match(/Birebir Ders/g) || []).length === 16 && (csvIcerik.match(/Zeynep Kaya/g) || []).length === 6,
  "birebir=" + (csvIcerik.match(/Birebir Ders/g) || []).length + " zeynep=" + (csvIcerik.match(/Zeynep Kaya/g) || []).length);
global.Blob = eskiBlob; global.URL = eskiURL;

/* ---- 7) Veli Özeti (haftalık + aylık) ---- */
const vHesap = api.veliOzetHesap("o2", "2026-12-07", "2026-12-13");
const vMesaj = api.veliOzetMesaji("o2", { bas: "2026-12-07", son: "2026-12-13", etiket: "07.12.2026 – 13.12.2026" }, "");
t("Haftalık Veli Özeti: grup dersleri sayılır (toplam 6 · 4 yapıldı · 2 gelmedi · mesajda '(6 ders)')",
  vHesap.dersler.toplam === 6 && vHesap.dersler.yapildi === 4 && vHesap.dersler.gelmedi === 2 &&
  vMesaj.includes("(6 ders)") && vMesaj.includes("2 derse gelmedi"));
const ayDersler = api.ayRaporDersleri("o2", "2026-12");
const ayHTML = api.ayRaporHTML("o2", "2026-12");
t("Aylık Veli Raporu: grup dersleri görünür (6 ders · 6 işaretli · %67)",
  ayDersler.length === 6 && ayHTML.includes("6 işaretli ders") && ayHTML.includes("%67"),
  "ayDersler=" + ayDersler.length);

/* ---- 8) Karne (birebir sayısı) ---- */
const karne = api.karneVerisi("o2");
t("Karne: tamamlanan birebir sayısı grup derslerini içerir (6)", !!karne && karne.birebir === 6, karne && String(karne.birebir));

/* ---- 9) Komut paleti ---- */
const komutOgr = api.komutPaletiGruplari("zeynep").find(g => g.baslik === "Öğrenciler") || { items: [] };
const komutDers = api.komutPaletiGruplari("zeynep").find(g => g.baslik === "Dersler") || { items: [] };
t("Komut paleti: öğrenci sonucunda ders sayısı 6 (grup dahil) · ders araması grup üyesini bulur",
  komutOgr.items.length === 1 && komutOgr.items[0].id === "o2" && komutOgr.items[0].alt.includes("6 ders") &&
  komutDers.items.length > 0 && komutDers.items.some(x => /^g[1-5]$/.test(x.id)),
  JSON.stringify(komutOgr.items));

/* ---- 10) Risk Radarı (grup üyesini hesaba katar) ---- */
D = api.aktifDonemId();
DB.dersler = [
  { id: "r1", donemId: D, ogrenciId: "o1", ogrenciAd: "Ali Veli", ogrenciIds: ["o2", "o3"], dersId: "mat", tarih: api.addDaysKey(api.todayKey(), -1), saat: "15:30", kod: "8", durum: "iptal", katilimDurumu: "katilmadi", olusturma: "" },
  { id: "r2", donemId: D, ogrenciId: "o1", ogrenciAd: "Ali Veli", ogrenciIds: ["o2", "o3"], dersId: "mat", tarih: api.addDaysKey(api.todayKey(), -2), saat: "16:20", kod: "9", durum: "iptal", katilimDurumu: "katilmadi", olusturma: "" }
];
store[api.LS_KEY] = JSON.stringify({ odevler: [] });
DB.denemeler = [];
const risk = api.riskRadarHesapla();
const riskZeynep = risk.filter(r => r.ogrenciId === "o2")[0];
const riskEmre = risk.filter(r => r.ogrenciId === "o3")[0];
t("Risk Radarı: 2 gelmedi grup dersi grup üyelerini (Zeynep + Emre) riskli sayar",
  !!riskZeynep && riskZeynep.nedenler.some(n => n.kod === "devamsizlik") &&
  !!riskEmre && riskEmre.nedenler.some(n => n.kod === "devamsizlik"));

/* ---- 11) takip-sistem.js (Analiz: karne birebir sayısı + öğrenci detay modalı) ---- */
t("takip-sistem.js: birebir sayısı ve öğrenci detay modalı dersOgrenciyeAitMi kullanır (2 yer)",
  (takipSrc.match(/window\.dersOgrenciyeAitMi/g) || []).length >= 2 &&
  !/birebirDersler = \(veri\.dersler \|\| \[\]\)\.filter\(function\(d\) \{ return d && d\.ogrenciId === ogrId; \}\);/.test(takipSrc));

/* ---- 12) Üç kopya senkron ---- */
const appKopya = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
const takipKopya = ["takip-sistem.js", "public/takip-sistem.js", "isolate/takip-sistem.js"].map(p => readFileSync(p, "utf8"));
t("Üç kopya: app.js dersOgrenciyeAitMi + takip-sistem.js kullanımı senkron",
  appKopya.every(s => s.includes("function dersOgrenciyeAitMi(")) &&
  takipKopya.every(s => (s.match(/window\.dersOgrenciyeAitMi/g) || []).length >= 2));

console.log(fail ? "BAŞARISIZ" : "HEPSİ GEÇTİ");
process.exit(fail);
