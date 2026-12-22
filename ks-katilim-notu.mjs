let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 37) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-katilim-notu.mjs kosan=" + __kosan + " beklenen=37"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-katilim-notu.mjs:" + __kosan + ":37"); } });
/* ks-katilim-notu.mjs — KATILIM-NOTU süiti.
   Kapsam: ders kaydı katilimNotu alanı + normalize varsayılanı · Gelmedi seçiminde not modalı ·
   not kaydetme/düzenleme/silme/atla · durum değişince not temizleme · satır göstergesi ·
   Rapor Merkezi Ders Listesi · CSV Açıklama sütunu · Özel Rapor · Öğrenci Detayı · Aylık Veli Raporu ·
   Devamsızlık oranı korunur · grup dersi ortak not · modal erişilebilirlik + üç kopya + süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const scripts = [appKaynak,
  ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
const docListeners = {};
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
const yaratilan = [];
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
global.document = {
  getElementById: (id) => (reg[id] || (reg[id] = createEl(id))),
  addEventListener(type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); },
  removeEventListener() {}, createElement: () => { const e = createEl("anon"); yaratilan.push(e); return e; }, body: { appendChild() {}, removeChild() {} },
  querySelector() { return null; }, querySelectorAll() { return []; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };
if (!globalThis.navigator) globalThis.navigator = {};

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const EXPORTS = "{ DB, ui, normalize, katilimNotu, durumBirlesik, durumBirlesikTik, katilimNotModalAc, katilimNotKaydet, katilimNotAtla, katilimNotKapat, katilimNotDersId: () => katilimNotDersId, renderDersler, ogrenciDetayIcerikHTML, ayRaporHTML, modalEscapeKapat, aktifDonemId, LS_KEY, csvParse, yenile }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (katilimNotu + not modalı yüzeyi)",
    typeof api.normalize === "function" && typeof api.katilimNotu === "function" &&
    typeof api.katilimNotModalAc === "function" && typeof api.katilimNotKaydet === "function" &&
    typeof api.katilimNotAtla === "function" && typeof api.katilimNotKapat === "function");
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}
const W = global.window, DB = api.DB, ui = api.ui, D = api.aktifDonemId();

DB.ogrenciler = [
  { id: "o1", ad: "Ali Veli", sinif: "11-A", tel: "", veliTel: "", anneTel: "", babaTel: "", numara: "" },
  { id: "o2", ad: "Zeynep Kaya", sinif: "11-A", tel: "", veliTel: "", anneTel: "", babaTel: "", numara: "" }
];
DB.ogretmenler = [{ id: "t1", ad: "Ayşe Hoca", brans: "MAT" }];
DB.istekler = [];
DB.odevler = [];
const OKUL = { ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenId: "t1", ogretmenAd: "Ayşe Hoca", dersId: "mat", donemId: D };
function kayitlarKur() {
  DB.dersler = [
    { id: "kn-gel", ...OKUL, tarih: "2026-12-14", saat: "15:30", kod: "8", durum: "iptal", katilimDurumu: "katilmadi", katilimNotu: "hastaydı" },
    { id: "kn-yap", ...OKUL, tarih: "2026-12-15", saat: "15:30", kod: "8", durum: "tamamlandi", katilimDurumu: "yapildi", katilimNotu: "" },
    { id: "kn-plan", ...OKUL, tarih: "2026-12-16", saat: "15:30", kod: "8", durum: "planlandi", katilimDurumu: null, katilimNotu: "" },
    { id: "kn-grup", ...OKUL, ogrenciIds: ["o2"], tarih: "2026-12-17", saat: "15:30", kod: "8", durum: "iptal", katilimDurumu: "katilmadi", katilimNotu: "grup notu" }
  ];
}
const bul = (id) => DB.dersler.find(l => l.id === id);
function csvIcerikAl(fn) {
  let icerik = "";
  const eskiBlob = global.Blob, eskiURL = global.URL;
  global.Blob = function (parts) { icerik = (parts || []).map(String).join(""); };
  global.URL = { createObjectURL: () => "blob:test", revokeObjectURL() {} };
  try { fn(); } finally { global.Blob = eskiBlob; global.URL = eskiURL; }
  return icerik;
}
const RP = W.__rpDurum;
kayitlarKur();

/* ---- 1) Veri modeli: normalize varsayılanı + yardımcı ---- */
console.log("1) Veri modeli:");
const nm = api.normalize({ dersler: [
  { id: "n1", ogrenciId: "o1", tarih: "2026-12-01" },
  { id: "n2", ogrenciId: "o1", tarih: "2026-12-02", katilimNotu: "mevcut not" },
  { id: "n3", ogrenciId: "o1", tarih: "2026-12-03", katilimNotu: 123 }
], ogrenciler: [], ogretmenler: [], istekler: [] });
t("normalize: katilimNotu eksik kayda \"\" varsayılanı ekler, mevcut notu korur",
  nm.dersler[0].katilimNotu === "" && nm.dersler[1].katilimNotu === "mevcut not");
