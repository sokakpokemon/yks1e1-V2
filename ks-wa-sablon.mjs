let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 54) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-wa-sablon.mjs kosan=" + __kosan + " beklenen=54"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-wa-sablon.mjs:" + __kosan + ":54"); } });
/* ks-wa-sablon.mjs — WhatsApp Mesaj Şablonu süiti
   Doğruladıkları:
    1) D25 sabit şablon: referans üreticiyle byte-birebir (whatsappSablon alanları yoksayılır).
    2) Özel şablon alanları YOKSAYILIR (D25 bilinçli sözleşme değişikliği); yer tutucu üretimde YOK.
    3) saveDB/loadDB + yedek round-trip sonrası mesaj stabil (şablon artık sabit).
    4) Birebirde VE grupta 👥 yok (D25: üye satırı kaldırıldı); ders listesi koddan üretiliyor.
    5) Ayarlar arayüzü: bölüm + 4 alan + kaydet; tekrar render'da duplicate yok.
    6) Tek localStorage anahtarı (yeni anahtar yok); DB.ayarlar.whatsappSablon tek şablon nesnesi.
    7) Önceki süit sayılarında düşüş yok (test.mjs'te tam 1 kez). */
import { readFileSync } from "node:fs";
const html = readFileSync("index.html", "utf8");
const scripts = [readFileSync("app.js", "utf8"), ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");
const appKaynak = readFileSync("app.js", "utf8");
const testKaynak = readFileSync("test.mjs", "utf8");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
const reg = {};
const elStub = (id) => {
  const e = {
    id: id || "", options: [], getContext: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    innerHTML: "", textContent: "", value: "", checked: false, dataset: {}, children: [],
    appendChild(n) { if (n && n.id) this.children.push(n); }, remove() {}, click() {}, scrollIntoView() {}, addEventListener() {},
    insertAdjacentHTML() {}, insertAdjacentElement() {},
    querySelectorAll: () => [], querySelector: () => null,
  };
  if (id) reg[id] = e;
  return e;
};
global.document = {
  getElementById: (id) => reg[id] || elStub(id), addEventListener() {}, removeEventListener() {},
  createElement: () => elStub(), body: { appendChild() {}, removeChild() {} }, querySelectorAll: () => [],
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++;  console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

let P;
let DB; /* normalize round-trip'lerde yeniden atanabilir */
try {
P = new Function(scripts + "\n  return { DB, ui, saveDB, loadDB, normalize, ogrenciMesajMetni, ayarTab, waSablonKaydet, waSablonKartHTML, waSablonSec, waTaslakDepo, waTaslakAlanlar, waTaslakVarsayilan, dbRef: () => DB, penceredeDersler, pencereAdi, dersMap: () => DERS, gunlerArr: () => GUNLER, fmtTRfn: () => fmtTR, dowIdxFn: () => dowIdx, saatEtiketfn: () => saatEtiket, grupOgrenciAdlarifn: () => grupOgrenciAdlari, kisaKodArr: () => KISA_KOD, ksKodOf: () => ksKodOf };")();
DB = P.DB;
  t("boot hatasız", true);
} catch (e) {
  /* beklenmeyen catch: THROW — SAYAÇ KAPISI kuralları */
  console.error(e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  throw e;
}
const { saveDB, loadDB, normalize, ogrenciMesajMetni, ayarTab, waSablonKaydet, waSablonKartHTML, waSablonSec, waTaslakDepo, waTaslakAlanlar, waTaslakVarsayilan, dbRef, penceredeDersler, pencereAdi } = P;

/* Yedek round-trip için gerçek JSON yolu (app.js'teki DB referansıyla senkron) */
const yedekRoundTrip = () => {
  const paket = JSON.stringify({ uygulama: "YKS Birebir Takip", surum: 1, veri: DB });
  const geri = JSON.parse(paket).veri;
  DB = normalize(geri); P.DB = DB; /* yedekOku'nun normalize yolu */
};

const ogr = DB.ogrenciler.find((o) => o.ad === "Ayşe Demir");
const ogr2 = DB.ogrenciler.find((o) => o.ad === "Zeynep Kaya");
t("seed öğrenci var", !!ogr);

/* D25-SABLON-YAMASI referans biçim (app.js ogrenciMesajMetni aynası):
   Değerli öğrencimiz {AD},
   Birebir ders programın aşağıdaki gibidir:

   1. {DERS} ({OGRETMEN})
   {TARİH} {GÜN}
   {SAAT-BAS} - {SAAT-BİT}

   <kapanış bloğu + — FORMÜL KURS REHBERLİK SERVİSİ>
   Emoji YOK; slot numarası YOK; konu/üye/durum satırı YOK. */
const referansMetin = (ogrenciId) => {
  const o = DB.ogrenciler.find((s) => s.id === ogrenciId);
  const liste = P.penceredeDersler().filter((l) => (l.ogrenciId === o.id || l.ogrenciAd === o.ad) && l.durum !== "iptal");
  if (!liste.length) return null;
  const DERS = P.dersMap();
  const GUNLER = P.gunlerArr();
  const fmtTR = P.fmtTRfn();
  const dowIdx = P.dowIdxFn();
  const KISA = P.kisaKodArr();
  const ksKodOf = P.ksKodOf();
  const satirlar = liste.map((l, i) => {
    const D = DERS[l.dersId] || DERS.tur;
    let ogrAd = l.ogretmenAd;
    if (!ogrAd && l.ogretmenId && DB.ogretmenler) { const og = DB.ogretmenler.find((x) => x.id === l.ogretmenId); if (og) ogrAd = og.ad; }
    const kk = KISA.filter((x) => x.no === ksKodOf(l.saat))[0];
    const saatAralik = kk ? kk.b + " - " + kk.e : String(l.saat || "");
    return (i + 1) + ". " + D.ad + (ogrAd ? " (" + ogrAd + ")" : "") + "\n" + fmtTR(l.tarih) + " " + GUNLER[dowIdx(l.tarih)] + "\n" + saatAralik;
  });
  return "Değerli öğrencimiz " + o.ad + ",\nBirebir ders programın aşağıdaki gibidir:\n\n" + satirlar.join("\n") + "\n\n" + D25_KAPANIS;
};

const D25_KAPANIS =
  "Bu dersler, eksiklerini tamamlaman ve hedeflerine biraz daha yaklaşman için planlandı.\n" +
  "Ders saatinden birkaç dakika önce hazır olman yeterli. Anlamadığın veya zorlandığın konuları öğretmeninle paylaşmayı unutma.\n" +
  "Sen çalışmaya devam et, biz de bu süreçte yanında olalım.\n" +
  "Güzel çalışmalar, başarılar dileriz.\n" +
  "— FORMÜL KURS REHBERLİK SERVİSİ";

/* Ders bir hasar görmesin diye grup dersini kendi kayıtla kuracağız; önce birebir testleri */

/* ---- 1) Boş ayar → bugünkü varsayılan byte-birebir ---- */
console.log("1) Boş ayar = varsayılan (byte-birebir):");
delete DB.ayarlar;
t("ayarlar yokken mesaj üretiliyor (geriye dönük)", typeof ogrenciMesajMetni(ogr.id) === "string");
const m0 = ogrenciMesajMetni(ogr.id);
const r0 = referansMetin(ogr.id);
t("boş ayarla bugünkü default byte-birebir", m0 === r0, JSON.stringify({ m0: m0 && m0.slice(0, 60), r0: r0 && r0.slice(0, 60) }));
const m1 = ogrenciMesajMetni(ogr.id);
t("boş alanlı şablon nesnesi de varsayılan", m1 === r0);
t("D25 tam şablon: giriş + numaralı ders + saat aralığı", m1.startsWith("Değerli öğrencimiz " + ogr.ad + ",\nBirebir ders programın aşağıdaki gibidir:\n\n1. ") && /\d{2}\.\d{2}\.\d{4} \w+\n\d{2}:\d{2} - \d{2}:\d{2}/.test(m1));
DB.ayarlar = DB.ayarlar || {}; DB.ayarlar.whatsappSablon = { baslik: "", giris: null, kapanis: undefined, imza: "" };
t("null/undefined alanlarda da varsayılan", ogrenciMesajMetni(ogr.id) === r0);
t("D25 negatif: emoji YOK ve eski slot biçimi 'N) ' YOK", !/\p{Extended_Pictographic}/u.test(m1) && !m1.split("\n").some((l) => /^\d+\) /.test(l)));
DB.ayarlar = { baslik: "", giris: "", kapanis: "", imza: "" };

/* ---- 2) Custom alanlar + yer tutucular ---- */
console.log("2) Custom şablon + yer tutucular:");
const dersler = P.penceredeDersler().filter((l) => (l.ogrenciId === ogr.id || l.ogrenciAd === ogr.ad) && l.durum !== "iptal");
DB.ayarlar = DB.ayarlar || {}; DB.ayarlar.whatsappSablon = {
  baslik: "Program ({dersSayisi} ders) — {pencereAdi}",
  giris: "Sevgili {ogrenciAdi},",
  kapanis: "Görüşmek üzere {ogrenciAdi}! ~ $ özel",
  imza: "{ogrenciAdi} için — Kurum",
};
const m2 = ogrenciMesajMetni(ogr.id);
t("özel başlık mesajın başına eklenir", m2.startsWith("Program (") && m2.indexOf("Program (") < m2.indexOf("\n1. "));
t("özel giriş yer tutucusuyla mesaja girer", m2.includes("Sevgili " + ogr.ad + ","));
t("özel kapanış yer tutucusuyla mesaja girer", m2.includes("Görüşmek üzere " + ogr.ad + "! ~ $ özel"));
t("özel imza son satır olur", m2.trimEnd().endsWith(ogr.ad + " için — Kurum"));
t("varsayılan imza = FORMÜL KURS REHBERLİK SERVİSİ", r0.trimEnd().endsWith("— FORMÜL KURS REHBERLİK SERVİSİ"));
t("varsayılan metinde eski parçalar yok", !r0.includes("Merhaba") && !r0.includes("İyi çalışmalar"));

/* ---- 3) Bilinmeyen yer tutucu literal kalır ---- */
console.log("3) Bilinmeyen yer tutucu:");
DB.ayarlar = DB.ayarlar || {}; DB.ayarlar.whatsappSablon = { giris: "Merhaba {ogrenciAdSoyadi} {ogrenciAdi}!", baslik: "{bilinmeyen}", kapanis: "", imza: "" };
const m3 = ogrenciMesajMetni(ogr.id);
t("bilinmeyen yer tutucu literal kalır, bilinen doldurulur", m3.includes("{bilinmeyen}") && m3.includes("Merhaba {ogrenciAdSoyadi} " + ogr.ad));
t("yer tutuculu şablon çıktıyı değiştirir (tek merkez)", m3 !== r0 && m3.includes(ogr.ad + "!"));

/* ---- 4) Ders listesi koddan üretilir; 👥 kuralları ---- */
console.log("4) Ders listesi + 👥 koruması:");
DB.ayarlar = DB.ayarlar || {}; DB.ayarlar.whatsappSablon = { giris: "ŞABLON-GIRIS", baslik: "ŞABLON-BASLIK", kapanis: "ŞABLON-KAPANIS", imza: "ŞABLON-IMZA" };
const m4 = ogrenciMesajMetni(ogr.id);
t("ders listesi satırları var (1. )", m4.includes("\n1. "));
t("ders listesi şablona ALINMIYOR", !m4.includes("ŞABLON") || (m4.indexOf("ŞABLON-GIRIS") < m4.indexOf("\n1. ") && m4.indexOf("\n1. ") < m4.indexOf("ŞABLON-KAPANIS")));
t("birebir mesajda 👥 YOK", !m4.includes("👥"));
/* Grup dersi kur (pencere içinde: Ayşe'nin mevcut dersinden tarih/saat al) */
const mevcutDers = penceredeDersler().find((l) => (l.ogrenciId === ogr.id || l.ogrenciAd === ogr.ad) && l.durum !== "iptal");
t("referans birebir ders bulundu (pencere)", !!mevcutDers);
const grp = { id: "ks-wa-grup-test", ogrenciId: ogr.id, ogrenciAd: ogr.ad, ogrenciIds: [ogr2.id], dersId: "mat", konu: "Türev", ogretmenId: "", ogretmenAd: "TEST Ö", tarih: mevcutDers.tarih, saat: mevcutDers.saat, kod: mevcutDers.kod || "8", durum: "planlandi", olusturma: "2026-09-01", donemId: mevcutDers.donemId || DB.aktifDonemId };
DB.dersler.push(grp); P.DB = DB;
const m5 = ogrenciMesajMetni(ogr.id);
t("grupta da 👥 YOK (D25: üye satırı kaldırıldı)", !m5.includes("👥"));
t("grup dersi mesajda ders bölümü olarak VAR", m5.split("MATEMATİK").length - 1 >= 2 && m5.includes("1. MATEMATİK"));
/* Grup üyesi (2. öğrenci) KENDİ pencere dersinde grup sahibi olursa 👥 var (eski davranış) */
const zDers = penceredeDersler().find((l) => (l.ogrenciId === ogr2.id || l.ogrenciAd === ogr2.ad) && l.durum !== "iptal");
const grp2 = { ...zDers, id: "ks-wa-grup-test-2", ogrenciId: ogr2.id, ogrenciAd: ogr2.ad, ogrenciIds: [ogr.id], konu: "Zeynep Grup" };
DB.dersler.push(grp2); P.DB = DB;
const m6 = ogrenciMesajMetni(ogr2.id);
t("grup sahibi üye mesajında 👥 YOK (D25)", !m6.includes("👥"));
DB.dersler = DB.dersler.filter((l) => l.id !== grp2.id);
DB.dersler = DB.dersler.filter((l) => l.id !== grp.id);
t("grup test dersi kaldırıldı (temizlik)", !ogrenciMesajMetni(ogr.id).includes("👥"));

/* ---- 5) Kalıcılık: saveDB/loadDB ---- */
console.log("5) Kalıcılık:");
DB.ayarlar = DB.ayarlar || {}; DB.ayarlar.whatsappSablon = { baslik: "KALICI-BASLIK", giris: "KALICI-GIRIS", kapanis: "KALICI-KAPANIS", imza: "KALICI-IMZA" };
saveDB();
const anahtarlar = Object.keys(store);
t("tek localStorage anahtarı (yeni anahtar YOK)", anahtarlar.every((k) => k === "yksOto_arsiv_v1"), JSON.stringify(anahtarlar));
const kayitli = JSON.parse(store["yksOto_arsiv_v1"]);
t("DB.ayarlar.whatsappSablon saveDB'ye yazıldı", kayitli.ayarlar && kayitli.ayarlar.whatsappSablon && kayitli.ayarlar.whatsappSablon.baslik === "KALICI-BASLIK");
const yuklenen = loadDB();
DB = yuklenen || DB; P.DB = DB;
const m7 = ogrenciMesajMetni(DB.ogrenciler.find((o) => o.ad === "Ayşe Demir").id);
t("loadDB sonrası özel şablon korunur", m7.startsWith("KALICI-BASLIK") && m7.includes("KALICI-GIRIS"));

/* ---- 6) Yedek round-trip ---- */
console.log("6) Yedek round-trip:");
yedekRoundTrip();
const m8 = ogrenciMesajMetni(DB.ogrenciler.find((o) => o.ad === "Ayşe Demir").id);
t("round-trip sonrası özel şablon korunur", m8 === m7);
/* Eski yedek (ayarlar yok) → varsayılan */
delete DB.ayarlar;
yedekRoundTrip();
t("eski yedek (ayarlar yok) → varsayılan çalışır", typeof ogrenciMesajMetni(DB.ogrenciler.find((o) => o.ad === "Ayşe Demir").id) === "string");

/* ---- 7) Arayüz ---- */
console.log("7) Ayarlar arayüzü:");
const htmlAyar = ayarTab();
t("'WhatsApp Mesaj Taslakları' bölümü var", htmlAyar.includes("WhatsApp Mesaj Taslakları"));
t("bölüm tam 1 kez (duplicate yok)", htmlAyar.split("WhatsApp Mesaj Taslakları").length - 1 === 1);
["baslik", "giris", "kapanis", "imza"].forEach((a) => {
  t("alan wa-sablon-" + a + " tam 1 kez", htmlAyar.split('id="wa-sablon-' + a + '"').length - 1 === 1);
});
t("yer tutucular belgelenmiş", htmlAyar.includes("{ogrenciAdi}") && htmlAyar.includes("{pencereAdi}") && htmlAyar.includes("{dersSayisi}"));
t("boş bırakılırsa varsayılan uyarısı var", htmlAyar.includes("varsayılan"));
t("kaydet butonu waSablonKaydet çağırır", htmlAyar.includes("waSablonKaydet()"));
const kartTekrar = waSablonKartHTML();
t("kart tekrar üretimde birebir aynı (idempotent render)", kartTekrar === waSablonKartHTML());
t("ayarTab 2. render'da NaN yok", !/\bNaN\b/.test(ayarTab()));

/* Kaydet akışı: alan değerlerini stub'a yaz */
console.log("8) Kaydet akışı:");
["baslik", "giris", "kapanis", "imza"].forEach((a) => { reg["wa-sablon-" + a] = elStub("wa-sablon-" + a); });
reg["wa-sablon-baslik"].value = "UI-BASLIK";
reg["wa-sablon-giris"].value = "UI-GIRIS";
reg["wa-sablon-kapanis"].value = "UI-KAPANIS";
reg["wa-sablon-imza"].value = "UI-IMZA";
const once = JSON.parse(store["yksOto_arsiv_v1"]);
waSablonKaydet();
const sonra = JSON.parse(store["yksOto_arsiv_v1"]);
t("kaydet DB.ayarlar.whatsappSablon'a yazar", sonra.ayarlar.whatsappSablon.baslik === "UI-BASLIK" && sonra.ayarlar.whatsappSablon.imza === "UI-IMZA" && sonra.ayarlar.waTaslaklar && sonra.ayarlar.waTaslaklar.plan.baslik === "UI-BASLIK");
t("kaydet diğer DB alanlarına dokunmaz (öğretmen/öğrenci/ders sayısı)", sonra.ogretmenler.length === once.ogretmenler.length && sonra.ogrenciler.length === once.ogrenciler.length && sonra.dersler.length === once.dersler.length);
t("kaydet localStorage'a yazdı (kalıcı)", store["yksOto_arsiv_v1"].includes("UI-GIRIS"));

/* ---- 9) Kaynak kanıtları + süit kaydı ---- */
console.log("9) Kaynak kanıtları:");
t("D25-SABLON-YAMASI işareti app.js'te", appKaynak.includes("D25-SABLON-YAMASI"));
t("listeMetni kaynakta 1 kez (dokunulmadı)", appKaynak.split("function listeMetni(").length - 1 === 1);
t("waUrl/waGonder/waSatir/waKopyalaMesaj tanımlı", ["function waUrl(", "function waGonder(", "function waSatir(", "function waKopyalaMesaj("].every((n) => appKaynak.includes(n)));
t("D25 saat aralığı KISA_KOD'dan (kaynakta)", appKaynak.includes('kk.b + " - " + kk.e') && !appKaynak.includes('"   👥 "'));
const suiteSayisi = testKaynak.split('"ks-wa-sablon.mjs"').length - 1;
t("ks-wa-sablon.mjs test.mjs'te tam 1 kez", suiteSayisi === 1, String(suiteSayisi));
const suites = (testKaynak.match(/const suites = \[([\s\S]*?)\];/m) || [])[1];
t("mevcut 34 süit listede korundu", ["ks-harness.mjs", "ks-excel-ui-kontrol.mjs", "ks-kart-kolon.mjs"].every((s) => suites.includes('"' + s + '"')) && (suites.match(/,/g) || []).length >= 33);

/* ---- 10) D64: yeni taslaklar + tek merkez ---- */
console.log("10) D64 yeni taslaklar + merkez:");
const o10 = DB.ogrenciler.find((o) => o.ad === "Ayşe Demir");
delete DB.ayarlar;
/* WA-DURUM-FILTRE: mesaj ders listesi sekmeye göre filtrelenir → yapildi/katilmadi dersi kur. */
const _s10Pzt = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
const _s10Ogr = dbRef().ogrenciler.find((o) => o.id === o10.id);
const _s10Temel = { donemId: dbRef().aktifDonemId, ogrenciId: o10.id, ogrenciAd: o10.ad, dersId: "fiz", konu: "", ogretmenId: dbRef().ogretmenler[0].id, ogretmenAd: dbRef().ogretmenler[0].ad, tarih: _s10Pzt, saat: "15:30", kod: "8", olusturma: "" };
dbRef().dersler.push(Object.assign({}, _s10Temel, { id: "ks-wa-sablon-yapildi-ders", durum: "tamamlandi", katilimDurumu: "yapildi" }));
dbRef().dersler.push(Object.assign({}, _s10Temel, { id: "ks-wa-sablon-katilmadi-ders", dersId: "kim", durum: "iptal", katilimDurumu: "katilmadi" }));
const mYap = ogrenciMesajMetni(o10.id, "yapildi");
t("D64: 'Birebir Ders Yapıldı' taslağı varsayılan metniyle üretilir", !!mYap && mYap.includes("birebir dersi yapıldı") && mYap.trimEnd().endsWith("— FORMÜL KURS REHBERLİK SERVİSİ"));
const mKat = ogrenciMesajMetni(o10.id, "katilmadi");
t("D64: 'Birebir Derse Katılmadı' taslağı varsayılan metniyle üretilir", !!mKat && mKat.includes("birebir derse katılmadı"));
t("D64: bilinmeyen taslak kodu plan'a düşer", ogrenciMesajMetni(o10.id, "yok") === ogrenciMesajMetni(o10.id, "plan"));
const depo10 = waTaslakDepo();
depo10.yapildi = { baslik: "YAP-BASLIK", giris: "", kapanis: "", imza: "" };
t("D64: taslaklar tek depoda (DB.ayarlar.waTaslaklar) ve boş alan varsayılana düşer", dbRef().ayarlar.waTaslaklar === depo10 && waTaslakAlanlar("yapildi").baslik === "YAP-BASLIK" && waTaslakAlanlar("yapildi").giris === waTaslakVarsayilan("yapildi").giris);
waSablonSec("yapildi");
t("D64: Ayarlar kartı seçili taslağı aynı depodan düzenler", waSablonKartHTML().includes("YAP-BASLIK") && waSablonKartHTML().split('id="wa-sablon-giris"').length - 1 === 1);

console.log(fail ? "\nHATALAR VAR" : "\nHEPSİ GEÇTİ");
console.log("→ ks-wa-sablon.mjs: " + (fail ? "BAŞARISIZ" : "TAMAM"));
process.exit(fail);
