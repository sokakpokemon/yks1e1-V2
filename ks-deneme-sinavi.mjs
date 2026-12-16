let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 30) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-deneme-sinavi.mjs kosan=" + __kosan + " beklenen=30"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-deneme-sinavi.mjs:" + __kosan + ":30"); } });
/* ks-deneme-sinavi.mjs — DENEME-SINAVI regresyon süiti.
   Kapsam: Takip › Deneme Sınavı alt sekmesi · TYT/AYT ders listeleri ve soru sayıları ·
   Net (D - Y/4) + otomatik Boş · form alanları · doğrulama · localStorage kaydı ·
   liste tablosu + öğrenci/tarih filtresi · Chart.js net gelişim grafiği (tarihe göre artan) ·
   üç index.html kopyası · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const takipSrc = readFileSync("takip-sistem.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
const reg = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], getContext: () => null,
    getAttribute: () => null, setAttribute() {}, innerHTML: ""
  };
  reg[id] = e;
  return e;
};
for (const m of html.matchAll(/id="([^"]+)"/g)) el(m[1]);
/* index.html IIFE'si .takip-alt-btn listesi boşsa erken döner → sahte bir düğüm döndürülür. */
const sahteDugum = () => [el("sahte" + Math.random())];
global.document = {
  getElementById: (i) => reg[i] || null,
  addEventListener() {}, removeEventListener() {},
  createElement: () => el("anon" + Math.random()),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll: sahteDugum
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-deneme-sinavi — Deneme Sınavı Takibi ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, saveDB, ui, katlaToggle };\n")();
} catch (e) {
  console.log("  ✗ boot hatasız (app.js + index.html) → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
t("boot hatasız (app.js + index.html)", typeof W.__dsEkran === "function" && typeof W.__dsNet === "function");

/* ---- 1) Alt sekme + yönlendirme ---- */
t("Takip alt sekmesinde 'Deneme Sınavı' butonu (data-alt=denemeler)",
  html.includes('data-alt="denemeler"') && html.includes("Deneme Sınavı"));
t("gosterAlt denemeler dalı __dsEkran'ı çizer",
  /alt === "denemeler" && typeof window\.__dsEkran === "function"\) icerik\.innerHTML = window\.__dsEkran\(\)/.test(takipSrc));

/* ---- 2) Net / Boş / ders listeleri ---- */
t("Net formülü: 30 doğru 10 yanlış → 27.5", W.__dsNet(30, 10) === 27.5, String(W.__dsNet(30, 10)));
t("Net formülü: yanlış ağırlığı 1/4 (0 doğru 4 yanlış → -1)", W.__dsNet(0, 4) === -1, String(W.__dsNet(0, 4)));
t("Boş otomatik: 40 soru - 25 doğru - 10 yanlış = 5", W.__dsBos(40, 25, 10) === 5, String(W.__dsBos(40, 25, 10)));
t("Boş negatife düşmez (40 - 30 - 15 → 0)", W.__dsBos(40, 30, 15) === 0, String(W.__dsBos(40, 30, 15)));
const tyt = W.__dsDersler("tyt");
t("TYT dersleri: 4 ders, toplam 120 soru",
  tyt.length === 4 && tyt.map(d => d.ad).join("|") === "TÜRKÇE|SOSYAL BİLİMLER|TEMEL MATEMATİK|FEN BİLİMLERİ" && W.__dsTurToplam("tyt") === 120,
  tyt.map(d => d.ad + ":" + d.soru).join(", "));
const ayt = W.__dsDersler("ayt");
t("AYT dersleri: Matematik/Fizik/Kimya/Biyoloji + toplam 120 soru",
  ["MATEMATİK", "FİZİK", "KİMYA", "BİYOLOJİ"].every(a => ayt.some(d => d.ad === a)) && W.__dsTurToplam("ayt") === 120,
  ayt.map(d => d.ad + ":" + d.soru).join(", "));
t("Toplam Net: ders netlerinin toplamı",
  W.__dsToplamNet([{ dogru: 30, yanlis: 10 }, { dogru: 15, yanlis: 2 }]) === 42,
  String(W.__dsToplamNet([{ dogru: 30, yanlis: 10 }, { dogru: 15, yanlis: 2 }])));

/* ---- 3) Filtreler ---- */
const ornek = [
  { id: "a", ogrenciId: "o1", tarih: "2026-12-01" },
  { id: "b", ogrenciId: "o2", tarih: "2026-12-05" },
  { id: "c", ogrenciId: "o1", tarih: "2026-12-10" }
];
t("Filtre: öğrenciye göre süzer",
  W.__dsFiltre(ornek, "o1", "", "").map(k => k.id).join("") === "ac",
  W.__dsFiltre(ornek, "o1", "", "").map(k => k.id).join(""));
t("Filtre: tarih aralığına göre süzer",
  W.__dsFiltre(ornek, "", "2026-12-02", "2026-12-07").map(k => k.id).join("") === "b",
  W.__dsFiltre(ornek, "", "2026-12-02", "2026-12-07").map(k => k.id).join(""));

/* ---- 4) Form alanları ---- */
t("Form: Tarih, Sınav Adı, Öğrenci, Sınav Türü alanları",
  html.includes('id="__dsTarih"') && html.includes('id="__dsAd"') && html.includes('id="__dsOgr"') &&
  html.includes('id="__dsTur"') && html.includes("Yeni Deneme Ekle"));
t("Form: ders başına Doğru/Yanlış kutucukları (data-alan)",
  /data-alan="dogru"/.test(html) && /data-alan="yanlis"/.test(html) && /id="__ds-d/.test(html));
t("Form: Boş ve Net otomatik hesaplanır (__dsHesapla)",
  /oninput="window\.__dsHesapla\(\)"/.test(html) && /__ds_bos/.test(html) && /__ds_net/.test(html));

/* ---- 4b) KATLA: 'Yeni Deneme Ekle' accordion ---- */
const ekranKapali = W.__dsEkran();
t("Form accordion varsayılanı kapalı (ui.katla['deneme-form'] === false)",
  api.ui.katla["deneme-form"] === false);
t("Yeni Deneme Ekle: gerçek button + aria-expanded=false + aria-controls + hidden panel + chevron rotate-180",
  ekranKapali.includes('<button type="button" id="deneme-formBar" aria-expanded="false" aria-controls="deneme-formIcerik"') &&
  ekranKapali.includes('<div id="deneme-formIcerik" hidden>') &&
  /id="deneme-formOk" class="[^"]*rotate-180/.test(ekranKapali) &&
  ekranKapali.includes("Yeni Deneme Ekle") && ekranKapali.includes("TYT / AYT"));
t("Kapalı form paneli içinde alanlar DOM'da; grafik ve liste açık kalır (katlanmaz)",
  ["__dsTarih", "__dsAd", "__dsOgr", "__dsTur", "__ds-d0-dogru"].every(id => ekranKapali.includes('id="' + id + '"')) &&
  ekranKapali.includes('id="__dsGrafikKutu"') && ekranKapali.includes('id="__dsListeKutu"') &&
  !ekranKapali.includes('id="__dsGrafikKutu" hidden') && !ekranKapali.includes('id="__dsListeKutu" hidden') &&
  ekranKapali.indexOf('id="__dsGrafikKutu"') > ekranKapali.indexOf('id="deneme-formIcerik"'));
api.ui.katla["deneme-form"] = true;
const ekranAcikForm = W.__dsEkran();
t("ui.katla['deneme-form']=true → ekran açık panel (aria-expanded=true · hidden yok) ve form alanları görünür",
  api.ui.katla["deneme-form"] === true &&
  ekranAcikForm.includes('<button type="button" id="deneme-formBar" aria-expanded="true" aria-controls="deneme-formIcerik"') &&
  ekranAcikForm.includes('<div id="deneme-formIcerik"><div class="p-4">') &&
  ekranAcikForm.includes('id="__dsTarih"'));
const fakeForm = {
  "deneme-formBar": { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } },
  "deneme-formIcerik": { hidden: true, attrs: { hidden: "" }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } },
  "deneme-formOk": { classes: new Set(["rotate-180"]), classList: { toggle(c, f) { if (f) fakeForm["deneme-formOk"].classes.add(c); else fakeForm["deneme-formOk"].classes.delete(c); } } }
};
const gercekGetForm = document.getElementById;
document.getElementById = (i) => fakeForm[i] || gercekGetForm(i);
api.ui.katla["deneme-form"] = false;
api.katlaToggle("deneme-form");
const formAcikOk = api.ui.katla["deneme-form"] === true && fakeForm["deneme-formBar"].attrs["aria-expanded"] === "true" && fakeForm["deneme-formIcerik"].hidden === false && !("hidden" in fakeForm["deneme-formIcerik"].attrs) && !fakeForm["deneme-formOk"].classes.has("rotate-180");
t("katlaToggle('deneme-form') açar: aria-expanded=true · hidden kaldırıldı · chevron düz", formAcikOk);
api.katlaToggle("deneme-form");
const formKapaliOk = api.ui.katla["deneme-form"] === false && fakeForm["deneme-formBar"].attrs["aria-expanded"] === "false" && fakeForm["deneme-formIcerik"].hidden === true && "hidden" in fakeForm["deneme-formIcerik"].attrs && fakeForm["deneme-formOk"].classes.has("rotate-180");
document.getElementById = gercekGetForm;
t("katlaToggle('deneme-form') kapatır: aria-expanded=false · hidden eklendi · chevron rotate-180", formKapaliOk);

