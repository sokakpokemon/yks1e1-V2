let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 32) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-tema-sinif-filtre.mjs kosan=" + __kosan + " beklenen=32"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-tema-sinif-filtre.mjs:" + __kosan + ":32"); } });
/* ks-tema-sinif-filtre.mjs — TEMA / SINIF-FİLTRESİ / NOT-KALICILIĞI / KLAVYE / İPUCU süiti.
   Kapsam: karanlık tema (localStorage + html damgası + üst bar düğmesi + CSS) ·
   Rapor Merkezi sınıf filtresi (liste + devamsızlık + temizle + CSV) ·
   öğretmen notunun öğrenci+hafta anahtarıyla kalıcılığı · komut paletinde ok tuşu
   seçimi ve Enter ile seçili sonuca gitme · ilk açılış kısayol ipucu · üç kopya · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
const htmlKok = { _attr: {}, setAttribute(k, v) { this._attr[k] = v; }, removeAttribute(k) { delete this._attr[k]; }, getAttribute(k) { return this._attr[k] || null; } };
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
const reg = {};
const toastlar = [];
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(x) { this._s.add(x); }, remove(x) { this._s.delete(x); }, toggle() {}, contains(x) { return this._s.has(x); } },
    appendChild(c) { if (id === "toastAlan") toastlar.push(c); }, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
    getContext: () => null, hasAttribute: () => false, contains: () => false,
    getAttribute: () => null, setAttribute() {}, innerHTML: ""
  };
  reg[id] = e;
  return e;
};
for (const m of html.matchAll(/id="([^"]+)"/g)) el(m[1]);
global.document = {
  documentElement: htmlKok,
  getElementById: (i) => reg[i] || null,
  addEventListener() {}, removeEventListener() {},
  createElement: () => el("anon" + Math.random()),
  body: { appendChild() {}, removeChild() {} },
  querySelector: () => null,
  querySelectorAll() { return [el("sahte" + Math.random())]; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
const grafikler = {};
function ChartSahte(ctx, cfg) {
  this.id = "c" + Object.keys(grafikler).length;
  this.options = (cfg && cfg.options) || {};
  this.updateSay = 0;
  this.update = () => { this.updateSay++; };
  this.destroy = () => {};
  grafikler[this.id] = this;
}
ChartSahte.register = function (p) { globalThis.__kayitliEklenti = p; };
ChartSahte.defaults = {};
ChartSahte.instances = grafikler;
global.Chart = ChartSahte;

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-tema-sinif-filtre — Tema · Sınıf Filtresi · Not Kalıcılığı ===");

function ac() {
  return new Function(scripts + "\nreturn { DB, ui, temaOku, temaUygula, temaKaydet, temaDegistir, grafikTemaRenkleri, grafikTemaUygula, grafikTemaEklentisi, grafikTemaYenile, veliNotMetni, veliNotKaydet, veliOzetHTML, veliHaftaCiz, ayRaporCiz, ayRaporSec, komutPaletiAc, komutPaletiCiz, aktifDonemId };\n")();
}

let api;
try {
  api = ac();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
const DB = api.DB;
const D = api.aktifDonemId();

/* ---- Kontrollü veri: iki sınıf ---- */
DB.ogrenciler = [
  { id: "o1", ad: "Dilara Öz", sinif: "12-DİL", veliTel: "5551110001" },
  { id: "o2", ad: "Buse Yılmaz", sinif: "11-B", veliTel: "5551110002" }
];
DB.dersler = [
  { id: "a1", ogrenciId: "o1", ogrenciAd: "Dilara Öz", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-07", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a2", ogrenciId: "o2", ogrenciAd: "Buse Yılmaz", ogretmenAd: "MEHMET T", dersId: "fiz", tarih: "2026-12-08", saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D }
];
DB.odevler = [];
DB.denemeler = [];

