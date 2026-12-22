let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 20) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-aylik-takvim.mjs kosan=" + __kosan + " beklenen=20"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-aylik-takvim.mjs:" + __kosan + ":20"); } });
/* ks-aylik-takvim.mjs — AYLIK-TAKVIM + DENEME-DETAY regresyon süiti.
   Kapsam: görünüm değiştirici (Haftalık | Aylık) · Pzt başlangıçlı 7 kolonlu ızgara ·
   gün kutusunda planlı ders rozeti (iptal/başka dönem sayılmaz) · bugün vurgusu ·
   önceki/sonraki ay · güne tıklayınca o günün ders listesi · mobil kutu ölçüleri ·
   Öğrenci Detay › Deneme Sınavları (tablo + Net Gelişim Grafiği entegrasyonu) ·
   üç kopya · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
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
  /* index.html takip IIFE'si .takip-alt-btn boşsa erken döner → sahte düğüm. */
  querySelectorAll() { return [el("sahte" + Math.random())]; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-aylik-takvim — Aylık Takvim + Öğrenci Detay › Deneme Sınavları ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, todayKey, navGit, takvimGorunum, takvimGunSec, ayGridVerisi, ayTakvimHTML, renderDersler, ogrenciDetayIcerikHTML, aktifDonemId };\n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
const DB = api.DB;
const D = api.aktifDonemId();
t("boot hatasız (app.js + index.html: takvim + deneme detayı)",
  typeof api.ayGridVerisi === "function" && typeof api.ayTakvimHTML === "function" &&
  typeof api.takvimGorunum === "function" && typeof api.takvimGunSec === "function" &&
  typeof W.__dsOgrenciBolumHTML === "function" && typeof W.__dsOgrenciNetler === "function" &&
  typeof W.__dsOgrGrafikCiz === "function",
  JSON.stringify({ grid: typeof api.ayGridVerisi, html: typeof api.ayTakvimHTML, gorunum: typeof api.takvimGorunum, gun: typeof api.takvimGunSec, bolum: typeof W.__dsOgrenciBolumHTML, netler: typeof W.__dsOgrenciNetler, grafik: typeof W.__dsOgrGrafikCiz }));

