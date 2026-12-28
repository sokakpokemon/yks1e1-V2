let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 22) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-depolama-kalkani.mjs kosan=" + __kosan + " beklenen=22"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-depolama-kalkani.mjs:" + __kosan + ":22"); } });
/* ks-depolama-kalkani.mjs — DEPOLAMA-KALKANI süiti
   Kapsam: localStorage doluluk oranı + eşikler (%70 uyarı, %90 kritik) + Ayarlar kartı +
   saveDB yazma hatası bayrağı + tek okuma sözleşmesi + üç kopya/damga + süit kaydı.
   Salt-okuma: app.js/index.html'e yazmaz. */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const scripts = [appKaynak, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
const elStub = () => ({ options: [], getContext: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, innerHTML: "", textContent: "", value: "", appendChild() {}, remove() {}, click() {}, scrollIntoView() {}, addEventListener() {}, dataset: {}, querySelectorAll: () => [] });
const ids = {};
global.document = {
  getElementById: (id) => { if (ids[id]) return ids[id]; return elStub(); },
  addEventListener() {}, removeEventListener() {},
  createElement: () => elStub(),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll: () => []
};
const lsOku = [];
global.localStorage = { getItem: (k) => { lsOku.push(k); return store[k] ?? null; }, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓ " : "  ✗ ") + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const EXPORTS = "{ db: () => DB, LS_KEY, saveDB, ayarTab, depolamaDurumu, depolamaKartiHTML, DEPOLAMA_SINIR_BAYT, DEPOLAMA_UYARI_ORAN, DEPOLAMA_KRITIK_ORAN }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (depolamaDurumu + depolamaKartiHTML + sabitler)", typeof api.depolamaDurumu === "function" && typeof api.depolamaKartiHTML === "function" && typeof api.DEPOLAMA_SINIR_BAYT === "number");
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}
const LIMIT = api.DEPOLAMA_SINIR_BAYT;

console.log("1) Eşikler:");
t("sabitler: 5 MB sınır · %70 uyarı · %90 kritik", api.DEPOLAMA_SINIR_BAYT === 5 * 1024 * 1024 && api.DEPOLAMA_UYARI_ORAN === 70 && api.DEPOLAMA_KRITIK_ORAN === 90);
t("0 bayt → oran 0 · seviye normal · kb en az 1", (() => { const d = api.depolamaDurumu(0); return d.oran === 0 && d.seviye === "normal" && d.kb === 1; })());
t("%68 → normal (uyarı eşiği altı)", api.depolamaDurumu(Math.floor(LIMIT * 0.68)).seviye === "normal");
t("%70 → uyari", (() => { const d = api.depolamaDurumu(Math.floor(LIMIT * 0.70)); return d.oran === 70 && d.seviye === "uyari"; })());
t("%90 → kritik", (() => { const d = api.depolamaDurumu(Math.floor(LIMIT * 0.90)); return d.oran === 90 && d.seviye === "kritik"; })());
t("sınır üstü (2×) → oran 100'e kırpılır · kritik", (() => { const d = api.depolamaDurumu(LIMIT * 2); return d.oran === 100 && d.seviye === "kritik"; })());

console.log("2) Kart HTML (depolamaKartiHTML):");
t("normal: depolamaKalkan + progressbar aria-valuenow=0 + %0 · uyarı ve buton YOK", (() => {
  const h = api.depolamaKartiHTML(api.depolamaDurumu(0));
  return h.includes('id="depolamaKalkan"') && h.includes('role="progressbar"') && h.includes('aria-valuenow="0"') && h.includes(">%0<") && !h.includes("depolamaUyari") && !h.includes("Şimdi Yedek Al");
})());
t("uyarı: depolamaUyari + 'Yedek alın' + 'Şimdi Yedek Al' (yedekAl) · kritik metni YOK", (() => {
  const h = api.depolamaKartiHTML(api.depolamaDurumu(Math.floor(LIMIT * 0.72)));
  return h.includes('id="depolamaUyari"') && h.includes("Yedek alın") && h.includes('onclick="yedekAl()"') && h.includes("Şimdi Yedek Al") && !h.includes("sınır çok yakın") && h.includes('aria-valuenow="72"');
})());
t("kritik: 'sınır çok yakın' + rose bar + role=alert + yedek butonu", (() => {
  const h = api.depolamaKartiHTML(api.depolamaDurumu(Math.floor(LIMIT * 0.95)));
  return h.includes("sınır çok yakın") && h.includes("bg-rose-500") && h.includes('role="alert"') && h.includes("Şimdi Yedek Al");
})());

console.log("3) Ayarlar kartı (ayarTab):");
const ayarNormal = api.ayarTab();
t("ayarTab: depolamaKalkan + 'Depolama doluluğu' + 'Yerel depolama' + KB (%)", ayarNormal.includes('id="depolamaKalkan"') && ayarNormal.includes("Depolama doluluğu") && ayarNormal.includes("Yerel depolama: ~") && /KB \(%\d+\)/.test(ayarNormal));
t("ayarTab normalde uyarı/hata kutusu üretmez · NaN/undefined YOK", !ayarNormal.includes("depolamaUyari") && !ayarNormal.includes("depolamaHata") && !/\bNaN\b/.test(ayarNormal) && !/\bundefined\b/.test(ayarNormal));
lsOku.length = 0;
api.ayarTab();
t("ayarTab localStorage'ı LS_KEY için en fazla 1 kez okur (tek geçiş)", lsOku.filter((k) => k === api.LS_KEY).length <= 1, lsOku.join(","));

const lsOnce = store[api.LS_KEY];
store[api.LS_KEY] = "x".repeat(Math.ceil(LIMIT * 0.72));
const ayarUyari = api.ayarTab();
t("depolama %72 iken ayarTab uyarı kutusu + yedek butonu gösterir", ayarUyari.includes('id="depolamaUyari"') && ayarUyari.includes("%72") && ayarUyari.includes("Şimdi Yedek Al"));
store[api.LS_KEY] = lsOnce;

console.log("4) saveDB yazma hatası:");
const dbOnce = JSON.stringify(api.db());
const gercekSet = global.localStorage.setItem;
global.localStorage.setItem = function (k, v) { if (k === api.LS_KEY) { const e = new Error("QuotaExceededError"); e.name = "QuotaExceededError"; throw e; } store[k] = v; };
api.saveDB();
t("yazma hatası bayrağı açılır (depolamaDurumu().yazmaHatasi=true)", api.depolamaDurumu().yazmaHatasi === true);
t("bellekteki DB bozulmaz (JSON birebir)", JSON.stringify(api.db()) === dbOnce);
t("ayarTab hata kutusunu kalıcı gösterir ('Son kayıt yazılamadı')", api.ayarTab().includes('id="depolamaHata"') && api.ayarTab().includes("Son kayıt yazılamadı"));
global.localStorage.setItem = gercekSet;
api.saveDB();
t("başarılı yazımda bayrak kapanır + hata kutusu kalkar", api.depolamaDurumu().yazmaHatasi === false && !api.ayarTab().includes("depolamaHata"));

console.log("5) Bütünlük ve kayıt:");
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
t("üç kopya byte-birebir (kök = public = isolate)", sha("app.js") === sha("public/app.js") && sha("app.js") === sha("isolate/app.js"));
const appSha = sha("app.js").slice(0, 16);
t("üç index.html app.js damgası = SHA16", ["index.html", "public/index.html", "isolate/index.html"].every((f) => readFileSync(f, "utf8").includes("app.js?v=" + appSha)));
t("DEPOLAMA-KALKANI işareti app.js'te tam 1 kez", (appKaynak.match(/DEPOLAMA-KALKANI/g) || []).length === 1);
t("ks-depolama-kalkani.mjs test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-depolama-kalkani\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
