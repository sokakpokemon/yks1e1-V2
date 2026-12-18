let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 57) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-yonetim-accordion.mjs kosan=" + __kosan + " beklenen=57"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-yonetim-accordion.mjs:" + __kosan + ":57"); } });
/* ks-yonetim-accordion.mjs — YÖNETİM ACCORDION süiti (Adım 2 + Adım 3 + ÖĞRENCİ/SINIF AYRIMI)
   Kapsam: 5 panel (Öğretmen Tanımlama · Öğrenci · Sınıf · Ek Ders · Ayarlar & Yedekleme)
   artık açılır-kapanır başlıklardır (katlaHTML deseni: gerçek <button>, aria-expanded,
   aria-controls, chevron, hidden panel) · varsayılan ui.sekme = "" (hepsi kapalı) ·
   exclusive davranış (yonetimKatlaToggle; bir açılınca diğerleri kapanır) ·
   başlık özetleri genelBakisVeri() tek geçişinden · ui.sekme / sec(ad) semantiği korunur ·
   yonetimPanelAc derin bağlantı yardımcısı · Genel Bakış şeridi accordion dışında kalır ·
   ek-ders.js pill bar kaldırıldı · katlaToggle (Ayarlar kartları) bozulmadı ·
   Öğrenci paneli: arama kutusu + sınıf filtresi (Tüm Sınıflar / mevcut sınıflar / Sınıfı boş)
   AND birlikte çalışır; sayaç (N / toplam), boş durum mesajı, Filtreleri Temizle. */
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

const EXPORTS = "{ DB, ui, renderYonetim, yonetimBolumHTML, yonetimAccordionHTML, yonetimPanelAc, yonetimKatlaToggle, yonetimKatlaDurumSenkron, sec, genelBakisVeri, genelBakisSeridiHTML, genelBakisGit, donemRozeteGit, katlaHTML, katlaToggle, ayarTab, ogretmenTab, ogrenciTab, sinifTab, ogrenciListeAra, ogrenciSinifFiltrele, ogrenciFiltreTemizle, ogrenciListeSiniflar, ogrenciListeSuz, DERSLER, LS_KEY, SON_YEDEK_KEY }";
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
const SEO = ["ogretmen", "ogrenci", "sinif", "ekders", "ayar"];

