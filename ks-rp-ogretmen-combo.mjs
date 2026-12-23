let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 34) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-rp-ogretmen-combo.mjs kosan=" + __kosan + " beklenen=34"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-rp-ogretmen-combo.mjs:" + __kosan + ":34"); } });
/* ks-rp-ogretmen-combo.mjs — RP-OGRT-COMBO regresyon süiti.
   Kapsam: Rapor Merkezi › Ders Listesi öğretmen filtresi (aramalı seçici/combobox):
   arama (ad, branş, telefon) · kısa bilgi (ad · branş) · seçim · temizleme (× / Tüm öğretmenler) ·
   diğer filtrelerle AND + Filtreleri Temizle · CSV aynı çıktı · klavye (ok/Enter/Esc) ·
   dışarı tıklama · mobil taşma CSS'i · öğrenci combobox'ı korunur · üç kopya + süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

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
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
global.document = {
  getElementById: (id) => (reg[id] || (reg[id] = createEl(id))),
  addEventListener(type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); },
  removeEventListener() {}, createElement: () => createEl("anon"), body: { appendChild() {}, removeChild() {} },
  querySelector() { return null; }, querySelectorAll() { return []; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const EXPORTS = "{ db: () => DB, ekran: () => window.__rpEkran(), durum: () => window.__rpDurum, aktifDonemId }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (app.js + öğretmen combobox yüzeyi)",
    typeof api.ekran === "function" && ["__rpOgrtAra", "__rpOgrtSec", "__rpOgrtTemizle", "__rpOgrtTus", "__rpOgrtAc", "__rpOgrtKapat"].every(k => typeof global.window[k] === "function"));
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  throw e;
}
const W = global.window, DB = api.db(), D = api.aktifDonemId(), RP = api.durum();

DB.ogrenciler = [
  { id: "o1", ad: "Ahmet Yıldız", sinif: "11EA1", numara: "001", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o2", ad: "Ayşe Demir", sinif: "12-B", numara: "002", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o3", ad: "Mehmet Kaya", sinif: "11EA1", numara: "123", tel: "", veliTel: "", anneTel: "", babaTel: "" }
];
DB.ogretmenler = [
  { id: "t1", ad: "Selina Kutlu", brans: "mat", tel: "05551112233" },
  { id: "t2", ad: "Veli Hoca", brans: "fiz", tel: "05552223344" },
  { id: "t3", ad: "Ali Hoca", brans: "kim" },
  { id: "t4", ad: "Zeynep Demir", brans: "biy", tel: "" }
];
DB.dersler = [
  { id: "d1", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t1", ogretmenAd: "Selina Kutlu", dersId: "mat", tarih: "2026-12-14", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "d2", ogrenciId: "o3", ogrenciAd: "Mehmet Kaya", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: "2026-12-15", saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "d3", ogrenciId: "o3", ogrenciAd: "Mehmet Kaya", ogretmenId: "t2", ogretmenAd: "Veli Hoca", dersId: "fiz", tarih: "2026-12-16", saat: "16:20", durum: "tamamlandi", katilimDurumu: "gelmedi", donemId: D },
  { id: "d4", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t1", ogretmenAd: "Selina Kutlu", dersId: "mat", tarih: "2026-12-17", saat: "17:10", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "d5", ogrenciId: "o1", ogrenciAd: "Ahmet Yıldız", ogretmenId: "t3", ogretmenAd: "Ali Hoca", dersId: "kim", tarih: "2026-12-18", saat: "10:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "d6", ogrenciId: "o2", ogrenciAd: "Ayşe Demir", ogretmenId: "t4", ogretmenAd: "Zeynep Demir", dersId: "biy", tarih: "2026-12-19", saat: "11:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D }
];
DB.odevler = []; DB.denemeler = [];
RP.bolum = "liste"; RP.ogrenci = ""; RP.ogretmen = ""; RP.durum = "tumu"; RP.bas = ""; RP.bit = ""; RP.sinif = "";
RP.ogrArama = ""; RP.ogrAcik = false; RP.ogrtArama = ""; RP.ogrtAcik = false;

function satirSay(h) { const m = h.match(/<tbody>([\s\S]*?)<\/tbody>/); return m ? (m[1].match(/<tr\b/g) || []).length : 0; }
function tbody(h) { const m = h.match(/<tbody>([\s\S]*?)<\/tbody>/); return m ? m[1] : ""; }
function idler(h) { return [...h.matchAll(/data-rp-ogrt-id="([^"]*)"/g)].map(m => m[1]).filter(Boolean); }
function listAfter(q) {
  if (RP.ogretmen) W.__rpFiltre("ogretmen", "");
  W.__rpOgrtAra(q);
  return reg.rpOgrtListe.innerHTML;
}

/* ---- 1) Markup sözleşmesi ---- */
const h0 = W.__rpEkran();
t("eski <select id=\"rpOgrt\"> kalktı; combobox input + label bağlı",
  !h0.includes('<select id="rpOgrt"') && !appSrc.includes('<select id="rpOgrt"') && h0.includes('id="rpOgrtArama"') && h0.includes('for="rpOgrtArama"') && h0.includes('role="combobox"') && h0.includes('aria-autocomplete="list"') && h0.includes('aria-controls="rpOgrtListe"') && h0.includes('autocomplete="off"'));
