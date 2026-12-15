let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 21) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-veli-raporu.mjs kosan=" + __kosan + " beklenen=21"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-veli-raporu.mjs:" + __kosan + ":21"); } });
/* ks-veli-raporu.mjs — VELI-RAPORU regresyon süiti.
   Kapsam: aylık takvim rozeti (yapıldı/toplam · yeşil/kırmızı/teal · lejant) ·
   deneme istatistikleri (son 3 ortalama · son denemeye göre değişim · TYT/AYT ayrı) ·
   Aylık Veli Raporu (takvim + deneme tablosu + katılım oranı + öğrenci/ay seçici ·
   PNG/PDF akışı) · üç kopya · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
let pngYazdirildi = 0, printCagrildi = 0;
global.window = {
  crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" },
  open: () => { pngYazdirildi++; return { document: { open() {}, write() {}, close() {} }, focus() {}, print() { printCagrildi++; } }; }
};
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
  querySelectorAll() { return [el("sahte" + Math.random())]; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-veli-raporu — Rozet · Deneme İstatistiği · Aylık Veli Raporu ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, ayGridVerisi, ayTakvimHTML, ayRaporHTML, ayRaporCiz, ayRaporSec, ayRaporAc, ayRaporYazdir, renderDersler, aktifDonemId };")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
const DB = api.DB;
const D = api.aktifDonemId();
t("boot hatasız (takvim rozeti + aylık rapor fonksiyonları)",
  typeof api.ayGridVerisi === "function" && typeof api.ayRaporHTML === "function" &&
  typeof api.ayRaporCiz === "function" && typeof api.ayRaporSec === "function" &&
  typeof api.ayRaporAc === "function" && typeof api.ayRaporYazdir === "function" &&
  typeof W.__dsOgrenciOzet === "function");

/* ---- Kontrollü veri: 1-2-3 Aralık, karışık katılım ---- */
DB.ogrenciler = [{ id: "o1", ad: "Ali Veli", sinif: "12-A" }];
DB.dersler = [
  { id: "a1", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-01", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a2", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "fiz", tarih: "2026-12-01", saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a3", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "kim", tarih: "2026-12-02", saat: "10:30", durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "a4", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-02", saat: "11:20", durum: "planlandi", katilimDurumu: null, donemId: D },
  { id: "a5", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-03", saat: "09:40", durum: "tamamlandi", donemId: D }
];
DB.denemeler = [
  { id: "n1", tarih: "2026-11-20", ad: "Kasım AYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "ayt", dersler: [], toplamNet: 44 },
  { id: "n2", tarih: "2026-12-04", ad: "3D TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 90 },
  { id: "n3", tarih: "2026-12-06", ad: "Bilgi TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 95 },
  { id: "n4", tarih: "2026-12-08", ad: "Karma TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 85 },
  { id: "n5", tarih: "2026-12-07", ad: "Aralık AYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "ayt", dersler: [], toplamNet: 50 }
];

/* ---- 1) Takvim rozeti: yapıldı / toplam ---- */
const v = api.ayGridVerisi("2026-12-01");
const gun = (k) => v.hucreler.filter(x => x && x.key === k)[0];
const g1 = gun("2026-12-01"), g2 = gun("2026-12-02"), g3 = gun("2026-12-03");
t("Izgara: gün başına yapıldı / gelmedi sayıları",
  g1.yapildi === 2 && g1.gelmedi === 0 && g1.dersSayisi === 2 &&
  g2.yapildi === 0 && g2.gelmedi === 1 && g2.dersSayisi === 2 &&
  g3.yapildi === 1 && g3.gelmedi === 0 && g3.dersSayisi === 1,
  JSON.stringify({ g1, g2, g3 }));
api.ui.anchor = "2026-12-01";
const takvim = api.ayTakvimHTML();
t("Rozet metni 'yapıldı/toplam' (2/2 · 0/2 · 1/1)",
  takvim.includes(">2/2<") && takvim.includes(">0/2<") && takvim.includes(">1/1<"));
t("Renk tonu: tamamı yapıldı → yeşil, gelmedi var → kırmızı",
  /bg-emerald-500[^>]*>2\/2</.test(takvim) && /bg-rose-500[^>]*>0\/2</.test(takvim),
  (takvim.match(/bg-(rose|emerald|teal)-500/g) || []).join(","));
t("Rozet ipucu yapıldı/gelmedi/toplam sayılarını yazar",
  takvim.includes("2 yapıldı · 0 gelmedi · 2 ders") && takvim.includes("0 yapıldı · 1 gelmedi · 2 ders"));
t("Lejant: Yapıldı / Gelmedi var / Planlandı",
  takvim.includes(">Yapıldı<") && takvim.includes(">Gelmedi var<") && takvim.includes(">Planlandı<") && takvim.includes("yapıldı / toplam"));

/* ---- 2) Deneme istatistikleri ---- */
const oz = W.__dsOgrenciOzet("o1");
t("TYT: son 3 deneme ortalaması 90 · son denemeye göre -10 net",
  oz.tyt && oz.tyt.ortalama === 90 && oz.tyt.degisim === -10 && oz.tyt.son === 85 && oz.tyt.adet === 3,
  JSON.stringify(oz.tyt));
t("AYT ayrı hesaplanır: 2 deneme ortalaması 47 · değişim +6",
  oz.ayt && oz.ayt.ortalama === 47 && oz.ayt.degisim === 6 && oz.ayt.adet === 2,
  JSON.stringify(oz.ayt));
const tekOgr = W.__dsOgrenciOzet("o1");
DB.denemeler = DB.denemeler.filter(k => k.tur === "tyt").slice(-1);
const ozTek = W.__dsOgrenciOzet("o1");
t("Tek denemede değişim null (uydurma değer yok)",
  ozTek.ayt === null && ozTek.tyt.degisim === null && ozTek.tyt.ortalama === 85,
  JSON.stringify(ozTek.tyt));
DB.denemeler = [
  { id: "n1", tarih: "2026-11-20", ad: "Kasım AYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "ayt", dersler: [], toplamNet: 44 },
  { id: "n2", tarih: "2026-12-04", ad: "3D TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 90 },
  { id: "n3", tarih: "2026-12-06", ad: "Bilgi TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 95 },
  { id: "n4", tarih: "2026-12-08", ad: "Karma TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 85 },
  { id: "n5", tarih: "2026-12-07", ad: "Aralık AYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "ayt", dersler: [], toplamNet: 50 }
];
const detay = W.__dsOgrenciBolumHTML("o1");
t("Öğrenci detayında özet panel: Son 3 Ortalama + Son denemeye göre değişim",
  detay.includes("Son 3 Ortalama") && detay.includes("Son denemeye göre: -10 net") &&
  detay.includes("Son denemeye göre: +6 net") && detay.includes("Net Gelişim Grafiği"));

/* ---- 3) Aylık Veli Raporu ---- */
const rapor = api.ayRaporHTML("o1", "2026-12");
t("Aylık rapor: başlık + öğrenci + ay + katılım kartları",
  rapor.includes("Aylık Veli Raporu") && rapor.includes("Ali Veli") && rapor.includes("Aralık 2026") &&
  rapor.includes("YAPILDI") && rapor.includes("ÖĞRENCİ GELMEDİ") && rapor.includes("KATILIM ORANI") &&
  rapor.includes(">%75<"),
  JSON.stringify({ oran75: rapor.includes(">%75<"), ad: rapor.includes("Ali Veli"), ay: rapor.includes("Aralık 2026") }));
t("Aylık rapor takvimi: gün rozetleri ve katılım renkleri",
  rapor.includes(">2/2<") && rapor.includes(">0/2<") && rapor.includes("#fff1f2") && rapor.includes("#ecfdf5") &&
  rapor.includes(">PZT<") && rapor.includes(">PAZ<"));
const raporDeneme = rapor.slice(rapor.indexOf("Deneme Sınavları"));
t("Aylık rapor: yalnız o ayki deneme netleri",
  raporDeneme.includes("3D TYT") && raporDeneme.includes("Karma TYT") && raporDeneme.includes(">85<") &&
  !raporDeneme.includes("Kasım AYT"),
  "ay dışı kayıt sızdı mı");
t("Aylık rapor: son 3 ortalama ve değişim satırı",
  rapor.includes("son 3 ortalama") && rapor.includes("-10 net") && rapor.includes("+6 net"));
const bosAy = api.ayRaporHTML("o1", "2025-01");
t("Aylık rapor: boş ayda deneme yok mesajı ve sıfır katılım",
  bosAy.includes("Bu ay deneme kaydı yok.") && bosAy.includes(">%0<"));

/* ---- 4) Rapor akışı (seçici + PNG/PDF) ---- */
api.renderDersler();
const ozetEkran = typeof W.__veliOzetleriEkran === "function" ? W.__veliOzetleriEkran() : "";
const takipSrc = readFileSync("takip-sistem.js", "utf8");
t("Veli Özetleri alt sekmesinde 'Aylık Veli Raporu' + PNG penceresinde ay seçici çubuğu",
  typeof W.__veliOzetleriEkran === "function" && ozetEkran.includes("ayRaporAc()") && ozetEkran.includes("Aylık Veli Raporu") &&
  !reg["derslerBolum"].innerHTML.includes("ayRaporAc()") && !reg["derslerBolum"].innerHTML.includes("veliHaftaAc()") &&
  html.includes('data-alt="veli"') && html.includes("Veli Özetleri") &&
  takipSrc.includes('alt === "veli"') && html.includes('id="ayRaporBar"'));
api.ui.ayRaporOgr = "o1"; api.ui.ayRaporAy = "2026-12";
api.ayRaporCiz();
t("Seçici çubuğu: öğrenci seçimi + ay gezinme + Yazdır/PDF",
  reg["ayRaporBar"].innerHTML.includes("ayRaporSec('ogr'") && reg["ayRaporBar"].innerHTML.includes("ayRaporSec('ay'") &&
  reg["ayRaporBar"].innerHTML.includes("Yazdır / PDF") && reg["pngRapor"].innerHTML.includes("Aralık 2026"));
api.ayRaporSec("ay", -1);
t("Önceki ay: rapor Kasım 2026'ya geçer ve yeniden çizilir",
  api.ui.ayRaporAy === "2026-11" && reg["pngRapor"].innerHTML.includes("Kasım 2026"),
  api.ui.ayRaporAy);
api.ayRaporYazdir();
t("PDF: ayrı yazdırma penceresi açılır ve print çağrılır",
  pngYazdirildi === 1 && printCagrildi === 1 && /w\.print\(\)/.test(appSrc));

/* ---- 5) Aynalar + süit kaydı ---- */
const appKopya = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
const htmlKopya = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
t("Ayna kopyalar: rozet + istatistik + aylık rapor üç kopyada",
  appKopya.every(s => s.includes("function ayRaporHTML(") && s.includes("ayRaporYazdir")) &&
  htmlKopya.every(s => s.includes("__dsOgrenciOzet") && s.includes('id="ayRaporBar"')));
const tm = readFileSync("test.mjs", "utf8");
t("ks-veli-raporu.mjs test.mjs'te tam 1 kez", (tm.match(/ks-veli-raporu\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
