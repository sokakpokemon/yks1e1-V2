let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 27) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-rp-ders-filtre.mjs kosan=" + __kosan + " beklenen=27"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-rp-ders-filtre.mjs:" + __kosan + ":27"); } });
/* ks-rp-ders-filtre.mjs — RP-DERS-FILTRE regresyon süiti.
   Kapsam: Rapor Merkezi › Ders Listesi:
   a) Hızlı tarih aralığı çipleri (Bu hafta/Bu ay/Son 30 gün/Geçen hafta/Geçen ay):
      hafta başı Pazartesi, bugün todayKey(); çip → Başlangıç/Bitiş dolar + liste filtrelenir + vurgu;
      elle tarih değişince vurgu kalkar; ters aralıkta toast uyarısı + filtre uygulanmaz;
      Filtreleri Temizle tüm çipleri + tarih inputlarını sıfırlar; Pazar/Pazartesi, ay başı/sonu, artık gün.
   b) Ders/Branş filtresi (#rpDers): DB ders + öğretmen branş kaynaklarından tekrarsız alfabetik;
      trNormalize eşleşme; liste daraltma; diğer filtrelerle AND; istatistik + CSV aynı çıktı;
      Tüm dersler + Filtreleri Temizle. Tarih hesabı sabit tarihle koşturulur (tarih matrisi uyumlu). */
import { readFileSync } from "node:fs";

const GercekDate = Date;
function tarihSabitle(iso) {
  const sabit = new GercekDate(iso);
  function SahteDate(...a) {
    if (!new.target) return new GercekDate(sabit.getTime()).toString();
    if (!a.length) return new GercekDate(sabit.getTime());
    return new GercekDate(...a);
  }
  SahteDate.prototype = GercekDate.prototype;
  SahteDate.now = () => sabit.getTime();
  SahteDate.parse = GercekDate.parse;
  SahteDate.UTC = GercekDate.UTC;
  globalThis.Date = SahteDate;
}
tarihSabitle("2026-12-23T12:00:00"); /* Çarşamba */

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
const docListeners = {};
const yaratilanlar = [];
globalThis.tailwind = {};
function createEl(id) {
  const attrs = {};
  const cls = new Set();
  return {
    id, value: "", textContent: "", innerHTML: "", options: [], style: {}, dataset: {}, files: null,
    classList: {
      add(c) { cls.add(c); }, remove(c) { cls.delete(c); },
      toggle(c, f) { if (f === undefined) { if (cls.has(c)) cls.delete(c); else cls.add(c); } else if (f) cls.add(c); else cls.delete(c); },
      contains(c) { return cls.has(c); }
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k); },
    addEventListener() {}, removeEventListener() {}, appendChild() {}, remove() {}, focus() {},
    click() {}, scrollIntoView() {}, select() {}, setSelectionRange() {},
    getContext() { return null; }, querySelectorAll() { return []; }, querySelector() { return null; }, contains() { return false; }
  };
}
const reg = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
global.document = {
  getElementById: (id) => (reg[id] || (reg[id] = createEl(id))),
  addEventListener(type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); },
  removeEventListener() {}, createElement: () => { const el = createEl("anon"); yaratilanlar.push(el); return el; },
  body: { appendChild() {}, removeChild() {} }, querySelector() { return null; }, querySelectorAll() { return []; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const EXPORTS = "{ db: () => DB, ekran: () => window.__rpEkran(), durum: () => window.__rpDurum, aktifDonemId }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (app.js + hızlı tarih çipi + ders filtresi yüzeyi)",
    typeof api.ekran === "function" && typeof global.window.__rpHizli === "function" && typeof global.window.__rpFiltre === "function");
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  throw e;
}
const W = global.window, DB = api.db(), D = api.aktifDonemId(), RP = api.durum();

