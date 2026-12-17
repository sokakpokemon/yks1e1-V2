let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 102) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-dis-liste.mjs kosan=" + __kosan + " beklenen=102"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-dis-liste.mjs:" + __kosan + ":102"); } });
/* ks-dis-liste.mjs — D61-DIS-LISTE + OGR-NUMARA + OGR-ESLESME + OGR-MUKERRER süiti ("Dış Liste Yükle" toplu içe aktarma)
   Kapsam: ayraç OTOMATİK algılama (; , TAB) · başlık normalizasyonu (aksan/büyük-küçük/boşluk/
   alt çizgi duyarsız) · 6 sütunlu yeni format (Numara opsiyonel) + 5 sütunlu eski format ·
   zorunlu kolon hatası (Ad+Soyad eksik → DOSYA düzeyinde hata, HİÇBİR satır yazılmaz) ·
   satır düzeyi boş Ad → "Hatalı" · Yeni/Güncellenecek/Atlanacak/Hatalı sayaçları ·
   OGR-ESLESME: normalizasyon (trNormalize + küçük harf + boşluk sıkıştırma + kırpma) ·
   YENİ SIRA: (0) numara (varsa + tek sahip; isim uyuşmazlığı hata) → (1) normalize ad+soyad (tek aday
   → güncelle; birden fazla → atla/telefonla ayır) → (2) öğrenci telefonu (tel) → (3) veli telefonu
   (veliTel/anneTel/babaTel) → (4) yeni kayıt. SINIF EŞLEŞTİRMEDE KULLANILMAZ ·
   telNorm: rakam dışı/+90/baştaki 0 atılır · numara: string + baştaki sıfır korunur · boş numara kabul ·
   dosya içi aynı numara (001 = 1) → ikinci satır hata "Numara tekrarı (satır N)" · başka öğrencide
   kayıtlı numara (sayısal normal) → hata · boş hücre mevcut telefonu/numarayı EZMEZ · telefonlar AYNEN
   saklanır · OGR-KURAL: isim+soyisim BİRİNCİL, telefon AYIRICI: farklı isim + aynı telefon → mükerrer
   değil/yeni kayıt; aynı isimde ortak telefon (öğrenci/veli) ya da biri boş → mükerrer/güncelle;
   aynı isimde ikisi de boş ya da ikisi dolu farklı → mükerrer değil/yeni kayıt · OGR-MUKERRER: yalnız
   aynı normalize ad+soyad grubu içinde telefon kararıyla kümelenir; sınıf farkı (11EA1/11-EA-1) ve yazım
   farkı engel değildir; tutulacak = ders kaydı olan/eski (ID'sizse kimlik kazanır); numara boşsa
   mükerrerden kopyalanır; onay metni, rapor HTML, birleştirme + Geri Al ·
   ogrenciEkle/ogrenciGuncelle aynı normalizasyon + numara çakışma kuralı ·
   sinifProg'a YENİ ANAHTAR AÇILMAZ · Geri Al birebir snapshot · bölüm HTML'i idempotent ·
   önizleme tablosunda Numara sütunu · disListeTetik (csvDosyalarOku + csvParse) yolu.
   Desen: tek boot + gerçek app.js (mevcut süitlerle aynı); t( çağrılarının TAMAMI koşulsuzdur
   (statik-eksiksizlik sıfır-hit kapısı). */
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
/* disListeTetik yolu (csvDosyalarOku → FileReader) için minimal okuma stub'ı */
global.FileReader = function () { this.readAsText = (f) => { this.result = f._metin || ""; if (this.onload) this.onload(); }; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra) console.log("     ↳ " + extra); } };
const dosya = (metin, ad) => [{ ad: ad || "dis.csv", metin: metin }];

const EXPORTS = "{ db: () => DB, durum: () => DIS_LISTE_ONIZLE, onizle: disListeOnizle, bolum: disListeBolumHTML, uygula: disListeUygula, vazgec: disListeVazgec, tetik: disListeTetik, ayarTab, kart: csvYonetimKartHTML, geriAl: csvGeriAl, sinifProgAnahtar: () => Object.keys(DB.sinifProg).sort().join(\",\"), numaraNorm, ogrSinifNorm, ogrAdNorm, telNorm, mukerrerPlani, mukerrerOnayMetni, mukerrerTara, mukerrerBolum: mukerrerBolumHTML, mukerrerUygulaOnayli, mukerrerGeriAl, ogrenciEkle, ogrenciGuncelle, ui }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (app.js + disListe* yüzeyi)", typeof api.onizle === "function" && typeof api.uygula === "function" && typeof api.bolum === "function" && typeof api.tetik === "function" && typeof api.vazgec === "function");
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  throw e;
}
const db = api.db;