t("açılır liste başlangıçta gizli: relative kutu + absolute listbox + Tüm öğretmenler + × butonu",
  h0.includes('id="rpOgrtCombo" class="relative"') && h0.includes('id="rpOgrtListe" role="listbox"') && h0.includes('class="hidden absolute z-50 left-0 right-0 top-full') && h0.includes('Tüm öğretmenler') && h0.includes('id="rpOgrtTemizleBtn"') && h0.includes('aria-expanded="false"'));
t("liste etiketi kısa bilgi: ad · branş (Selina Kutlu · Matematik · Veli Hoca · Fizik · Zeynep Demir · Biyoloji)",
  h0.includes("Selina Kutlu · Matematik") && h0.includes("Veli Hoca · Fizik") && h0.includes("Ali Hoca · Kimya") && h0.includes("Zeynep Demir · Biyoloji"));

/* ---- 2) Arama: ad, branş, telefon ---- */
const adSonuc = listAfter("selina");
const adSonuc2 = listAfter("ZEYNEP DEMIR");
const adSonuc3 = listAfter("veli");
t("ad araması trNormalize + küçük harf (selina · ZEYNEP DEMIR · veli)",
  idler(adSonuc).join(",") === "t1" && idler(adSonuc2).join(",") === "t4" && idler(adSonuc3).join(",") === "t2",
  [idler(adSonuc).join(","), idler(adSonuc2).join(","), idler(adSonuc3).join(",")].join(" | "));
const br1 = listAfter("matematik");
const br2 = listAfter("FİZİK");
const br3 = listAfter("kimya");
const br4 = listAfter("biyoloji");
const br5 = listAfter("mat");
t("branş araması (matematik · FİZİK · kimya · biyoloji · mat kodu) eşleşir",
  idler(br1).join(",") === "t1" && idler(br2).join(",") === "t2" && idler(br3).join(",") === "t3" && idler(br4).join(",") === "t4" && idler(br5).join(",") === "t1",
  [idler(br1).join(","), idler(br2).join(","), idler(br3).join(","), idler(br4).join(","), idler(br5).join(",")].join(" | "));
const tel1 = listAfter("0555 111 22 33");
const tel2 = listAfter("+90 555 222 33 44");
const tel3 = listAfter("0555 999 00 00");
t("telefon araması telNorm (yerel · +90 · eşleşmeyen numara)",
  idler(tel1).join(",") === "t1" && idler(tel2).join(",") === "t2" && idler(tel3).length === 0,
  [idler(tel1).join(","), idler(tel2).join(","), idler(tel3).join(",")].join(" | "));
const bosSonuc = listAfter("zzzz");
t("eşleşme yok: 'Eşleşen öğretmen yok' + Tüm öğretmenler korunur",
  bosSonuc.includes("Eşleşen öğretmen yok") && idler(bosSonuc).length === 0 && (bosSonuc.match(/data-rp-ogrt-secim="1"/g) || []).length === 1);
const tumSonuc = listAfter("");
t("boş arama tüm öğretmenleri listeler (Tüm öğretmenler + 4 öğretmen = 5 seçenek)",
  idler(tumSonuc).join(",") === "t3,t1,t2,t4" && (tumSonuc.match(/data-rp-ogrt-secim="1"/g) || []).length === 5);