DB.ogrenciler = [
  { id: "o1", ad: "Ahmet Yıldız", sinif: "11EA1", numara: "001", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o2", ad: "Ayşe Demir", sinif: "12-B", numara: "002", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o3", ad: "Mehmet Kaya", sinif: "11EA1", numara: "123", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o4", ad: "Zeynep Çelik", sinif: "10-A", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" }
];
DB.ogretmenler = [
  { id: "t1", ad: "Selina Kutlu", brans: "mat" },
  { id: "t2", ad: "Veli Hoca", brans: "fiz" },
  { id: "t3", ad: "Ali Hoca", brans: "kim" },
  { id: "t4", ad: "Türkçe Hoca", brans: "turkce" },
  { id: "t5", ad: "MAT Tekrar", brans: "MAT" },
  { id: "t6", ad: "Geo Hoca", brans: "geometri" }
];
const ders = (id, ogr, ogrAd, ogrT, ogrTAd, dersId, dersAd, tarih, katilim) => {
  const x = { id, ogrenciId: ogr, ogrenciAd: ogrAd, ogretmenId: ogrT, ogretmenAd: ogrTAd, tarih, saat: "15:30", durum: "tamamlandi", katilimDurumu: katilim, donemId: D };
  if (dersId) x.dersId = dersId;
  if (dersAd) x.dersAd = dersAd;
  return x;
};
DB.dersler = [
  ders("d1", "o1", "Ahmet Yıldız", "t1", "Selina Kutlu", "mat", "", "2026-12-14", "yapildi"),
  ders("d2", "o3", "Mehmet Kaya", "t2", "Veli Hoca", "fiz", "", "2026-12-15", "yapildi"),
  ders("d3", "o3", "Mehmet Kaya", "t2", "Veli Hoca", "fiz", "", "2026-12-16", "katilmadi"),
  ders("d4", "o2", "Ayşe Demir", "t1", "Selina Kutlu", "mat", "", "2026-12-17", "yapildi"),
  ders("d5", "o1", "Ahmet Yıldız", "t3", "Ali Hoca", "kim", "", "2026-12-18", "yapildi"),
  ders("d6", "o2", "Ayşe Demir", "t4", "Türkçe Hoca", "tur", "", "2026-12-19", "yapildi"),
  ders("d7", "o4", "Zeynep Çelik", "t2", "Veli Hoca", "fiz", "", "2026-12-20", "yapildi"),
  ders("d8", "o1", "Ahmet Yıldız", "t1", "Selina Kutlu", "mat", "", "2026-12-21", "yapildi"),
  ders("d9", "o1", "Ahmet Yıldız", "t1", "Selina Kutlu", "", "Matematik", "2026-12-22", "yapildi")
];
DB.odevler = []; DB.denemeler = [];
RP.bolum = "liste"; RP.ogrenci = ""; RP.ogretmen = ""; RP.durum = "yapilan"; RP.bas = ""; RP.bit = ""; RP.sinif = "";
RP.ders = ""; RP.ogrArama = ""; RP.ogrAcik = false; RP.ogrtArama = ""; RP.ogrtAcik = false;

function satirSay(h) { const m = h.match(/<tbody>([\s\S]*?)<\/tbody>/); return m ? (m[1].match(/<tr\b/g) || []).length : 0; }
function tbody(h) { const m = h.match(/<tbody>([\s\S]*?)<\/tbody>/); return m ? m[1] : ""; }
function inputDeger(h, id) { const m = h.match(new RegExp('id="' + id + '"[^>]*value="([^"]*)"')); return m ? m[1] : null; }
function chipTag(h, k) { const m = h.match(new RegExp('<button[^>]*data-rp-hizli="' + k + '"[^>]*>')); return m ? m[0] : ""; }
function chipAktif(h, k) { const s = chipTag(h, k); return s.includes('aria-pressed="true"') && s.includes("bg-teal-500"); }
function chipEtiket(h, k) { const m = h.match(new RegExp('data-rp-hizli="' + k + '"[^>]*>([^<]*)<\\/button>')); return m ? m[1] : ""; }
function dersSecenekleri(h) {
  const m = h.match(/<select id="rpDers"[\s\S]*?<\/select>/);
  const s = m ? m[0] : "";
  return [...s.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].map(x => [x[1], x[2]]);
}
function hizli(h, k) { W.__rpHizli(k); return W.__rpEkran(); }

/* ---- 1) Markup sözleşmesi ---- */
let h0 = W.__rpEkran();
t("mevcut filtreler korunur + Ders seçici (dropdown) eklendi",
  h0.includes('id="rpOgrArama"') && h0.includes('<select id="rpSinif"') && h0.includes('id="rpOgrtArama"') && h0.includes('<select id="rpDurum"') &&
  h0.includes('id="rpBas" type="date"') && h0.includes('id="rpBit" type="date"') && h0.includes('<select id="rpDers"') &&
  h0.includes('for="rpDers"') && h0.includes("window.__rpFiltre('ders',this.value)") && h0.includes("Tüm dersler"));