/* ---- 5) Doğrulama + kayıt ---- */
api.DB.ogrenciler = [{ id: "o1", ad: "Deneme Öğrencisi", sinif: "12-A" }];
api.DB.dersler = [];
const ek = {};
const gercekGet = document.getElementById;
document.getElementById = (i) => ek[i] || gercekGet(i);
const kutu = (id, value) => { const e = { id, value, textContent: "", style: {}, classList: { add() {}, remove() {} }, getContext: () => null }; ek[id] = e; return e; };
kutu("__dsTarih", "2026-12-05"); kutu("__dsAd", "3D TYT Denemesi"); kutu("__dsOgr", "o1"); kutu("__dsTur", "tyt");
for (let i = 0; i < 4; i++) { kutu("__ds-d" + i + "-dogru", "0"); kutu("__ds-d" + i + "-yanlis", "0"); }
ek["__ds-d0-dogru"].value = "50"; /* TÜRKÇE 40 soru → aşım */
const kotuKayit = W.__dsKaydet();
const arsivBos = JSON.parse(store["yksOto_arsiv_v1"] || "{}");
t("Kaydet: doğru + yanlış toplam soruyu aşarsa kayıt yok",
  kotuKayit === false && (arsivBos.denemeler || []).length === 0,
  "donus=" + kotuKayit + " kayit=" + (arsivBos.denemeler || []).length);

