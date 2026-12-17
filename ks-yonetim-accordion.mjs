let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 33) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-yonetim-accordion.mjs kosan=" + __kosan + " beklenen=33"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-yonetim-accordion.mjs:" + __kosan + ":33"); } });
/* ks-yonetim-accordion.mjs — YÖNETİM ACCORDION süiti (Adım 2 + Adım 3)
   Kapsam: 4 panel (Öğretmen Tanımlama · Öğrenci & Sınıf · Ek Ders · Ayarlar & Yedekleme)
   artık açılır-kapanır başlıklardır (katlaHTML deseni: gerçek <button>, aria-expanded,
   aria-controls, chevron, hidden panel) · varsayılan ui.sekme = "" (hepsi kapalı) ·
   exclusive davranış (yonetimKatlaToggle; bir açılınca diğerleri kapanır) ·
   başlık özetleri genelBakisVeri() tek geçişinden · ui.sekme / sec(ad) semantiği korunur ·
   yonetimPanelAc derin bağlantı yardımcısı · Genel Bakış şeridi accordion dışında kalır ·
   ek-ders.js pill bar kaldırıldı · katlaToggle (Ayarlar kartları) bozulmadı. */
import { readFileSync } from "node:fs";
const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const ekKaynak = readFileSync("ek-ders.js", "utf8");
const inlineBloklar = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("\n;\n");
const scripts = [appKaynak, "\n;\n", ekKaynak, "\n;\n", inlineBloklar].join("");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
const elStub = () => ({ options: [], getContext: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, innerHTML: "", textContent: "", value: "", appendChild() {}, remove() {}, click() {}, scrollIntoView() {}, addEventListener() {}, dataset: {}, querySelectorAll: () => [], files: [] });
const ids = {};
const baseGet = (id) => { if (!ids[id]) ids[id] = elStub(); return ids[id]; };
const scrolled = [];
const sc = (id) => { const e = baseGet(id); e.scrollIntoView = () => { scrolled.push(id); }; return e; };
global.document = {
  getElementById: (id) => { const e = baseGet(id); if (!e.__scroll) { e.__scroll = true; e.scrollIntoView = () => { scrolled.push(id); }; } return e; },
  addEventListener() {}, removeEventListener() {},
  createElement: () => elStub(),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll: () => []
};
const lsOku = [];
global.localStorage = {
  getItem: (k) => { lsOku.push(k); return (k in store) ? store[k] : null; },
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓ " : "  ✗ ") + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const EXPORTS = "{ DB, ui, renderYonetim, yonetimBolumHTML, yonetimAccordionHTML, yonetimPanelAc, yonetimKatlaToggle, yonetimKatlaDurumSenkron, sec, genelBakisVeri, genelBakisSeridiHTML, genelBakisGit, donemRozeteGit, katlaHTML, katlaToggle, ayarTab, ogretmenTab, ogrenciTab, DERSLER, LS_KEY, SON_YEDEK_KEY }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (ui + Yönetim accordion yardımcıları)", typeof api.ui === "object" && typeof api.yonetimPanelAc === "function" && typeof api.yonetimKatlaToggle === "function" && typeof api.yonetimBolumHTML === "function");
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}

