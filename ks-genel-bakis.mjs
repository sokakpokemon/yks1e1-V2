let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 24) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-genel-bakis.mjs kosan=" + __kosan + " beklenen=24"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-genel-bakis.mjs:" + __kosan + ":24"); } });
/* ks-genel-bakis.mjs — GENEL-BAKIS-SERIDI süiti (Yönetim üstü kalıcı şerit)
   Kapsam: dönem rozeti · sayaçlar (öğrenci/öğretmen/sınıf) · veri sağlığı uyarıları
   (eksik veli numarası · geciken ödev · son yedek yeşil/kırmızı) · hızlı aksiyonlar
   (yedekAl · dosyaYukle · yeniDonemOlustur · donemRozeteGit) · tek geçişli hesap
   (localStorage okuma sayısı) · tıklama yönlendirmeleri · renderYonetim'de şerit
   kalıcı ve tam 1 kez · üç index.html köprüsü. Desen: ks-donem-olusturma (reg DOM). */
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
const reg = (id) => { if (!ids[id]) ids[id] = elStub(); return ids[id]; };
const baseGet = (id) => { if (!ids[id]) ids[id] = elStub(); return ids[id]; };
const scrolled = [];
global.document = {
  getElementById: (id) => baseGet(id),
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

const EXPORTS = "{ DB, ui, genelBakisVeri, genelBakisSeridiHTML, genelBakisGit, veliTelEksikMi, veliTelDegeri, eksikVeliSayisi, eksikVeliOgrencileri, sonYedekBilgisi, renderYonetim, sec, yedekAl, yeniDonemOlustur, donemRozeteGit, LS_KEY, SON_YEDEK_KEY, aktifDonemAdi }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (genel bakış fonksiyonları + şerit)", typeof api.genelBakisSeridiHTML === "function" && typeof api.genelBakisVeri === "function" && typeof api.genelBakisGit === "function");
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}

