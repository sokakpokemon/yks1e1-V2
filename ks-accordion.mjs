let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 24) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-accordion.mjs kosan=" + __kosan + " beklenen=24"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-accordion.mjs:" + __kosan + ":24"); } });
/* ks-accordion.mjs — KATLA süiti (ortak açılır-kapanır bölüm yardımcısı)
   Kapsam: katlaHTML üretimi (gerçek <button type="button">, aria-expanded, aria-controls,
   chevron rotate-180, panel hidden) · ui.katla varsayılanları · Ayarlar kartları kapalı,
   Arşiv/Dönem kartları açık kalır · Detaylı Analiz ortak yardımcıya taşındı ve ui.analizAcik
   semantiği korunur · katlaToggle DOM'da yerinde aç/kapa. Klavye davranışı native button'dan
   gelir; gerçek tarayıcı testi e2e/accordion-ayarlar.spec.mjs içindedir. */
import { readFileSync } from "node:fs";
const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const testKaynak = readFileSync("test.mjs", "utf8");
const scripts = [appKaynak, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
const elStub = () => ({ options: [], getContext: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, innerHTML: "", textContent: "", value: "", appendChild() {}, remove() {}, click() {}, scrollIntoView() {}, addEventListener() {}, dataset: {}, querySelectorAll: () => [] });
const ids = { analizBolum: elStub() };
global.document = {
  getElementById: (id) => { if (ids[id]) return ids[id]; return elStub(); },
  addEventListener() {}, removeEventListener() {},
  createElement: () => elStub(),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll: () => []
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓ " : "  ✗ ") + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const EXPORTS = "{ ui, katlaHTML, katlaToggle, ayarTab, renderAnaliz, analizToggle }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (katlaHTML + katlaToggle + ui.katla)", typeof api.katlaHTML === "function" && typeof api.katlaToggle === "function" && !!api.ui.katla);
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}
const { ui } = api;
const analizEl = ids.analizBolum;
const ayar = api.ayarTab();
const IDS = ["ayar-wa-sablon", "ayar-excel-csv", "ayar-aylik-excel", "ayar-cakisma", "ayar-dis-liste", "ayar-bakim"];

console.log("1) Varsayılan durum (ui.katla):");
t("ui.katla varsayılanları açıkça tanımlı (analiz + 6 Ayarlar bölümü = false)", ui.katla.analiz === false && IDS.every((id) => ui.katla[id] === false));

console.log("2) Ayarlar kartları (kapalı varsayılan):");
t("ayarTab 6 katla başlık barı gerçek <button type=\"button\"> ile üretilir", IDS.every((id) => ayar.includes('<button type="button" id="' + id + 'Bar"')) && (ayar.match(/<button type="button" id="ayar-/g) || []).length === 6);
t("kapalı başlıklarda aria-expanded=\"false\"", IDS.every((id) => ayar.includes('id="' + id + 'Bar" aria-expanded="false"')));
t("her başlık aria-controls ile kendi paneline bağlı", IDS.every((id) => ayar.includes('aria-controls="' + id + 'Icerik"')));
t("her panel hidden özniteliğiyle gizli", IDS.every((id) => ayar.includes('<div id="' + id + 'Icerik" hidden>')));
t("kapalı panellerde chevron rotate-180", IDS.every((id) => new RegExp('id="' + id + 'Ok" class="[^"]*rotate-180').test(ayar)));
t("panellerde display:none yok (hidden özniteliği kullanılıyor)", IDS.every((id) => {
  const i = ayar.indexOf('<div id="' + id + 'Icerik"');
  return i >= 0 && !ayar.slice(i, i + 100).includes("display:none");
}));
t("bölüm başlıkları ayarTab içinde tam 1 kez", ["WhatsApp Mesaj Taslakları", "Excel / CSV Veri Yönetimi", "Aylık Excel Raporu", "Öğrenci Saat Çakışma Raporu", "Dış Liste Yükle", "Bakım"].every((b) => (ayar.split(b).length - 1) === 1));
t("hidden içerik DOM'da kalır (wa textarea · csv input · excel · çakışma · dış liste · bakım)", ayar.includes('id="wa-sablon-giris"') && ayar.includes('id="csvDosyaInput"') && ayar.includes("aylikExcelIndir()") && ayar.includes("Çakışma yok") && ayar.includes('id="disListeInput"') && ayar.includes("ornekYukle()"));
t("Arşiv Güvenliği · Arşiv Durumu · Dönem Yönetimi katlanmaz (açık kalır)", ayar.includes("Arşiv Güvenliği") && ayar.includes("Arşiv Durumu") && ayar.includes('id="donemYonetimiKart"') && !ayar.includes('aria-controls="donemYonetimi') && !ayar.includes('aria-controls="arsiv'));
const iVY = ayar.indexOf('data-ayar-grup="veri-yonetimi"');
const iPT = ayar.indexOf('data-ayar-grup="program-tanimlama"');
t("Ayarlar gruplama başlıkları: Veri Yönetimi + Program Tanımlama (görsel ayırıcı)", iVY >= 0 && iPT >= 0 && iVY < iPT && ayar.includes(">Veri Yönetimi</h3>") && ayar.includes(">Program Tanımlama</h3>"));
t("Veri Yönetimi grubu 8 kartı kapsar (WhatsApp Mesaj Taslakları · Arşiv Güvenliği · Arşiv Durumu · Bakım · Excel/CSV · Aylık Excel · Çakışma · Dış Liste)", ["WhatsApp Mesaj Taslakları", "Excel / CSV Veri Yönetimi", "Aylık Excel Raporu", "Öğrenci Saat Çakışma Raporu", "Dış Liste Yükle", "Arşiv Güvenliği", "Arşiv Durumu", "Bakım"].every((b) => { const i = ayar.indexOf(b); return i > iVY && i < iPT; }));
t("Program Tanımlama grubu Dönem Yönetimi kartını (Programı Kopyala dahil) kapsar", ayar.indexOf('id="donemYonetimiKart"') > iPT && ayar.indexOf("sablon-kopyala-btn") > iPT);

console.log("3) katlaHTML yardımcısı:");
t("varsayılan kapalı: aria-expanded=false + panel hidden + chevron rotate-180", (function () {
  const h = api.katlaHTML({ id: "t-kapali", baslik: "T", icerik: "<p>x</p>", acik: false });
  return ui.katla["t-kapali"] === false && h.includes('aria-expanded="false"') && h.includes('aria-controls="t-kapaliIcerik"') && h.includes('<div id="t-kapaliIcerik" hidden>') && h.includes("rotate-180");
})());
t("varsayılan açık: aria-expanded=true + panel hidden YOK + chevron düz", (function () {
  const h = api.katlaHTML({ id: "t-acik", baslik: "T", icerik: "<p>x</p>", acik: true });
  return ui.katla["t-acik"] === true && h.includes('aria-expanded="true"') && h.includes('<div id="t-acikIcerik"><p>x</p></div>') && !h.includes("rotate-180");
})());
t("önce ui.katla[id] durumunu kullanır (varsayılan parametresi ezmez)", (function () {
  ui.katla["t-durum"] = true;
  const h = api.katlaHTML({ id: "t-durum", baslik: "T", icerik: "x", acik: false });
  return h.includes('aria-expanded="true"') && !h.includes(" hidden>");
})());

console.log("4) Detaylı Analiz ortak yardımcıya taşındı:");
t("kapalı: gerçek button + aria-controls=analizIcerik + aria-expanded=false + panel hidden", (function () {
  ui.filtre = "hafta"; ui.katla.analiz = false; ui.analizAcik = false;
  api.renderAnaliz();
  const h = analizEl.innerHTML;
  return h.includes('<button type="button"') && h.includes('aria-controls="analizIcerik"') && h.includes('aria-expanded="false"') && h.includes('<div id="analizIcerik" hidden>');
})());
t("analizToggle açar: ui.katla.analiz=true + ui.analizAcik=true + aria-expanded=true + içerik görünür", (function () {
  api.analizToggle();
  const h = analizEl.innerHTML;
  return ui.katla.analiz === true && ui.analizAcik === true && h.includes('aria-expanded="true"') && h.includes('<div id="analizIcerik">') && h.includes("En çok ders alan öğrenciler");
})());
t("analizToggle tekrar kapatır: iki durum false + panel hidden geri gelir", (function () {
  api.analizToggle();
  const h = analizEl.innerHTML;
  return ui.katla.analiz === false && ui.analizAcik === false && h.includes('<div id="analizIcerik" hidden>');
})());

console.log("5) katlaToggle yerinde DOM güncellemesi:");
const fake = {
  "ayar-bakimBar": { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } },
  "ayar-bakimIcerik": { hidden: true, attrs: { hidden: "" }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } },
  "ayar-bakimOk": { classes: new Set(["rotate-180"]), classList: { toggle(c, f) { if (f) fake["ayar-bakimOk"].classes.add(c); else fake["ayar-bakimOk"].classes.delete(c); } } }
};
const gercekGet = global.document.getElementById;
global.document.getElementById = (id) => fake[id] || gercekGet(id);
ui.katla["ayar-bakim"] = false;
api.katlaToggle("ayar-bakim");
const acikOk = ui.katla["ayar-bakim"] === true && fake["ayar-bakimBar"].attrs["aria-expanded"] === "true" && fake["ayar-bakimIcerik"].hidden === false && !("hidden" in fake["ayar-bakimIcerik"].attrs) && !fake["ayar-bakimOk"].classes.has("rotate-180");
api.katlaToggle("ayar-bakim");
const kapaliOk = ui.katla["ayar-bakim"] === false && fake["ayar-bakimBar"].attrs["aria-expanded"] === "false" && fake["ayar-bakimIcerik"].hidden === true && "hidden" in fake["ayar-bakimIcerik"].attrs && fake["ayar-bakimOk"].classes.has("rotate-180");
global.document.getElementById = gercekGet;
t("katlaToggle DOM'da yerinde açar (aria-expanded=true · hidden kaldırıldı · chevron düz)", acikOk);
t("katlaToggle DOM'da yerinde kapatır (aria-expanded=false · hidden eklendi · chevron rotate-180)", kapaliOk);
t("katlaToggle başka bölümün durumuna dokunmaz (yalnız ui.katla[id] değişir)", ui.katla["ayar-excel-csv"] === false && ui.katla["ayar-bakim"] === false);

console.log("6) Süit kaydı:");
t("ks-accordion.mjs test.mjs'te tam 1 kez", (testKaynak.match(/ks-accordion\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