/* ---- test verisi: 2 aynı adlı farklı sınıf (artık sınıfla ayrılır), 1 eşleşecek, sınıf kayıt defteri ---- */
db().ogrenciler = [
  { id: "dl-1", ad: "Ali Veli", sinif: "12 SAY 1", numara: "100", tel: "05551112299", veliTel: "", anneTel: "", babaTel: "" },
  { id: "dl-2", ad: "Zeynep Kaya", sinif: "12 SAY 2", numara: "200", tel: "05550000000", veliTel: "05550000000", anneTel: "05550000000", babaTel: "" },
  { id: "dl-3", ad: "İkiz Kaya", sinif: "12 SAY 2", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "dl-4", ad: "İkiz Kaya", sinif: "12 SAY 3", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" }
];
db().sinifIds = { "12 SAY 1": "snf1", "12 SAY 2": "snf2" };

/* ================= 1) Ayraç OTOMATİK algılama ================= */
console.log("1) Ayraç otomatik algılama:");
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n001,Ayşe,Yılmaz,12 SAY 1,1,2\n"));
t("virgül ayraç algılandı (ilk satırda en çok geçen ayraç)", api.durum().ayrac === ",", JSON.stringify(api.durum().ayrac));
api.onizle(dosya("Ad\tSoyad\tSinif\tOgrenci_Ceptel\tVeli_Ceptel\nAli\tVeli\t12 SAY 1\t1\t2\n"));
t("TAB ayraç algılandı", api.durum().ayrac === "\t", JSON.stringify(api.durum().ayrac));
api.onizle(dosya("Ad;Soyad;Sinif;Ogrenci_Ceptel;Veli_Ceptel\nAli;Veli;12 SAY 1;1;2\n"));
t("noktalı virgül ayraç algılandı", api.durum().ayrac === ";", JSON.stringify(api.durum().ayrac));

/* ================= 2) Başlık normalizasyonu + yeni/eski format ================= */
console.log("2) Başlık normalizasyonu + 6/5 sütun:");
api.onizle(dosya("Numara,AD,SoyAd,Sınıf,Ogrenci Ceptel,VELİ_CEPTEL\n001,Ayşe,Yılmaz,12 SAY 1,0500 111 22 33,0555 444 55 66\n"));
t("6 sütunlu başlık (Numara dahil) + harf/aksan/boşluk duyarsız; baştaki sıfır korunur", api.durum().hata === "" && api.durum().satirlar.length === 1 && api.durum().satirlar[0].numara === "001", JSON.stringify(api.durum().hata || api.durum().satirlar[0]));
t("hücre değerleri doğru okundu (telefonlar AYNEN)", api.durum().satirlar[0].ogrenciCeptel === "0500 111 22 33" && api.durum().satirlar[0].veliCeptel === "0555 444 55 66" && api.durum().satirlar[0].numara === "001");
const onizBolum = api.bolum();
t("önizleme tablosunda Numara sütunu (başlık + değer '001')", onizBolum.includes(">Numara</th>") && onizBolum.includes(">001</td>"));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nYeni,Ogrenci,99 YENI SINIF,0500 111 22 33,\n"));
t("5 sütunlu eski format (Numara yok) çalışır; numara boş sayılır", api.durum().hata === "" && api.durum().satirlar.length === 1 && api.durum().satirlar[0].numara === "" && api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().hata || api.durum().satirlar[0]));

/* ================= 3) Zorunlu kolon (DOSYA düzeyinde hata) ================= */
console.log("3) Zorunlu kolon hatası:");
api.onizle(dosya("Ad,Sinif\nAli,12 SAY 1\n"));
t("Soyad kolonu eksik → DOSYA düzeyinde hata", !!api.durum().hata, JSON.stringify(api.durum().hata));
t("zorunlu kolon hatasında HİÇBİR satır yazılmaz (satır listesi boş)", api.durum().satirlar.length === 0);
api.onizle(dosya("Soyad,Sinif\nVeli,12 SAY 1\n"));
t("Ad kolonu eksik → DOSYA düzeyinde hata + boş plan", !!api.durum().hata && api.durum().satirlar.length === 0);
api.onizle(dosya("Numara,Ad,Soyad,Sinif\n001,Ayşe,Yılmaz,12 SAY 1\n"));
t("Numara kolonu zorunlu DEĞİL (Ad+Soyad varken dosya kabul edilir)", api.durum().hata === "" && api.durum().satirlar.length === 1);

/* ================= 4) Satır düzeyi boş Ad → Hatalı ================= */
console.log("4) Satır düzeyi boş Ad:");
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n,Yılmaz,12 SAY 1,,\n"));
t("boş Ad satırı 'Hatalı' sayılır (durum=hata)", api.durum().satirlar[0].durum === "hata", JSON.stringify(api.durum().satirlar[0]));
t("hatalı satır sayaçta 1 (say.hatali)", api.durum().say.hatali === 1);
api.uygula();
t("hatalı satır uygulanmadı (DB'de boş adlı kayıt yok)", db().ogrenciler.every((o) => String(o.ad).trim() !== ""), JSON.stringify(db().ogrenciler.map((o) => o.ad)));

