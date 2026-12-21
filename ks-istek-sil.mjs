let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 27) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-istek-sil.mjs kosan=" + __kosan + " beklenen=27"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-istek-sil.mjs:" + __kosan + ":27"); } });
/* ks-istek-sil.mjs — İSTEK HAVUZU SİLME süiti.
   Havuz kartında (derse dönüştürülmemiş olsa bile) sil butonu · onayAc modalı · onay öncesi dokunmama ·
   onay sonrası YALNIZ DB.istekler'den kaldırma + saveDB + havuz/sayaç tazeleme · DB.dersler korunur ·
   dönüştürülmüş kartta mevcut sil davranışı · toast "İstek silindi" + Geri Al snapshot'ı.
   Tek boot + gerçek DOM id kayıt defteri (mevcut süit deseni). */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc,
  ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, open() {}, location: { hostname: "x" } };
global.window.html2canvas = function () { return Promise.reject(new Error("stub")); };

let sonToast = null;
const reg = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    insertAdjacentHTML(_p, h) { e.innerHTML = e.innerHTML + h; },
    appendChild(n) { if (id === "toastAlan") sonToast = n; }, remove() {}, click() {}, focus() {}, scrollIntoView() {}, addEventListener() {}, removeEventListener() {},
    querySelectorAll: () => [], getContext: () => null
  };
  let _html = "";
  Object.defineProperty(e, "innerHTML", {
    get() { return _html; },
    set(v) { _html = String(v); [..._html.matchAll(/id="([^"]+)"/g)].forEach(m => { if (!reg[m[1]]) reg[m[1]] = el(m[1]); }); }
  });
  reg[id] = e;
  return e;
};
for (const m of html.matchAll(/id="([^"]+)"/g)) el(m[1]);
global.document = {
  getElementById: (i) => reg[i] || null,
  addEventListener() {}, removeEventListener() {},
  createElement: () => el("anon" + Math.random()),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll() { return []; }
};
global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };
if (!globalThis.navigator) globalThis.navigator = {};

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra) console.log("     ↳ " + extra); } };

let P;
try {
  P = new Function(scripts + `
    yenile();
    return { DB, ui, renderHavuz, istekSil, istekSilGeriAl, onayOnayla, onayKapat, saveDB, yenile };
  `)();
  t("boot hatasız", true);
} catch (e) {
  t("boot hatasız → " + e.message, false);
  console.log(e.stack.split("\n").slice(0, 8).join("\n"));
  process.exit(1);
}
const { DB, ui, renderHavuz, istekSil, istekSilGeriAl, onayOnayla, onayKapat } = P;
ui.cizelgeKilitli = false;

/* Kontrollü havuz: 2 bekleyen + 1 dönüştürülmüş istek; 1 ders kaydı korunmalı. */
const ogr = DB.ogrenciler[0];
const derslerOnce = JSON.stringify(DB.dersler);
const r1 = { id: "is-bekleyen-1", ogrenciId: ogr.id, ogrenciAd: ogr.ad, dersId: "mat", konu: "Limit", durum: "bekliyor", olusturma: "2026-09-01", saat: "15:30", donemId: DB.aktifDonemId };
const r2 = { id: "is-bekleyen-2", ogrenciId: ogr.id, ogrenciAd: ogr.ad, dersId: "fiz", konu: "Kuvvet", durum: "bekliyor", olusturma: "2026-09-02", saat: "14:40", donemId: DB.aktifDonemId };
const r3 = { id: "is-donusmus", ogrenciId: ogr.id, ogrenciAd: ogr.ad, dersId: "kim", konu: "Asitler", durum: "planlandi", olusturma: "2026-09-03", saat: "11:20", donemId: DB.aktifDonemId };
DB.istekler = [JSON.parse(JSON.stringify(r1)), JSON.parse(JSON.stringify(r2)), JSON.parse(JSON.stringify(r3))];
renderHavuz();

/* 1) Bekleyen (dönüştürülmemiş) kartta sil butonu */
console.log("1) Havuz kartında sil butonu (bekleyen kart):");
const havuz1 = reg["havuzBolum"].innerHTML;
t("bekleyen kartta istekSil butonu var (çöp kutusu + aria-label)",
  havuz1.includes(`onclick="istekSil('is-bekleyen-1')"`) && havuz1.includes('aria-label="İsteği sil"') && havuz1.includes("fa-trash-can"));
t("dönüştürülmüş kartta da mevcut sil butonu var (davranış korunur)",
  havuz1.includes(`onclick="istekSil('is-donusmus')"`) && havuz1.includes("Derse dönüştürüldü"));
t("havuzda 2 bekleyen istek sayacı", havuz1.includes("2 bekleyen istek"));