/* ---- 3) Seçim + temizleme ---- */
W.__rpOgrtSec("t1");
let h1 = W.__rpEkran();
t("öğretmen seçimi: filtre uygulanır, liste kapanır, input seçili adı gösterir (2 kayıt · 2 satır)",
  RP.ogretmen === "t1" && h1.includes('value="Selina Kutlu"') && h1.includes('class="hidden absolute z-50') && h1.includes("2 kayıt") && satirSay(h1) === 2 && tbody(h1).includes("Selina Kutlu") && !tbody(h1).includes("Veli Hoca") && !tbody(h1).includes("Ali Hoca"),
  "satir=" + satirSay(h1));
t("seçili öğretmen listede işaretli (check) ve × butonu görünür",
  /data-rp-ogrt-id="t1"[\s\S]*?fa-check/.test(h1) && !h1.includes('id="rpOgrtTemizleBtn" aria-label="Öğretmen seçimini temizle" title="Temizle" onclick="window.__rpOgrtTemizle()" class="hidden'));
t("istatistik kartları seçili öğretmene göre filtrelenir (Öğretmen: yalnız Selina · Öğrenci: Ahmet + Ayşe)",
  (() => { const stat = h1.match(/data-rp-stat="ogretmen"[\s\S]*?data-rp-stat="ogrenci"/); const tum = h1; const s = stat ? stat[0] : ""; return s.includes("Selina Kutlu") && s.includes("2 ders") && !s.includes("Veli Hoca") && !s.includes("Ali Hoca") && tum.includes("Ahmet Yıldız") && tum.includes("Ayşe Demir") && !tbody(tum).includes("Mehmet Kaya"); })(),
  (h1.match(/data-rp-stat="ogretmen"[\s\S]*?data-rp-stat="ogrenci"/) || [""])[0].slice(0, 160));
W.__rpOgrtSec("");
h1 = W.__rpEkran();
t("'Tüm öğretmenler' seçimi (id='') filtreyi kaldırır: 6 kayıt · input boş · × gizli",
  RP.ogretmen === "" && h1.includes("6 kayıt") && satirSay(h1) === 6 && h1.includes('value=""') && h1.includes('class="hidden absolute right-1.5'));
RP.ogretmen = "t1"; RP.ogrtArama = "sel"; RP.ogrtAcik = true;
W.__rpOgrtTemizle();
h1 = W.__rpEkran();
t("× / __rpOgrtTemizle seçimi ve aramayı sıfırlar: 6 kayıt · input boş · liste kapalı",
  RP.ogretmen === "" && RP.ogrtArama === "" && RP.ogrtAcik === false && h1.includes("6 kayıt") && satirSay(h1) === 6 && h1.includes('value=""'));

/* ---- 4) Diğer filtreler + temizle + CSV ---- */
W.__rpFiltre("ogretmen", "t1");
W.__rpFiltre("sinif", "10-A");
const hAnd1 = W.__rpEkran();
W.__rpFiltre("sinif", "12-B");
const hAnd2 = W.__rpEkran();
t("seçili öğretmen + diğer filtreler AND (Selina + 10-A → 0 kayıt · + 12-B → 1 kayıt)",
  hAnd1.includes("0 kayıt") && satirSay(hAnd1) === 0 && hAnd1.includes("Bu filtrelerle eşleşen ders yok") && hAnd2.includes("1 kayıt") && satirSay(hAnd2) === 1 && tbody(hAnd2).includes("Ayşe Demir"),
  "and1=" + satirSay(hAnd1) + " and2=" + satirSay(hAnd2));
W.__rpFiltre("ogretmen", "t2"); W.__rpFiltre("sinif", "11EA1"); W.__rpFiltre("ogrenci", "o3");
W.__rpFiltre("durum", "tumu"); W.__rpFiltre("bas", "2026-12-01"); W.__rpFiltre("bit", "2026-12-31");
RP.ogrtArama = "veli"; RP.ogrtAcik = true; RP.ogrArama = "meh"; RP.ogrAcik = true;
W.__rpTemizle();
const hTemiz = W.__rpEkran();
t("Filtreleri Temizle tüm filtreleri + öğretmen/öğrenci combobox durumunu sıfırlar",
  RP.ogrenci === "" && RP.ogretmen === "" && RP.durum === "yapilan" && RP.bas === "" && RP.bit === "" && RP.sinif === "" && RP.ogrtArama === "" && RP.ogrtAcik === false && RP.ogrArama === "" && RP.ogrAcik === false && hTemiz.includes("6 kayıt") && satirSay(hTemiz) === 6);