/* Örnek veri: 4 öğrenci (2 eksik veli) · 2 öğretmen · 3 sınıf */
api.DB.ogrenciler = [
  { id: "o1", ad: "A", soyad: "A", sinif: "9A", tel: "", veliTel: "5551110000", anneTel: "5551110000", babaTel: "" },
  { id: "o2", ad: "B", soyad: "B", sinif: "9A", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o3", ad: "C", soyad: "C", sinif: "10B", tel: "", veliTel: "", anneTel: "5552220000", babaTel: "" },
  { id: "o4", ad: "D", soyad: "D", sinif: "11C", tel: "", veliTel: "", anneTel: "", babaTel: "" }
];
api.DB.ogretmenler = [{ id: "t1", ad: "T1", brans: "mat", avail: { sinif: {}, musait: [] } }, { id: "t2", ad: "T2", brans: "fiz", avail: { sinif: {}, musait: [] } }];
api.DB.sinifProg = { "9A": [], "10B": [], "11C": [] };
/* Geciken ödev: teslim tarihi geçmiş + durum bekliyor = 2 (biri gelecek tarihli, biri yapıldı) */
store[api.LS_KEY] = JSON.stringify({
  odevler: [
    { id: "d1", teslimTarihi: "2000-01-01", durumlar: { o1: "bekliyor", o2: "yapildi" } },
    { id: "d2", teslimTarihi: "2000-01-01", durumlar: { o2: "bekliyor" } },
    { id: "d3", teslimTarihi: "2999-01-01", durumlar: { o3: "bekliyor" } }
  ]
});
/* Son yedek: 2 saat önce (yeşil) */
store[api.SON_YEDEK_KEY] = new Date(Date.now() - 2 * 3600 * 1000).toISOString();

console.log("1) Sayaçlar ve uyarılar (örnek veri):");
const v = api.genelBakisVeri();
t("öğrenci sayısı = 4", v.ogrenci === 4, String(v.ogrenci));
t("öğretmen sayısı = 2", v.ogretmen === 2, String(v.ogretmen));
t("sınıf sayısı = 3 (DB.sinifProg anahtarları)", v.sinif === 3, String(v.sinif));
t("eksik veli numarası = 2 (o2 + o4; anneTel ve veliTel dolu olanlar sayılmaz)", v.eksikVeli === 2 && api.eksikVeliSayisi() === 2 && api.eksikVeliOgrencileri().map((o) => o.id).join(",") === "o2,o4", String(v.eksikVeli));
t("geciken ödev = 2 (mevcut gecikenOdevSayisi kullanılır)", v.gecikenOdev === 2, String(v.gecikenOdev));
t("son yedek 2 saat önce · yeşil ton (yesil)", v.sonYedek.varMi === true && v.sonYedek.etiket === "2 saat önce" && v.sonYedek.ton === "yesil" && v.sonYedek.sinif.includes("text-emerald-700"), JSON.stringify(v.sonYedek));

console.log("2) Hiç yedek yok (kırmızı):");
delete store[api.SON_YEDEK_KEY];
const vy = api.genelBakisVeri();
t("yedek yoksa 'Hiç yedek yok' + kırmızı ton", vy.sonYedek.varMi === false && vy.sonYedek.etiket === "Hiç yedek yok" && vy.sonYedek.ton === "kirmizi" && vy.sonYedek.sinif.includes("text-rose-600"), JSON.stringify(vy.sonYedek));

console.log("3) Şerit HTML sözleşmesi:");
store[api.SON_YEDEK_KEY] = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
const h = api.genelBakisSeridiHTML();
t("dönem rozeti aktif dönem adını gösterir ve Dönem Yönetimi'ne götürür (genelBakisGit('donem'))", h.includes('id="gbDonemRozet"') && h.includes('onclick="genelBakisGit(\'donem\')"') && h.includes(">" + api.aktifDonemAdi() + "<"));
t("üç sayaç butonu ve değerleri (öğrenci 4 · öğretmen 2 · sınıf 3)", h.includes('id="gbOgrenciSayac" style="font-variant-numeric:tabular-nums" class="text-slate-900">4<') && h.includes('id="gbOgretmenSayac" style="font-variant-numeric:tabular-nums" class="text-slate-900">2<') && h.includes('id="gbSinifSayac" style="font-variant-numeric:tabular-nums" class="text-slate-900">3<'));
t("sayaç tıklama hedefleri: öğrenci→ogrenci · öğretmen→ogretmen · sınıf→sinif", h.includes("id=\"gbOgrenciBtn\" onclick=\"genelBakisGit('ogrenci')\"") && h.includes("id=\"gbOgretmenBtn\" onclick=\"genelBakisGit('ogretmen')\"") && h.includes("id=\"gbSinifBtn\" onclick=\"genelBakisGit('sinif')\""));
t("uyarılar: eksik veli 2 → eksik-numara · geciken ödev 2 → odevler · son yedek yeşil → arsiv", h.includes('id="gbEksikVeliSayi" style="font-variant-numeric:tabular-nums">2<') && h.includes("id=\"gbEksikVeliBtn\" onclick=\"genelBakisGit('eksik-numara')\"") && h.includes('id="gbGecikenOdevSayi" style="font-variant-numeric:tabular-nums">2<') && h.includes("id=\"gbGecikenOdevBtn\" onclick=\"genelBakisGit('odevler')\"") && h.includes("id=\"gbSonYedekBtn\" onclick=\"genelBakisGit('arsiv')\"") && h.includes("text-emerald-700") && h.includes(">2 saat önce<"));
t("hızlı aksiyonlar mevcut fonksiyonları çağırır (yedekAl · dosyaYukle · yeniDonemOlustur · donemRozeteGit)", h.includes('id="gbAksiyonYedek" onclick="yedekAl()"') && h.includes("id=\"gbAksiyonYukle\" onclick=\"document.getElementById('dosyaYukle').click()\"") && h.includes('id="gbAksiyonYeniDonem" onclick="yeniDonemOlustur()"') && h.includes('id="gbAksiyonKopya" onclick="donemRozeteGit()"'));

console.log("4) Tek geçişli hesaplama (performans):");
lsOku.length = 0;
api.genelBakisVeri();
t("genelBakisVeri localStorage'ı en fazla 2 kez okur (ödev listesi 1 + son yedek 1)", lsOku.filter((k) => k === api.LS_KEY).length <= 1 && lsOku.filter((k) => k === api.SON_YEDEK_KEY).length <= 1, lsOku.join(","));

console.log("5) Tıklama yönlendirmeleri:");
const gosterCagri = [];
global.window.gosterAlt = (a) => { gosterCagri.push(a); };
api.genelBakisGit("ogrenci");
const s1 = api.ui.sekme;
api.genelBakisGit("ogretmen");
const s2 = api.ui.sekme;
api.genelBakisGit("sinif");
const s4 = api.ui.sekme;
const hSinif = ids.yonetimBolum.innerHTML;
api.genelBakisGit("donem");
const s3 = api.ui.sekme;
t("öğrenci sayacı → Öğrenci · öğretmen sayacı → Öğretmen Tanımlama", s1 === "ogrenci" && s2 === "ogretmen", s1 + "/" + s2);
t("sınıf sayacı → Sınıf paneli (sinifSec + program ızgarası)", s4 === "sinif" && hSinif.includes('id="sinifSec"') && hSinif.includes("Sınıf Toplu Ders Programı") && !hSinif.includes('id="o-ad"'), String(s4));
t("dönem rozeti → Ayarlar (Dönem Yönetimi kartı render edilir)", s3 === "ayar" && (ids.yonetimBolum ? ids.yonetimBolum.innerHTML.includes('id="donemYonetimiKart"') : false) === true);
api.genelBakisGit("eksik-numara");
t("eksik veli → Rapor Merkezi › Eksik Veli Numarası (RP.bolum=numara + gosterAlt('raporlar'))", global.window.__rpDurum.bolum === "numara" && gosterCagri.includes("raporlar") && /k: "numara", ad: "Eksik Veli Numarası"/.test(appKaynak) && !appKaynak.includes("Eksik Numaralar"));
api.genelBakisGit("odevler");
t("geciken ödev → Ödevler alt sekmesi (gosterAlt('odevler'))", gosterCagri.includes("odevler"));
api.genelBakisGit("arsiv");
t("son yedek → Ayarlar (Arşiv Güvenliği kartı render edilir)", api.ui.sekme === "ayar" && ids.yonetimBolum.innerHTML.includes('id="arsivGuvenligiKart"'));

console.log("6) Şerit kalıcı ve tek (accordion'a gömülmez):");
api.renderYonetim();
const y1 = ids.yonetimBolum.innerHTML;
api.renderYonetim();
const y2 = ids.yonetimBolum.innerHTML;
t("renderYonetim çıktısında Genel Bakış şeridi tam 1 kez ve accordion değil", (y1.match(/id="genelBakisSerit"/g) || []).length === 1 && !/id="genelBakisSerit"[^>]*aria-expanded/.test(y1) && (y1.indexOf('id="genelBakisSerit"') < y1.indexOf('Veri Yönetimi ve Program Tanımlama')));
t("tekrarlı render duplicate üretmez (tam 1 şerit)", (y2.match(/id="genelBakisSerit"/g) || []).length === 1);

console.log("7) Üç index.html + süit kaydı:");
const idx = readFileSync("public/index.html", "utf8");
const iso = readFileSync("isolate/index.html", "utf8");
t("üç index.html da GENEL-BAKIS köprüsünü içerir", [html, idx, iso].every((s) => s.includes("gbGenelBakis") && s.includes("genelBakisSeridiHTML")));
const tsrc = readFileSync("test.mjs", "utf8");
t("ks-genel-bakis.mjs test.mjs'te tam 1 kez", (tsrc.match(/ks-genel-bakis\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