t("normalize idempotent: ikinci normalize aynı sonucu verir (not korunur)",
  JSON.stringify(api.normalize(JSON.parse(JSON.stringify(nm)))) === JSON.stringify(nm));
t("normalize: sayısal katilimNotu string'e çevrilir",
  nm.dersler[2].katilimNotu === "123" && typeof nm.dersler[2].katilimNotu === "string");
t("katilimNotu(l): yoksa \"\", doluysa aynı string",
  api.katilimNotu({ id: "x" }) === "" && api.katilimNotu(null) === "" && api.katilimNotu({ katilimNotu: "hastaydı" }) === "hastaydı");

/* ---- 2) Gelmedi seçimi → durum hemen işaretlenir + not modalı açılır ---- */
console.log("2) Gelmedi + not modalı:");
api.durumBirlesikTik("kn-plan", "gelmedi");
t("Gelmedi: durum hemen işaretlenir (iptal + katilmadi)",
  bul("kn-plan").durum === "iptal" && bul("kn-plan").katilimDurumu === "katilmadi");
t("Gelmedi: not modalı açılır, başlık 'Öğrenci Gelmedi — Açıklama', input boş",
  !reg.katilimNotModal.classList.contains("hidden") &&
  html.includes('id="katilimNotBaslik" class="font-bold text-slate-900 text-[15px]">Öğrenci Gelmedi — Açıklama</h3>') &&
  reg.katilimNotInput.value === "" && api.katilimNotDersId() === "kn-plan");
reg.katilimNotInput.value = "   ";
api.katilimNotKaydet();
t("boş bırakılıp Kaydet: not boş kalır, modal kapanır",
  bul("kn-plan").katilimNotu === "" && reg.katilimNotModal.classList.contains("hidden"));
api.durumBirlesikTik("kn-plan", "gelmedi");
reg.katilimNotInput.value = "öğrenci rahatsızdı";
api.katilimNotKaydet();
t("Kaydet: not kayda yazılır, modal kapanır",
  bul("kn-plan").katilimNotu === "öğrenci rahatsızdı" && reg.katilimNotModal.classList.contains("hidden"));
t("Kaydet: localStorage arşivine yazılır + onay toast'ı",
  JSON.parse(store[api.LS_KEY]).dersler.find(l => l.id === "kn-plan").katilimNotu === "öğrenci rahatsızdı" &&
  yaratilan.some(e => e.innerHTML.includes("Açıklama kaydedildi.")));

/* ---- 3) Satır göstergesi + düzenleme/silme/atla ---- */
console.log("3) Satır göstergesi ve düzenleme:");
ui.filtre = "tumu"; ui.gunSecim = null; ui.sayfaBoyut = 9999; ui.sayfa = 1; ui.aramaMetni = "";
api.renderDersler();
let listeHTML = reg.derslerBolum.innerHTML;
t("satırda not göstergesi: data-katilim-not + not metni + düzenleme butonu",
  listeHTML.includes('data-katilim-not="1"') && listeHTML.includes("öğrenci rahatsızdı") &&
  listeHTML.includes('onclick="katilimNotModalAc(\'kn-plan\')"'));
api.katilimNotModalAc("kn-plan");
t("not göstergesine tıklanınca aynı modal açılır, input mevcut notla dolu",
  !reg.katilimNotModal.classList.contains("hidden") && reg.katilimNotInput.value === "öğrenci rahatsızdı");
reg.katilimNotInput.value = "doktora gitti";
api.katilimNotKaydet();
api.renderDersler();
listeHTML = reg.derslerBolum.innerHTML;
t("not düzenlenebilir: kayıt + satır yeni notu gösterir, eski not kalmaz",
  bul("kn-plan").katilimNotu === "doktora gitti" && listeHTML.includes("doktora gitti") && !listeHTML.includes("öğrenci rahatsızdı"));
api.katilimNotModalAc("kn-plan");
reg.katilimNotInput.value = "geçici";
api.katilimNotAtla();
t("Atla: değişiklik kaydedilmez, mevcut not korunur, modal kapanır",
  bul("kn-plan").katilimNotu === "doktora gitti" && reg.katilimNotModal.classList.contains("hidden"));
api.katilimNotModalAc("kn-plan");
reg.katilimNotInput.value = "vazgeçilen";
api.modalEscapeKapat("katilimNotModal");
t("Escape: modal kapanır, not değişmez",
  reg.katilimNotModal.classList.contains("hidden") && bul("kn-plan").katilimNotu === "doktora gitti");