console.log("1) Varsayılan durum ve kaynak sözleşmesi:");
t("ui.sekme varsayılanı boş (hepsi kapalı)", api.ui.sekme === "", JSON.stringify(api.ui.sekme));
t("ui.katla Yönetim anahtarları varsayılan false (5 panel + yonetim-ogrenci-form)", SEO.every((a) => api.ui.katla["yonetim-" + a] === false) && api.ui.katla["yonetim-ogrenci-form"] === false && Object.keys(api.ui.katla).filter((k) => k.indexOf("yonetim-") === 0).length === 6);
t("ek-ders.js pill bar kaldırıldı (onclick=\"sec(\" yok, pill kabı yok)", !/onclick="sec\(/.test(ekKaynak) && !ekKaynak.includes("rounded-full p-1 overflow-x-auto"));
t("ek-ders.js yönetim alanını tek noktadan yazar ($(\"yonetimBolum\").innerHTML = tam 1)", (ekKaynak.match(/\$\("yonetimBolum"\)\.innerHTML =/g) || []).length === 1);
t("ek-ders.js override'ı donemSeciciKutu üretmez", !ekKaynak.includes('id="donemSeciciKutu"'));

console.log("2) Accordion başlıkları (kapalı varsayılan):");
api.renderYonetim();
let h = yb();
t("5 başlık gerçek <button type=\"button\"> ile üretilir", SEO.every((a) => h.includes('<button type="button" ' + BAR(a))) && (h.match(/<button type="button" id="yonetim-[a-z]+Bar"/g) || []).length === 5);
t("5 başlık kapalı: aria-expanded=false + aria-controls + panel hidden + chevron rotate-180", SEO.every((a) => h.includes(BAR(a) + ' aria-expanded="false" aria-controls="yonetim-' + a + 'Icerik"') && panelKapali(h, a) && new RegExp('id="yonetim-' + a + 'Ok" class="[^"]*rotate-180').test(h)));
t("başlık tıklaması yonetimKatlaToggle'a bağlı (5 başlık)", SEO.every((a) => h.includes('onclick="yonetimKatlaToggle(\'yonetim-' + a + '\')"')));
t("kapalı panel içerikleri boş (yalnız açık panel çizilir)", ["donemYonetimiKart", "o-ad", "sinifSec", "yeniSinifAd", "ek-formKart", "ogrAramaInput"].every((x) => !h.includes('id="' + x + '"')));
t("5 başlık sırası: Öğretmen → Öğrenci → Sınıf → Ek Ders → Ayarlar", h.indexOf(BAR("ogretmen")) < h.indexOf(BAR("ogrenci")) && h.indexOf(BAR("ogrenci")) < h.indexOf(BAR("sinif")) && h.indexOf(BAR("sinif")) < h.indexOf(BAR("ekders")) && h.indexOf(BAR("ekders")) < h.indexOf(BAR("ayar")));

console.log("3) Başlık özetleri (genelBakisVeri tek geçişi):");
const v = api.genelBakisVeri();
const ozetAl = (a) => { const i = h.indexOf(BAR(a)); return i < 0 ? "" : h.slice(i, h.indexOf("</button>", i)); };
t("genelBakisVeri ekDers sayısını da tek geçişte verir (2)", v.ekDers === 2 && v.ogretmen === 2 && v.ogrenci === 3 && v.sinif === 2, JSON.stringify({ ekDers: v.ekDers, ogretmen: v.ogretmen, ogrenci: v.ogrenci, sinif: v.sinif }));
t("Öğretmen Tanımlama özeti: · 2 öğretmen", ozetAl("ogretmen").includes("· 2 öğretmen"));
t("Öğrenci özeti: · 3 öğrenci · Sınıf özeti: · 2 sınıf", ozetAl("ogrenci").includes("· 3 öğrenci") && !ozetAl("ogrenci").includes("sınıf") && ozetAl("sinif").includes("· 2 sınıf"));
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
t("sec('ogrenci') semantiği korunur: ui.sekme 'ogrenci', yalnız Öğrenci açık (Sınıf programı YOK)", api.ui.sekme === "ogrenci" && panelAcik(h, "ogrenci") && h.includes('id="o-ad"') && h.includes('id="ogrListeArama"') && !h.includes('id="sinifSec"') && SEO.filter((a) => a !== "ogrenci").every((a) => panelKapali(h, a)));
api.sec("sinif"); h = yb();
t("sec('sinif') → yalnız Sınıf paneli açık (sınıf seçici + program ızgarası, Öğrenci formu YOK)", api.ui.sekme === "sinif" && panelAcik(h, "sinif") && h.includes('id="sinifSec"') && h.includes('id="yeniSinifAd"') && !h.includes('id="o-ad"') && !h.includes('id="ogrListeArama"') && SEO.filter((a) => a !== "sinif").every((a) => panelKapali(h, a)));
api.sec("ayar"); h = yb();
t("sec('ayar') → Öğrenci/Sınıf kapanır, yalnız Ayarlar açık", api.ui.sekme === "ayar" && panelAcik(h, "ayar") && panelKapali(h, "ogrenci") && panelKapali(h, "sinif") && h.includes('id="donemYonetimiKart"'));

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
t("şerit: genelBakisGit('ogrenci') → Öğrenci paneli açık", api.ui.sekme === "ogrenci" && panelAcik(h, "ogrenci") && h.includes('id="o-ad"') && !h.includes('id="sinifSec"'));
api.genelBakisGit("sinif"); h = yb();
t("şerit: genelBakisGit('sinif') → Sınıf paneli açık", api.ui.sekme === "sinif" && panelAcik(h, "sinif") && h.includes('id="sinifSec"'));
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
console.log("7) Öğrenci paneli arama + sınıf filtresi:");
api.DB.ogrenciler = [
  { id: "a1", ad: "Ahmet Yıldız", sinif: "11EA1", numara: "001", tel: "05551112233", veliTel: "05551112233", anneTel: "05551112233", babaTel: "" },
  { id: "a2", ad: "Ayşe Demir", sinif: "11EA1", numara: "002", tel: "", veliTel: "05552223344", anneTel: "05552223344", babaTel: "" },
  { id: "a3", ad: "Ahmet Kaya", sinif: "12-B", numara: "012", tel: "05553334455", veliTel: "", anneTel: "", babaTel: "" },
  { id: "a4", ad: "Mehmet Can", sinif: "", numara: "", tel: "", veliTel: "05554445566", anneTel: "05554445566", babaTel: "" },
  { id: "a5", ad: "Zeynep Kaya", sinif: "12-B", numara: "1", tel: "", veliTel: "", anneTel: "", babaTel: "" }
];
api.DB.sinifProg = { "11EA1": [], "12-B": [] };
api.ui.ogrenciArama = ""; api.ui.ogrenciSinifFiltre = "";
api.sec("ogrenci"); h = yb();
const secAl = () => { const i = h.indexOf('id="ogrSinifFiltre"'); return i < 0 ? "" : h.slice(i, h.indexOf("</select>", i)); };
const gorunur = (html, id) => html.includes("ogrenciDuzenle('" + id + "')");
t("Öğrenci paneli araç çubuğu: arama + sınıf filtresi + sayaç + Temizle", h.includes('id="ogrListeArama"') && h.includes('placeholder="Öğrenci ara..."') && h.includes('id="ogrSinifFiltre"') && h.includes('id="ogrFiltreTemizle"') && h.includes('Filtreleri Temizle') && h.includes('id="ogrListeSayac"') && h.includes('>5 öğrenci<'));
const secOps = secAl().replace(/ selected/g, "");
const opSira = ['<option value="">Tüm Sınıflar</option>', '<option value="11EA1">11EA1</option>', '<option value="12-B">12-B</option>', '<option value="__bos__">Sınıfı boş</option>'];
t("Sınıf filtresi seçenekleri: Tüm Sınıflar + mevcut sınıflar (alfabetik, tekrarsız) + en sonda Sınıfı boş", opSira.every((x) => secOps.includes(x)) && (secOps.match(/<option /g) || []).length === 4 && opSira.every((x, i) => i === 0 || secOps.indexOf(x) > secOps.indexOf(opSira[i - 1])));
api.ogrenciListeAra("Ahmet"); h = yb();
t("Arama: ad/soyad eşleşmesi (Ahmet → 2 / 5, iki sınıftaki Ahmet birden)", h.includes('>2 / 5 öğrenci<') && gorunur(h, "a1") && gorunur(h, "a3") && !gorunur(h, "a2") && !gorunur(h, "a4") && !gorunur(h, "a5"));
api.ogrenciListeAra("001"); h = yb();
t("Arama: numara sayısal normal (001 = 1 → numarası 001 ve 1 olan iki kayıt)", h.includes('>2 / 5 öğrenci<') && gorunur(h, "a1") && gorunur(h, "a5") && !gorunur(h, "a2") && !gorunur(h, "a3"));
api.ogrenciListeAra("11EA1"); h = yb();
t("Arama: sınıf adıyla eşleşme (11EA1 → 2 / 5)", h.includes('>2 / 5 öğrenci<') && gorunur(h, "a1") && gorunur(h, "a2") && !gorunur(h, "a3") && !gorunur(h, "a5"));
api.ogrenciListeAra("0555 333 44 55"); h = yb();
t("Arama: telefon (telNorm) eşleşmesi (0555 333 44 55 → yalnız Ahmet Kaya)", h.includes('>1 / 5 öğrenci<') && gorunur(h, "a3") && !gorunur(h, "a1") && !gorunur(h, "a4"));
api.ogrenciListeAra("zzzz"); h = yb();
t("Arama: eşleşme yok → 'Eşleşen öğrenci yok' + 0 / 5", h.includes("Eşleşen öğrenci yok") && h.includes('>0 / 5 öğrenci<') && !gorunur(h, "a1") && !gorunur(h, "a2"));
api.ogrenciFiltreTemizle(); api.ogrenciSinifFiltrele("11EA1"); h = yb();
t("Sınıf filtresi: 11EA1 → liste daralır (2 / 5)", api.ui.ogrenciSinifFiltre === "11EA1" && h.includes('>2 / 5 öğrenci<') && gorunur(h, "a1") && gorunur(h, "a2") && !gorunur(h, "a3") && !gorunur(h, "a4") && h.includes('value="11EA1" selected'));
api.ogrenciListeAra("Ahmet"); h = yb();
t("Arama + sınıf birlikte (AND): 11EA1 + Ahmet → yalnız 11EA1 içindeki Ahmet (1 / 5)", h.includes('>1 / 5 öğrenci<') && gorunur(h, "a1") && !gorunur(h, "a3") && !gorunur(h, "a2"));
api.ogrenciFiltreTemizle(); api.ogrenciSinifFiltrele("__bos__"); h = yb();
t("Sınıfı boş seçeneği → yalnız sınıfı boş/atanmamış öğrenci (1 / 5)", h.includes('>1 / 5 öğrenci<') && gorunur(h, "a4") && !gorunur(h, "a1") && !gorunur(h, "a2"));
api.ogrenciSinifFiltrele("11EA1"); api.ogrenciListeAra("Ahmet"); api.ogrenciFiltreTemizle(); h = yb();
t("Filtreleri Temizle → arama + sınıf sıfırlanır, tüm öğrenciler (5 öğrenci)", api.ui.ogrenciArama === "" && api.ui.ogrenciSinifFiltre === "" && h.includes('>5 öğrenci<') && ["a1", "a2", "a3", "a4", "a5"].every((id) => gorunur(h, id)) && h.includes('value="" selected'));
api.sec("sinif"); h = yb();
t("Sınıf panelinde araç çubuğu YOK; program ızgarası + kilit düğmesi görünür", !h.includes('id="ogrListeArama"') && !h.includes('id="ogrSinifFiltre"') && !h.includes('id="o-ad"') && h.includes("Sınıf Toplu Ders Programı") && h.includes("Hücreler kilitli") && h.includes('data-cizelge-kilit-btn="1"') && h.includes('id="sinifSec"'));
const ogrPanel = api.ogrenciTab(), sinifPanel = api.sinifTab();
t("Her iki panel tam genişlikte (eski iki sütun xl:grid-cols-12 / xl:col-span kalktı)", !ogrPanel.includes("xl:grid-cols-12") && !ogrPanel.includes("xl:col-span") && !sinifPanel.includes("xl:grid-cols-12") && !sinifPanel.includes("xl:col-span") && ogrPanel.includes('id="ogrArac"') && sinifPanel.includes('id="sinifSec"'));
console.log("8) Yeni Öğrenci formu (kapalı accordion) + kompakt liste:");
api.ui.katla["yonetim-ogrenci-form"] = false; api.ogrenciFiltreTemizle(); api.sec("ogrenci"); h = yb();
const formBarIdx = h.indexOf('id="yonetim-ogrenci-formBar"');
const formOkIdx = h.indexOf('id="yonetim-ogrenci-formOk"');
const formOkSinif = (h.match(/id="yonetim-ogrenci-formOk" class="([^"]*)"/) || ["", ""])[1];
t("Yeni Öğrenci formu varsayılan kapalı accordion: button + aria-expanded=false + aria-controls + hidden + chevron + ui.katla false", formBarIdx > 0 && h.includes('id="yonetim-ogrenci-formBar" aria-expanded="false" aria-controls="yonetim-ogrenci-formIcerik"') && h.includes('<div id="yonetim-ogrenci-formIcerik" hidden>') && formOkIdx > 0 && formOkSinif.includes("rotate-180") && api.ui.katla["yonetim-ogrenci-form"] === false);
t("Form başlığı ＋ Yeni Öğrenci + chevron ve katlaToggle bağlantısı", h.slice(formBarIdx, formOkIdx).includes("fa-plus") && h.slice(formBarIdx, formOkIdx).includes("Yeni Öğrenci") && h.includes('onclick="katlaToggle(\'yonetim-ogrenci-form\')"'));
api.katlaToggle("yonetim-ogrenci-form");
const acikPanel = api.ogrenciTab();
const acikOkSinif = (acikPanel.match(/id="yonetim-ogrenci-formOk" class="([^"]*)"/) || ["", ""])[1];
t("Başlık tıklanınca açılır: ui.katla true, panel hidden kalkar, aria-expanded=true, chevron döner", api.ui.katla["yonetim-ogrenci-form"] === true && acikPanel.includes('id="yonetim-ogrenci-formBar" aria-expanded="true" aria-controls="yonetim-ogrenci-formIcerik"') && acikPanel.includes('<div id="yonetim-ogrenci-formIcerik">') && !acikOkSinif.includes("rotate-180"));
const formSlice = acikPanel.slice(acikPanel.indexOf('id="yonetim-ogrenci-formIcerik"'), acikPanel.indexOf('id="ogrArac"'));
const alanSira = ["o-ad", "o-sinif", "o-numara", "o-tel", "o-veli-tel", "ogrenciEkle()"];
t("Açık form kompakt 2 sütun: Ad|Sınıf, Numara|Öğrenci Tel, Veli Tel|Kaydet (satır sırası korunur)", formSlice.includes('grid grid-cols-1 sm:grid-cols-2 gap-2') && alanSira.every((x, i) => formSlice.indexOf(x) >= 0 && (i === 0 || formSlice.indexOf(x) > formSlice.indexOf(alanSira[i - 1]))) && formSlice.includes("Öğrenciyi Kaydet") && !formSlice.includes("md:col-span-2"));
api.katlaToggle("yonetim-ogrenci-form");
const kapaliPanel = api.ogrenciTab();
t("Tekrar tıklanınca kapanır (ui.katla false + panel hidden)", api.ui.katla["yonetim-ogrenci-form"] === false && kapaliPanel.includes('<div id="yonetim-ogrenci-formIcerik" hidden>'));
const listeBas = kapaliPanel.indexOf('id="ogrListeSayac"');
t("Liste kapsayıcısı 16+ satır yüksekliğinde (h-[800px] ≈ 20 satır, overflow-y-auto; eski 320px kalktı)", kapaliPanel.includes('h-[800px] min-h-[640px] overflow-y-auto') && !kapaliPanel.includes("max-h-[320px]") && 800 / 40 >= 16);
t("Sayaç tek yerde: yalnız araç çubuğunda (KAYITLI ÖĞRENCİLER başlığında rozet yok)", (kapaliPanel.match(/id="ogrListeSayac"/g) || []).length === 1 && listeBas > kapaliPanel.indexOf('id="ogrArac"') && !kapaliPanel.slice(kapaliPanel.indexOf("Kayıtlı Öğrenciler"), kapaliPanel.indexOf('id="ogrArac"')).includes("bg-slate-100"));
const satirBas = kapaliPanel.indexOf('px-2 py-0.5 rounded-xl');
const satirSon = kapaliPanel.indexOf('</button></div></div>', satirBas);
const ilkSatir = kapaliPanel.slice(satirBas, satirSon + 22);
t("Satırlar kompakt: ince dikey padding (py-0.5), iki satır (leading-[15px] + 10.5px), avatar + numara + ad + sınıf + tel + ders korunur", satirBas > 0 && ilkSatir.includes('px-2 py-0.5 rounded-xl') && ilkSatir.includes('leading-[15px]') && ilkSatir.includes('text-[10.5px]') && ilkSatir.includes("Öğrenci numarası") && ilkSatir.includes("· ") && ilkSatir.includes(" ders") && ilkSatir.includes("w-8 h-8 rounded-full") && !ilkSatir.includes("py-2.5 rounded-xl border"));
t("İkonlar aynı 4 işlev: detay, WhatsApp, düzenle, sil — 20px (w-5 h-5), mobilde 2x2 grid, satırı büyütmez", ["ogrenciDetayAc(", "waGonder(", "ogrenciDuzenle(", "oSil("].every((x) => ilkSatir.includes(x)) && (ilkSatir.match(/w-5 h-5 rounded-full/g) || []).length === 4 && ilkSatir.includes('grid grid-cols-2 sm:flex') && !ilkSatir.includes("w-7 h-7"));
const tsrc = readFileSync("test.mjs", "utf8");
t("ks-yonetim-accordion.mjs test.mjs'te tam 1 kez", (tsrc.match(/ks-yonetim-accordion\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