/* Örnek veri: 2 öğretmen · 3 öğrenci · 2 sınıf · 2 ek ders kaydı · son yedek 2 saat önce */
api.DB.ogretmenler = [
  { id: "t1", ad: "Ayşe Öğretmen", brans: "mat", avail: { sinif: {}, musait: [] } },
  { id: "t2", ad: "Mehmet Öğretmen", brans: "fiz", avail: { sinif: {}, musait: [] } }
];
api.DB.ogrenciler = [
  { id: "o1", ad: "Ali Veli", sinif: "9A", tel: "", veliTel: "5551110000", anneTel: "5551110000", babaTel: "" },
  { id: "o2", ad: "Ayşe Can", sinif: "9A", tel: "", veliTel: "5552220000", anneTel: "5552220000", babaTel: "" },
  { id: "o3", ad: "Can Demir", sinif: "10B", tel: "", veliTel: "5553330000", anneTel: "5553330000", babaTel: "" }
];
api.DB.sinifProg = { "9A": ["0-1"], "10B": [] };
const dersId0 = api.DERSLER && api.DERSLER[0] ? api.DERSLER[0].id : "mat";
api.DB.ekDersler = [
  { id: "ek1", sinif: "9A", dersId: dersId0, konu: "Test konu 1", ogretmen: "Ayşe Öğretmen", tarih: "2030-01-07", saat: "15:30", durum: "planlandi", donemId: api.DB.aktifDonemId || "donem-2026-2027" },
  { id: "ek2", sinif: "10B", dersId: dersId0, konu: "Test konu 2", ogretmen: "Mehmet Öğretmen", tarih: "2030-01-08", saat: "16:20", durum: "planlandi", donemId: api.DB.aktifDonemId || "donem-2026-2027" }
];
store[api.LS_KEY] = JSON.stringify({ odevler: [] });
store[api.SON_YEDEK_KEY] = new Date(Date.now() - 2 * 3600 * 1000).toISOString();

const yb = () => ids.yonetimBolum ? (ids.yonetimBolum.innerHTML || "") : "";
const BAR = (a) => 'id="yonetim-' + a + 'Bar"';
const panelAcik = (h, a) => h.includes('id="yonetim-' + a + 'Bar" aria-expanded="true"') && h.includes('<div id="yonetim-' + a + 'Icerik">');
const panelKapali = (h, a) => h.includes('id="yonetim-' + a + 'Bar" aria-expanded="false"') && h.includes('<div id="yonetim-' + a + 'Icerik" hidden></div>');
const SEO = ["ogretmen", "ogrenci", "ekders", "ayar"];

