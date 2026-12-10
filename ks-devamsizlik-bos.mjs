let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 13) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-devamsizlik-bos.mjs kosan=" + __kosan + " beklenen=13"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-devamsizlik-bos.mjs:" + __kosan + ":13"); } });
/* ks-devamsizlik-bos.mjs — DEVAMSIZLIK-BOS-DURUM süiti
   Kapsam: Rapor Merkezi › Devamsızlık Raporu (window.__rpEkran, bolum="devamsizlik")
   liste BOŞKEN arayüz çökmemeli ve boş mesaj göstermeli.
   (a) boş öğrenci listesinde çağrı throw etmez;
   (b) "Henüz öğrenci kaydı yok" mesajı TAM 1 kez;
   (c) sayaç "0 öğrenci"; (d) tablo üretilmez, sticky sütun yok;
   (e) dönem filtreleri yine görünür; (f) 'NaN'/'undefined' yok;
   (g) DB ve localStorage salt-okuma; (h) HTML idempotent;
   (i) öğrenci var + ders yok → 1 satır, oran "—" (çökme yok);
   (j) dönem filtresi değişse de boş durum korunur; (k) süit kaydı test.mjs'te tam 1 kez.
   Desen: tek boot + gerçek app.js; t( çağrılarının TAMAMI koşulsuzdur. */
import { readFileSync } from "node:fs";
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
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra) console.log("     ↳ " + extra); } };

const EXPORTS = "{ db: () => DB, ekran: () => window.__rpEkran(), durum: () => window.__rpDurum }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (app.js + window.__rpEkran yüzeyi)", typeof api.ekran === "function" && !!api.durum());
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  throw e;
}
const db = api.db;

/* ================= Boş liste: öğrenci YOK, ders YOK ================= */
db().ogrenciler = [];
db().dersler = [];
db().ekDersler = [];
api.durum().bolum = "devamsizlik";
api.durum().donem = "tum";

const dbOnce = JSON.stringify(db());
const lsOnce = Object.keys(store).sort().join(",");

let bos = null, hata = null;
try { bos = api.ekran(); } catch (e) { hata = e; }
t("(a) boş öğrenci listesinde çağrı THROW ETMEZ", hata === null && typeof bos === "string", hata && hata.message);
t("(b) boş mesaj 'Henüz öğrenci kaydı yok' TAM 1 kez", !!bos && (bos.match(/Henüz öğrenci kaydı yok/g) || []).length === 1);
t("(c) sayaç '0 öğrenci · oran işaretlenmiş dersler üzerinden'", !!bos && bos.includes("0 öğrenci · oran işaretlenmiş dersler üzerinden"));
t("(d) tablo ve sticky sütun üretilmez (boş mesaj kartı)", !!bos && !bos.includes("<table") && !bos.includes("sticky left-0 z-30") && bos.includes("py-12 text-center"));
t("(e) dönem filtreleri yine görünür (3 dönem butonu + 4 sekme = 7 aria-pressed)", !!bos && (bos.match(/aria-pressed=/g) || []).length === 7 && bos.includes("Tüm Zamanlar") && bos.includes("Son 30 Gün") && bos.includes("Bu Dönem"));
t("(f) çıktıda 'NaN' ve 'undefined' YOK", !!bos && !/\bNaN\b/.test(bos) && !/\bundefined\b/.test(bos));
t("(g) salt-okuma: JSON.stringify(DB) BİREBİR + localStorage anahtarı YOK", JSON.stringify(db()) === dbOnce && Object.keys(store).sort().join(",") === lsOnce, lsOnce + " → " + Object.keys(store).sort().join(","));
t("(h) HTML idempotent (iki çağrı birebir)", !!bos && api.ekran() === bos);
t("kart başlığı 'Devamsızlık Raporu' TAM 1 kez (sekme etiketiyle BİRLİKTE 2)", !!bos && (bos.match(/Devamsızlık Raporu/g) || []).length === 2 && (bos.match(/text-\[13.5px\] font-extrabold text-slate-800 leading-tight">Devamsızlık Raporu/g) || []).length === 1);

/* ================= Öğrenci var + ders yok: satır 0'larla, oran "—" ================= */
db().ogrenciler = [{ id: "o1", ad: "Ali Veli", sinif: "12 SAY 1" }];
const derssiz = api.ekran();
t("(i) öğrenci var + ders yok → 1 satır, '0' toplam ve oran '—' (çökme yok)", derssiz.includes("Ali Veli") && derssiz.includes("<table") && derssiz.includes("—") && derssiz.includes("1 öğrenci"), derssiz.slice(0, 160));

/* ================= Dönem filtresi değişse de boş durum korunur ================= */
db().ogrenciler = [];
api.durum().donem = "son30";
const bos30 = api.ekran();
t("(j) 'Son 30 Gün' filtresinde de boş mesaj korunur", bos30.includes("Henüz öğrenci kaydı yok") && bos30.includes("0 öğrenci") && !bos30.includes("<table"));

t("(k) ks-devamsizlik-bos.mjs test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-devamsizlik-bos\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