/* ---- 1) Tema ---- */
t("Tema: kayıt yoksa varsayılan açık", api.temaOku() === "acik" && !htmlKok.getAttribute("data-tema"));
api.temaDegistir();
t("Tema: koyu seçimi localStorage'a yazılır ve html'e damga basılır",
  store["yksOto_tema_v1"] === "koyu" && htmlKok.getAttribute("data-tema") === "koyu" && reg["temaBtnYazi"].textContent === "Açık Tema");
api.temaDegistir();
t("Tema: ikinci tıklama açık temaya döner ve damga kaldırılır",
  store["yksOto_tema_v1"] === "acik" && htmlKok.getAttribute("data-tema") === null && reg["temaBtnYazi"].textContent === "Karanlık Tema");
t("Tema: üst barda tema düğmesi var (aria-pressed + etiket)",
  html.includes('id="temaBtn"') && html.includes('onclick="temaDegistir()"') && html.includes('aria-pressed=') && html.includes('id="temaBtnYazi"'));
t("Tema: karanlık stil index.html içinde (zemin, kart, yazı)",
  html.includes('html[data-tema="koyu"] body') && html.includes('html[data-tema="koyu"] .kart') && html.includes('html[data-tema="koyu"] .text-slate-800'));
t("Tema: erken tema betiği body'den önce çalışır",
  html.indexOf("yksOto_tema_v1") > 0 && html.indexOf("yksOto_tema_v1") < html.indexOf("<body"));

/* ---- 2) Sınıf filtresi ---- */
const RP = W.__rpDurum;
t("Sınıf filtresi: varsayılan boş (tüm sınıflar)", RP.sinif === "");
RP.bolum = "liste";
const tumListe = W.__rpEkran();
t("Sınıf filtresi: liste seçenekleri öğrenci sınıflarından üretilir",
  tumListe.includes('id="rpSinif"') && tumListe.includes(">12-DİL<") && tumListe.includes(">11-B<") && tumListe.includes("Tüm sınıflar"));
W.__rpFiltre("sinif", "12-DİL");
const dilListe = W.__rpEkran();
t("Sınıf filtresi: liste yalnız seçilen sınıfın kayıtlarını gösterir",
  RP.sinif === "12-DİL" && dilListe.includes('truncate">Dilara Öz') && !dilListe.includes('truncate">Buse Yılmaz'), dilListe.slice(0, 160));
RP.bolum = "devamsizlik";
const dilDevam = W.__rpEkran();
t("Sınıf filtresi: devamsızlık tablosu yalnız seçilen sınıfı gösterir",
  dilDevam.includes("Dilara Öz") && !dilDevam.includes("Buse Yılmaz") && dilDevam.includes('id="rpSinif"'));
W.__rpTemizle();
RP.bolum = "liste";
const temiz = W.__rpEkran();
t("Sınıf filtresi: Filtreleri Temizle sınıfı sıfırlar",
  RP.sinif === "" && temiz.includes("Dilara Öz") && temiz.includes("Buse Yılmaz"));