W.__rpOgrtSec("t1");
let csvIcerik = "";
const eskiBlob = global.Blob, eskiURL = global.URL;
global.Blob = function (parts) { csvIcerik = (parts || []).map(String).join(""); };
global.URL = { createObjectURL: () => "blob:test", revokeObjectURL() {} };
W.__rpCsvIndir();
global.Blob = eskiBlob; global.URL = eskiURL;
const csvSatir = csvIcerik.split(/\r?\n/).map(s => s.replace(/^\uFEFF/, "").trim()).filter(Boolean);
t("CSV İndir seçili öğretmen filtresiyle aynı çıktı (başlık + 2 Selina satırı; Veli/Ali/Zeynep yok)",
  csvSatir.length === 3 && (csvIcerik.match(/Selina Kutlu/g) || []).length === 2 && !csvIcerik.includes("Veli Hoca") && !csvIcerik.includes("Ali Hoca") && !csvIcerik.includes("Zeynep Demir"),
  "satir=" + csvSatir.length);
W.__rpTemizle();
const hDiger = W.__rpEkran();
t("Sınıf/Durum/Başlangıç/Bitiş filtreleri dropdown/input olarak korunur; öğrenci combobox'ı aynen durur",
  hDiger.includes('<select id="rpSinif"') && hDiger.includes('<select id="rpDurum"') && hDiger.includes('id="rpBas" type="date"') && hDiger.includes('id="rpBit" type="date"') && !hDiger.includes('<select id="rpOgrt"') && hDiger.includes('id="rpOgrArama"') && hDiger.includes('id="rpOgrListe"') && hDiger.includes('role="combobox"'));

/* ---- 5) Seçiliyken yazma + klavye + dışarı tıklama ---- */
W.__rpOgrtSec("t1");
W.__rpOgrtAra("veli");
const hYaz = W.__rpEkran();
t("seçiliyken yazınca eski filtre kalkar, liste yeni aramaya göre açılır (Veli)",
  RP.ogretmen === "" && RP.ogrtArama === "veli" && RP.ogrtAcik === true && hYaz.includes('value="veli"') && hYaz.includes('aria-expanded="true"') && idler(hYaz).join(",") === "t2",
  idler(hYaz).join(","));

W.__rpFiltre("ogretmen", "");
const opts = [createEl("opt0"), createEl("opt1"), createEl("opt2")];
opts[0].setAttribute("data-rp-ogrt-id", ""); opts[0].setAttribute("data-rp-ogrt-idx", "0"); opts[0].setAttribute("aria-selected", "false");
opts[1].setAttribute("data-rp-ogrt-id", "t1"); opts[1].setAttribute("data-rp-ogrt-idx", "1"); opts[1].setAttribute("aria-selected", "false");
opts[2].setAttribute("data-rp-ogrt-id", "t2"); opts[2].setAttribute("data-rp-ogrt-idx", "2"); opts[2].setAttribute("aria-selected", "false");
const klavyeListe = createEl("rpOgrtListe");
klavyeListe.querySelectorAll = () => opts;
reg.rpOgrtListe = klavyeListe;
const sag = { key: "ArrowDown", preventDefault() {} }, sol = { key: "ArrowUp", preventDefault() {} }, enter = { key: "Enter", preventDefault() {} };
W.__rpOgrtTus(sag);
const k1 = opts[1].getAttribute("aria-selected") === "true" && opts[1].classList.contains("bg-teal-50") && opts[0].getAttribute("aria-selected") === "false";
W.__rpOgrtTus(sag);
const k2 = opts[2].getAttribute("aria-selected") === "true" && opts[1].getAttribute("aria-selected") === "false";
W.__rpOgrtTus(sol);
const k3 = opts[1].getAttribute("aria-selected") === "true" && opts[1].classList.contains("bg-teal-50");
W.__rpOgrtTus(enter);
t("klavye: ArrowDown/ArrowUp sonuçlar arasında gezinir, Enter seçili öğretmeni seçer",
  k1 && k2 && k3 && RP.ogretmen === "t1",
  "k1=" + k1 + " k2=" + k2 + " k3=" + k3 + " secili=" + RP.ogretmen);