const sec0 = dersSecenekleri(h0);
t("Ders seçenekleri DB ders + öğretmen branşından tekrarsız ve alfabetik (Fizik·Geometri·Kimya·Matematik·Türkçe)",
  sec0.map(x => x[0]).join(",") === ",fiz,geo,kim,mat,tur" && sec0.map(x => x[1]).join(",") === "Tüm dersler,Fizik,Geometri,Kimya,Matematik,Türkçe",
  JSON.stringify(sec0));
t("hızlı tarih çipleri: 5 çip (Bu hafta · Bu ay · Son 30 gün · Geçen hafta · Geçen ay), başlangıçta hiçbiri basılı değil",
  h0.includes('id="rpHizliTarih"') && h0.includes('role="group"') && h0.includes('aria-label="Hızlı tarih aralığı"') &&
  ["bu-hafta", "bu-ay", "son-30", "gecen-hafta", "gecen-ay"].every(k => chipEtiket(h0, k) && !chipAktif(h0, k)) &&
  chipEtiket(h0, "bu-hafta") === "Bu hafta" && chipEtiket(h0, "bu-ay") === "Bu ay" && chipEtiket(h0, "son-30") === "Son 30 gün" &&
  chipEtiket(h0, "gecen-hafta") === "Geçen hafta" && chipEtiket(h0, "gecen-ay") === "Geçen ay");

/* ---- 2) Hızlı tarih çipleri: Çarşamba 2026-12-23 ---- */
let h = hizli(h0, "bu-hafta");
t("Bu hafta (Çarşamba): Pazartesi–Pazar doldurur (2026-12-21..2026-12-27), liste anında filtrelenir (2 kayıt)",
  RP.bas === "2026-12-21" && RP.bit === "2026-12-27" && inputDeger(h, "rpBas") === "2026-12-21" && inputDeger(h, "rpBit") === "2026-12-27" &&
  satirSay(h) === 2 && tbody(h).includes("Ahmet Yıldız") && !tbody(h).includes("Mehmet Kaya") && h.includes("2 kayıt"),
  RP.bas + ".." + RP.bit + " satir=" + satirSay(h));
t("seçili çip görsel olarak vurgulanır (Bu hafta), diğerleri vurgusuz",
  chipAktif(h, "bu-hafta") && ["bu-ay", "son-30", "gecen-hafta", "gecen-ay"].every(k => !chipAktif(h, k) && chipTag(h, k).includes("bg-white")));
h = hizli(h, "bu-ay");
t("Bu ay: ayın 1'i–son günü (2026-12-01..2026-12-31), 9 kayıt; vurgu Bu ay'a geçer",
  RP.bas === "2026-12-01" && RP.bit === "2026-12-31" && inputDeger(h, "rpBas") === "2026-12-01" && inputDeger(h, "rpBit") === "2026-12-31" &&
  satirSay(h) === 9 && h.includes("9 kayıt") && chipAktif(h, "bu-ay") && !chipAktif(h, "bu-hafta"),
  RP.bas + ".." + RP.bit + " satir=" + satirSay(h));
h = hizli(h, "son-30");
t("Son 30 gün: bugünden 30 gün önce–bugün (2026-11-23..2026-12-23), vurgu Son 30 gün'de",
  RP.bas === "2026-11-23" && RP.bit === "2026-12-23" && inputDeger(h, "rpBas") === "2026-11-23" && inputDeger(h, "rpBit") === "2026-12-23" &&
  satirSay(h) === 9 && chipAktif(h, "son-30") && !chipAktif(h, "bu-ay"),
  RP.bas + ".." + RP.bit);
h = hizli(h, "bu-hafta");
W.__rpFiltre("bas", "2026-12-22");
h = W.__rpEkran();
t("tarih inputu elle değişince çip vurgusu kalkar (hiçbir çip basılı değil)",
  RP.bas === "2026-12-22" && RP.bit === "2026-12-27" && ["bu-hafta", "bu-ay", "son-30", "gecen-hafta", "gecen-ay"].every(k => !chipAktif(h, k)) &&
  inputDeger(h, "rpBas") === "2026-12-22" && satirSay(h) === 1,
  RP.bas + ".." + RP.bit + " satir=" + satirSay(h));