api.katilimNotModalAc("kn-plan");
reg.katilimNotInput.value = "";
api.katilimNotKaydet();
api.renderDersler();
listeHTML = reg.derslerBolum.innerHTML;
t("not silinebilir: boş Kaydet notu temizler, satırda gösterge kalmaz",
  bul("kn-plan").katilimNotu === "" && !listeHTML.includes('onclick="katilimNotModalAc(\'kn-plan\')"'));

/* ---- 4) Durum değişince not temizlenir (katilmadi dışı) ---- */
console.log("4) Durum değişimi ve koruma:");
api.durumBirlesikTik("kn-plan", "gelmedi");
reg.katilimNotInput.value = "not1";
api.katilimNotKaydet();
api.durumBirlesikTik("kn-plan", "yapildi");
t("Yapıldı'ya çevrilince not temizlenir (\"\") + durum tamamlandi/yapildi",
  bul("kn-plan").katilimNotu === "" && bul("kn-plan").durum === "tamamlandi" && bul("kn-plan").katilimDurumu === "yapildi");
api.durumBirlesikTik("kn-plan", "gelmedi");
reg.katilimNotInput.value = "not2";
api.katilimNotKaydet();
api.durumBirlesikTik("kn-plan", "planlandi");
t("Planlandı'ya çevrilince not temizlenir (\"\") + modal kapalı",
  bul("kn-plan").katilimNotu === "" && bul("kn-plan").durum === "planlandi" && reg.katilimNotModal.classList.contains("hidden"));
api.durumBirlesikTik("kn-gel", "gelmedi");
t("Gelmedi tekrar tıklanınca mevcut not korunur + modal notla ön dolu açılır",
  bul("kn-gel").katilimNotu === "hastaydı" && !reg.katilimNotModal.classList.contains("hidden") && reg.katilimNotInput.value === "hastaydı");
api.katilimNotAtla();
bul("kn-yap").katilimNotu = "gizli eski not";
api.renderDersler();
t("Gelmedi dışındaki kayıtta eski not satırda gösterilmez",
  !reg.derslerBolum.innerHTML.includes("gizli eski not"));
bul("kn-yap").katilimNotu = "";

/* ---- 5) Rapor Merkezi: Ders Listesi + CSV + Özel Rapor ---- */
console.log("5) Rapor entegrasyonu:");
RP.bolum = "liste"; RP.ogrenci = ""; RP.ogretmen = ""; RP.sinif = ""; RP.bas = ""; RP.bit = ""; RP.durum = "tumu"; RP.ogrArama = ""; RP.ogrAcik = false;
const rpHTML = W.__rpEkran();
t("Rapor Merkezi Ders Listesi: Gelmedi satırında not görünür (data-rp-not + metin)",
  rpHTML.includes('data-rp-not="1"') && rpHTML.includes("hastaydı") && rpHTML.includes("grup notu"));
t("Rapor Merkezi Ders Listesi: sütun eklenmedi (5 başlık), not rozetin yanında",
  (rpHTML.match(/<th\b/g) || []).length === 5 && !rpHTML.includes(">Açıklama</th>"));
t("Rapor Merkezi Ders Listesi: Gelmedi dışı satırda not gösterilmez (gizli eski not yok)",
  !rpHTML.includes("gizli eski not"));

const rpCsv = csvIcerikAl(() => W.__rpCsvIndir());
const rpCsvSatir = api.csvParse(rpCsv);
const rpBaslik = rpCsvSatir[0] || [];
const rpGel = rpCsvSatir.find(r => r[0] === "2026-12-14") || [];
const rpYap = rpCsvSatir.find(r => r[0] === "2026-12-15") || [];
const rpPlan = rpCsvSatir.find(r => r[0] === "2026-12-16") || [];
t("Rapor Merkezi CSV: 'Açıklama' sütunu başlıkta var (6 sütun)",
  rpBaslik.length === 6 && rpBaslik[5] === "Açıklama");
t("Rapor Merkezi CSV: Gelmedi satırında not dolu",
  rpGel.length === 6 && rpGel[4] === "Öğrenci Gelmedi" && rpGel[5] === "hastaydı", JSON.stringify(rpGel));
t("Rapor Merkezi CSV: Yapıldı/Planlandı satırlarında Açıklama boş",
  rpYap.length === 6 && rpYap[5] === "" && rpPlan.length === 6 && rpPlan[5] === "");