W.__rpFiltre("ogretmen", "");
const escListe = createEl("rpOgrtListe");
reg.rpOgrtListe = escListe;
RP.ogrtAcik = true;
W.__rpOgrtTus({ key: "Escape", preventDefault() {} });
const escOk = escListe.classList.contains("hidden") && RP.ogrtAcik === false;
RP.ogrtAcik = true;
escListe.classList.remove("hidden");
for (const fn of (docListeners.click || [])) { try { fn({ target: { id: "disari" }, preventDefault() {} }); } catch (e) {} }
const disOk = escListe.classList.contains("hidden") && RP.ogrtAcik === false;
t("klavye: Esc ve dışarı tıklama açılır listeyi kapatır", escOk && disOk, "esc=" + escOk + " dis=" + disOk);

const kaynakOk = h0.includes('oninput="window.__rpOgrtAra(this.value)"') && h0.includes('onfocus="window.__rpOgrtAc()"') && h0.includes('onclick="window.__rpOgrtAc()"') && h0.includes('onkeydown="window.__rpOgrtTus(event)"') && /k === "ArrowDown" \|\| k === "ArrowUp"/.test(appSrc) && appSrc.includes('k === "Enter"') && appSrc.includes('k === "Escape"') && h0.includes('onclick="window.__rpOgrtTemizle()"') && h0.includes("window.__rpOgrtSec(this.dataset.rpOgrtId || '')") && appSrc.includes('rpComboOlustur');
t("olay bağlantıları: input oninput/onfocus/onkeydown · satır onclick seçim · × temizleme · dış tıklama",
  kaynakOk);
t("mobil taşma koruması: liste absolute left-0 right-0 + max-h-64 + overflow-x-hidden + satır break-words",
  h0.includes("absolute z-50 left-0 right-0 top-full mt-1 max-h-64 overflow-y-auto overflow-x-hidden") && h0.includes("rp-ogr-secim w-full min-w-0") && h0.includes("whitespace-normal break-words") && appSrc.includes("whitespace-normal break-words leading-snug"));