const toastOnce = yaratilanlar.length;
const gercekZamanlayici = global.setTimeout;
global.setTimeout = () => 0;
W.__rpFiltre("bas", "2026-12-28");
global.setTimeout = gercekZamanlayici;
const hTers = W.__rpEkran();
const toastVar = yaratilanlar.slice(toastOnce).some(e => String(e.innerHTML).includes("Başlangıç tarihi bitiş tarihinden sonra olamaz"));
t("ters aralıkta mevcut davranış korunur: toast uyarısı, filtre uygulanmaz (bas 2026-12-22 kalır)",
  toastVar && RP.bas === "2026-12-22" && RP.bit === "2026-12-27" && inputDeger(hTers, "rpBas") === "2026-12-22",
  "toast=" + toastVar + " bas=" + RP.bas);
W.__rpHizli("bu-ay");
W.__rpFiltre("ders", "mat");
const hTemizOncesi = W.__rpEkran();
W.__rpTemizle();
const hTemiz = W.__rpEkran();
t("Filtreleri Temizle tüm çipleri, tarih inputlarını ve Ders filtresini sıfırlar",
  hTemizOncesi.includes("4 kayıt") && chipAktif(hTemizOncesi, "bu-ay") &&
  RP.bas === "" && RP.bit === "" && RP.ders === "" && inputDeger(hTemiz, "rpBas") === "" && inputDeger(hTemiz, "rpBit") === "" &&
  ["bu-hafta", "bu-ay", "son-30", "gecen-hafta", "gecen-ay"].every(k => !chipAktif(hTemiz, k)) && satirSay(hTemiz) === 9 && hTemiz.includes("9 kayıt"),
  "satir=" + satirSay(hTemiz) + " ders=" + JSON.stringify(RP.ders));

/* ---- 3) Pazar / Pazartesi ---- */
tarihSabitle("2026-12-27T12:00:00"); /* Pazar */
h = hizli(h0, "bu-hafta");
const pazarBuHafta = RP.bas === "2026-12-21" && RP.bit === "2026-12-27" && inputDeger(h, "rpBas") === "2026-12-21" && inputDeger(h, "rpBit") === "2026-12-27" && satirSay(h) === 2;
h = hizli(h0, "gecen-hafta");
t("Pazar günü: Bu hafta yine Pazartesi başlar (21–27); Geçen hafta 14–20 Aralık → 7 kayıt + vurgu",
  pazarBuHafta && RP.bas === "2026-12-14" && RP.bit === "2026-12-20" && chipAktif(h, "gecen-hafta") && satirSay(h) === 7 && h.includes("7 kayıt"),
  RP.bas + ".." + RP.bit + " satir=" + satirSay(h));
tarihSabitle("2026-12-28T12:00:00"); /* Pazartesi */
h = hizli(h0, "bu-hafta");
const pztHafta = RP.bas === "2026-12-28" && RP.bit === "2027-01-03" && inputDeger(h, "rpBas") === "2026-12-28" && inputDeger(h, "rpBit") === "2027-01-03" && satirSay(h) === 0 && h.includes("Bu filtrelerle eşleşen ders yok");
h = hizli(h0, "gecen-hafta");
t("Pazartesi günü: Bu hafta 28 Aralık–3 Ocak (yıl geçişi, 0 kayıt); Geçen hafta 21–27 Aralık → 2 kayıt",
  pztHafta && RP.bas === "2026-12-21" && RP.bit === "2026-12-27" && satirSay(h) === 2,
  RP.bas + ".." + RP.bit + " satir=" + satirSay(h));

/* ---- 4) Ay başı / ay sonu / artık gün ---- */
tarihSabitle("2026-12-31T12:00:00"); /* Ay sonu + yıl sonu */
const aralik31 = (() => {
  const ay = W.__rpHizli("bu-ay"); void ay;
  const r1 = { bas: RP.bas, bit: RP.bit };
  W.__rpHizli("gecen-ay");
  const r2 = { bas: RP.bas, bit: RP.bit };
  W.__rpHizli("son-30");
  const r3 = { bas: RP.bas, bit: RP.bit };
  return [r1, r2, r3];
})();
t("Ay sonu (31 Aralık): Bu ay 01–31 Aralık · Geçen ay 01–30 Kasım · Son 30 gün 01–31 Aralık",
  aralik31[0].bas === "2026-12-01" && aralik31[0].bit === "2026-12-31" &&
  aralik31[1].bas === "2026-11-01" && aralik31[1].bit === "2026-11-30" &&
  aralik31[2].bas === "2026-12-01" && aralik31[2].bit === "2026-12-31",
  JSON.stringify(aralik31));