console.log("1) Varsayılan durum ve kaynak sözleşmesi:");
t("ui.sekme varsayılanı boş (hepsi kapalı)", api.ui.sekme === "", JSON.stringify(api.ui.sekme));
t("ui.katla Yönetim anahtarları varsayılan false (4 panel)", SEO.every((a) => api.ui.katla["yonetim-" + a] === false));
t("ek-ders.js pill bar kaldırıldı (onclick=\"sec(\" yok, pill kabı yok)", !/onclick="sec\(/.test(ekKaynak) && !ekKaynak.includes("rounded-full p-1 overflow-x-auto"));
t("ek-ders.js yönetim alanını tek noktadan yazar ($(\"yonetimBolum\").innerHTML = tam 1)", (ekKaynak.match(/\$\("yonetimBolum"\)\.innerHTML =/g) || []).length === 1);
t("ek-ders.js override'ı donemSeciciKutu üretmez", !ekKaynak.includes('id="donemSeciciKutu"'));

console.log("2) Accordion başlıkları (kapalı varsayılan):");
api.renderYonetim();
let h = yb();
t("4 başlık gerçek <button type=\"button\"> ile üretilir", SEO.every((a) => h.includes('<button type="button" ' + BAR(a))) && (h.match(/<button type="button" id="yonetim-[a-z]+Bar"/g) || []).length === 4);
t("4 başlık kapalı: aria-expanded=false + aria-controls + panel hidden + chevron rotate-180", SEO.every((a) => h.includes(BAR(a) + ' aria-expanded="false" aria-controls="yonetim-' + a + 'Icerik"') && panelKapali(h, a) && new RegExp('id="yonetim-' + a + 'Ok" class="[^"]*rotate-180').test(h)));
t("başlık tıklaması yonetimKatlaToggle'a bağlı (4 başlık)", SEO.every((a) => h.includes('onclick="yonetimKatlaToggle(\'yonetim-' + a + '\')"')));
t("kapalı panel içerikleri boş (yalnız açık panel çizilir)", ["donemYonetimiKart", "o-ad", "ek-formKart", "ogrAramaInput"].every((x) => !h.includes('id="' + x + '"')));
t("4 başlık sırası: Öğretmen → Öğrenci & Sınıf → Ek Ders → Ayarlar", h.indexOf(BAR("ogretmen")) < h.indexOf(BAR("ogrenci")) && h.indexOf(BAR("ogrenci")) < h.indexOf(BAR("ekders")) && h.indexOf(BAR("ekders")) < h.indexOf(BAR("ayar")));

console.log("3) Başlık özetleri (genelBakisVeri tek geçişi):");
const v = api.genelBakisVeri();
const ozetAl = (a) => { const i = h.indexOf(BAR(a)); return i < 0 ? "" : h.slice(i, h.indexOf("</button>", i)); };
t("genelBakisVeri ekDers sayısını da tek geçişte verir (2)", v.ekDers === 2 && v.ogretmen === 2 && v.ogrenci === 3 && v.sinif === 2, JSON.stringify({ ekDers: v.ekDers, ogretmen: v.ogretmen, ogrenci: v.ogrenci, sinif: v.sinif }));
t("Öğretmen Tanımlama özeti: · 2 öğretmen", ozetAl("ogretmen").includes("· 2 öğretmen"));
t("Öğrenci & Sınıf özeti: · 3 öğrenci · 2 sınıf", ozetAl("ogrenci").includes("· 3 öğrenci · 2 sınıf"));
t("Ek Ders özeti: · 2 kayıt", ozetAl("ekders").includes("· 2 kayıt"));
t("Ayarlar özeti: · Son yedek: 2 saat önce + yeşil ton", ozetAl("ayar").includes("Son yedek: 2 saat önce") && ozetAl("ayar").includes("text-emerald-700"));
delete store[api.SON_YEDEK_KEY];
api.renderYonetim(); h = yb();
t("yedek yoksa Ayarlar özeti kırmızı: Son yedek: Hiç yedek yok", ozetAl("ayar").includes("Son yedek: Hiç yedek yok") && ozetAl("ayar").includes("text-rose-600"));
store[api.SON_YEDEK_KEY] = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
t("Genel Bakış şeridi accordion'ın dışında/üstünde ve tek parça", (h.match(/id="genelBakisSerit"/g) || []).length === 1 && h.indexOf('id="genelBakisSerit"') < h.indexOf(BAR("ogretmen")) && !/id="genelBakisSerit"[^>]*aria-expanded/.test(h));

console.log("4) ui.sekme tek doğruluk kaynağı + exclusive davranış:");
api.ui.sekme = "ayar"; api.renderYonetim(); h = yb();
t("ui.sekme=\"ayar\"; renderYonetim() → yalnız Ayarlar paneli açık ve içerik dolu", panelAcik(h, "ayar") && h.includes('id="donemYonetimiKart"') && h.includes('id="arsivGuvenligiKart"') && SEO.filter((a) => a !== "ayar").every((a) => panelKapali(h, a)));
const t1 = api.yonetimKatlaToggle("yonetim-ogretmen"); h = yb();
t("yonetimKatlaToggle('yonetim-ogretmen') → ui.sekme 'ogretmen', Öğretmen açık, Ayarlar kapandı", t1 === true && api.ui.sekme === "ogretmen" && panelAcik(h, "ogretmen") && panelKapali(h, "ayar") && !h.includes('id="donemYonetimiKart"'));
const t2 = api.yonetimKatlaToggle("yonetim-ekders"); h = yb();
t("exclusive: başka başlığa geçince önceki kapanır (Ek Ders açık, Öğretmen kapalı)", t2 === true && api.ui.sekme === "ekders" && panelAcik(h, "ekders") && h.includes("Ek Ders Planla") && panelKapali(h, "ogretmen"));
const t3 = api.yonetimKatlaToggle("yonetim-ekders"); h = yb();
t("aynı başlığa ikinci tıklama kapatır: ui.sekme \"\" → hepsi kapalı", t3 === false && api.ui.sekme === "" && SEO.every((a) => panelKapali(h, a)) && !h.includes('id="ek-formKart"'));
api.sec("ogrenci"); h = yb();
t("sec('ogrenci') semantiği korunur: ui.sekme 'ogrenci', yalnız Öğrenci & Sınıf açık", api.ui.sekme === "ogrenci" && panelAcik(h, "ogrenci") && h.includes('id="o-ad"') && SEO.filter((a) => a !== "ogrenci").every((a) => panelKapali(h, a)));
api.sec("ayar"); h = yb();
t("sec('ayar') → Öğrenci kapanır, yalnız Ayarlar açık", api.ui.sekme === "ayar" && panelAcik(h, "ayar") && panelKapali(h, "ogrenci") && h.includes('id="donemYonetimiKart"'));

console.log("5) Derin bağlantılar (yonetimPanelAc):");
scrolled.length = 0;
api.yonetimPanelAc("ayar", "donemYonetimiKart"); h = yb();
t("yonetimPanelAc('ayar','donemYonetimiKart') → panel açılır + hedefe kaydırılır", api.ui.sekme === "ayar" && panelAcik(h, "ayar") && h.includes('id="donemYonetimiKart"') && scrolled.includes("donemYonetimiKart"));
api.sec("ogretmen"); scrolled.length = 0;
api.donemRozeteGit(); h = yb();
t("donemRozeteGit() → Ayarlar + Dönem Yönetimi kartı", api.ui.sekme === "ayar" && panelAcik(h, "ayar") && h.includes('id="donemYonetimiKart"'));
api.genelBakisGit("ogretmen"); h = yb();
t("şerit: genelBakisGit('ogretmen') → Öğretmen paneli açık", api.ui.sekme === "ogretmen" && panelAcik(h, "ogretmen"));
api.genelBakisGit("ogrenci"); h = yb();
t("şerit: genelBakisGit('ogrenci') → Öğrenci & Sınıf paneli açık", api.ui.sekme === "ogrenci" && panelAcik(h, "ogrenci"));
api.genelBakisGit("arsiv"); h = yb();
t("şerit: genelBakisGit('arsiv') → Ayarlar paneli açık, Arşiv Güvenliği kartı içerikte", api.ui.sekme === "ayar" && panelAcik(h, "ayar") && h.includes('id="arsivGuvenligiKart"'));
t("4 dış giriş yonetimPanelAc kullanır (waTaslakDuzenle · __rpOgrenciDuzenle · komutPaletiSec · donemRozeteGit)", appKaynak.includes('yonetimPanelAc("ayar", "waSablonKart")') && appKaynak.includes('yonetimPanelAc("ogrenci", "d-ad")') && appKaynak.includes('yonetimPanelAc("ogretmen")') && appKaynak.includes('yonetimPanelAc("ayar", "donemYonetimiKart")'));

console.log("6) Mevcut desenler bozulmadı + tek geçiş:");
api.sec("ayar");
const AYAR_KATLA = ["ayar-wa-sablon", "ayar-excel-csv", "ayar-aylik-excel", "ayar-cakisma", "ayar-dis-liste", "ayar-bakim"];
t("katlaToggle (Ayarlar kartları) çoklu açık kalır — Yönetim exclusive'inden bağımsız", AYAR_KATLA.every((id) => api.ui.katla[id] === false) && api.katlaToggle("ayar-bakim") === true && api.katlaToggle("ayar-excel-csv") === true && api.ui.katla["ayar-bakim"] === true && api.ui.katla["ayar-excel-csv"] === true && api.katlaToggle("ayar-bakim") === false && api.katlaToggle("ayar-excel-csv") === false);
api.ui.sekme = ""; lsOku.length = 0;
api.renderYonetim();
t("renderYonetim (hepsi kapalı) tek geçiş: localStorage en fazla 2 okuma (LS_KEY≤1 + SON_YEDEK_KEY≤1)", lsOku.filter((k) => k === api.LS_KEY).length <= 1 && lsOku.filter((k) => k === api.SON_YEDEK_KEY).length <= 1, lsOku.join(","));
const tsrc = readFileSync("test.mjs", "utf8");
t("ks-yonetim-accordion.mjs test.mjs'te tam 1 kez", (tsrc.match(/ks-yonetim-accordion\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