t("ortak bileşen: iki combobox aynı rpComboOlustur fabrikasından üretilir (tek tanım, iki örnek, ayrı durum/API anahtarları)",
  (appSrc.match(/function rpComboOlustur\s*\(/g) || []).length === 1 && (appSrc.match(/rpComboOlustur\(\{/g) || []).length === 2 &&
  appSrc.includes('apiOnEk: "__rpOgr"') && appSrc.includes('apiOnEk: "__rpOgrt"') &&
  appSrc.includes('aramaKey: "ogrArama", acikKey: "ogrAcik", secimKey: "ogrenci"') &&
  appSrc.includes('aramaKey: "ogrtArama", acikKey: "ogrtAcik", secimKey: "ogretmen"') &&
  typeof W.__rpOgrTus === "function" && typeof W.__rpOgrtTus === "function");

/* ---- 5b) Erişilebilirlik (ARIA + klavye + odak) ve modal denetimi ---- */
const a11yInput = (h0.match(/<input id="rpOgrtArama"[^>]*>/) || [""])[0];
t("ARIA: input role=combobox + aria-haspopup=listbox + aria-autocomplete=list + aria-controls + kapalı aria-expanded=false",
  a11yInput.includes('role="combobox"') && a11yInput.includes('aria-haspopup="listbox"') && a11yInput.includes('aria-autocomplete="list"') && a11yInput.includes('aria-controls="rpOgrtListe"') && a11yInput.includes('aria-expanded="false"') && a11yInput.includes('aria-activedescendant=""') && h0.includes('id="rpOgrtListe" role="listbox"'));
RP.ogretmen = ""; RP.ogrtArama = ""; RP.ogrtAcik = false;
const a11yInpA = createEl("rpOgrtArama"); a11yInpA.value = ""; reg.rpOgrtArama = a11yInpA;
const a11yListeA = createEl("rpOgrtListe"); a11yListeA.classList.add("hidden"); reg.rpOgrtListe = a11yListeA;
const a11yCanliEl = createEl("rpOgrtListeCanli"); reg.rpOgrtListeCanli = a11yCanliEl;
W.__rpOgrtAc();
const aA1 = a11yInpA.getAttribute("aria-expanded") === "true" && !a11yListeA.classList.contains("hidden") && a11yCanliEl.textContent === "4 sonuç";
W.__rpOgrtKapat();
const aA2 = a11yInpA.getAttribute("aria-expanded") === "false" && a11yListeA.classList.contains("hidden") && a11yInpA.getAttribute("aria-activedescendant") === "";
t("aria-expanded açık/kapalı geçer (Ac → true, Kapat → false) ve aria-live bölgesi sonuç sayısını yazar",
  aA1 && aA2, "açık=" + aA1 + " kapalı=" + aA2 + " canlı=" + a11yCanliEl.textContent);
const a11yBos2 = listAfter("zzzz");
const a11yTum = listAfter("");
const a11yOptIds = [...a11yTum.matchAll(/<button[^>]*role="option"[^>]*id="rpOgrtListe-opt-(\d+)"/g)].map(m => m[1]);
const a11yOptSay = (a11yTum.match(/role="option"/g) || []).length;
const a11yOptD1 = (a11yTum.match(/<button type="button" role="option" id="rpOgrtListe-opt-\d+" aria-selected="(?:true|false)"/g) || []).length === 5 && (a11yTum.match(/<button type="button" role="option" id="rpOgrtListe-opt-\d+" aria-selected="(?:true|false)"/g) || []).length === a11yOptSay;
t("listbox seçenekleri: her sonuç role=option + benzersiz id; boş durum role=status + aria-live=polite",
  a11yOptSay === 5 && a11yOptIds.length === 5 && new Set(a11yOptIds).size === 5 && a11yOptD1 &&
  /<div role="status" aria-live="polite" class="px-3 py-2[^"]*">Eşleşen öğretmen yok<\/div>/.test(a11yBos2) &&
  h0.includes('id="rpOgrtListeCanli" class="sr-only" role="status" aria-live="polite" aria-atomic="true"') && h0.includes('aria-label="Öğretmen sonuçları"'),
  "opt=" + a11yOptSay + " id=" + a11yOptIds.join(","));
const a11yInpB = createEl("rpOgrtArama"); a11yInpB.value = ""; reg.rpOgrtArama = a11yInpB;
const a11yListeB = createEl("rpOgrtListe"); a11yListeB.classList.add("hidden"); reg.rpOgrtListe = a11yListeB;
RP.ogretmen = ""; RP.ogrtArama = ""; RP.ogrtAcik = false;
W.__rpOgrtAc();
const a11yOptsB = [0, 1, 2].map(i => { const e = createEl("opt" + i); e.setAttribute("role", "option"); e.setAttribute("id", "rpOgrtListe-opt-" + i); e.setAttribute("data-rp-ogrt-id", i === 0 ? "" : i === 1 ? "t1" : "t2"); e.setAttribute("aria-selected", "false"); return e; });
a11yListeB.querySelectorAll = () => a11yOptsB;
W.__rpOgrtTus({ key: "ArrowDown", preventDefault() {} });
const aD1 = a11yInpB.getAttribute("aria-activedescendant") === "rpOgrtListe-opt-1" && a11yOptsB[1].getAttribute("aria-selected") === "true" && a11yOptsB[0].getAttribute("aria-selected") === "false";
W.__rpOgrtTus({ key: "ArrowDown", preventDefault() {} });
const aD2 = a11yInpB.getAttribute("aria-activedescendant") === "rpOgrtListe-opt-2" && a11yOptsB[2].getAttribute("aria-selected") === "true" && a11yOptsB[1].getAttribute("aria-selected") === "false";
W.__rpOgrtTus({ key: "ArrowUp", preventDefault() {} });
const aD3 = a11yInpB.getAttribute("aria-activedescendant") === "rpOgrtListe-opt-1" && a11yOptsB[1].getAttribute("aria-selected") === "true";
t("ARIA aktif öğe: aria-selected yalnız aktif öğede true; input aria-activedescendant ↑/↓ ile değişir",
  aD1 && aD2 && aD3, "d1=" + aD1 + " d2=" + aD2 + " d3=" + aD3 + " ad=" + a11yInpB.getAttribute("aria-activedescendant"));
W.__rpOgrtTus({ key: "End", preventDefault() {} });
const aE1 = a11yOptsB[2].getAttribute("aria-selected") === "true" && a11yInpB.getAttribute("aria-activedescendant") === "rpOgrtListe-opt-2";
W.__rpOgrtTus({ key: "Home", preventDefault() {} });
const aE2 = a11yOptsB[0].getAttribute("aria-selected") === "true" && a11yInpB.getAttribute("aria-activedescendant") === "rpOgrtListe-opt-0";
W.__rpOgrtTus({ key: "Tab", preventDefault() {} });
const aE3 = a11yListeB.classList.contains("hidden") && RP.ogrtAcik === false && a11yInpB.getAttribute("aria-expanded") === "false" && a11yInpB.getAttribute("aria-activedescendant") === "";
t("klavye: Home ilk sonuca, End son sonuca gider; Tab combobox'tan çıkınca liste kapanır",
  aE1 && aE2 && aE3, "end=" + aE1 + " home=" + aE2 + " tab=" + aE3);
listAfter("hoca");
const a11yMetin2 = global.document.getElementById("rpOgrtListeCanli").textContent;
listAfter("zzzz");
const a11yMetin0 = global.document.getElementById("rpOgrtListeCanli").textContent;
t("sonuç duyurusu: aria-live bölgesi sonuç sayısını günceller ('2 sonuç' · 'Sonuç yok')",
  a11yMetin2 === "2 sonuç" && a11yMetin0 === "Sonuç yok" && h0.includes('role="status" aria-live="polite" aria-atomic="true"'),
  "iki=" + a11yMetin2 + " sıfır=" + a11yMetin0);
const a11yCss = html.includes("#rpOgrtArama:focus-visible") && html.includes("#rpOgrtCombo .rp-ogr-secim:focus-visible") && /outline:\s*2px solid #14b8a6/.test(html) && /outline-offset:\s*2px/.test(html) && /#rpOgrtCombo \.rp-ogr-secim\[aria-selected="true"\]/.test(html) && /background-color:\s*#ccfbf1/.test(html);
t("odak görünürlüğü: input ve sonuç :focus-visible 2px teal + offset 2px; aktif öğe belirgin arka plan",
  a11yCss && appSrc.includes("hover:bg-teal-50/70") && appSrc.includes('(aktifMi ? " bg-teal-50" : "")'));
const a11yModalIdler = ["onayModal", "katilimNotModal", "waModal", "odWaModal", "veliHaftaModal", "komutPaletiModal", "pngModal", "dersDetayModal", "ogrenciDetayModal", "topluAyModal"];
const a11yModalEtiket = a11yModalIdler.map(id => {
  const m = html.match(new RegExp('id="' + id + '"[^>]*>'));
  if (!m) return "";
  const etiket = (m[0].match(/aria-labelledby="([^"]+)"/) || [])[1] || "";
  return (m[0].includes('role="dialog"') && m[0].includes('aria-modal="true"') && m[0].includes('aria-hidden="true"') && m[0].includes('tabindex="-1"') && etiket && html.includes('id="' + etiket + '"')) ? id : "";
});
t("modal markup: 10 modal role=dialog + aria-modal=true + aria-labelledby (hedef başlık var) + aria-hidden + tabindex=-1",
  a11yModalEtiket.every(Boolean), "eksik=" + a11yModalIdler.filter((id, i) => !a11yModalEtiket[i]).join(","));
const a11yTrap = appSrc.includes("function modalAcildi(") && appSrc.includes("function modalKapandi(") && appSrc.includes("__modalSonOdak") && appSrc.includes("function modalOdakElemanlari(") && appSrc.includes('e.key === "Tab"') && appSrc.includes('e.key === "Escape"') && appSrc.includes('if (id === "waModal") return;') && appSrc.includes('data-otomatik-odak') && appSrc.includes("geri.focus()") && appSrc.includes('modalAcildi("onayModal")') && appSrc.includes('modalAcildi("katilimNotModal")') && appSrc.includes('modalKapandi("veliHaftaModal")') && appSrc.includes('modalKapandi("dersDetayModal")') && appSrc.includes('modalAcildi("pngModal")') && appSrc.includes('modalKapandi("pngModal")') && html.includes('modalAcildi("odWaModal")') && html.includes('modalKapandi("odWaModal")');
t("modal odak tuzağı: açılışta ilk odağa odak + Tab/Shift+Tab döngüsü + Escape (waModal hariç) + kapanınca açan öğeye dönüş",
  a11yTrap);

/* ---- 6) Üç kopya + süit kaydı ---- */
const kopyalar = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
const tm = readFileSync("test.mjs", "utf8");
t("üç kopya app.js RP-OGRT-COMBO içerir + test.mjs'te tam 1 kez",
  kopyalar.every(s => s.includes("RP-OGRT-COMBO") && s.includes("window.__rpOgrtTus") && s === appSrc) && (tm.match(/ks-rp-ogretmen-combo\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