tarihSabitle("2027-01-01T12:00:00"); /* Yıl başı */
h = hizli(h0, "bu-ay");
const ocakBas = RP.bas === "2027-01-01" && RP.bit === "2027-01-31" && satirSay(h) === 0;
h = hizli(h0, "gecen-ay");
t("Ay başı (1 Ocak): Bu ay 01–31 Ocak (0 kayıt); Geçen ay 01–31 Aralık (9 kayıt) + vurgu",
  ocakBas && RP.bas === "2026-12-01" && RP.bit === "2026-12-31" && chipAktif(h, "gecen-ay") && satirSay(h) === 9,
  RP.bas + ".." + RP.bit + " satir=" + satirSay(h));
tarihSabitle("2028-02-29T12:00:00"); /* Artık gün */
W.__rpHizli("bu-ay");
const subBas = RP.bas, subBit = RP.bit;
W.__rpHizli("gecen-ay");
t("Artık gün (29 Şubat 2028): Bu ay 01–29 Şubat · Geçen ay 01–31 Ocak",
  subBas === "2028-02-01" && subBit === "2028-02-29" && RP.bas === "2028-01-01" && RP.bit === "2028-01-31",
  subBas + ".." + subBit + " | " + RP.bas + ".." + RP.bit);
tarihSabitle("2026-12-23T12:00:00"); /* Çarşamba — ders filtresi bölümü için geri dön */
W.__rpTemizle();
h0 = W.__rpEkran();

/* ---- 5) Ders / Branş filtresi ---- */
W.__rpFiltre("ders", "mat");
h = W.__rpEkran();
t("Ders filtresi listeyi daraltır (Matematik → 4 kayıt · 4 satır; Fizik/Kimya/Türkçe ve Mehmet yok)",
  RP.ders === "mat" && satirSay(h) === 4 && h.includes("4 kayıt") && tbody(h).includes("Matematik") &&
  !tbody(h).includes("Fizik") && !tbody(h).includes("Kimya") && !tbody(h).includes("Türkçe") && !tbody(h).includes("Mehmet Kaya"),
  "satir=" + satirSay(h));
t("trNormalize ders eşleşmesi: yalnız dersAd='Matematik' olan kayıt (22.12.2026) da filtreye girer",
  tbody(h).includes("22.12.2026") && tbody(h).includes("Selina Kutlu"));
W.__rpFiltre("ogrenci", "o2");
h = W.__rpEkran();
t("Ders + Öğrenci AND: Matematik + Ayşe → 1 kayıt; diğer öğrenciler yok",
  satirSay(h) === 1 && h.includes("1 kayıt") && tbody(h).includes("Ayşe Demir") && !tbody(h).includes("Ahmet Yıldız"), "satir=" + satirSay(h));
W.__rpFiltre("ogrenci", "");
W.__rpFiltre("sinif", "12-B");
const hDersSinif = W.__rpEkran();
W.__rpFiltre("sinif", "10-A");
const hDersSinifBos = W.__rpEkran();
t("Ders + Sınıf AND: Matematik + 12-B → 1 kayıt · 10-A → 0 kayıt + boş mesaj",
  satirSay(hDersSinif) === 1 && tbody(hDersSinif).includes("Ayşe Demir") &&
  satirSay(hDersSinifBos) === 0 && hDersSinifBos.includes("Bu filtrelerle eşleşen ders yok"),
  "12B=" + satirSay(hDersSinif) + " 10A=" + satirSay(hDersSinifBos));
W.__rpFiltre("sinif", ""); W.__rpFiltre("ders", "fiz");
const hFiz = W.__rpEkran();
W.__rpFiltre("durum", "gelmedi");
const hFizGelmedi = W.__rpEkran();
t("Ders + Durum AND: Fizik → 3 kayıt · Fizik + Öğrenci Gelmedi → 1 kayıt (16.12.2026)",
  satirSay(hFiz) === 3 && satirSay(hFizGelmedi) === 1 && tbody(hFizGelmedi).includes("16.12.2026") && !tbody(hFizGelmedi).includes("15.12.2026"),
  "fiz=" + satirSay(hFiz) + " gelmedi=" + satirSay(hFizGelmedi));