ek["__ds-d0-dogru"].value = "30"; ek["__ds-d0-yanlis"].value = "10";
kutu("__ds-d1-dogru", "15"); kutu("__ds-d1-yanlis", "2");
ek["__ds-d1-dogru"].value = "15"; ek["__ds-d1-yanlis"].value = "2";
api.ui.katla["deneme-form"] = true; /* kullanıcı formu açıp kaydetti */
const iyiKayit = W.__dsKaydet();
const arsiv = JSON.parse(store["yksOto_arsiv_v1"] || "{}");
const kayit0 = (arsiv.denemeler || [])[0] || {};
t("Kaydet: deneme localStorage'a yazılır (denemeler alanı)",
  iyiKayit === true && (arsiv.denemeler || []).length === 1 && kayit0.toplamNet === 42 && kayit0.ogrenciId === "o1" && kayit0.tur === "tyt" &&
  kayit0.dersler[0].bos === 0,
  JSON.stringify({ donus: iyiKayit, kayit: kayit0.toplamNet, ders0bos: kayit0.dersler && kayit0.dersler[0] && kayit0.dersler[0].bos }));
const kayitSonrasiEkran = reg["takipIcerik"] ? reg["takipIcerik"].innerHTML : "";
t("Kayıt sonrası form AÇIK kalır (ui.katla true + takipIcerik açık panel HTML · grafik/liste görünür)",
  api.ui.katla["deneme-form"] === true &&
  kayitSonrasiEkran.includes('<button type="button" id="deneme-formBar" aria-expanded="true" aria-controls="deneme-formIcerik"') &&
  kayitSonrasiEkran.includes('<div id="deneme-formIcerik"><div class="p-4">') &&
  kayitSonrasiEkran.includes("Deneme Kayıtları") && kayitSonrasiEkran.includes("Net Gelişim Grafiği"),
  kayitSonrasiEkran.length + " karakter");

/* ---- 6) Liste tablosu ---- */
const ekranHTML = W.__dsEkran();
t("Liste tablosu: Tarih/Öğrenci/Sınav Adı/Toplam Net/İşlemler",
  ["Tarih", "Öğrenci", "Sınav Adı", "Toplam Net", "İşlemler"].every(b => ekranHTML.includes(">" + b + "<")) &&
  ekranHTML.includes("Deneme Kayıtları"));

/* ---- 7) Grafik ---- */
t("Grafik: Chart.js line chart ve tembel yükleme",
  /type: "line"/.test(html) && /__libYukle\("chart"\)/.test(html) && html.includes('id="__dsGrafikKutu"') && html.includes("Net Gelişim Grafiği"));
t("Grafik: öğrenci + sınav türü + metrik seçimi",
  html.includes("__dsGrafikSec(\\'ogr\\'") && html.includes("__dsGrafikSec(\\'tur\\'") && html.includes("__dsGrafikSec(\\'metrik\\'") && html.includes("grafikMetrik"));
/* ikinci kayıt: aynı öğrenci, daha yeni tarih */
ek["__dsTarih"].value = "2026-12-08";
ek["__ds-d0-dogru"].value = "35"; ek["__ds-d0-yanlis"].value = "5";
W.__dsKaydet();
W.__dsGrafikSec("ogr", "o1");
const grafik = W.__dsGrafikVerisi();
t("Grafik: veriler tarihe göre artan sıralı",
  grafik.length === 2 && grafik[0].tarih === "2026-12-05" && grafik[1].tarih === "2026-12-08" && grafik[1].net === 48.25,
  JSON.stringify(grafik));

/* ---- 8) Ayna kopyalar + süit kaydı ---- */
const kopyalar = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
t("index.html üç kopyada aynı deneme araçları",
  kopyalar.every(s => s.includes('id="__dsTarih"') && s.includes('id="__dsGrafikKutu"') && s.includes('data-alt="denemeler"')));
const tm = readFileSync("test.mjs", "utf8");
t("ks-deneme-sinavi.mjs test.mjs'te tam 1 kez", (tm.match(/ks-deneme-sinavi\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