t("Sınıf filtresi: CSV indirici aynı süzülmüş listeyi kullanır",
  /window\.__rpCsvIndir = function \(\) \{[\s\S]*?rpListeVerisi\(\)\.liste/.test(appSrc) &&
  /\["ogrenci", "ogretmen", "durum", "bas", "bit", "sinif", "ders"\]/.test(appSrc));

/* ---- 3) Klavye ile gezinme ---- */
DB.ogrenciler = [
  { id: "o1", ad: "Ali Veli", sinif: "12-A" },
  { id: "o2", ad: "Alper Kaya", sinif: "12-A" }
];
api.komutPaletiAc();
reg["komutPaletiInput"].value = "al";
api.komutPaletiCiz();
t("Klavye: ilk sonuç başlangıçta seçili",
  W.__komutPaletiSecim() === 0 && reg["komutPaletiSonuc"].innerHTML.includes('data-komut-idx="0" data-komut-secili="1"'));
W.__komutPaletiOk(1);
t("Klavye: aşağı ok seçimi sonraki sonuca taşır",
  W.__komutPaletiSecim() === 1 && reg["komutPaletiSonuc"].innerHTML.includes('data-komut-idx="1" data-komut-secili="1"'));
t("Klavye: seçili sonuç işaretli, diğeri değil",
  (reg["komutPaletiSonuc"].innerHTML.match(/data-komut-secili="1"/g) || []).length === 1 &&
  !reg["komutPaletiSonuc"].innerHTML.includes('data-komut-idx="0" data-komut-secili="1"'));
W.__komutPaletiOk(-1);
W.__komutPaletiOk(-1);
t("Klavye: yukarı ok ilk sonuçta kalır (sınır)",
  W.__komutPaletiSecim() === 0 && reg["komutPaletiSonuc"].innerHTML.includes('data-komut-idx="0" data-komut-secili="1"'));
W.__komutPaletiOk(1);
W.__komutPaletiSec("ogrenci", "o2");
t("Klavye: seçili sonuç açılır (ilk sonuç değil)",
  reg["ogrenciDetayIcerik"].innerHTML.includes("Alper Kaya"), reg["ogrenciDetayIcerik"].innerHTML.slice(0, 120));
t("Klavye: ok tuşları kaynakta ArrowDown/ArrowUp olarak bağlı",
  /k === "ArrowDown" \|\| k === "ArrowUp"/.test(appSrc) && /komutPaletiOk\(k === "ArrowDown" \? 1 : -1\)/.test(appSrc) && /komutPaletiDuz\[komutPaletiSecim\]/.test(appSrc));

/* ---- 4) Not kalıcılığı ---- */
api.ui.veliHafta = "2026-12-09";
W.__veliNot({ getAttribute: () => "o1", value: "Haftalık not" });
t("Not kalıcılığı: not öğrenci + hafta anahtarıyla localStorage'a yazılır",
  store["yksOto_veliNotlari_v1"] && JSON.parse(store["yksOto_veliNotlari_v1"])["o1|2026-12-07"] === "Haftalık not");
const api2 = ac();
api2.ui.veliHafta = "2026-12-09";
t("Not kalıcılığı: sayfa yeniden açılınca not geri yüklenir",
  api2.veliNotMetni("o1", "2026-12-07") === "Haftalık not", api2.veliNotMetni("o1", "2026-12-07"));
api2.veliNotKaydet("o1", "Gelecek hafta notu", "2026-12-14");
t("Not kalıcılığı: farklı haftanın notu ayrı tutulur",
  api2.veliNotMetni("o1", "2026-12-07") === "Haftalık not" && api2.veliNotMetni("o1", "2026-12-14") === "Gelecek hafta notu");

/* ---- 5) Kısayol ipucu ---- */
delete store["yksOto_komutIpucu_v1"];
delete store["yksOto_komutKullanildi_v1"];
toastlar.length = 0;
W.__komutPaletiIpucu();
t("Kısayol ipucu: bir kez gösterilir ve bayrak yazılır",
  toastlar.length === 1 && store["yksOto_komutIpucu_v1"] === "1");
W.__komutPaletiIpucu();
t("Kısayol ipucu: ikinci kez gösterilmez",
  toastlar.length === 1);
delete store["yksOto_komutIpucu_v1"];
store["yksOto_komutKullanildi_v1"] = "1";
toastlar.length = 0;
W.__komutPaletiIpucu();
t("Kısayol ipucu: Ctrl+K kullanıldıysa gösterilmez",
  toastlar.length === 0);

/* ---- 5b) Grafik tema renkleri ---- */
api.temaKaydet("koyu");
const koyuRenk = api.grafikTemaRenkleri();
api.grafikTemaEklentisi();
const sahteGrafik = new global.Chart(null, { options: { scales: { y: { ticks: {}, grid: {} } }, plugins: { legend: {} } } });
const guncellenen = api.grafikTemaYenile();
api.temaKaydet("acik");
const acikRenk = api.grafikTemaRenkleri();
t("Grafik: karanlıkta eksen ve lejant açık renge döner",
  koyuRenk.yazi === "#cbd5e1" && koyuRenk.lejant === "#e2e8f0" && koyuRenk.izgara.indexOf("148,163,184") >= 0, JSON.stringify(koyuRenk));
t("Grafik: açık temada koyu renklere döner",
  acikRenk.yazi === "#475569" && acikRenk.lejant === "#334155");
t("Grafik: varsayılan renk yazılır ve tema değişince grafik yenilenir",
  global.Chart.__temaSar === true && global.Chart.defaults.color === "#cbd5e1" &&
  guncellenen === 1 && sahteGrafik.updateSay === 2 && sahteGrafik.options.scales.y.ticks.color === "#cbd5e1",
  "guncellenen=" + guncellenen + " update=" + sahteGrafik.updateSay);
api.grafikTemaYenile();
t("Grafik: açık temaya dönüşte grafik renkleri koyulaşır",
  sahteGrafik.options.scales.y.ticks.color === "#475569", JSON.stringify(sahteGrafik.options.scales.y));

/* ---- 5c) Veli özeti + aylık rapor sınıf filtresi ---- */
DB.ogrenciler = [
  { id: "o1", ad: "Dilara Öz", sinif: "12-DİL" },
  { id: "o2", ad: "Buse Yılmaz", sinif: "11-B" }
];
DB.dersler = [
  { id: "a1", ogrenciId: "o1", ogrenciAd: "Dilara Öz", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-07", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a2", ogrenciId: "o2", ogrenciAd: "Buse Yılmaz", ogretmenAd: "MEHMET T", dersId: "fiz", tarih: "2026-12-08", saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D }
];
api.ui.veliHafta = "2026-12-09";
const tumOzet = api.veliOzetHTML();
api.ui.veliSinif = "12-DİL";
api.veliHaftaCiz();
const dilOzet = api.veliOzetHTML();
const dilBar = reg["veliHaftaBar"].innerHTML;
api.ui.veliSinif = "";
api.veliHaftaCiz();
const tekrarTum = api.veliOzetHTML();
t("Veli özeti: sınıf filtresi yalnız seçilen sınıfı listeler",
  tumOzet.includes("Dilara Öz") && tumOzet.includes("Buse Yılmaz") &&
  dilOzet.includes("Dilara Öz") && !dilOzet.includes("Buse Yılmaz") &&
  dilBar.includes('__veliSinif(this.value)') && dilBar.includes(">12-DİL<"));
t("Veli özeti: filtre temizlenince tüm sınıflar geri gelir",
  api.ui.veliSinif === "" && tekrarTum.includes("Buse Yılmaz"));
api.ui.ayRaporAy = "2026-12";
api.ayRaporSec("sinif", "11-B");
const ayBar = reg["ayRaporBar"].innerHTML;
t("Aylık rapor: sınıf seçimi öğrenci listesini süzer ve ilk öğrenciyi seçer",
  api.ui.ayRaporSinif === "11-B" && api.ui.ayRaporOgr === "o2" &&
  ayBar.includes("Buse Yılmaz") && !ayBar.includes("Dilara Öz") &&
  ayBar.includes("ayRaporSec('sinif'") && ayBar.includes("ayRaporSec('ogr'"));

/* ---- 6) Aynalar + süit kaydı ---- */
const appKopya = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
const htmlKopya = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
const tm = readFileSync("test.mjs", "utf8");
t("Üç kopya + süit kaydı: tema, sınıf filtresi ve kalıcı not üç dosyada",
  appKopya.every(s => s.includes("function temaDegistir()") && s.includes("yksOto_veliNotlari_v1") && s.includes("__rpSinifFiltre")) &&
  htmlKopya.every(s => s.includes('id="temaBtn"') && s.includes('html[data-tema="koyu"]')) &&
  (tm.match(/ks-tema-sinif-filtre\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