W.__rpFiltre("durum", "yapilan"); W.__rpFiltre("ders", "geo");
h = W.__rpEkran();
t("Dersi olmayan branş (Geometri, öğretmen branşından) seçilince 0 kayıt + boş mesaj",
  RP.ders === "geo" && satirSay(h) === 0 && h.includes("Bu filtrelerle eşleşen ders yok") && h.includes("0 kayıt"), "satir=" + satirSay(h));
W.__rpFiltre("ders", "mat");
h = W.__rpEkran();
const ogrtStat = (h.match(/data-rp-stat="ogretmen"[\s\S]*?data-rp-stat="ogrenci"/) || [""])[0];
const ogrStat = h.slice(h.indexOf('data-rp-stat="ogrenci"'));
t("istatistik kartları seçili ders filtresine göre (Öğretmen: Selina 4 ders · Öğrenci: Ahmet 3 + Ayşe 1)",
  ogrtStat.includes("Selina Kutlu") && ogrtStat.includes("4 ders") && !ogrtStat.includes("Veli Hoca") && !ogrtStat.includes("Ali Hoca") &&
  ogrStat.includes("Ahmet Yıldız") && ogrStat.includes("3 ders") && ogrStat.includes("Ayşe Demir") && ogrStat.includes("1 ders") && !ogrStat.includes("Mehmet Kaya"),
  ogrtStat.slice(0, 120));
let csvIcerik = "";
const eskiBlob = global.Blob, eskiURL = global.URL;
global.Blob = function (parts) { csvIcerik = (parts || []).map(String).join(""); };
global.URL = { createObjectURL: () => "blob:test", revokeObjectURL() {} };
W.__rpCsvIndir();
global.Blob = eskiBlob; global.URL = eskiURL;
const csvSatir = csvIcerik.split(/\r?\n/).map(s => s.replace(/^\uFEFF/, "").trim()).filter(Boolean);
t("CSV İndir ders filtresiyle aynı çıktı (başlık + 4 Matematik satırı; Ahmet 3 kez; Fizik/Kimya yok)",
  csvSatir.length === 5 && (csvIcerik.match(/Ahmet Yıldız/g) || []).length === 3 && (csvIcerik.match(/Selina Kutlu/g) || []).length === 4 &&
  !csvIcerik.includes("Fizik") && !csvIcerik.includes("Kimya"),
  "satir=" + csvSatir.length);
W.__rpFiltre("ogrenci", "o1");
csvIcerik = "";
global.Blob = function (parts) { csvIcerik = (parts || []).map(String).join(""); };
global.URL = { createObjectURL: () => "blob:test", revokeObjectURL() {} };
W.__rpCsvIndir();
global.Blob = eskiBlob; global.URL = eskiURL;
const csvAnd = csvIcerik.split(/\r?\n/).map(s => s.replace(/^\uFEFF/, "").trim()).filter(Boolean);
t("CSV + AND: Matematik + Ahmet → başlık + 3 satır; Ayşe/Mehmet yok",
  csvAnd.length === 4 && (csvIcerik.match(/Ahmet Yıldız/g) || []).length === 3 && !csvIcerik.includes("Ayşe Demir") && !csvIcerik.includes("Mehmet Kaya"),
  "satir=" + csvAnd.length);
W.__rpFiltre("ogrenci", ""); W.__rpFiltre("ders", "");
h = W.__rpEkran();
t("'Tüm dersler' (value='') seçilince liste geri gelir (9 kayıt)",
  RP.ders === "" && satirSay(h) === 9 && h.includes("9 kayıt") && dersSecenekleri(h)[0][0] === "", "satir=" + satirSay(h));

/* ---- 6) Üç kopya + süit kaydı ---- */
const kopyalar = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
const tm = readFileSync("test.mjs", "utf8");
t("üç kopya app.js RP-DERS-FILTRE içerir + test.mjs'te tam 1 kez",
  kopyalar.every(s => s.includes("RP-DERS-FILTRE") && s.includes("window.__rpHizli") && s === appSrc) && (tm.match(/ks-rp-ders-filtre\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