/* 2) istekSil → onayAc modalı; onay öncesi veri dokunulmaz */
console.log("2) Silme onayı (onayAc modalı):");
const lsOnce = store["yksOto_arsiv_v1"];
istekSil("is-bekleyen-1");
t("onay modalı açıldı", !reg["onayModal"].classList.contains("hidden"));
t("onay başlığı + metni birebir", reg["onayBaslik"].textContent === "İsteği Sil" && reg["onayMetin"].innerHTML === "Bu isteği silmek istediğinize emin misiniz?");
t("onay öncesi kayıt silinmedi", DB.istekler.some(x => x.id === "is-bekleyen-1"));
t("onay öncesi localStorage değişmedi", store["yksOto_arsiv_v1"] === lsOnce);
onayKapat();
t("vazgeç (kapat): kayıt duruyor, modal gizli",
  DB.istekler.some(x => x.id === "is-bekleyen-1") && reg["onayModal"].classList.contains("hidden"));

/* 3) Onay → yalnız DB.istekler'den kaldırılır; saveDB + havuz/sayaç tazelenir */
console.log("3) Onay sonrası silme + tazeleme:");
istekSil("is-bekleyen-1");
onayOnayla();
t("modal kapandı", reg["onayModal"].classList.contains("hidden"));
t("kayıt DB.istekler'den kaldırıldı", !DB.istekler.some(x => x.id === "is-bekleyen-1") && DB.istekler.length === 2);
t("diğer istekler korundu", DB.istekler.some(x => x.id === "is-bekleyen-2") && DB.istekler.some(x => x.id === "is-donusmus"));
t("DB.dersler dokunulmadı", JSON.stringify(DB.dersler) === derslerOnce);
const lsKayit = JSON.parse(store["yksOto_arsiv_v1"]);
t("saveDB yazıldı: localStorage'da silinen kayıt yok", lsKayit.istekler.length === 2 && !lsKayit.istekler.some(x => x.id === "is-bekleyen-1"));
const havuz2 = reg["havuzBolum"].innerHTML;
t("havuz tazelendi: kart yok, sayaç 1 bekleyen istek",
  !havuz2.includes('data-istek="is-bekleyen-1"') && havuz2.includes("1 bekleyen istek"));
t("toast 'İstek silindi' + Geri Al düğmesi",
  !!sonToast && sonToast.innerHTML.includes("İstek silindi") && sonToast.innerHTML.includes('data-toast-geri-al="1"') && sonToast.innerHTML.includes("istekSilGeriAl()"));

/* 4) Geri Al: snapshot ile eski sıraya dönüş */
console.log("4) Geri Al:");
istekSilGeriAl();
t("kayıt aynı sırayla geri geldi (tüm alanlar birebir)", JSON.stringify(DB.istekler[0]) === JSON.stringify(r1) && DB.istekler.length === 3);
const havuz3 = reg["havuzBolum"].innerHTML;
t("havuz tazelendi: kart yeniden görünür, sayaç 2 bekleyen istek",
  havuz3.includes('data-istek="is-bekleyen-1"') && havuz3.includes("2 bekleyen istek"));
istekSilGeriAl();
t("ikinci Geri Al işlem yapmaz (kopya yok)", DB.istekler.length === 3 && DB.istekler.filter(x => x.id === "is-bekleyen-1").length === 1);

/* 5) Dönüştürülmüş kart: mevcut sil davranışı korunur; DB.dersler'e dokunulmaz */
console.log("5) Dönüştürülmüş kart silme:");
istekSil("is-donusmus");
onayOnayla();
t("dönüştürülmüş istek silindi", !DB.istekler.some(x => x.id === "is-donusmus") && DB.istekler.length === 2);
t("dönüştürülmüş kartın silinmesi DB.dersler'e dokunmadı", JSON.stringify(DB.dersler) === derslerOnce);

/* 6) Statik sözleşme */
console.log("6) Statik sözleşme:");
const kez = (s) => appSrc.split(s).length - 1;
t("sil butonu bekliyor koşulundan bağımsız tek markup (tüm kartlarda)", kez('aria-label="İsteği sil"') === 1 && appSrc.includes("onayAc({\n    baslik: \"İsteği Sil\""));
t("silme yalnız DB.istekler'e yazar; DB.dersler'e dokunmaz", appSrc.includes("DB.istekler.splice(sira, 1)") && !/function istekSilOnayli[\s\S]{0,800}DB\.dersler/.test(appSrc));
t("bu süit test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-istek-sil\.mjs/g) || []).length === 1);
t("toast metni 'İstek silindi' + geriAl bağlantısı kaynakta", appSrc.includes('toast("İstek silindi", "basari", { geriAl: true, geriAlFn: "istekSilGeriAl" })'));
t("metin kaynakta birebir", appSrc.includes("Bu isteği silmek istediğinize emin misiniz?"));
t("Geri Al kaydı eski sırasına koyar (splice)", appSrc.includes("DB.istekler.splice(idx, 0, s.kayit)"));

console.log(fail ? "BAŞARISIZ" : "HEPSİ GEÇTİ");
process.exit(fail);