/* ---- Kontrollü veri ---- */
DB.ogrenciler = [{ id: "o1", ad: "Ali Veli", sinif: "12-A" }];
DB.dersler = [
  { id: "d1", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-05", saat: "15:30", durum: "planlandi", donemId: D },
  { id: "d2", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "fiz", tarih: "2026-12-05", saat: "16:20", durum: "planlandi", donemId: D },
  { id: "d3", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "kim", tarih: "2026-12-11", saat: "10:30", durum: "iptal", donemId: D },
  { id: "d4", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-06", saat: "09:40", durum: "planlandi", donemId: "donem-2099-2100" }
];

/* ---- 1) Görünüm değiştirici ---- */
api.renderDersler();
const bolum = reg["derslerBolum"].innerHTML;
t("Görünüm değiştirici: 'Haftalık Görünüm' | 'Aylık Görünüm' butonları",
  bolum.includes("Haftalık Görünüm") && bolum.includes("Aylık Görünüm") &&
  bolum.includes("takvimGorunum('hafta')") && bolum.includes("takvimGorunum('ay')"));

/* ---- 2) Aylık ızgara verisi ---- */
const v = api.ayGridVerisi("2026-12-01");
api.takvimGorunum("ay");
t("Aylık görünüm: 7 kolonlu ızgara (Pzt-Paz başlıkları)",
  api.ui.filtre === "ay" &&
  reg["derslerBolum"].innerHTML.includes("grid-cols-7") &&
  ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].every(g => reg["derslerBolum"].innerHTML.includes(">" + g + "<")),
  "filtre=" + api.ui.filtre);
t("Aralık 2026: 31 gün · 1 Aralık Salı → Pzt kolonunda 1 boşluk · 35 hücre",
  v.hucreler.length === 35 && v.hucreler[0] === null &&
  v.hucreler[1].key === "2026-12-01" && v.hucreler[31].key === "2026-12-31" &&
  v.hucreler.slice(32).every(x => x === null),
  JSON.stringify({ uzunluk: v.hucreler.length, ilk: v.hucreler[1] && v.hucreler[1].key }));

/* ---- 3) Gün kutusundaki rozet ---- */
const besAralik = v.hucreler.filter(x => x && x.key === "2026-12-05")[0];
const onbirAralik = v.hucreler.filter(x => x && x.key === "2026-12-11")[0];
const altiAralik = v.hucreler.filter(x => x && x.key === "2026-12-06")[0];
t("Gün kutusunda planlı birebir ders sayısı rozeti (5 Aralık → 2)",
  besAralik && besAralik.dersSayisi === 2, besAralik && String(besAralik.dersSayisi));
t("İptal ders ve başka dönemin dersi rozete girmez",
  onbirAralik && onbirAralik.dersSayisi === 0 && altiAralik && altiAralik.dersSayisi === 0,
  JSON.stringify({ iptal: onbirAralik && onbirAralik.dersSayisi, eskiDonem: altiAralik && altiAralik.dersSayisi }));

/* ---- 4) Bugün vurgusu ---- */
const bugun = api.todayKey();
const bugunHucre = api.ayGridVerisi(bugun).hucreler.filter(x => x && x.bugun)[0];
api.ui.anchor = bugun;
const takvimHTML = api.ayTakvimHTML();
t("Bugünün tarihi takvimde özel renkle vurgulanır (teal halka)",
  bugunHucre && bugunHucre.key === bugun && takvimHTML.includes("ring-teal-300") && takvimHTML.includes("bg-teal-50"),
  bugunHucre && bugunHucre.key);

/* ---- 5) Önceki / sonraki ay ---- */
t("Takvimin üstünde önceki/sonraki ay butonları",
  reg["derslerBolum"].innerHTML.includes("navGit(-1)") && reg["derslerBolum"].innerHTML.includes("navGit(1)"));
/* TARIH-BAGIMSIZ: ay geçişi sabit bir aydan sınanır (gerçek bugünün ayına bağlı kalmasın). */
api.ui.anchor = "2026-12-01";
api.navGit(1);
const sonrakiAy = api.ayGridVerisi(api.ui.anchor);
t("Sonraki ay butonu: Ocak 2027 ızgarasına geçer",
  api.ui.anchor === "2027-01-01" && sonrakiAy.ayAdi === "Ocak" && sonrakiAy.yil === 2027,
  api.ui.anchor + " · " + sonrakiAy.ayAdi + " " + sonrakiAy.yil);
api.navGit(-1);

/* ---- 6) Güne tıklama → o günün ders listesi ---- */
api.takvimGunSec("2026-12-05");
const gunHTML = reg["derslerBolum"].innerHTML;
t("Güne tıklayınca o günün ders listesi açılır (gun filtresi + günlük tablo)",
  api.ui.filtre === "gun" && api.ui.anchor === "2026-12-05" &&
  (gunHTML.includes("05.12.2026") || gunHTML.includes("5 Aralık 2026")),
  "filtre=" + api.ui.filtre + " anchor=" + api.ui.anchor);
t("Gün görünümünden aylık görünüme dönüş aynı ayı korur",
  api.ayGridVerisi("2026-12-05").yil === 2026 && api.ayGridVerisi("2026-12-05").ay === 11 &&
  (api.takvimGorunum("ay"), api.ui.filtre === "ay" && api.ui.anchor === "2026-12-01"),
  "anchor=" + api.ui.anchor);

/* ---- 7) Mobil uyum ---- */
t("Mobil: ızgara taşmaz — 7 kolon + kutu ölçüsü küçülür (min-h 40px → 62px sm)",
  /grid grid-cols-7 gap-0\.5 sm:gap-1\.5/.test(takvimHTML) &&
  takvimHTML.includes("min-h-[40px] sm:min-h-[62px]") && !takvimHTML.includes("overflow-x-auto\"><div class=\"grid-cols-7"));

/* ---- 8) Öğrenci Detay › Deneme Sınavları ---- */
api.DB.denemeler = [
  { id: "n1", tarih: "2026-11-20", ad: "3D TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 60 },
  { id: "n2", tarih: "2026-12-04", ad: "Bilgi AYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "ayt", dersler: [], toplamNet: 44.5 },
  { id: "n3", tarih: "2026-12-01", ad: "Başka Öğrenci TYT", ogrenciId: "o2", ogrenciAd: "Zeynep A", tur: "tyt", dersler: [], toplamNet: 90 }
];
const detayBolum = W.__dsOgrenciBolumHTML("o1");
t("Öğrenci Detay: 'Deneme Sınavları' bölümü + tablo başlıkları",
  detayBolum.includes("Deneme Sınavları") &&
  ["Tarih", "Sınav Adı", "Tür", "Toplam Net"].every(b => detayBolum.includes(">" + b + "</th>")) &&
  detayBolum.includes("2 kayıt · TYT 1 · AYT 1"));
const netler = W.__dsOgrenciNetler("o1");
t("Öğrenci Detay: yalnız o öğrencinin deneme netleri, en yeni önce",
  netler.length === 2 && netler[0].id === "n2" && netler[1].id === "n1" &&
  netler[0].net === 44.5 && netler[1].net === 60,
  JSON.stringify(netler.map(k => k.id + ":" + k.net)));
const grafikSrc = html.slice(html.indexOf("window.__dsOgrGrafikCiz"), html.indexOf("window.__dsGrafikSec"));
t("Öğrenci Detay: Net Gelişim Grafiği (Chart.js line · TYT/AYT serileri · tembel yükleme)",
  detayBolum.includes('id="__dsOgrGrafik"') && detayBolum.includes("Net Gelişim Grafiği") &&
  /type: "line"/.test(grafikSrc) && /label: "TYT"/.test(grafikSrc) && /label: "AYT"/.test(grafikSrc) &&
  /__libYukle\("chart"\)/.test(grafikSrc),
  String(grafikSrc.length));
const bos = W.__dsOgrenciBolumHTML("o9");
t("Öğrenci Detay: denemesi olmayan öğrencide boş mesaj ve grafik yok",
  bos.includes("Bu öğrencinin deneme kaydı yok.") && !bos.includes("__dsOgrGrafik"));

/* ---- 9) app.js entegrasyonu ---- */
const icerik = api.ogrenciDetayIcerikHTML("o1");
t("ogrenciDetayIcerikHTML: deneme bölümünü içerir",
  icerik.includes("Deneme Sınavları") && icerik.includes("Birebir Ders Geçmişi"));
t("ogrenciDetayAc: grafiği modal açıldıktan sonra çizer",
  /__dsOgrGrafikCiz\(o\.id\)/.test(appSrc) && /modalAcildi\("ogrenciDetayModal"\)/.test(appSrc));

/* ---- 10) Aynalar + süit kaydı ---- */
const htmlKopya = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
const appKopya = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
t("Ayna kopyalar: aylık takvim + öğrenci detay deneme bölümü üç kopyada",
  htmlKopya.every(s => s.includes("__dsOgrenciBolumHTML") && s.includes("Net Gelişim Grafiği")) &&
  appKopya.every(s => s.includes("ayTakvimHTML") && s.includes("takvimGunSec") && s.includes("__dsOgrenciBolumHTML")));
const tm = readFileSync("test.mjs", "utf8");
t("ks-aylik-takvim.mjs test.mjs'te tam 1 kez", (tm.match(/ks-aylik-takvim\.mjs/g) || []).length === 1);
/* TARIH-BAGIMSIZ: ay geçişi testi yukarıda sabit anchor (2026-12-01) ile koşar. */

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