/* ================= 5) Eşleşme mantığı: Ad + Soyad (sınıf KULLANILMAZ) ================= */
console.log("5) Eşleşme mantığı (Ad + Soyad; sınıf kullanılmaz):");
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nAli,Veli,,,\n"));
t("aynı isim + biri boş telefon (satır boş, kayıtta tel var) → Güncellenecek (dl-1; telefon boş)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-1" && api.durum().satirlar[0].eslesme === "ad+soyad (telefon boş)", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nYeni,Ogrenci,12 SAY 1,,\n"));
t("eşleşme yok → Yeni", api.durum().satirlar[0].durum === "yeni");
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nİkiz,Kaya,12 SAY 2,,\n"));
t("aynı isim + iki tarafta da telefon boş → Yeni (mükerrer değil, belirsiz atlama YOK)", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nİkiz,Kaya,12 SAY 2,05551112233,\n"));
t("aynı isim iki aday (telefonları boş) + satırda dolu telefon → iki aday da 'biri boş' → Atla 'belirsiz: birden fazla aday'", api.durum().satirlar[0].durum === "atla" && api.durum().satirlar[0].sebep === "belirsiz: birden fazla aday", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nİkiz,Kaya,12 SAY 2,05551112233,05551112233\n"));
t("aynı isim iki aday (12 SAY 2) + aynı telefon → yine Atla (sınıf eşleştirmesi kaldırıldı)", api.durum().satirlar[0].durum === "atla", JSON.stringify(api.durum().satirlar[0]));

/* ================= 5b) Numara kuralları (birincil + isim uyuşmazlığı hata) ================= */
console.log("5b) Numara kuralları:");
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n100,Ali,Veli,12 SAY 1,,\n"));
t("numara aynı öğrencide kayıtlı → Güncellenecek (çakışma yok)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-1", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n100,Yeni,Ogrenci,12 SAY 1,,\n"));
t("numara eşleşmesi + isim uyuşmazlığı → Hata (isim uyuşmuyor)", api.durum().satirlar[0].durum === "hata" && /isim uyuşmuyor/.test(api.durum().satirlar[0].sebep), JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n100,Yeni,Ogrenci,12 SAY 9,,\n"));
t("başka öğrencide kayıtlı numara (isim uyuşmuyor, sınıf farklı) → Hata", api.durum().satirlar[0].durum === "hata" && /Numara başka öğrencide kayıtlı/.test(api.durum().satirlar[0].sebep), JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n001,Yeni,Ogrenci,12 SAY 1,,\n001,Başka,Ogrenci,12 SAY 1,,\n"));
t("dosya içi aynı numara: ilk satır işlenir, ikinci satır Hata (Numara tekrarı (satır 2))", api.durum().satirlar[0].durum === "yeni" && api.durum().satirlar[1].durum === "hata" && api.durum().satirlar[1].sebep === "Numara tekrarı (satır 2)", JSON.stringify(api.durum().satirlar));
t("numara tekrarı sayaçları: say.yeni=1 · say.hatali=1", api.durum().say.yeni === 1 && api.durum().say.hatali === 1, JSON.stringify(api.durum().say));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n,Ali,Veli,12 SAY 1,,\n"));
t("boş numara kabul edilir (numara zorunlu değil; aynı isim + biri boş telefon → güncelle)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].numara === "", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n001,Yeni,Ogrenci,12 SAY 1,,\n1,Başka,Ogrenci,12 SAY 1,,\n"));
t("dosya içi '001' + '1' aynı numara → ikinci satır Hata (Numara tekrarı (satır 2))", api.durum().satirlar[1].durum === "hata" && api.durum().satirlar[1].sebep === "Numara tekrarı (satır 2)", JSON.stringify(api.durum().satirlar.map((s) => [s.durum, s.sebep])));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n0100,Başka,Ogrenci,12 SAY 9,,\n"));
t("mevcut '100' numarası ile '0100' aynı numara → çakışma raporu (başka öğrencide kayıtlı)", api.durum().satirlar[0].durum === "hata" && /Numara başka öğrencide kayıtlı/.test(api.durum().satirlar[0].sebep), JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n000123,Yeni,Ogrenci,12 SAY 1,,\n"));
t("numara biçimi kayıtta korunur ('000123' girildi → '000123' saklanır)", api.durum().satirlar[0].numara === "000123" && api.durum().satirlar[0].durum === "yeni");

/* ================= 5c) OGR-ESLESME: normalizasyon ================= */
console.log("5c) Eşleştirme normalizasyonu:");
t("numaraNorm: '000001' = '01' = '1' (sayısal normal); '000' → '0'", api.numaraNorm("000001") === "1" && api.numaraNorm("01") === "1" && api.numaraNorm("1") === "1" && api.numaraNorm("000") === "0");
t("ogrSinifNorm: '11EA1' = '11-EA-1' = '11 EA 1' (ayırıcılar atılır, büyük harf)", api.ogrSinifNorm("11EA1") === "11EA1" && api.ogrSinifNorm("11-EA-1") === "11EA1" && api.ogrSinifNorm("11 EA 1") === "11EA1");
t("ogrAdNorm: 'AHMET YILDIZ' = 'Ahmet Yıldız' = fazla boşluklu yazım (trNormalize)", api.ogrAdNorm("AHMET YILDIZ") === api.ogrAdNorm("Ahmet Yıldız") && api.ogrAdNorm(" Ahmet   Yıldız ") === "ahmet yildiz");
db().ogrenciler.push({ id: "dl-eski-1", ad: "AHMET YILDIZ", sinif: "11EA1", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" });
db().sinifIds["11EA1"] = "snf3";
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n1,Ahmet,Yıldız,11-EA-1,05551112233,\n"));
t("Türkçe karakter + sınıf formatı farkı (AHMET YILDIZ/11EA1 ↔ Ahmet Yıldız/11-EA-1) → Güncellenecek (dl-eski-1)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-eski-1", JSON.stringify(api.durum().satirlar[0]));
api.uygula();
const eskiSonra = db().ogrenciler.find((o) => o.id === "dl-eski-1");
t("eşleşen kayıt GÜNCELLENDİ, yeni kayıt AÇILMADI (öğrenci sayısı artmadı)", db().ogrenciler.filter((o) => api.ogrAdNorm(o.ad) === "ahmet yildiz").length === 1 && eskiSonra.id === "dl-eski-1", JSON.stringify(db().ogrenciler.map((o) => [o.id, o.ad, o.sinif, o.numara])));
t("ID korundu + numara '1' + telefon yazıldı + ad Excel biçimine çekildi + sınıf güncellendi", eskiSonra.id === "dl-eski-1" && eskiSonra.numara === "1" && eskiSonra.tel === "05551112233" && eskiSonra.ad === "Ahmet Yıldız" && eskiSonra.sinif === "11-EA-1", JSON.stringify(eskiSonra));
api.geriAl();
t("Geri Al eşleşme güncellemesini geri aldı (eski ad/sınıf/numara)", db().ogrenciler.find((o) => o.id === "dl-eski-1").ad === "AHMET YILDIZ" && db().ogrenciler.find((o) => o.id === "dl-eski-1").sinif === "11EA1" && db().ogrenciler.find((o) => o.id === "dl-eski-1").numara === "" && db().ogrenciler.length === 5);

/* ================= 5d) Yeni sıra: isim → öğrenci telefonu → veli telefonu → yeni ================= */
console.log("5d) Yeni eşleştirme sırası (isim → öğrenci tel → veli tel → yeni):");
db().ogrenciler.push(
  { id: "dl-t1", ad: "Deniz Yıldız", sinif: "10-A", numara: "500", tel: "05551110001", veliTel: "", anneTel: "", babaTel: "05551110009" },
  { id: "dl-t2", ad: "Deniz Yıldız", sinif: "10-B", numara: "501", tel: "", veliTel: "05001110002", anneTel: "05001110002", babaTel: "" },
  { id: "dl-t3", ad: "Ece Kaya", sinif: "9-A", numara: "", tel: "05559990000", veliTel: "", anneTel: "", babaTel: "" },
  { id: "dl-t4", ad: "Ege Kaya", sinif: "9-B", numara: "", tel: "+90 555 999 00 00", veliTel: "", anneTel: "", babaTel: "" }
);
t("telNorm: '0555 111 22 33' = '+90 555 111 22 33' = '5551112233' (10 hane)", api.telNorm("0555 111 22 33") === "5551112233" && api.telNorm("+90 555 111 22 33") === "5551112233" && api.telNorm("5551112233") === "5551112233");
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nAli,Veli,12 SAY 9,,\n"));
t("Adım 1: isim tek aday + biri boş telefon → sınıf farklı olsa da Güncellenecek (dl-1)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-1" && api.durum().satirlar[0].eslesme === "ad+soyad (telefon boş)", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nDeniz,Yıldız,10-Z,+90 555 111 00 01,\n"));
t("isim iki aday → öğrenci telefonu eşleşen seçilir (dl-t1; +90/boşluk normalize)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-t1" && api.durum().satirlar[0].eslesme === "ad+soyad (telefon eşleşiyor)", JSON.stringify(api.durum().satirlar[0]));
t("önizleme notu eşleşme yöntemini gösterir ('eşleşme: ad+soyad (telefon eşleşiyor)')", api.bolum().includes("eşleşme: ad+soyad (telefon eşleşiyor)"));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nDeniz,Yıldız,10-Z,,0500 111 00 02\n"));
t("isim iki aday → veli telefonu eşleşen seçilir (dl-t2; baştaki 0 normalize)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-t2" && api.durum().satirlar[0].eslesme === "ad+soyad (telefon eşleşiyor)", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nDeniz,Yıldız,10-Z,,05551110009\n"));
t("veli telefonu legacy babaTel alanını da kapsar (dl-t1)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-t1", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nDeniz,Yıldız,10-Z,,\n"));
t("isim iki aday + satırda telefon boş + iki adayda dolu → iki aday da 'biri boş' → Atla 'belirsiz: birden fazla aday'", api.durum().satirlar[0].durum === "atla" && api.durum().satirlar[0].sebep.indexOf("belirsiz: birden fazla aday") === 0, JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nYeni,Kisi,9-A,05559990000,\n"));
t("farklı isim + öğrenci telefonu iki kayıtta ortak (Ece/Ege Kaya) → Yeni (telefon tek başına eşleştirmez)", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nYeni,Kisi,9-A,05557770000,\n"));
t("isim yok + öğrenci telefonu eşleşmez → Yeni", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nTek,Kisi,,,\n"));
t("isim yok + telefonlar boş → Yeni kayıt", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n500,Deniz,Yıldız,99-Z,,\n"));
t("numara birincil: numara+isim eşleşince sınıf farklı olsa da güncelle (dl-t1; eşleşme numara)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-t1" && api.durum().satirlar[0].eslesme === "numara", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n500,Başka,Kisi,10-A,,\n"));
t("numara + isim uyuşmazlığı → Hata (isim uyuşmuyor)", api.durum().satirlar[0].durum === "hata" && /isim uyuşmuyor/.test(api.durum().satirlar[0].sebep), JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nFarkli,Isim,10-A,,0500 111 00 02\n"));
t("farklı isim + veli telefonu tek aday (dl-t2) → Yeni (telefon isim eşleşmeden birleştirmez)", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nFarkli,Isim,10-A,0555 111 00 01,\n"));
t("farklı isim + öğrenci telefonu tek aday (dl-t1) → Yeni (kardeş olabilir)", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));

/* ================= 5e) OGR-KURAL: isim+soyisim birincil, telefon ayırıcı (Dış Liste matrisi) ================= */
console.log("5e) OGR-KURAL: isim+soyisim birincil, telefon ayırıcı:");
db().ogrenciler.push({ id: "dl-bos", ad: "Boş Telefon", sinif: "8-A", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" });
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nAli,Veli,12 SAY 1,0555 111 22 99,\n"));
t("aynı isim+soyisim + aynı telefon → Güncellenecek (dl-1; öğrenci telefonu eşleşiyor)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-1" && api.durum().satirlar[0].eslesme === "ad+soyad (telefon eşleşiyor)", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nAli,Veli,12 SAY 1,,0555 111 22 99\n"));
t("aynı isim+soyisim + veli telefonu aynı telefon → Güncellenecek (dl-1)", api.durum().satirlar[0].durum === "guncelle" && api.durum().satirlar[0].hedefId === "dl-1", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nBoş,Telefon,8-A,,\n"));
t("aynı isim+soyisim + ikisi de boş → Yeni kayıt (mükerrer değil)", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nAli,Veli,12 SAY 1,0555 999 88 77,\n"));
t("aynı isim+soyisim + ikisi de dolu farklı telefon → Yeni kayıt (aynı isimli iki farklı öğrenci)", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nKardeş,Kişi,9-A,0555 111 22 99,\n"));
t("farklı isim+soyisim + aynı telefon (Ali'nin telefonu) → Yeni kayıt (kardeş; kritik)", api.durum().satirlar[0].durum === "yeni", JSON.stringify(api.durum().satirlar[0]));
api.vazgec();
db().ogrenciler = db().ogrenciler.filter((o) => ["dl-t1", "dl-t2", "dl-t3", "dl-t4", "dl-bos"].indexOf(o.id) < 0);

/* ================= 6) Kayıtlı olmayan sınıf → uyarı ================= */
console.log("6) Sınıf kayıt defteri uyarısı:");
api.onizle(dosya("Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\nAli,Veli,99 YENI SINIF,,\n"));
t("kayıtlı olmayan sınıf → satır 'uyarı' + say.uyari=1", api.durum().satirlar[0].uyari === true && api.durum().say.uyari === 1, JSON.stringify(api.durum().say));

/* ================= 7) Sayaçlar (karışık dosya) ================= */
console.log("7) Sayaçlar (yeni/güncellenecek/atlanacak/hatalı):");
api.onizle(dosya("Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n300,Yeni,Ogrenci,12 SAY 1,,\n100,Ali,Veli,12 SAY 1,,\n,İkiz,Kaya,,05551112233,\n,,Yılmaz,12 SAY 1,,\n"));
t("say.yeni = 1", api.durum().say.yeni === 1, JSON.stringify(api.durum().say));
t("say.guncelle = 1", api.durum().say.guncelle === 1, JSON.stringify(api.durum().say));
t("say.atla = 1", api.durum().say.atla === 1, JSON.stringify(api.durum().say));
t("say.hatali = 1", api.durum().say.hatali === 1, JSON.stringify(api.durum().say));
t("kayıtlı sınıflarda uyarı ÜRETİLMEZ (say.uyari = 0)", api.durum().say.uyari === 0, JSON.stringify(api.durum().say));

/* ================= 8) Uygula: atomik yazım kuralları ================= */
console.log("8) Uygula (boş hücre ezmez · telefonlar/numara aynen · sinifProg'a anahtar açılmaz):");
const csvUygula = [
  "Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel",
  ",Ali,Veli,,,",                                            /* güncelle: tüm hücreler boş → mevcut değerler (numara 100 dahil) korunur */
  "001,Yeni,Ogrenci,12 SAY 1,0500 111 22 33,0555 444 55 66",    /* yeni kayıt (baştaki sıfır korunur) */
  "002,İkiz,Kaya,,05551112233,",                               /* iki aday da boş telefon → belirsiz → atla */
  "200,Zeynep,Kaya,12 SAY 2,,0553 000 11 22",                /* güncelle: veliTel + numara; boş Ceptel mevcut tel'i ezmez */
  "100,Diger,Ogrenci,12 SAY 4,,"                             /* numara 100 Ali'de kayıtlı (farklı sınıf, ad yok) → hata */
].join("\n") + "\n";
api.onizle(dosya(csvUygula));
const spOnce = api.sinifProgAnahtar();
const dbOnce = JSON.stringify(db());
api.uygula();
const yeniK = db().ogrenciler.find((o) => o.ad === "Yeni Ogrenci");
const ali = db().ogrenciler.find((o) => o.id === "dl-1");
const zey = db().ogrenciler.find((o) => o.id === "dl-2");
t("yeni kayıt eklendi (ad + soyad birleşti)", !!yeniK);
t("yeni kayıtta telefonlar AYNEN + veliTel legacy ayna + numara '001'", yeniK && yeniK.tel === "0500 111 22 33" && yeniK.veliTel === "0555 444 55 66" && yeniK.anneTel === "0555 444 55 66" && yeniK.babaTel === "" && yeniK.numara === "001", JSON.stringify(yeniK));
t("boş hücre mevcut değeri EZMEDİ (Ali: tel/sınıf/veliTel/numara aynen)", ali.tel === "05551112299" && ali.sinif === "12 SAY 1" && ali.veliTel === "" && ali.numara === "100", JSON.stringify(ali));
t("dolu hücreler yazıldı (Zeynep: veliTel + numara '200'; boş Ceptel mevcut tel'i ezmedi)", zey.sinif === "12 SAY 2" && zey.veliTel === "0553 000 11 22" && zey.numara === "200" && zey.tel === "05550000000", JSON.stringify({ sinif: zey.sinif, veliTel: zey.veliTel, numara: zey.numara, tel: zey.tel }));
t("aynı isim + sınıf boş (İkiz Kaya) uygulanmadı (kayıt sayısı 2)", db().ogrenciler.filter((o) => o.ad === "İkiz Kaya").length === 2);
t("başka öğrencide kayıtlı numaralı satır uygulanmadı (Diger Ogrenci yok)", !db().ogrenciler.some((o) => o.ad === "Diger Ogrenci"));
t("DB.sinifProg'a yeni anahtar AÇILMADI", api.sinifProgAnahtar() === spOnce, spOnce + " → " + api.sinifProgAnahtar());
t("önizleme temizlendi (uygulama sonrası durum null)", api.durum() === null);

/* ================= 9) Geri Al (csvGeriAl ile aynı davranış) ================= */
console.log("9) Geri Al:");
api.geriAl();
t("Geri Al DB'yi birebir snapshot'a döndürdü", JSON.stringify(db()) === dbOnce);

/* ================= 10) Bölüm HTML'i: idempotent + kart ayrımı ================= */
console.log("10) Bölüm HTML'i (idempotent, çift kart yok):");
const ayar = api.ayarTab();
t("ayarTab 'Dış Liste Yükle' bölümünü TAM 1 kez içerir (çift kart YOK)", (ayar.match(/Dış Liste Yükle/g) || []).length === 1, String((ayar.match(/Dış Liste Yükle/g) || []).length));
t("csvYonetimKartHTML DEĞİŞMEDİ (bölüm o kartın DIŞINDA)", !api.kart().includes("Dış Liste Yükle") && (ayar.match(/Excel \/ CSV Veri Yönetimi/g) || []).length === 1);
t("ayarTab çıktısında 'NaN' YOK", !/\bNaN\b/.test(ayar));
t("bölüm HTML'i önizlemesiz iken SAF (2 çağrı birebir)", api.bolum() === api.bolum());
t("dosya input sözleşmesi (id=disListeInput · accept=.csv,text/csv · disListeTetik)", api.bolum().includes('id="disListeInput"') && api.bolum().includes('accept=".csv,text/csv"') && api.bolum().includes("disListeTetik(this)"));
t("'İçe Aktar' + 'Geri Al' butonları bağlı (disListeUygula · csvGeriAl)", api.bolum().includes("disListeUygula()") && api.bolum().includes("csvGeriAl()"));
t("ayarTab 'Mükerrer Öğrencileri Birleştir' kartını TAM 1 kez içerir", (ayar.match(/Mükerrer Öğrencileri Birleştir/g) || []).length >= 1 && (ayar.match(/id="mukerrerKart"/g) || []).length === 1);

/* ================= 11) disListeTetik (csvDosyalarOku + csvParse) yolu ================= */
console.log("11) disListeTetik yolu:");
const inp = { files: [{ name: "liste.csv", _metin: "Numara,Ad,Soyad,Sinif,Ogrenci_Ceptel,Veli_Ceptel\n007,Tetik,Ogrenci,12 SAY 1,,\n" }], value: "x" };
api.tetik(inp);
t("disListeTetik → dosya okuma + önizleme kuruldu (Yeni satır + numara 007)", !!api.durum() && api.durum().satirlar.length === 1 && api.durum().satirlar[0].durum === "yeni" && api.durum().satirlar[0].numara === "007");
api.vazgec();
t("Vazgeç önizlemeyi temizler", api.durum() === null);

/* ================= 12) OGR-MUKERRER: mükerrer tespiti + birleştirme + Geri Al ================= */
console.log("12) Mükerrer öğrencileri birleştir:");
const ogrYedek = JSON.stringify(db().ogrenciler);
const dersYedek = JSON.stringify(db().dersler);
const istekYedek = JSON.stringify(db().istekler || []);
db().ogrenciler = [
  { id: "mk-yeni-2", ad: "Mehmet Kaya", sinif: "9-C", numara: "000123", tel: "05550000001", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-eski-1", ad: "MEHMET KAYA", sinif: "12-B", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-tekil-3", ad: "Ayşe Demir", sinif: "12-B", numara: "5", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-eski-4", ad: "Zeynep Kaya", sinif: "11A", numara: "001", tel: "05553330001", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-yeni-5", ad: "ZEYNEP KAYA", sinif: "11-A", numara: "002", tel: "", veliTel: "05553330001", anneTel: "05553330001", babaTel: "" },
  { ad: "AHMET YILDIZ", sinif: "11EA1", numara: "", tel: "05554440001", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-ah-yeni", ad: "Ahmet Yıldız", sinif: "11-EA-1", numara: "777", tel: "+90 555 444 00 01", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-tel-a", ad: "Can Demir", sinif: "10-A", numara: "", tel: "05554443322", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-tel-b", ad: "Cem Demir", sinif: "10-B", numara: "", tel: "+90 555 444 33 22", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-bos-a", ad: "Boş Kayıt", sinif: "8-A", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-bos-b", ad: "BOŞ KAYIT", sinif: "8-B", numara: "", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-fark-a", ad: "Farkli Tel", sinif: "8-A", numara: "", tel: "05552220001", veliTel: "", anneTel: "", babaTel: "" },
  { id: "mk-fark-b", ad: "FARKLI TEL", sinif: "8-B", numara: "", tel: "05552220002", veliTel: "", anneTel: "", babaTel: "" }
];
db().dersler = [
  { id: "mk-ders-1", ogrenciId: "mk-eski-1", ogrenciAd: "MEHMET KAYA", dersId: "mat", tarih: "2030-01-07", saat: "15:30", durum: "planlandi", donemId: db().aktifDonemId }
];
db().istekler = (Array.isArray(db().istekler) ? db().istekler : []).concat([
  { id: "mk-istek-1", ogrenciId: "mk-yeni-2", ogrenciAd: "Mehmet Kaya", dersId: "mat", durum: "bekliyor", olusturma: "2026-09-01", donemId: db().aktifDonemId }
]);
const plan1 = api.mukerrerPlani();
t("mükerrer planı: 3 grup · X=3 mükerrer · Y=2 numara taşınacak kayıt · Z=3 silinecek", plan1.x === 3 && plan1.y === 2 && plan1.z === 3 && plan1.plan.length === 3, JSON.stringify({ x: plan1.x, y: plan1.y, z: plan1.z, g: plan1.plan.length }));
const g1 = plan1.plan.find((g) => g.tut.id === "mk-eski-1");
t("aynı isim + biri boş telefon → mükerrer; tutulan dersli eski ID (mk-eski-1), mükerrer mk-yeni-2 (sınıf farklı 12-B ↔ 9-C)", !!g1 && g1.digerleri.length === 1 && g1.digerleri[0].id === "mk-yeni-2", JSON.stringify(g1 && { tut: g1.tut.id, diger: g1.digerleri.map((d) => d.id) }));
const gZ = plan1.plan.find((g) => g.tut.id === "mk-eski-4");
t("aynı isim + aynı telefon (Zeynep Kaya: tel 05553330001 ↔ veliTel 05553330001, +90 yok) → mükerrer", !!gZ && gZ.digerleri.length === 1 && gZ.digerleri[0].id === "mk-yeni-5", JSON.stringify(gZ && { tut: gZ.tut.id, diger: gZ.digerleri.map((d) => d.id) }));
const gAh = plan1.plan.find((g) => g.digerleri.some((d) => d.id === "mk-ah-yeni"));
t("yazım/format farklı (AHMET YILDIZ/11EA1 ↔ Ahmet Yıldız/11-EA-1) + telefon aynı (+90 farkı) → eski ID'siz kayıt bulundu", !!gAh && gAh.tut.ad === "AHMET YILDIZ" && !gAh.tut.id, JSON.stringify(gAh && { tut: gAh.tut.ad, diger: gAh.digerleri.map((d) => d.id) }));
const mkIdler = plan1.plan.map((g) => [g.tut.id || g.tut.ad].concat(g.digerleri.map((d) => d.id)));
t("farklı isim + aynı telefon (Can/Cem Demir; +90 farkı) → mükerrer DEĞİL (kritik: kardeş)", !mkIdler.some((g) => g.some((x) => x === "mk-tel-a" || x === "mk-tel-b")), JSON.stringify(mkIdler));
t("aynı isim + ikisi de boş telefon (Boş Kayıt) → mükerrer DEĞİL (rapor dışı)", !mkIdler.some((g) => g.some((x) => x === "mk-bos-a" || x === "mk-bos-b")), JSON.stringify(mkIdler));
t("aynı isim + ikisi de dolu farklı telefon (Farkli Tel) → mükerrer DEĞİL (rapor dışı)", !mkIdler.some((g) => g.some((x) => x === "mk-fark-a" || x === "mk-fark-b")), JSON.stringify(mkIdler));
t("numara boşsa mükerrerden kopyalanacak (mk-eski-1 ← '000123')", g1 && g1.numaraTasinacak === "000123", g1 && g1.numaraTasinacak);
t("onay metni birebir: '3 mükerrer bulundu; 2 kayıt birleştirilecek (numara taşınacak), 3 kayıt silinecek.'", api.mukerrerOnayMetni() === "3 mükerrer bulundu; 2 kayıt birleştirilecek (numara taşınacak), 3 kayıt silinecek.", api.mukerrerOnayMetni());
api.mukerrerTara();
const mkBol = api.mukerrerBolum();
t("rapor HTML: sayaç metni + tutulacak/silinecek satırı + neden (telefon eşleşiyor / biri boş) + Birleştir butonu", mkBol.includes("3 mükerrer bulundu; 2 kayıt birleştirilecek (numara taşınacak), 3 kayıt silinecek.") && mkBol.includes("mk-eski-1") && mkBol.includes("mk-yeni-2") && mkBol.includes("telefon eşleşiyor") && mkBol.includes("biri boş") && !mkBol.includes("mk-tel-b") && mkBol.includes("mukerrerUygula()"));
const mkOnce = JSON.stringify(db());
api.mukerrerUygulaOnayli();
t("birleştirme sonrası mükerrerler silindi (10 kayıt kaldı; kardeş/boş/farklı çiftleri ve tekil kayıt duruyor)", db().ogrenciler.length === 10 && !db().ogrenciler.some((o) => ["mk-yeni-2", "mk-yeni-5"].indexOf(o.id) >= 0) && db().ogrenciler.filter((o) => api.ogrAdNorm(o.ad) === "ahmet yildiz").length === 1 && db().ogrenciler.some((o) => o.id === "mk-tekil-3") && db().ogrenciler.some((o) => o.id === "mk-tel-b") && db().ogrenciler.some((o) => o.id === "mk-bos-b") && db().ogrenciler.some((o) => o.id === "mk-fark-b"), JSON.stringify(db().ogrenciler.map((o) => o.id)));
t("eski kayıt tutuldu, numara mükerrerden taşındı (mk-eski-1 numara '000123')", db().ogrenciler.find((o) => o.id === "mk-eski-1").numara === "000123");
t("ID'siz eski Ahmet kaydı korundu ve kimlik kazandı (numara '777' taşındı)", (() => { const a = db().ogrenciler.find((o) => o.ad === "AHMET YILDIZ"); return !!a && !!a.id && a.numara === "777"; })(), JSON.stringify(db().ogrenciler.find((o) => o.ad === "AHMET YILDIZ")));
t("tutulan kaydın numarası zaten doluysa mükerrer numarası ezilmedi (mk-eski-4 numara '001')", db().ogrenciler.find((o) => o.id === "mk-eski-4").numara === "001");
t("kardeş kayıtlar birleştirilmedi (Can Demir mk-tel-a ve Cem Demir mk-tel-b ayrı kaldı)", db().ogrenciler.some((o) => o.id === "mk-tel-a") && db().ogrenciler.some((o) => o.id === "mk-tel-b"));
t("ders kaydı tutulan/eski ID'de (mk-eski-1) kaldı; mükerrere bağlı istek tutulan ID'ye taşındı", db().dersler.length === 1 && db().dersler[0].ogrenciId === "mk-eski-1" && db().istekler.find((x) => x.id === "mk-istek-1").ogrenciId === "mk-eski-1" && db().istekler.find((x) => x.id === "mk-istek-1").ogrenciAd === "MEHMET KAYA", JSON.stringify({ ders: db().dersler, istek: db().istekler.filter((x) => x.id === "mk-istek-1") }));
api.mukerrerGeriAl();
t("Geri Al birleştirme öncesi DB'yi birebir döndürdü (mükerrerler geri geldi)", JSON.stringify(db()) === mkOnce);
db().ogrenciler = JSON.parse(ogrYedek);
db().dersler = JSON.parse(dersYedek);
db().istekler = JSON.parse(istekYedek);

/* ================= 13) ogrenciEkle / ogrenciGuncelle tutarlılığı ================= */
console.log("13) ogrenciEkle / ogrenciGuncelle tutarlılığı:");
const alan = (v) => Object.assign(elStub(), { value: v });
const ekleOnce = db().ogrenciler.length;
ids["o-ad"] = alan("ali veli"); ids["o-sinif"] = alan("12-SAY-1"); ids["o-tel"] = alan(""); ids["o-veli-tel"] = alan(""); ids["o-numara"] = alan("");
api.ogrenciEkle();
t("ogrenciEkle: normalize ad + sınıf aynıysa yeni kayıt açmaz (ali veli / 12-SAY-1 ↔ Ali Veli / 12 SAY 1)", db().ogrenciler.length === ekleOnce, JSON.stringify(db().ogrenciler.map((o) => [o.ad, o.sinif])));
ids["o-ad"] = alan("Yeni Kişi"); ids["o-sinif"] = alan("12 SAY 1"); ids["o-numara"] = alan("0100");
api.ogrenciEkle();
t("ogrenciEkle: başka öğrencide kayıtlı numara (0100 ↔ 100) → kayıt açılmaz", db().ogrenciler.length === ekleOnce);
ids["o-ad"] = alan("Yeni Kişi"); ids["o-sinif"] = alan("12 SAY 1"); ids["o-numara"] = alan("000777");
api.ogrenciEkle();
const yeniKisi = db().ogrenciler.find((o) => o.ad === "Yeni Kişi");
t("ogrenciEkle: eşleşme yoksa yeni kayıt eklenir, numara biçimi korunur ('000777')", !!yeniKisi && yeniKisi.numara === "000777", JSON.stringify(yeniKisi));
api.ui.ogrenciDuzenleId = "dl-2";
ids["d-ad"] = alan("Ali Veli"); ids["d-sinif"] = alan("12 SAY 1"); ids["d-tel"] = alan(""); ids["d-veli-tel"] = alan(""); ids["d-numara"] = alan("200");
api.ogrenciGuncelle();
t("ogrenciGuncelle: normalize ad+sınıf başka öğrencide varsa güncellemez", db().ogrenciler.find((o) => o.id === "dl-2").ad === "Zeynep Kaya");
api.ui.ogrenciDuzenleId = "dl-2";
ids["d-ad"] = alan("Zeynep Kaya"); ids["d-sinif"] = alan("12 SAY 2"); ids["d-numara"] = alan("0100");
api.ogrenciGuncelle();
t("ogrenciGuncelle: başka öğrencinin numarası (0100 ↔ 100) reddedilir", db().ogrenciler.find((o) => o.id === "dl-2").numara === "200");
api.ui.ogrenciDuzenleId = null;

/* ================= 14) Süit kaydı ================= */
console.log("14) Süit kaydı:");
t("ks-dis-liste.mjs test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-dis-liste\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