/* ---- 6) Özel Rapor ---- */
store[api.LS_KEY] = JSON.stringify({ ogrenciler: DB.ogrenciler, dersler: DB.dersler, odevler: [], sinavYoklamalari: {}, gorusmeler: [] });
RP.bolum = "ozel";
RP.ozel = { birebir: true, odev: false, sinav: false, gorusme: false, sadeceYapilan: false, bas: "", bit: "" };
const ozelCsv = csvIcerikAl(() => W.__rpOzelCsv());
const ozelSatir = api.csvParse(ozelCsv);
const ozelBaslik = ozelSatir[0] || [];
const ozelGel = ozelSatir.filter(r => r[0] === "Birebir Ders" && r[8] === "Öğrenci Gelmedi") || [];
const ozelYap = ozelSatir.find(r => r[0] === "Birebir Ders" && r[8] === "Yapıldı") || [];
t("Özel Rapor CSV: 'Açıklama' sütunu başlıkta var (10 sütun)",
  ozelBaslik.length === 10 && ozelBaslik[9] === "Açıklama");
t("Özel Rapor CSV: birebir Gelmedi satırında not dolu (her üye satırında ortak not)",
  ozelGel.length === 3 && ozelGel.some(r => r[3] === "Ali Veli" && r[9] === "hastaydı") &&
  ozelGel.filter(r => r[9] === "grup notu").length === 2, JSON.stringify(ozelGel));
t("Özel Rapor CSV: Yapıldı/Planlandı birebir satırlarında Açıklama boş",
  ozelYap.length === 10 && ozelYap[9] === "" && ozelSatir.filter(r => r[8] === "Planlandı").every(r => r[9] === ""));

/* ---- 7) Öğrenci Detayı + Aylık Veli Raporu + Devamsızlık oranı ---- */
console.log("6) İsteğe bağlı raporlar ve korunanlar:");
const detayHTML = api.ogrenciDetayIcerikHTML("o1");
t("Öğrenci Detayı ders geçmişinde Gelmedi notu görünür",
  detayHTML.includes('data-ogrenci-not="1"') && detayHTML.includes("hastaydı") && detayHTML.includes("grup notu"));
const ayHTML = api.ayRaporHTML("o1", "2026-12");
t("Aylık Veli Raporu: Gelmedi Açıklamaları bölümü notları gösterir",
  ayHTML.includes("Gelmedi Açıklamaları") && ayHTML.includes("hastaydı") && ayHTML.includes("grup notu"));
RP.bolum = "devamsizlik"; RP.donem = "buDonem"; RP.sinif = "";
const devamOnce = W.__rpEkran();
bul("kn-gel").katilimNotu = "başka bir açıklama";
const devamSonra = W.__rpEkran();
t("Devamsızlık Raporu: not oranı/sayıları etkilemez, tabloda not görünmez",
  devamOnce === devamSonra && !devamOnce.includes("hastaydı"));
bul("kn-gel").katilimNotu = "hastaydı";

/* ---- 8) Grup dersi ortak not + tek kayıt ---- */
RP.bolum = "liste"; RP.ogrenci = "o2"; RP.durum = "tumu"; RP.sinif = "";
const grupRp = W.__rpEkran();
t("Grup dersi: tek kayıt + ortak not, grup üyesi filtresinde 1 satırda görünür",
  DB.dersler.length === 4 && (grupRp.match(/17\.12\.2026/g) || []).length === 1 && grupRp.includes("grup notu") && !("katilimNotu" in DB.ogrenciler[1]));
RP.ogrenci = "";

/* ---- 9) Modal erişilebilirlik + statik sözleşme + üç kopya ---- */
console.log("7) Statik sözleşme ve kopyalar:");
const htmlKopya = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
t("Modal markup (üç kopya): role=dialog + aria-modal + aria-labelledby + backdrop dış tıklama + Kaydet/Atla",
  htmlKopya.every(s => s.includes('id="katilimNotModal" role="dialog" aria-modal="true" aria-labelledby="katilimNotBaslik"') &&
    s.includes('onclick="katilimNotKapat()"') && s.includes('id="katilimNotInput"') &&
    s.includes('onclick="katilimNotAtla()"') && s.includes('onclick="katilimNotKaydet()"') &&
    s.includes("Açıklama (isteğe bağlı)") && s.includes("#katilimNotModal")));
t("Modal kaydı: MODAL_IDLERI + Escape dalı + durumBirlesikTik Gelmedi'de modal açar",
  appKaynak.includes('MODAL_IDLERI = ["onayModal", "katilimNotModal"') &&
  appKaynak.includes('if (id === "katilimNotModal") { if (typeof katilimNotKapat === "function") katilimNotKapat(); return; }') &&
  /if \(secim === "gelmedi"\) katilimNotModalAc\(id\)/.test(appKaynak) &&
  (appKaynak.match(/function katilimNotModalAc\(/g) || []).length === 1);
const appKopya = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
t("Üç kopya senkron: app.js + index.html (katilimNotu modeli + not modalı)",
  appKopya.every(s => s === appKaynak) && htmlKopya.every(s => s === html));
t("bu süit test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-katilim-notu\.mjs/g) || []).length === 1);

console.log(fail ? "BAŞARISIZ" : "HEPSİ GEÇTİ");
process.exit(fail);
