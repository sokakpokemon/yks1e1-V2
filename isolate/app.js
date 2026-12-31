/* ================================================================
   YKS Birebir Takip — tek dosya otomasyonu
   Veriler localStorage'da kalıcıdır; yedek .json indirilir/yüklenir.
   ================================================================ */

// ===== SECTION: P1-LAZY VENDOR YÜKLEYİCİ (K2/P1) =====
/* Ağır kütüphaneler (xlsx 942 KB · chart 205 KB · html2canvas 199 KB) artık index.html'de
   senkron <script> ile DEĞİL, yalnız ihtiyaç anında buradan dinamik <script> ile yüklenir.
   Aynı kütüphane için ikinci istek olmaz (promise önbelleği); başarısızlıkta kayıt silinir,
   böylece kullanıcı tekrar deneyebilir. */
var __LIB_YOL = {
  xlsx: "vendor/xlsx.full.min.js",
  chart: "vendor/chart.js",
  html2canvas: "vendor/html2canvas.js"
};
var __LIB_VAR = {
  xlsx: function () { return typeof XLSX !== "undefined"; },
  chart: function () { return typeof Chart !== "undefined"; },
  html2canvas: function () { return typeof window !== "undefined" && !!window.html2canvas; }
};
var __libSoz = {};
function __libYukle(ad) {
  if (!__LIB_YOL[ad]) return Promise.reject(new Error("Bilinmeyen kütüphane: " + ad));
  if (__LIB_VAR[ad]()) return Promise.resolve(true);
  if (__libSoz[ad]) return __libSoz[ad];
  __libSoz[ad] = new Promise(function (coz, red) {
    if (typeof document === "undefined" || !document.createElement) { red(new Error("DOM yok: " + ad)); return; }
    var s = document.createElement("script");
    s.src = __LIB_YOL[ad];
    s.async = true;
    s.onload = function () {
      if (__LIB_VAR[ad]()) { if (ad === "chart" && typeof grafikTemaEklentisi === "function") grafikTemaEklentisi(); coz(true); return; }
      delete __libSoz[ad];
      red(new Error("Kütüphane yüklendi ama global bulunamadı: " + ad));
    };
    s.onerror = function () { delete __libSoz[ad]; red(new Error("Kütüphane indirilemedi: " + ad)); };
    (document.head || document.body).appendChild(s);
  });
  return __libSoz[ad];
}
window.__libYukle = __libYukle;

/* PNG-UYUMLULUK: vendor/html2canvas.js (1.4.1) oklch() renk fonksiyonunu çözemiyor
   (Tailwind v4 gövde rengi text-slate-800 = oklch). Gövde rengini eşdeğer hex'e sabitleyince
   PNG akışlarındaki kalıtsal renkler oklch olmaktan çıkar; görünüm birebir aynıdır (#1e293b). */
try { if (typeof document !== "undefined" && document.body && document.body.style) document.body.style.color = "#1e293b"; } catch (e) { /* DOM yok/sahte: PNG akışı da yok */ }

// ===== SECTION: SABİTLER VE KISA KOD (KS) =====
var KS_KIMLIK = 1; /* KİMLİK-YAMASI şema sürümü */
// ---------- Sabitler ----------
var AYLAR = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
var GUNLER = ["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
var GUN_KISA = ["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"];
var SAATLER = [];
for (var hs = 9; hs <= 19; hs++) SAATLER.push(hs);
var DERSLER = [
  { id:"mat", ad:"MATEMATİK", seg:"#2dd4bf", bg:"bg-teal-100",  tx:"text-teal-800" },
  { id:"fiz", ad:"FİZİK", seg:"#fbbf24", bg:"bg-amber-100",  tx:"text-amber-800" },
  { id:"kim", ad:"KİMYA", seg:"#a78bfa", bg:"bg-violet-100",  tx:"text-violet-800" },
  { id:"biy", ad:"BİYOLOJİ", seg:"#4ade80", bg:"bg-green-100",  tx:"text-green-800" },
  { id:"tur", ad:"TÜRKÇE", seg:"#fb7185", bg:"bg-rose-100",  tx:"text-rose-800" },
  { id:"edb", ad:"EDEBİYAT", seg:"#f472b6", bg:"bg-pink-100",  tx:"text-pink-800" },
  { id:"cgr", ad:"COĞRAFYA", seg:"#38bdf8", bg:"bg-sky-100",  tx:"text-sky-800" },
  { id:"tar", ad:"TARİH", seg:"#818cf8", bg:"bg-indigo-100",  tx:"text-indigo-800" },
  { id:"geo", ad:"GEOMETRİ", seg:"#60a5fa", bg:"bg-blue-100",  tx:"text-blue-800" },
  { id:"ing", ad:"İNGİLİZCE", seg:"#fb923c", bg:"bg-orange-100",  tx:"text-orange-800" }
];
var DERS = {};
DERSLER.forEach(function (d) { DERS[d.id] = d; });

/* ===== BRANS-DERS-KURALI-YAMASI v1: öğretmen branşı ↔ verilebilir ders kuralı (TEK KAYNAK) =====
   Kural: mat → [mat, geo] · tur → [tur, edb] · diğer branşlar yalnız kendi dersini verir.
   Eşleşme aksan/büyük-küçük harf/boşluk duyarsızdır. Ders/branş haritada yoksa FAIL-CLOSED: uygun sayılmaz. */
var BRANS_DERS_HARITA = { mat: ["mat", "geo"], tur: ["tur", "edb"] };
function bransDersNorm(v) {
  var m = { "ı": "i", "İ": "i", "ğ": "g", "Ğ": "g", "ü": "u", "Ü": "u", "ş": "s", "Ş": "s", "ö": "o", "Ö": "o", "ç": "c", "Ç": "c" };
  return String(v || "").replace(/[ıİğĞüÜşŞöÖçÇ]/g, function (c) { return m[c]; }).replace(/[Iİ]/g, "i").toLocaleLowerCase("tr").replace(/\s+/g, "").trim();
}
var BRANS_DERS_TUM_DERSLER = DERSLER.map(function (d) { return d.id; });
function bransDersUygun(ogretmenId, dersId, konu) {
  /* konu parametresi sözleşmeyi tamamlar (şu an kuralda etkisiz); geriye dönük uyumlu imza */
  var t = (typeof DB !== "undefined" && DB.ogretmenler || []).find(function (x) { return x.id === ogretmenId; });
  if (!t) return false; /* FAIL-CLOSED: öğretmen yok */
  var ders = DERS[dersId];
  if (!ders || !BRANS_DERS_TUM_DERSLER.indexOf) return false;
  if (BRANS_DERS_TUM_DERSLER.indexOf(dersId) < 0) return false; /* bilinmeyen ders */
  var b = bransDersNorm(t.brans);
  if (!b) return false; /* branşsız öğretmen — FAIL-CLOSED */
  var izinli = bransDersCoz(b);
  if (!izinli || !izinli.length) return false;
  return izinli.some(function (d) { return bransDersNorm(d) === bransDersNorm(dersId); });
}
/* BRANS-DERS-KURALI: branş-ad varyantları da aynı derse bağlanır */
var BRANS_AD_ES = { turkce: "tur", geometri: "geo", fizik: "fiz", kimya: "kim", biyoloji: "biy", edebiyat: "edb", tarih: "tar", ingilizce: "ing", cografya: "cgr", matematik: "mat" };
function bransDersCoz(b) {
  b = bransDersNorm(b);
  if (BRANS_AD_ES[b]) b = BRANS_AD_ES[b]; /* branş-adı varyantı → kanonik ders kodu */
  var haritaGirdi = Object.keys(BRANS_DERS_HARITA).filter(function (k) { return bransDersNorm(k) === b; })[0];
  if (haritaGirdi) return BRANS_DERS_HARITA[haritaGirdi];
  var eslesenDers = DERSLER.filter(function (d) { return bransDersNorm(d.id) === b; })[0];
  if (eslesenDers) return [eslesenDers.id];
  return null; /* FAIL-CLOSED: branş hiçbir derse bağlanamıyor */
}
function bransDersIzinliDersler(ogretmenId) {
  var t = (typeof DB !== "undefined" && DB.ogretmenler || []).find(function (x) { return x.id === ogretmenId; });
  if (!t) return DERSLER.map(function (d) { return d.id; });
  var b = bransDersNorm(t.brans);
  var izinli = bransDersCoz(b);
  return izinli ? izinli.slice() : [];
}
function bransDersRedMesaji(t, dersId) {
  var D = DERS[dersId] || { ad: String(dersId) };
  var izinli = bransDersIzinliDersler(t.id).map(function (d) { return (DERS[d] || {}).ad || d; });
  var bAd = (DERS[t.brans] || { ad: String(t.brans || "?") }).ad;
  return "<b>" + esc(t.ad) + "</b> öğretmeninin branşı <b>" + esc(bAd) + "</b>; <b>" + esc(D.ad) +
    "</b> dersi veremez. Bu öğretmene verilebilecek dersler: <b>" + esc(izinli.join(", ")) + "</b>.";
}
var AVATAR_RENK = [
  ["bg-teal-100","text-teal-700"],["bg-blue-100","text-blue-700"],["bg-amber-100","text-amber-700"],
  ["bg-violet-100","text-violet-700"],["bg-rose-100","text-rose-700"],["bg-indigo-100","text-indigo-700"]
];
// ---------- Kısa Kod Ders Saatleri (yeni sistem) ----------
var KISA_KOD = [
  { no: "1",  b: "08:50", e: "09:30" },
  { no: "2",  b: "09:40", e: "10:20" },
  { no: "3",  b: "10:30", e: "11:10" },
  { no: "4",  b: "11:20", e: "12:00" },
  { no: "5",  b: "13:00", e: "13:40" },
  { no: "6",  b: "13:50", e: "14:30" },
  { no: "7",  b: "14:40", e: "15:20" },
  { no: "8",  b: "15:30", e: "16:10" },
  { no: "9",  b: "16:20", e: "17:00" },
  { no: "10", b: "17:10", e: "17:50" },
  { no: "11", b: "18:00", e: "18:40" }
];
/* Kısa kod yardımcıları v2: başlangıç saati hangi aralığa düşüyorsa o koddur (örn. 16:00 → 8. ders) */
function ksKodOf(saat) {
  var s = String(saat || "");
  var k = KISA_KOD.filter(function (x) { return x.b === s; })[0];
  if (!k) k = KISA_KOD.filter(function (x) { return s >= x.b && s < x.e; })[0];
  return k ? k.no : "";
}
function saatEtiket(saat) {
  var m = KISA_KOD.filter(function (x) { return x.no === ksKodOf(saat); })[0];
  return m ? m.no + " · " + m.b + "-" + m.e : String(saat || "");
}
/* Eski saat-bazlı müsaitlik/sınıf programı anahtarlarını TEK SEFERLİĞİNE kısa koda taşır */
function ksVerGec() {
  if (DB.ksVer === 2) return;
  var noOf = function (h) {
    var n = parseInt(h, 10);
    if (isNaN(n)) return null;
    return ksKodOf((n < 10 ? "0" + n : "" + n) + ":00");
  };
  DB.ogretmenler.forEach(function (t) {
    if (!t.avail) return;
    if (t.avail.sinif && typeof t.avail.sinif === "object" && !Array.isArray(t.avail.sinif)) {
      var yeni = {};
      Object.keys(t.avail.sinif).forEach(function (k) {
        var p = String(k).split("-");
        var no = noOf(p[1]);
        yeni[p[0] + "-" + (no || p[1])] = t.avail.sinif[k];
      });
      t.avail.sinif = yeni;
    }
    if (Array.isArray(t.avail.musait)) {
      t.avail.musait = t.avail.musait.map(function (k) {
        var p = String(k).split("-");
        var no = noOf(p[1]);
        return p[0] + "-" + (no || p[1]);
      });
    }
  });
  Object.keys(DB.sinifProg || {}).forEach(function (s) {
    DB.sinifProg[s] = (DB.sinifProg[s] || []).map(function (k) {
      var p = String(k).split("-");
      var no = noOf(p[1]);
      return p[0] + "-" + (no || p[1]);
    });
  });
  DB.ksVer = 2;
}

function ksSeceneklerHTML(secili) {
  var h = "";
  KISA_KOD.forEach(function (k) {
    h += '<option value="' + k.b + '"' + (secili === k.b ? " selected" : "") + ">" + k.no + " \u00b7 " + k.b + "-" + k.e + "</option>";
  });
  return h;
}
/* Eski saat-bazlı dersleri kısa koda taşır; uymayanları DOKUNMADAN raporlar */
function ksGec() {
  ksVerGec();
  var rapor = { tasinan: 0, belirsiz: [] };
  var diziler = [DB.dersler];
  if (Array.isArray(DB.ekDersler)) diziler.push(DB.ekDersler);
  diziler.forEach(function (dizi) {
    dizi.forEach(function (l) {
      if (l.kod) {
        var k0 = KISA_KOD.filter(function (x) { return x.no === l.kod; })[0];
        if (k0 && l.saat !== k0.b) l.saat = k0.b;
        return;
      }
      var no = ksKodOf(l.saat);
      var m = KISA_KOD.filter(function (x) { return x.no === no; })[0];
      if (m) { l.kod = m.no; l.saat = m.b; rapor.tasinan++; }
      else rapor.belirsiz.push({ ad: l.ogrenciAd || l.sinif || "?", tarih: l.tarih, saat: String(l.saat || "") });
    });
  });
  return rapor;
}

function ksRaporHTML() {
  if (typeof __KS_RAPOR === "undefined" || !__KS_RAPOR || !__KS_RAPOR.belirsiz.length || ui.ksRaporKapat) return "";
  var satir = __KS_RAPOR.belirsiz.map(function (r) {
    return "<li><b>" + esc(r.ad) + "</b> \u00b7 " + fmtTR(r.tarih) + " \u00b7 " + esc(r.saat) + "</li>";
  }).join("");
  return '<div class="no-print mx-5 mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">' +
    '<div class="flex items-start gap-3"><span class="w-8 h-8 rounded-full bg-amber-400 text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-clock-rotate-left"></i></span>' +
    '<div class="flex-1"><b class="text-[13px] text-amber-800 block">Kısa koda taşıma: ' + __KS_RAPOR.tasinan + ' ders taşındı \u00b7 ' + __KS_RAPOR.belirsiz.length + ' belirsiz (değiştirilmedi)</b>' +
    '<ul class="text-[12px] text-amber-700/90 mt-1.5 space-y-1 list-disc list-inside">' + satir + '</ul>' +
    '<p class="text-[11px] text-amber-600 mt-2">Bu derslerin başlangıç saati kısa kod saatlerine tam uymuyor. Listeden \u201cDüzenle\u201d ile doğru ders saatini seçin.</p></div>' +
    '<button onclick="ksRaporKapat()" class="w-7 h-7 rounded-full text-amber-400 hover:text-amber-600 hover:bg-amber-100 shrink-0"><i class="fa-solid fa-xmark"></i></button></div></div>';
}
function ksRaporKapat() { ui.ksRaporKapat = true; renderDersler(); }

var LS_KEY = "yksOto_arsiv_v1"; /* D58-YEDEK-GUVENLIK: bozuk kayıt kurtarma alanı */
  var LS_KEY_KURTARMA = "yksOto_arsiv_kurtarma_v1";
  var SON_YEDEK_KEY = "yksOto_sonYedek_v1"; /* son yedek zamanı — DB'ye YAZILMAZ, ayrı anahtar */

// ===== SECTION: YARDIMCILAR VE VERİ KATMANI =====
// ---------- Yardımcılar ----------
function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function uid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function kucuk(s) { return String(s || "").trim().toLocaleLowerCase("tr-TR"); }
/* TR-ARAMA: arama için TEK normalizasyon kaynağı. İ/I/ı → i, diyakritikler ASCII'ye
   katlanır, U+0307 (İ'nin locale'siz toLowerCase artığı) silinir, boşluk sadeleşir.
   kucuk() BİLİNÇLİ olarak dokunulmadı: eşitlik/benzersizlik kararlarında kullanılıyor,
   orada katlama "Ayşe" ile "Ayse"yi aynı sayardı. */
function trNormalize(s) {
  if (s == null) return "";
  return String(s)
    .replace(/İ/g, "i").replace(/I/g, "i").replace(/ı/g, "i")
    .replace(/Ğ/g, "g").replace(/ğ/g, "g")
    .replace(/Ü/g, "u").replace(/ü/g, "u")
    .replace(/Ş/g, "s").replace(/ş/g, "s")
    .replace(/Ö/g, "o").replace(/ö/g, "o")
    .replace(/Ç/g, "c").replace(/ç/g, "c")
    .replace(/\u0307/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
/* TR-SLUG: dosya adı/slug — Türkçe katlama TEK kaynaktan (trNormalize) gelir. */
function trSlug(s) {
  return trNormalize(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function toKey(d) {
  if (!d || typeof d.getTime !== "function" || isNaN(d.getTime())) return ""; /* E2: geçersiz tarih → NaN-NaN-NaN YOK */
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function todayKey() { return toKey(new Date()); }
/* E1: yerel saat damgası — UTC'ye çevirme yok, gece 00:00-02:59'da gün kaymaz. */
function yerelZamanIso() {
  var d = new Date();
  return toKey(d) + "T" + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
}
/* E2: YYYY-AA-GG sözleşmesi — gerçek takvim günü mü (31 Şubat gibi taşan tarih reddedilir). */
function tarihKeyGecerli(k) {
  var s = String(k == null ? "" : k).trim();
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  var y = Number(m[1]), mo = Number(m[2]), g = Number(m[3]);
  if (mo < 1 || mo > 12 || g < 1 || g > 31) return false;
  var d = new Date(y, mo - 1, g, 12, 0, 0);
  return d.getFullYear() === y && d.getMonth() === mo - 1 && d.getDate() === g;
}
function fromKey(k) {
  var s = String(k == null ? "" : k).trim();
  if (!tarihKeyGecerli(s)) return null; /* E2: bozuk anahtar → null, Invalid Date üretilmez */
  var p = s.split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
}
function addDaysKey(k, n) { var d = fromKey(k); if (!d) return ""; d.setDate(d.getDate() + n); return toKey(d); }
function dowIdx(k) { var d = fromKey(k); if (!d) return 0; return (d.getDay() + 6) % 7; }
function fmtTR(k) { if (!tarihKeyGecerli(k)) return "—"; var p = String(k).trim().split("-"); return p[2] + "." + p[1] + "." + p[0]; }
function fmtSayi(n) { return Number(n || 0).toLocaleString("tr-TR"); }
function haftaEtiket(sk) {
  var e = addDaysKey(sk, 6), d1 = fromKey(sk), d2 = fromKey(e);
  if (!d1 || !d2) return fmtTR(sk);
  var s = String(d1.getDate()) + " " + AYLAR[d1.getMonth()] + " - " + String(d2.getDate()) + " " + AYLAR[d2.getMonth()];
  if (d1.getFullYear() !== d2.getFullYear()) s += " " + d2.getFullYear();
  return s;
}
function ilkHarfler(ad) {
  var p = String(ad || "?").trim().split(/\s+/);
  return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toLocaleUpperCase("tr-TR");
}
function avatar(ad, i) {
  var r = AVATAR_RENK[Math.abs((i == null ? 0 : i)) % AVATAR_RENK.length];
  return '<div class="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ' + r[0] + " " + r[1] + '">' + esc(ilkHarfler(ad)) + "</div>";
}
/* DÖNGÜ-19: Birebir planlama + istek havuzu TEK ortak öğrenci etiketi formatter'ı.
   KURAL: grep ile bu tanım TAM 1 kez bulunmalı; hostlarda inline ad markup'ı yazılmaz.
   - sinif === null  → serbest metin istek (DB öğrencisi yok): sınıf spanı ÜRETİLMEZ
   - sinif === ""    → gerçek DB öğrencisi, sınıf boş: "Sınıf belirtilmemiş"
   - sinif dolu      → gerçek DB öğrencisi, sınıf etiketi adın yanında
   Ad gorselAd() ile Türkçe güvenli normal harf düzeninde; iki satıra sarar; kırpmasız.
   D35-RISK: bu formatter'ın KENDİSİ nowrap taşımaz — havuz chip'i/öneri satırlarında sarma SERBEST.
   nowrap YALNIZ sinifNowrap=true ile çağrıldığında SINIF spanına basılır (çizelge hücresi).
   AD spanı her durumda whitespace-normal break-words → AD serbest sarar, SINIF kırılmaz. */
function birebirEtiketHTML(ad, sinif, sinifNowrap) {
  var snfSpan = "";
  /* D35-RISK: nowrap YALNIZ çizelge hücresinden (sinifNowrap=true) geçirilir → SINIF spanı kırılmaz;
     havuz chip'i/öneri satırları sinifNowrap'sız çağırır → sarma SERBEST kalır. */
  if (sinif !== null) snfSpan = '<span class="text-[11px] font-medium text-slate-400 shrink-0' + (sinifNowrap ? " whitespace-nowrap" : "") + '">' + esc(sinif ? sinif : "Sınıf belirtilmemiş") + "</span>";
  return '<span class="birebir-etiket inline-flex items-baseline gap-2 min-w-0 flex-wrap"><span class="text-[12px] font-semibold normal-case tracking-normal text-slate-800 whitespace-normal break-words leading-snug">' + esc(gorselAd(ad)) + "</span>" + snfSpan + "</span>";
}
/* DÖNGÜ-19: TEK ortak custom suggestion satırı renderer'ı — TÜM autocomplete hostları bu renderer'ı kullanır.
   Kopya host markup'ı yasaktır. ogrenci=true ise ad + sınıf (birebirEtiketHTML); ogrenci=false ise yalnız ad. */
function ksSugSatirHTML(ad, sinif, ogrenci) {
  return ogrenci ? birebirEtiketHTML(ad, sinif) : '<span class="text-[12px] font-semibold normal-case tracking-normal text-slate-800 whitespace-normal break-words leading-snug">' + esc(gorselAd(ad)) + "</span>";
}
/* DÖNGÜ-19: Custom suggestion listesi — native datalist popup'ı CSS ile biçimlendirilemez;
   input'a list attribute'unu bırakmadan (native popup kapalı) aynı datalist değerlerinden
   filtreli, kompakt, sınıflı liste üretir. Input değeri HAM ad kalır; eşleşme mantığı değişmez. */
function ksSugListeHTML(items, tip) {
  return '<div class="ks-sug-liste hidden absolute z-30 left-0 right-0 top-full mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg p-1">' +
    items.map(function (it) {
      return '<button type="button" class="ks-sug-satir w-full min-w-0 text-left px-3 py-2 text-[13px] font-medium rounded-lg hover:bg-teal-50/70 cursor-pointer flex whitespace-normal break-words" data-ks-sug="' + esc(it.deger) + '" data-ks-sug-hedef="' + esc(tip) + '">' +
        it.html + '</button>';
    }).join("") +
    (items.length ? "" : '<div class="px-3 py-2 text-[13px] font-medium text-slate-300">Eşleşme yok</div>') + "</div>";
}
/* DÖNGÜ-19: gorselAd — DB'deki ham adı render anında Türkçe güvenli normal harf düzenine çevirir.
   "SONER AÇIKGÖZ" → "Soner Açıkgöz"; İ/ı bozulmaz; DB ASLA değişmez. */
function gorselAd(ad) {
  return String(ad || "").trim().split(/\s+/)
    /* KS-GRID-OKUNURLUK: tireli soyisimde tire sonrası harf de büyür ("AYDIN-ÖZTÜRK" → "Aydın-Öztürk"). */
    .map(function (w) { return w ? w.toLocaleLowerCase("tr-TR").replace(/(^|[\u2019\-])([\u00e7\u011f\u0131\u00f6\u015f\u00fc\u00e2\u00e0-\u00ff\u0259a-z])/g, function (_m, p, c) { return p + c.toLocaleUpperCase("tr-TR"); }) : w; })
    .join(" ");
}

/* ---------- D35-AD-SINIF: uzun ad kısaltma yardımcısı (TEK kaynak) ----------
   Görünen ad gorselAd() ile normalize edilir; ardından soyadı harf sayısı MAX_SOYAD_HARF'e
   ulaşırsa VEYA ad+soyadın boşluksuz toplam harfi MAX_AD_UZUNLUK'a ulaşırsa soyadı baş harfe iner:
   "Ahmet Kızılırmak" → "Ahmet K." · "Mehmet Ali Kızılırmak" → "Mehmet Ali K." · tek kelimeli ad DEĞİŞMEZ.
   Türkçe karakter tek harf sayılır; boşluk/tire/kesme işareti sayılmaz. Yalnız ÇİZELGE hücrelerinde
   (haftalikOgrtTablo + gunlukTablo) kullanılır; havuz/WA/PNG/banner TAM adla kalır. */
var MAX_SOYAD_HARF = 10; /* D35-DUZELTME: 8 → 10 — "Ahmet Kızılırmak" (10) kısalır, "Ahmet Karabulut" (9) ve "Ahmet Demirci" (7) KISALMAZ */
var MAX_AD_UZUNLUK = 22;
function adHarfSayisi(s) { return String(s == null ? "" : s).replace(/[\s\-'’]/g, "").length; }
function kisaAdlik(ad) {
  var tam = gorselAd(ad);
  var parcalar = tam.split(/\s+/).filter(function (p) { return p; });
  if (parcalar.length < 2) return tam; /* tek kelimeli ad */
  var soyad = parcalar[parcalar.length - 1];
  if (adHarfSayisi(soyad) >= MAX_SOYAD_HARF || adHarfSayisi(parcalar.join("")) >= MAX_AD_UZUNLUK) {
    return parcalar.slice(0, -1).join(" ") + " " + soyad.charAt(0).toLocaleUpperCase("tr-TR") + ".";
  }
  return tam;
}

/* ---------- KS-GRID-OKUNURLUK: çizelge hücrelerinde "ad üstte / soyad altta" + sınıf kodu kendi bloğunda ----------
   Veri modeli ad birleşiktir (ayrı soyad alanı YOK); görsel ad gorselAd() ile normalize edilir.
   Kural: son kelime = soyad ("Mehmet Ali Kızılırmak" → ad "Mehmet Ali", soyad "Kızılırmak").
   Tek kelimeli ad → soyad boş döner (ikinci satır HİÇ açılmaz, ölü boşluk olmaz).
   Tireli soyad ("Aydın-Öztürk") son kelimedir → tek blok kalır (CSS nowrap; tireden kırılmaz). */
function adSoyadAyir(ad) {
  var tam = gorselAd(ad);
  var parcalar = tam.split(/\s+/).filter(function (p) { return p; });
  if (parcalar.length < 2) return { ad: parcalar.length ? parcalar[0] : "", soyad: "" };
  return { ad: parcalar.slice(0, -1).join(" "), soyad: parcalar[parcalar.length - 1] };
}
/* Ad + soyad satırları: ad üstte (kendi içinde sarar), soyad altta (tek satır). Tek kelimeli isimde soyad spanı YOK. */
function adSoyadSatirlari(ad, adSinif, soyadSinif) {
  var ay = adSoyadAyir(ad);
  return '<span class="ks-ad' + (adSinif ? " " + adSinif : "") + '">' + esc(ay.ad) + '</span>' +
    (ay.soyad ? ' <span class="ks-soyad' + (soyadSinif ? " " + soyadSinif : "") + '">' + esc(ay.soyad) + '</span>' : "");
}

// ---------- Veri katmanı ----------
/* ---------- KADRO-YAMASI: gerçek öğretmen ve sınıf kadrosu (tek gerçek kaynak; davranışsal katman) ---------- */
var KADRO_OGRETMENLER = [["BELGİN ÇOLAK","kim"],["EREN BİLGİLİ","tur"],["FATMA KURT","tur"],["FİKRİYE KIYAR","cgr"],["KARDELEN ASLAN","kim"],["SELİNA KUTLU","kim"],["MEHMET ŞAŞAR","mat"],["MERT ASİL","ing"],["MERVE GEREK","mat"],["MUSTAFA GÜRKAN","fiz"],["MİNE GÜRKAN","mat"],["NİHAT KANARIĞ","tar"],["RAVİDE DERYA","fiz"],["SALİM URTİMUR","mat"],["SONER AÇIKGÖZ","mat"],["TAHSİN ASLAN","mat"],["ŞAHİN DOĞANAY","biy"]];
var KADRO_SINIFLAR = ["MEZUN SAY 1","MEZUN SAY 2","MEZUN SAY 3","MEZUN EA 1","MEZUN EA 2","12 SAY 1","12 SAY 2","12 SAY CAL","12 EA 1","12 DİL","11 SAY 1","11 SAY 2","11 SAY 3","11 SAYCAL","11 SAYISAL FEN","11 EA 1","10.SINIF","9.SINIF"];
/* Kurallar:
   - Öğretmen GÜVENLİ NORMALIZE ad karşılaştırmasıyla bulunur (TR büyük/küçük + aksan duyarsız:
     ç→c ğ→g ı/İ→i ö→o ş→s ü→u). Aynı kişi: YENİ KAYIT OLUŞTURULMAZ — mevcut ID KORUNUR,
     ad + branş kadro yazımıyla güncellenir. Yoksa: mevcut şemada ({id, ad, brans, avail:{sinif:{},musait:[]}})
     yeni kayıt + kimlikUret/kimlikleriTamamla ile kalıcı ID.
   - Sınıflar DB.sinifIds[ad] + DB.sinifProg[ad] içine eklenir; var olan sınıf kimliği KORUNUR.
   - Aynı adla ikinci öğretmen kimliği ASLA üretilmez; çift ad (aksan varyantları dahil) uyarıyla RAPORLANIR, SİLİNMEZ.
   - Referanslar (ders/istek/ogrenciIds/ogretmenId/ekDers) ve mevcut sinifProg/avail İÇERİKLERİ değiştirilmez. */
function kadroAdKey(ad) {
  return String(ad || "").trim().toLocaleLowerCase("tr-TR")
    .replace(/\u00e7/g, "c").replace(/\u011f/g, "g").replace(/\u0131/g, "i")
    .replace(/\u00f6/g, "o").replace(/\u015f/g, "s").replace(/\u00fc/g, "u")
    .replace(/\u0307/g, "").replace(/[\u0300-\u036f]/g, "");
}
function kadroSnfId(ad) {
  var h = 5381;
  var s = String(ad || "");
  for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  var n = KADRO_SINIFLAR.indexOf(s) + 1;
  return "ks-snf-" + ("0000" + n).slice(-4) + "-" + h.toString(36);
}
function kadroDuzelt(db) {
  if (!db || typeof db !== "object") return { t: 0, s: 0, b: 0, n: 0 };
  var say = { t: 0, s: 0, b: 0, n: 0 };
  function ogretmenBul(ad) { var k = kadroAdKey(ad); return (db.ogretmenler || []).filter(function (t) { return kadroAdKey(t.ad) === k; })[0]; }
  /* Öğretmenler: eşleşen → ID korunur, ad + branş kadro yazımına güncellenir */
  KADRO_OGRETMENLER.forEach(function (r) {
    var t = ogretmenBul(r[0]);
    if (!t) return;
    if (t.brans !== r[1]) { t.brans = r[1]; say.b++; }
    if (t.ad !== r[0]) { t.ad = r[0]; say.n++; }
  });
  /* Çift ad (aksan varyantları dahil) üretimi engellenir; mevcut çiftler RAPORLANIR (silinmez) */
  var adSay = {};
  (db.ogretmenler || []).forEach(function (t) { var k = kadroAdKey(t.ad); adSay[k] = (adSay[k] || 0) + 1; });
  var cift = Object.keys(adSay).filter(function (k) { return adSay[k] > 1; });
  if (cift.length && typeof console !== "undefined") console.warn("KADRO-YAMASI: aynı kişiye ait çoklu öğretmen kaydı (birleştirilmedi, raporlandı):", cift.join(", "));
  /* Eksik öğretmenler: mevcut şemada yeni kayıt; kalıcı ID kimlikleriTamamla ile üretilir (idempotent) */
  if (!cift.length) {
    db.ogretmenler = Array.isArray(db.ogretmenler) ? db.ogretmenler : [];
    KADRO_OGRETMENLER.forEach(function (r) {
      if (ogretmenBul(r[0])) return;
      db.ogretmenler.push({ id: "", ad: r[0], brans: r[1], avail: { sinif: {}, musait: [] } });
      say.t++;
    });
  }
  if (Array.isArray(db.ogretmenler) && db.ogretmenler.some(function (t) { return !t.id; })) kimlikleriTamamla(db);
  /* Sınıflar: sinifProg girdisi + sinifIds kimliği (mevcut kimlik KORUNUR) */
  db.sinifProg = db.sinifProg && typeof db.sinifProg === "object" ? db.sinifProg : {};
  if (!db.sinifIds || typeof db.sinifIds !== "object" || Array.isArray(db.sinifIds)) db.sinifIds = {};
  KADRO_SINIFLAR.forEach(function (ad) {
    if (!db.sinifProg[ad]) { db.sinifProg[ad] = []; say.s++; }
    if (db.sinifIds[ad] == null || db.sinifIds[ad] === "") { db.sinifIds[ad] = kadroSnfId(ad); say.s++; }
  });
  return say;
}
/* ---------- DONEM-ILK-YAMASI: 2026/2027 dönem modeli — yalnızca veri-uyumluluk dilimi ----------
   - DB.donemler: dönem kayıt dizisi; 2026/2027 kaydı TEK KEZ oluşur (idempotent; mevcut doğru ID korunur).
   - DB.aktifDonemId / DB.sinifProgDonemId: dönem işaretçileri (sinifProg YAPISI DEĞİŞMEZ, yalnızca ek alan).
   - dersler[]/istekler[]: donemId'siz ESKİ kayıtlara "donem-2026-2027" yazılır; mevcut donemId ASLA üzerine yazılmaz.
   - ogrenciler/ogretmenler/sinifIds bu dilimde GLOBAL kalır: donemId eklenmez, ID'ler değişmez.
   - Sınıf adları, sınıf ID'leri, ders/istek/grup dersi referansları DEĞİŞTİRİLMEZ. */
var DONEM_ILK_ID = "donem-2026-2027";
var DONEM_ILK_AD = "2026/2027";
function donemleriBaslat(db) {
  if (!db || typeof db !== "object") return { d: 0, ders: 0, ist: 0 };
  var say = { d: 0, ders: 0, ist: 0, ek: 0 }; /* EK-DERS-DONEM-YAMASI: ek ders backfill sayacı */
  if (!Array.isArray(db.donemler)) db.donemler = [];
  var mevcut = db.donemler.filter(function (x) { return x && x.id === DONEM_ILK_ID; })[0];
  if (!mevcut) { db.donemler.push({ id: DONEM_ILK_ID, ad: DONEM_ILK_AD, aktif: true }); say.d = 1; mevcut = db.donemler[db.donemler.length - 1]; }
  else if (mevcut.ad !== DONEM_ILK_AD || (mevcut.aktif !== true && db.donemler.length === 1)) { /* DONEM-OLUSTURMA-YAMASI: aktif damga yalnız TEK dönemli DB'de uygulanır; çok dönemli DB'de mevcut aktif işaretleri korunur (donemSec sözleşmesiyle uyumlu, idempotent) */ mevcut.ad = DONEM_ILK_AD; if (db.donemler.length === 1) mevcut.aktif = true; say.d = 1; }
  /* DONEM-OLUSTURMA-YAMASI: çok dönemli DB'de işaretçi SIFIRLANMAZ — yalnız boşsa veya
     geçersizse (donemler'de karşılığı yoksa) güvenli fallback'e oturur (idempotent) */
  var __donemlerGecerli = Array.isArray(db.donemler) ? db.donemler.some(function (d) { return d && d.id === DONEM_ILK_ID; }) : false;
  if (db.aktifDonemId !== DONEM_ILK_ID && !(typeof db.aktifDonemId === "string" && db.aktifDonemId !== "" && __donemlerGecerli)) { db.aktifDonemId = DONEM_ILK_ID; say.d++; }
  if (db.sinifProgDonemId !== DONEM_ILK_ID && !(typeof db.sinifProgDonemId === "string" && db.sinifProgDonemId !== "" && __donemlerGecerli)) { db.sinifProgDonemId = DONEM_ILK_ID; say.d++; }
  (Array.isArray(db.dersler) ? db.dersler : []).forEach(function (l) {
    if (!l || typeof l !== "object") return;
    if (l.donemId == null || l.donemId === "") { l.donemId = DONEM_ILK_ID; say.ders++; }
  });
  (Array.isArray(db.istekler) ? db.istekler : []).forEach(function (r) {
    if (!r || typeof r !== "object") return;
    if (r.donemId == null || r.donemId === "") { r.donemId = DONEM_ILK_ID; say.ist++; }
  });
  /* EK-DERS-DONEM-YAMASI: donemId'siz eski ek dersler TEK KEZ ilk döneme bağlanır (idempotent);
     mevcut dolu donemId ASLA üzerine yazılmaz. */
  (Array.isArray(db.ekDersler) ? db.ekDersler : []).forEach(function (l) {
    if (!l || typeof l !== "object") return;
    if (l.donemId == null || l.donemId === "") { l.donemId = DONEM_ILK_ID; say.ek++; }
  });
  /* DONEM-OLUSTURMA-YAMASI: dönemli sınıf programı migration'ı aynı kapıdan (idempotent) */
  if (typeof sinifProgDonemleriBaslat === "function") sinifProgDonemleriBaslat(db);
  if (typeof sinifOgrtUyumOnar === "function") sinifOgrtUyumOnar(db); /* SINIF-OGRT-UYUM-YAMASI: loadDB/normalize yolu da kapatır */
  return say;
}
/* DONEM-SECICI-YAMASI: dönem seçici + aktif dönem filtre katmanı.
   Tek güvenilir filtre kuralı: record.donemId === DB.aktifDonemId.
   ogrenciler/ogretmenler/sinifIds GLOBAL kalır; bu katman onlara DOKUNMAZ.
   Geçersiz/eksik aktifDonemId → güvenli fallback "donem-2026-2027". */
/* DONEM-SECICI-YAMASI: dönem seçici + aktif dönem filtre katmanı.
   Tek güvenilir filtre kuralı: record.donemId === DB.aktifDonemId.
   ogrenciler/ogretmenler/sinifIds GLOBAL kalır; bu katman onlara DOKUNMAZ.
   Geçersiz/eksik aktifDonemId → güvenli fallback "donem-2026-2027". */
function aktifDonemKayitlari(dizi) {
  if (!Array.isArray(dizi)) return [];
  var hedef = aktifDonemId();
  /* DONEM-SECICI-V2: donemId'siz ESKİ kayıtlar (boot sonrası eklenen/yedekten gelen) mevcut DONEM-ILK
     uyumluluk kuralıyla aynı kabul edilir: boş donemId = "donem-2026-2027". Non-mutating: hiçbir kayıt
     yerinde değiştirilmez, mevcut donemId değerleri ASLA üzerine yazılmaz. */
  return dizi.filter(function (r) { return r && (r.donemId || DONEM_ILK_ID) === hedef; });
}
/* Dönem seçici: DB.donemler[]'den beslenir; value = dönem id; açılışta DB.aktifDonemId seçili.
   DB.donemler boş/eksikse mevcut dönem uyumluluk katmanı BOZULMAZ: yalnız "donem-2026-2027"
   güvenli şekilde kullanılır (seçici tek seçenek). Null-safe: kutu DOM'da yoksa hiçbir şey yapmaz. */

/* ---- SABLON-KOPYA-YAMASI: "Programı Sablondan Kopyala" kartı (kalıcı #donem-ui-host içine) ----
   - donemHostOnar bu kartı host'a TEK kez ekler; donemHostTazele seçimleri koruyarak tazeler →
     donemSec/yeniDonemOlustur/alt sekme geçişi sonrası TEK kopya (duplicate imkânsız).
   - Yeni dönem oluşturma programı OTOMATİK kopyalamaz; kopyalama yalnız kullanıcı butonuyla. */
function sablonKopyaUIHTML(secimler) {
  secimler = secimler || {};
  var donemler = (DB && Array.isArray(DB.donemler)) ? DB.donemler : [];
  /* SABLON-SECIM-KORUMA: seçimler önce açık argümandan, sonra mevcut DOM select'lerinden,
     sonra ui durumundan okunur → sekme/alt sekme geçişinde seçim kaybolmaz. */
  var domK = null, domH = null;
  try {
    var _dk = document.getElementById("sablon-kaynak-donem"), _dh = document.getElementById("sablon-hedef-donem");
    if (_dk && _dk.value) domK = _dk.value;
    if (_dh && _dh.value) domH = _dh.value;
  } catch (eSkD) {}
  var uiK = (typeof ui !== "undefined" && ui && ui.sablonKaynak) ? ui.sablonKaynak : "";
  var uiH = (typeof ui !== "undefined" && ui && ui.sablonHedef) ? ui.sablonHedef : "";
  var hedef = secimler.hedef || domH || uiH || aktifDonemId();
  var kaynak = secimler.kaynak || domK || uiK || "";
  if (!donemler.some(function (d) { return d && d.id === hedef; })) hedef = donemler.length ? donemler[0].id : "";
  var kandidate = donemler.filter(function (d) { return d && d.id !== hedef; });
  if (!kaynak || !kandidate.some(function (d) { return d.id === kaynak; })) kaynak = kandidate.length ? kandidate[0].id : "";
  var opt = function (seciliId) {
    return donemler.filter(function (d) { return d && d.id; }).map(function (d) {
      return '<option value="' + esc(d.id) + '"' + (d.id === seciliId ? " selected" : "") + ">" + esc(d.ad || d.id) + "</option>";
    }).join("");
  };
  return '<div id="sablon-kopya-ui" class="no-print">' +
    '<div class="flex flex-wrap items-center gap-2">' +
      '<span class="text-[11px] font-extrabold text-slate-400 uppercase tracking-wide whitespace-nowrap"><i class="fa-regular fa-clone mr-1"></i>Programı Sablondan Kopyala</span>' +
      '<select id="sablon-kaynak-donem" onchange="sablonKopyaOnayTazele()" class="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-400/40">' + opt(kaynak) + "</select>" +
      '<span class="text-[11px] text-slate-300 font-bold"><i class="fa-solid fa-arrow-right-long"></i></span>' +
      '<select id="sablon-hedef-donem" onchange="sablonKopyaOnayTazele()" class="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-400/40">' + opt(hedef) + "</select>" +
      '<button id="sablon-kopyala-btn" onclick="sablonKopyaBaslat()" class="rounded-xl bg-teal-500 hover:bg-teal-600 text-white text-[11.5px] font-bold px-3.5 py-1.5 shadow-sm transition-colors whitespace-nowrap"><i class="fa-regular fa-clone mr-1"></i>Programı Kopyala</button>' +
    "</div>" +
    '<p id="sablon-kopya-uyari" class="hidden text-[11px] font-semibold text-rose-600 mt-1.5 mb-0"></p>' +
  "</div>";
}
/* Uyarı: kaynak = hedef veya hedef dolu → görünür uyari; buton akışı yine de sunucu-tarafı güvenlikle RED. */
function sablonKopyaOnayTazele() {
  try {
    var kEl = document.getElementById("sablon-kaynak-donem");
    var hEl = document.getElementById("sablon-hedef-donem");
    var uyariEl = document.getElementById("sablon-kopya-uyari");
    if (!kEl || !hEl || !uyariEl) return;
    var k = kEl.value, h = hEl.value;
    if (typeof ui !== "undefined" && ui) { ui.sablonKaynak = k || ""; ui.sablonHedef = h || ""; }
    var msg = "";
    if (!k || !h || k === h) msg = "Kaynak ve hedef dönem farklı olmalı.";
    else if (!sablonKopyaProgramBosMu(DB.sinifProgDonemler ? DB.sinifProgDonemler[h] : null)) msg = "Hedef dönem dolu — mevcut program korunur, ezme yok. Kopyalama için boş bir dönem seçin.";
    if (msg) { uyariEl.textContent = msg; uyariEl.classList.remove("hidden"); }
    else uyariEl.classList.add("hidden");
  } catch (e) { /* DOM yoksa sessiz */ }
}
function sablonKopyaBaslat() {
  var kEl = document.getElementById("sablon-kaynak-donem");
  var hEl = document.getElementById("sablon-hedef-donem");
  if (!kEl || !hEl) { toast("Dönem seçicileri bulunamadı.", "hata"); return; }
  var k = kEl.value, h = hEl.value;
  if (!k || !h || k === h) { toast("Kaynak ve hedef dönem farklı olmalı.", "uyari"); return; }
  if (!DB.sinifProgDonemler || !sablonKopyaProgramBosMu(DB.sinifProgDonemler[h])) {
    toast("Hedef dönem dolu — mevcut program korunur, ezme yok.", "hata");
    return;
  }
  sablonKopyaUygula(k, h);
}
/* SABLON-KOPYA-YAMASI UI sonu */

function donemSecKutusuHTML() {
  var donemler = (DB && Array.isArray(DB.donemler) && DB.donemler.length) ? DB.donemler : [{ id: DONEM_ILK_ID, ad: "2026/2027", aktif: true }];
  var secili = aktifDonemId();
  if (!donemler.some(function (d) { return d && d.id === secili; })) secili = donemler[0].id;
  var ops = donemler.map(function (d) {
    if (!d || !d.id) return "";
    return '<option value="' + esc(d.id) + '"' + (d.id === secili ? " selected" : "") + ">" + esc(d.ad || d.id) + "</option>";
  }).join("");
  /* DONEM-OLUSTURMA-YAMASI: dönem seçicinin yanında "Yeni Dönem Oluştur" kontrolü (tek buton, duplicate imkânsız — innerHTML her render'da yeniden yazılır) */
  var yeniBtn = '<button id="yeni-donem-btn" data-id="donemYeniBtn" onclick="yeniDonemOlustur()" title="2027/2028 dönemini oluştur ve ona geç" class="rounded-xl border border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100 px-3 py-1.5 text-[11.5px] font-bold transition-colors whitespace-nowrap"><i class="fa-solid fa-plus mr-1"></i>Yeni Dönem Oluştur</button>';
  /* DONEM-SECICI-UI-YAMASI: kart-içi seçici sabit kimlikli (select #donem-secici, buton #yeni-donem-btn;
     eski id'ler data-id uyumluluk takma adı). Kart İÇİ bu markup ek-ders.js override'ı selse bile
     donemHostOnar() kartın ÜSTÜNDEKİ kalıcı #donem-ui-host'u TEK kez geri getirir. */
  return '<div id="donemSeciciKutu" class="no-print flex flex-wrap items-center gap-2">' +
    '<span class="text-[11px] font-extrabold text-slate-400 uppercase tracking-wide whitespace-nowrap"><i class="fa-solid fa-layer-group mr-1"></i>Aktif Dönem</span>' +
    '<select id="donem-secici" data-id="donemSecici" onchange="donemSec(this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-400/40 max-w-full">' + ops + "</select>" + yeniBtn +
    "</div>";
}
/* DONEM-YONETIMI-TASIMA: dönem seçici + yeni dönem + programı şablondan kopyalama
   tek kart olarak Yönetim → Ayarlar alt sekmesinde (ayarTab) durur. Üst çubuktaki
   dönem rozeti bu karta götürür. */
function donemYonetimiKartHTML() {
  return '<div id="donemYonetimiKart" class="lg:col-span-3 rounded-2xl border border-slate-100 p-5">' +
    '<div class="flex items-center gap-3 mb-4">' +
      '<span class="w-11 h-11 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center text-lg shrink-0"><i class="fa-solid fa-layer-group"></i></span>' +
      '<div class="min-w-0"><h4 class="text-[14px] font-bold text-slate-900">Dönem Yönetimi</h4>' +
      '<p class="text-[12px] text-slate-500 mt-0.5">Aktif dönemi değiştirin, yeni dönem oluşturun veya sınıf programını şablondan kopyalayın.</p></div>' +
    "</div>" +
    '<div id="donem-ui-host" class="no-print">' +
      donemSecKutusuHTML() +
      '<div class="h-px bg-slate-100 my-3"></div>' +
      sablonKopyaUIHTML({ hedef: aktifDonemId() }) +
    "</div></div>";
}
function aktifDonemAdi() {
  var hedef = aktifDonemId();
  var liste = (typeof DB !== "undefined" && DB && Array.isArray(DB.donemler)) ? DB.donemler : [];
  var d = liste.filter(function (x) { return x && x.id === hedef; })[0];
  if (d && d.ad) return d.ad;
  return DONEM_ILK_AD;
}
function renderDonemRozet() {
  try {
    var el = document.getElementById("donemRozetYazi");
    if (el) el.textContent = aktifDonemAdi();
  } catch (e) {}
}
function donemRozeteGit() {
  /* YONETIM-ACCORDION: derin bağlantı → Ayarlar paneli açılır + Dönem Yönetimi kartına kaydırılır */
  yonetimPanelAc("ayar", "donemYonetimiKart");
}
/* Dönem değişimi: DB.aktifDonemId güncellenir, aktif işaretleri hizalanır, saveDB + yenile.
   Geçersiz id gelirse sessizce yoksayılır (fallback: mevcut aktif dönem aynen kalır). */
function donemSec(id) {
  var donemler = (DB && Array.isArray(DB.donemler)) ? DB.donemler : [];
  var donem = donemler.filter(function (d) { return d && d.id === id; })[0];
  if (!donem) return;
  DB.aktifDonemId = donem.id;
  /* DONEM-OLUSTURMA-YAMASI: dönem değişince sınıf programı işaretçisi de aynı döneme hizalanır */
  if (DB.sinifProgDonemler && typeof DB.sinifProgDonemler === "object") DB.sinifProgDonemId = donem.id;
  donemler.forEach(function (d) { if (d) d.aktif = (d.id === donem.id); });
  /* DONEM-OLUSTURMA-YAMASI: DB.sinifProg aktif dönemin programına bağlanır (uyumluluk katmanı; başka dönem programı üzerine yazılmaz) */
  if (typeof sinifProguDonemeBagla === "function") sinifProguDonemeBagla(donem.id);
  saveDB();
  yenile();
}

/* DONEM-DAMGA-YAMASI: yeni kayıt damgası için güvenli aktif dönem ID'si.
   DB.aktifDonemId doluysa O KULLANILIR; yoksa/boşsa/geçersizse "donem-2026-2027".
   Yeni kayda asla undefined/null/boş donemId yazılmaz. */
function aktifDonemId() {
  return (typeof DB !== "undefined" && DB && typeof DB.aktifDonemId === "string" && DB.aktifDonemId.trim() !== "") ? DB.aktifDonemId : "donem-2026-2027";
}
function bosDB() {
  return { kurulus: todayKey(), ksVer: 2, donemler: [{ id: DONEM_ILK_ID, ad: DONEM_ILK_AD, aktif: true }], aktifDonemId: DONEM_ILK_ID, sinifProgDonemId: DONEM_ILK_ID, ogretmenler: [], ogrenciler: [], sinifProg: {}, istekler: [], dersler: [] };
}
/* ---------- Kalıcı benzersiz ID altyapısı (KİMLİK-YAMASI) ----------
   Amaç: öğrenci/öğretmen/sınıf kayıtlarının kalıcı, çakışmasız kimlikleri.
   - ogrenciler[].id / ogretmenler[].id: zaten var olan UUID tabanlı id'ler — MEVCUT GEÇERLİ İD'LERE DOKUNULMAZ.
     Eksik/çakışan id'ler tek boot'ta üretilip KAYDEDİLİR; sonraki açılışlarda id değişmez (kalıcılık).
   - Sınıf kimliği: sinifProg anahtarları AD İLE aynı kalmaya devam eder (geriye dönük uyum);
     ek olarak DB.sinifIds[ad] = KIMLIK-ID haritası üretilir. sinifAdiDegistir/silme haritayı günceller.
   - Aynı isimli iki kayıt asla karışmaz: id üretimi kaydın KENDİSİNE (türü+sırası) bağlı, isme değil.
   - Referanslar (ders.ogrenciId/ogretmenId/ogrenciIds, istek.ogrenciId/ogrenciIds, ders.ogretmenId,
     ekDers.ogretmenId) normalize'da ASLA DEĞİŞTİRİLMEZ/TAŞINMAZ — kimlikler yalnızca eksik ID'leri tamamlar. */
function kimlikUret(tur, i) {
  return "ks-" + String(tur).slice(0, 3) + "-" + String(i + 1).padStart(4, "0") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}
/* DB'deki eksik/çakışan ID'leri tek geçişte tamamlar; IDEMPOTENT: geçerli id'lere ASLA dokunmaz.
   Dönüş: { o: eklenen öğrenci, t: eklenen öğretmen, s: eklenen sınıf } sayıları (değişiklik yoksa 0). */
function kimlikleriTamamla(db) {
  db = db || DB;
  if (!db || typeof db !== "object") return { o: 0, t: 0, s: 0 };
  var say = { o: 0, t: 0, s: 0 };
  function benzersiz(aday) {
    var k = String(aday), n = 2;
    function cakisiyor(h) { return db.ogrenciler.some(function (x) { return x.id === h; }) || db.ogretmenler.some(function (x) { return x.id === h; }) || (db.sinifIds && db.sinifIds[h] != null); }
    while (cakisiyor(k)) k = String(aday) + "-" + (n++);
    return k;
  }
  /* Öğrenci ve öğretmen id'leri — mevcut geçerli değerler KORUNUR (öncelik: sıradaki boot'ta aynen kalır) */
  (Array.isArray(db.ogrenciler) ? db.ogrenciler : []).forEach(function (o, i) {
    if (!o || typeof o !== "object") return;
    if (o.id == null || o.id === "") { o.id = benzersiz(kimlikUret("ogr", i)); say.o++; }
  });
  (Array.isArray(db.ogretmenler) ? db.ogretmenler : []).forEach(function (t, i) {
    if (!t || typeof t !== "object") return;
    if (t.id == null || t.id === "") { t.id = benzersiz(kimlikUret("ogr", i)); say.t++; }
  });
  /* Sınıf kimlikleri: sinifProg anahtarları + avail.sinif değerleri + ekDersler[].sinif
     İDEMPOTENT: sinifIds içinde zaten var olan ada DOKUNULMAZ (id tekrar çalıştırmada değişmez). */
  if (!db.sinifIds || typeof db.sinifIds !== "object" || Array.isArray(db.sinifIds)) db.sinifIds = {};
  var adlar = {};
  Object.keys(db.sinifProg || {}).forEach(function (s) { if (s) adlar[s] = 1; });
  (Array.isArray(db.ogrenciler) ? db.ogrenciler : []).forEach(function (o) { if (o && o.sinif) adlar[o.sinif] = 1; });
  if (Array.isArray(db.ekDersler)) db.ekDersler.forEach(function (l) { if (l && l.sinif) adlar[l.sinif] = 1; });
  if (Array.isArray(db.ogretmenler)) db.ogretmenler.forEach(function (t) {
    if (t && t.avail && t.avail.sinif && typeof t.avail.sinif === "object") Object.keys(t.avail.sinif).forEach(function (k) { var v = t.avail.sinif[k]; if (v && v !== "Sınıf Dersi") adlar[v] = 1; }); /* "Sınıf Dersi" placeholder'ı sınıf adı değildir */
  });
  Object.keys(adlar).forEach(function (ad) {
    if (db.sinifIds[ad] != null && db.sinifIds[ad] !== "") return; /* mevcut kimlik korunur */
    db.sinifIds[ad] = benzersiz(kimlikUret("snf", Object.keys(db.sinifIds).length));
    say.s++;
  }
  );
  return say;
}
function normalize(d) {
  d.ogretmenler = Array.isArray(d.ogretmenler) ? d.ogretmenler : [];
  d.ogrenciler = Array.isArray(d.ogrenciler) ? d.ogrenciler : [];
  d.istekler = Array.isArray(d.istekler) ? d.istekler : [];
  d.dersler = Array.isArray(d.dersler) ? d.dersler : [];
  /* KATILIM-NOTU: Öğrenci Gelmedi açıklaması — opsiyonel string alan; eksikse "" varsayılanı (idempotent).
     Grup dersinde tek kayıt + ortak katılım olduğu için not da ortaktır (ek alan yok). */
  d.dersler.forEach(function (l) {
    if (!l || typeof l !== "object") return;
    if (l.katilimNotu == null) l.katilimNotu = "";
    else if (typeof l.katilimNotu !== "string") l.katilimNotu = String(l.katilimNotu);
  });
  /* DENEME-SINAVI: deneme kayıtları DB içinde yaşar (yedek + saveDB korur). */
  d.denemeler = Array.isArray(d.denemeler) ? d.denemeler : [];
  d.sinifProg = d.sinifProg && typeof d.sinifProg === "object" ? d.sinifProg : {};
  /* GRUP İSTEK uyumluluğu: isteklerdeki ogrenciIds benzersiz/geçerli/ana-haricî normalize edilir.
     Eski tekli isteklere (ogrenciIds alanı yok) DOKUNULMAZ — alan eklenmez, yapı bozulmaz. */
  if (Array.isArray(d.istekler)) d.istekler.forEach(function (r) {
    if (!r || typeof r !== "object") return;
    if (!Array.isArray(r.ogrenciIds)) { if (r.ogrenciIds != null) delete r.ogrenciIds; return; }
    var _gAna = r.ogrenciId, _gTemiz = [];
    r.ogrenciIds.forEach(function (v) {
      if (v == null || v === "" || v === _gAna || _gTemiz.indexOf(v) !== -1) return;
      _gTemiz.push(v);
    });
    /* ISTEK-GRUP-ISTEGI-YAMASI-v2 (C): kayıpsızlık — temizlik sırayı/üyeyi değiştirmiyorsa DOKUNMA (yedek→yükleme deep-equal
       korunur); yalnız gerçekten bozuk kayıtlar (kopya/boş/ana-tekrarı) onarılır */
    if (_gTemiz.length !== r.ogrenciIds.length || _gTemiz.some(function (v, i) { return v !== r.ogrenciIds[i]; })) r.ogrenciIds = _gTemiz;
  });
  if (Array.isArray(d.ogretmenler)) d.ogretmenler.forEach(function (t) {
    if (!t.avail) t.avail = { sinif: {}, musait: [] };
    if (Array.isArray(t.avail.sinif)) {
      var o = {}; t.avail.sinif.forEach(function (k) { o[k] = "Sınıf Dersi"; }); t.avail.sinif = o;
    }
    if (!t.avail.sinif || typeof t.avail.sinif !== "object") t.avail.sinif = {};
    if (!Array.isArray(t.avail.musait)) t.avail.musait = [];
  });
  /* KİMLİK-YAMASI: eksik ID'leri burada tamamla — boot, yedek yükleme ve her saveDB öncesi aynı kapıdan geçer.
     kimlikleriTamamla idempotenttir; mevcut geçerli ID'lere (öğrenci/öğretmen id, sinifIds girdileri) dokunmaz. */
  kimlikleriTamamla(d);
  /* KADRO-YAMASI: her normalize (boot/loadDB/yedek yükleme) gerçek kadroyu DB'ye uygular — idempotent */
  /* TELEFON3-YAMASI: ogrenciler[].tel/anneTel/babaTel migration — idempotent.
     Mevcut tel AYNEN korunur; anneTel/babaTel eksikse "" olarak eklenir; mevcut değerler DEĞİŞTİRİLMEZ;
     telefonlar normalize edilmez (+90, 0, boşluk, tire aynen kalır). Öğretmen/sınıf kayıtlarına dokunulmaz. */
  if (Array.isArray(d.ogrenciler)) d.ogrenciler.forEach(function (o) {
    if (!o || typeof o !== "object") return;
    if (o.tel == null) o.tel = "";
    if (o.anneTel == null) o.anneTel = "";
    if (o.babaTel == null) o.babaTel = "";
    /* OGR-NUMARA: opsiyonel öğrenci numarası (string; boş = yok). İdempotent varsayılan. */
    if (o.numara == null) o.numara = "";
  });
  /* D61-VELI-TEL: tek gerçek veli telefonu alanı `veliTel` (canonical).
     - veliTel eksikse "" eklenir (idempotent; 2. koşu byte-birebir).
     - Legacy TEK numara (anneTel dolu + babaTel boş veya tersi) → veliTel'e KOPYALANIR.
       KOPYALANIR (silinmez): legacy alanlar eski veri + kadro CSV şeması için AYNEN kalır;
       v3 anneTelefon/babaTelefon kolonları korunduğu için export→import round-trip kayıpsız.
     - İKİ numara da doluysa OTOMATİK SEÇİM YOK (anneTel bırakılır; kullanıcı düzenleyince çözülür).
     - anneTel/babaTel alanları SİLİNMEZ. */
  if (Array.isArray(d.ogrenciler)) d.ogrenciler.forEach(function (o) {
    if (!o || typeof o !== "object") return;
    if (o.veliTel == null) o.veliTel = "";
    if (o.veliTel === "") {
      var _d61a = o.anneTel == null ? "" : String(o.anneTel);
      var _d61b = o.babaTel == null ? "" : String(o.babaTel);
      if (_d61a && !_d61b) o.veliTel = _d61a;
      else if (_d61b && !_d61a) o.veliTel = _d61b;
    }
  });
  if (typeof kadroDuzelt === "function") kadroDuzelt(d);
  if (typeof donemleriBaslat === "function") donemleriBaslat(d); /* DONEM-ILK-YAMASI: dönem/donemId eksikleri tek kapıdan (idempotent) */
  return d;
}
/* GRUP-UYESI: bir ders kaydı öğrenciye ait mi? Ana öğrenci (ogrenciId) ya da grup üyesi (ogrenciIds) ise evet.
   Tüm ekranların öğrenci filtresi/sayacı bu tek yardımcıyı kullanır; kayıt veri modeline dokunmaz. */
function dersOgrenciyeAitMi(ders, ogrenciId) {
  if (!ders || typeof ders !== "object" || ogrenciId == null || ogrenciId === "") return false;
  if (ders.ogrenciId === ogrenciId) return true;
  return Array.isArray(ders.ogrenciIds) && ders.ogrenciIds.indexOf(ogrenciId) >= 0;
}
if (typeof window !== "undefined") window.dersOgrenciyeAitMi = dersOgrenciyeAitMi;

/* ---------- Grup dersi uyumluluk katmanı ----------
   Tek okuma yardımcısı: mevcut ogrenciId alanına ASLA yazmaz, silmez, taşımaz.
   - ders.ogrenciIds (dizi) varsa → [ogrenciId, ...ogrenciIds] benzersiz, sırasını koruyan (tüm katılımcılar)
   - yoksa eski kayıt → [ogrenciId]
   - hatalı kayıt (nesne değil / ogrenciIds dizi değil / kimlik yok) → [] */
function dersOgrenciIds(ders) {
  if (!ders || typeof ders !== "object") return [];
  if (ders.ogrenciIds != null) {
    if (!Array.isArray(ders.ogrenciIds)) return [];
    var _tum = [ders.ogrenciId].concat(ders.ogrenciIds); /* ana öğrenci + ek öğrenciler = tüm katılımcılar */
    return _tum.filter(function (v, i) { return v != null && _tum.indexOf(v) === i; });
  }
  if (ders.ogrenciId != null && ders.ogrenciId !== "") return [ders.ogrenciId];
  return [];
}

/* ---------- Grup ders görünüm yardımcıları ----------
   Tek öğrencili derslerde eski görünüm birebir korunur (yardımcılar [] / boş döner).
   Grup derslerinde: ana öğrenci tam ad, diğer üyeler baş harf badge'i; 3+ üyede "+N" özeti.
   ui.grupAcikOgrId = ders.id → badge tıklanınca tüm adlar alt alta açılır. */
function grupOgrenciAdlari(ders) {
  return dersOgrenciIds(ders)
    .map(function (oid) { var o = DB.ogrenciler.find(function (x) { return x.id === oid; }); return o ? o.ad : ""; })
    .filter(function (ad) { return ad; });
}
function grupUyeEtiketleri(ders) {
  /* [ana ogrenciId, ...ek] sırasından: ana HARİÇ badge üyeleri (ek adları; ana formda tam ad) */
  if (!ders || !Array.isArray(ders.ogrenciIds) || !ders.ogrenciIds.length) return [];
  return ders.ogrenciIds
    .map(function (oid) { var o = DB.ogrenciler.find(function (x) { return x.id === oid; }); return o ? o.ad : ""; })
    .filter(function (ad) { return ad; });
}
function grupBadgeHTML(ders) {
  var uyeler = grupUyeEtiketleri(ders);
  if (!uyeler.length) return ""; /* birebir ders → eski görünüm */
  var acik = ui.grupAcikOgrId === ders.id;
  var gosterilecek = acik ? uyeler : (uyeler.length > 2 ? uyeler.slice(0, 2) : uyeler);
  /* Açık durumda TÜM İSİMLER alt alta (masaüstü); kapalıda baş harf badge'leri */
  var b = function (ad) {
    if (acik) return '<span class="block w-max rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600 leading-snug">' + esc(ad) + "</span>";
    return '<span class="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-500 leading-none">' + esc(ilkHarfler(ad)) + "</span>";
  };
  var html = gosterilecek.map(b).join("");
  if (uyeler.length > 2 && !acik) {
    html += '<button type="button" onclick="grupUyeToggle(\'' + esc(ders.id || "") + '\')" class="inline-flex items-center rounded-full bg-teal-50 border border-teal-200 px-1.5 py-0.5 text-[11px] font-bold text-teal-600 leading-none" title="' + esc(uyeler.map(function (a) { return a.split(" ")[0]; }).join(", ")) + '">+' + (uyeler.length - 2) + "</button>";
  } else if (uyeler.length > 2 && acik) {
    html += '<button type="button" onclick="grupUyeToggle(\'\')" class="inline-flex items-center rounded-full bg-slate-50 border border-slate-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-400 leading-none" title="Daralt">−</button>';
  }
  return ' <span class="grup-badges inline-flex flex-wrap items-center gap-1 align-middle">' + html + "</span>";
}
function grupUyeToggle(dersId) {
  ui.grupAcikOgrId = dersId || null;
  renderDersler();
}

/* ---------- Grup İSTEK uyumluluk katmanı ---------- */
/* Sınıf kimliği okuma yardımcısı (KİMLİK-YAMASI): ada göre KALICI id — sinifIds'te yoksa boş döner.
   Okuma yan etkisizdir; kimlik üretimi yalnızca normalize() içinde yapılır. */
/* ---------- Grup üye YAZMA yardımcısı (TEK KAPI) — D34-GRUP-UYE-YAZ ----------
   DEĞİŞMEZ: "ek öğrenci > 0 ⇒ ogrenciIds ZORUNLU".
   Tüm yazım yolları (planla() yeni/düzenleme, istekBurak(), dersHavuzaGeriBurak(), istekGrupEkle())
   ogrenciIds alanını YALNIZCA buradan yazar/siler — dağınık elle atama YOK.
   - anaId: ana/sahip öğrenci id (boş bırakılırsa ogrenciId'ye dokunulmaz)
   - ekIds: ek üyeler; benzersiz, ana hariç, boş/geçersiz değerler atılır
   - ek > 0 → hedef.ogrenciIds = [ek...]  (ZORUNLU alan)
   - ek = 0 → hedef.ogrenciIds SİLİNİR (tekli kayıt = eski şema)
   Dönüş: yazılan ek üye dizisi (kopya). */
function grupUyeYaz(hedef, anaId, ekIds) {
  if (!hedef || typeof hedef !== "object") return [];
  var ana = (anaId == null || anaId === "") ? null : anaId;
  var ekler = [];
  (Array.isArray(ekIds) ? ekIds : []).forEach(function (oid) {
    if (oid == null || oid === "") return;
    if (ana != null && oid === ana) return;
    if (ekler.indexOf(oid) >= 0) return;
    ekler.push(oid);
  });
  if (ana != null) hedef.ogrenciId = ana;
  if (ekler.length) hedef.ogrenciIds = ekler.slice();
  else if ("ogrenciIds" in hedef) delete hedef.ogrenciIds;
  return ekler.slice();
}
function sinifId(ad) { return (DB.sinifIds && DB.sinifIds[ad] != null) ? DB.sinifIds[ad] : ""; }
/* İdempotent okuma yardımcısı: istek kaydına ASLA yazmaz.
   - [istek.ogrenciId, ...(istek.ogrenciIds || [])] → benzersiz, boş olmayan, sırasını koruyan üye listesi
   - eski tekli istek (ogrenciIds yok) → [ogrenciId] — hata vermez
   - hatalı/boş kayıt → [] */
/* ISTEK-GRUP-ISTEGI-YAMASI-v2 (D): panel gövde markup'ı TEK kaynaktan — grupPanelCiz kapalıyken de aynı markup'ı üretir
   (kapanınca markup boşaltılmaz; açık dal da bu yardımcıyı kullanır) */
function grupPanelGovdeHTML() {
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  var sinifOps = '<option value="">Tüm sınıflar</option>';
  grupPanelTumSiniflar().forEach(function (s) {
    sinifOps += '<option value="' + esc(s) + '"' + (ui.panelSecim.sinif === s ? " selected" : "") + ">" + esc(s) + "</option>";
  });
  /* ISTEK-GRUP-ISTEGI-YAMASI-v3 (F): ASI düzeltmesi — return'den sonraki satır sonu ifadenin parçası
     olamaz; grupPanelGovdeHTML() undefined döndürüyordu, panel filtre markup'ı hiç çizilmiyordu */
  /* DÖNGÜ-21: arama kontrolü tam görünür — kapsayıcı kırpılma zinciri çözüldü: liste kapsayıcısındaki
     min-w-[280px] sabit genişlik dar host'ta yatay taşma üretip overflow-x-hidden ile arama satırını
     kırpıyordu; min-w-[280px] → w-full min-w-0 + input satırına min-w-0 eklendi (flex-1 + min-w-0 şartı).
     DÖNGÜ-18 kırpmasız liste düzeni korunur; gerçek taşma doğrulaması tarayıcıdadır (jsdom ölçmez). */
  return '<div class="flex flex-col sm:flex-row gap-2">' +
      '<div class="relative flex-1 min-w-0">' +
        '<input id="grup-panel-arama" type="text" autocomplete="off" placeholder="Grup öğrencisi ara..." value="' + esc(ui.panelSecim.arama) + '" oninput="grupPanelAra(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
        '<i class="fa-solid fa-magnifying-glass absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-300 pointer-events-none"></i>' +
      "</div>" +
      '<select id="grup-panel-sinif" onchange="grupPanelSinifSec(this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-400/40">' + sinifOps + "</select>" +
    "</div>" +
    '<div id="grup-panel-liste" class="mt-2 w-full max-h-56 overflow-y-auto overflow-x-hidden rounded-xl border border-slate-200/70 bg-white divide-y divide-slate-100">' + grupPanelListeHTML() + '</div>';
}
/* ISTEK-GRUP-ISTEGI-YAMASI-v5 (B2): liste markup'ı TEK kaynaktan — grupPanelGovdeHTML ve
   grupPanelListeCiz aynı üreticiyi kullanır; govde innerHTML'i Ana/checked içerir. */
function grupPanelListeHTML() {
  var liste = grupPanelListe();
  if (!liste.length) return '<div class="px-3 py-3 text-[11.5px] text-slate-300 italic">Bu filtreye uyan öğrenci yok</div>';
  return liste.map(function (e) {
    var kutu = '<input type="checkbox"' + (e.secili || e.ana ? " checked" : "") + (e.ana && grupPanelBaglami() !== "havuz" ? " disabled" : "") +
      ' onchange="grupPanelSec(\'' + esc(e.o.id) + '\')" class="mt-0.5 w-4 h-4 shrink-0 rounded border-slate-300 accent-teal-600 cursor-pointer' + (e.ana ? " opacity-50 cursor-not-allowed" : "") + '" />';
    var anaTag = e.ana ? '<span class="text-[11px] font-extrabold text-teal-600 bg-teal-50 border border-teal-200 rounded-full px-2 py-0.5 ml-auto">Ana</span>' : "";
    /* DÖNGÜ-21: sınıf artık yalnız birebirEtiketHTML'den BİR kez gösterilir — eski ikinci sinifTag
       (text-[11px] font-bold text-slate-300) KALDIRILDI (çift gösterim); Ana rozeti ml-auto düzeni korunur. */
    return '<label class="flex items-start gap-3 px-3 py-2 hover:bg-teal-50/50 cursor-pointer' + (e.ana ? " bg-slate-50/80" : "") + '">' + kutu +
      birebirEtiketHTML(e.o.ad, e.o.sinif || "") + anaTag + "</label>";
  }).join("");
}
function istekOgrenciIds(istek) {
  if (!istek || typeof istek !== "object") return [];
  var _tum = [istek.ogrenciId].concat(Array.isArray(istek.ogrenciIds) ? istek.ogrenciIds : []);
  return _tum.filter(function (v, i) { return v != null && v !== "" && _tum.indexOf(v) === i; });
}
/* GRUP İSTEK: havuz tarafındaki ortak grup isteği yardımcıları — panel TEK kopyadır, bağlamla yeniden kullanılır */
function grupPanelBaglami() { return ui.grupPanelBaglam === "havuz" ? "havuz" : "plan"; }
function istekGrupUyeleri() {
  var _tum = [grupAnaOgrenciId()].concat(Array.isArray(ui.ekOgrenciIds) ? ui.ekOgrenciIds : []);
  return _tum.filter(function (v, i) {
    return v != null && v !== "" && _tum.indexOf(v) === i &&
      DB.ogrenciler.some(function (x) { return x.id === v; });
  });
}
function istekGrupPanelAc() {
  ui.grupPanelBaglam = "havuz";
  ui.ekOgrenciIds = [];
  ui.havuzAnaId = null;
  ui.grupPanelSira = []; /* v3: havuz seçim sırası da sıfırlanır (eski üye yeni oturuma taşınmaz) */
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  ui.panelSecim.acik = true; ui.panelSecim.arama = ""; ui.panelSecim.sinif = ""; ui.panelSecim.anaId = null;
  renderHavuz();
  renderFormDestek();
  grupPanelCiz();
}
function istekGrupSifirla() {
  ui.grupPanelBaglam = "plan";
  ui.ekOgrenciIds = [];
  ui.havuzAnaId = null;
  ui.grupPanelSira = []; /* v3: havuz seçim sırası da sıfırlanır */
  if (ui.panelSecim) { ui.panelSecim.acik = false; ui.panelSecim.arama = ""; ui.panelSecim.sinif = ""; ui.panelSecim.anaId = null; }
}
function istekGrupIptal() { istekGrupSifirla(); renderHavuz(); renderFormDestek(); toast("Ortak grup isteği iptal edildi."); }
function istekGrupEkle() {
  if (grupPanelBaglami() !== "havuz") return;
  var uyeler = istekGrupUyeleri();
  if (uyeler.length < 2) { toast("Ortak grup isteği için en az 2 öğrenci seçin.", "hata"); return; }
  var dersId = $("h-ders") ? $("h-ders").value : "";
  if (!dersId) { toast("Ders seçin.", "hata"); return; }
  var konu = $("h-konu") ? $("h-konu").value.trim() : "";
  var anaId = uyeler[0], ekler = uyeler.slice(1);
  var anaO = DB.ogrenciler.find(function (x) { return x.id === anaId; });
  var yeniGrupIstek = { id: uid(), ogrenciAd: anaO ? anaO.ad : "", dersId: dersId, konu: konu, durum: "bekliyor", olusturma: todayKey(), donemId: aktifDonemId() /* DONEM-DAMGA-YAMASI: yeni grup istek aktif döneme damgalanır */ };
  grupUyeYaz(yeniGrupIstek, anaId, ekler); /* D34-GRUP-UYE-YAZ: ek>0 ⇒ ogrenciIds ZORUNLU (tek kapı) */
  DB.istekler.push(yeniGrupIstek);
  /* 10+ seçim engellenmez — yalnızca uyarı */
  if (uyeler.length >= 10) toast(uyeler.length + " öğrencilik geniş grup isteği kaydedildi — kontrol edin.", "uyari");
  else toast("Ortak grup isteği havuza eklendi ✓ (" + uyeler.length + " öğrenci)");
  istekGrupSifirla();
  renderHavuz();
  renderFormDestek();
}
function istekGrupOzetHTML() {
  if (grupPanelBaglami() !== "havuz") return "";
  var uyeler = istekGrupUyeleri();
  var chipler = uyeler.map(function (oid, i) {
    var o = DB.ogrenciler.find(function (x) { return x.id === oid; });
    return '<span class="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-normal break-words ' + (i === 0 ? "bg-slate-800 text-white" : "bg-teal-50 border border-teal-200 text-teal-700") + '">' + (o ? birebirEtiketHTML(o.ad, o.sinif || "") : "?") + (i === 0 ? ' <span class="opacity-70">(Ana)</span>' : "") + "</span>";
  }).join("");
  var uyari = uyeler.length >= 10 ? '<span class="rounded-full bg-amber-100 text-amber-700 px-2.5 py-0.5 text-[11px] font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Geniş grup</span>' : "";
  return '<div id="istek-grup-ozet" class="flex flex-wrap items-center gap-2 mb-3 rounded-2xl border border-teal-100 bg-teal-50/50 px-3.5 py-2.5">' +
    '<span class="text-[12px] font-extrabold text-teal-700"><i class="fa-solid fa-user-group mr-1.5"></i>Ortak Grup İsteği · ' + uyeler.length + " öğrenci seçildi</span>" + chipler + uyari +
    '<span class="ml-auto flex items-center gap-2">' +
      '<button onclick="istekGrupEkle()" class="rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[11.5px] font-bold px-3.5 py-1.5 shadow-sm transition-colors"><i class="fa-solid fa-check mr-1"></i>Grup İsteğini Kaydet</button>' +
      '<button onclick="istekGrupIptal()" class="rounded-full border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 text-[11.5px] font-bold px-3 py-1.5 transition-colors">Vazgeç</button>' +
    "</span></div>";
}
/* GRUP İSTEK: paneli aktif bağlamın formuna taşır — GERÇEK DOM'da düğüm taşınır (id çoğaltılmaz);
   stub DOM'da insertAdjacentElement yokken işlem yapılmaz (idempotent, çoğaltma yok) */
function grupPanelYerlestir() {
  var panel = document.getElementById("ek-ogrenciler");
  if (!panel) return;
  var hedef = $(grupPanelBaglami() === "havuz" ? "h-ogrenci" : "f-ogrenci");
  if (!hedef || !hedef.insertAdjacentElement) return;
  if (panel.previousElementSibling === hedef) return;
  hedef.insertAdjacentElement("afterend", panel);
}

/* ORTAK-DEPO-YAZ: localStorage yazımı tek yardımcıdan geçer; hata sessizce yutulur. */
function lsYaz(anahtar, deger) {
  try { localStorage.setItem(anahtar, deger); return true; } catch (e) { return false; }
}
/* DEPOLAMA-KALKANI: localStorage yaklaşık 5 MB ile sınırlıdır. Yazma başarısız olmadan
   ÖNCE doluluk oranını gösterir; %70 uyarı, %90 kritik eşik. Yazma hatası kalıcı bayrakla
   Ayarlar kartında görünür kalır (toast kaybolsa bile kullanıcı görür). */
var DEPOLAMA_SINIR_BAYT = 5 * 1024 * 1024;
var DEPOLAMA_UYARI_ORAN = 70;
var DEPOLAMA_KRITIK_ORAN = 90;
var depolamaYazmaHatasi = false;
function depolamaDurumu(bayt) {
  if (bayt == null) {
    try { bayt = (localStorage.getItem(LS_KEY) || "").length; } catch (e) { bayt = 0; }
  }
  bayt = Number(bayt) || 0;
  var oran = Math.max(0, Math.min(100, Math.round(bayt / DEPOLAMA_SINIR_BAYT * 100)));
  var seviye = oran >= DEPOLAMA_KRITIK_ORAN ? "kritik" : (oran >= DEPOLAMA_UYARI_ORAN ? "uyari" : "normal");
  return { bayt: bayt, kb: Math.max(1, Math.round(bayt / 1024)), oran: oran, seviye: seviye, yazmaHatasi: depolamaYazmaHatasi };
}
function depolamaKartiHTML(dep) {
  dep = dep || depolamaDurumu();
  var renk = dep.seviye === "kritik" ? "bg-rose-500" : (dep.seviye === "uyari" ? "bg-amber-500" : "bg-teal-500");
  var html = '<div id="depolamaKalkan" class="mt-2">' +
    '<div class="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500"><span>Depolama doluluğu</span><span id="depolamaOran" style="font-variant-numeric:tabular-nums" class="font-extrabold ' + (dep.seviye === "kritik" ? "text-rose-600" : (dep.seviye === "uyari" ? "text-amber-600" : "text-teal-600")) + '">%' + dep.oran + '</span></div>' +
    '<div id="depolamaBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + dep.oran + '" aria-label="Yerel depolama doluluk oranı" class="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mt-1.5"><div class="h-full rounded-full ' + renk + '" style="width:' + dep.oran + '%"></div></div>';
  if (dep.seviye === "kritik") {
    html += '<div id="depolamaUyari" role="alert" class="mt-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11.5px] text-rose-700 leading-relaxed"><b>Depolama %' + dep.oran + ' dolu — sınır çok yakın.</b> Hemen yedek alın. Eski dönem verilerini Excel/CSV ile dışa aktarın.</div>';
  } else if (dep.seviye === "uyari") {
    html += '<div id="depolamaUyari" role="status" class="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11.5px] text-amber-800 leading-relaxed"><b>Depolama %' + dep.oran + ' doldu.</b> Yedek alın; gerekirse eski dönem verilerini Excel/CSV ile dışa aktarın.</div>';
  }
  if (dep.seviye !== "normal") {
    html += '<button type="button" onclick="yedekAl()" class="mt-2 rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[11.5px] font-bold px-3.5 py-1.5 shadow-sm transition-colors"><i class="fa-solid fa-download mr-1.5"></i>Şimdi Yedek Al</button>';
  }
  if (dep.yazmaHatasi) {
    html += '<div id="depolamaHata" role="alert" class="mt-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11.5px] text-rose-700 leading-relaxed"><b>Son kayıt yazılamadı.</b> Tarayıcı deposu dolu olabilir. Hemen yedek alın ve yer açın.</div>';
  }
  return html + "</div>";
}
function saveDB() {
  /* EK-DERS-DONEM-YAMASI: ek ders kayıtları localStorage'a yazılmadan ÖNCE aktif döneme damgalanır.
     ek-ders.js push → yenile() → saveDB kapısı buradan geçer; mevcut dolu donemId ASLA üzerine yazılmaz
     (idempotent: dolu alanda dokunulmaz, ikinci koşuda hiçbir alan değişmez). */
  if (typeof DB !== "undefined" && DB && Array.isArray(DB.ekDersler)) DB.ekDersler.forEach(function (l) {
    if (l && typeof l === "object" && (l.donemId == null || l.donemId === "")) l.donemId = aktifDonemId();
  });
  try { localStorage.setItem(LS_KEY, JSON.stringify(DB)); depolamaYazmaHatasi = false; }
  catch (e) { depolamaYazmaHatasi = true; toast("Veri kaydedilemedi (tarayıcı deposu dolu olabilir). Yedek alın.", "hata"); }
}
/* KİMLİK-YAMASI: kimlik eksikleri localStorage'a YAZILMADAN önce kapanır → her kayıt kalıcı, benzersiz ID taşır.
   kimlikleriTamamla idempotenttir; zaten tam olan DB'de hiçbir alanı değiştirmez (JSON birebir aynı kalır). */
function loadDB() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) { var d = JSON.parse(raw); if (d && d.dersler) return normalize(d); }
  } catch (e) { /* bozuk kayıt -> yeniden kur */ }
  return null;
}
/* D58-YEDEK-GUVENLIK: bozuk kayıt sessiz seed'e YOL YOK — kurtar, sonra uyar */
var DB = (function () {
  var _d = loadDB();
  if (_d) return _d;
  var _raw = '';
  try { _raw = localStorage.getItem(LS_KEY) || ''; } catch (_e) { _raw = ''; }
  if (!_raw) return seedDB(); /* boş kurulum — normal yol, uyarı YOK */
  var _kurtarildi = false;
  try { localStorage.setItem(LS_KEY_KURTARMA, _raw); _kurtarildi = true; } catch (_e) {}
  globalThis.__kurtarmaDurumu = { varMi: true, kurtarildi: _kurtarildi, boyut: _raw.length, raw: _raw };
  return seedDB();
})();
kimlikleriTamamla(DB); /* KİMLİK-YAMASI: seed/restore sonrası eksik kimlikler ilk açılışta kapanır ve kaydedilir */
sinifOgrtUyumOnar(DB); sinifOgrtUyumOnar(DB, true);

/* D58-YEDEK-GUVENLIK: bozuk kayıt uyarısı — yalnız kurtarma yolu tetiklendiyse */
if (globalThis.__kurtarmaDurumu) {
  var _kd = globalThis.__kurtarmaDurumu;
  onayAc({ baslik: 'Veri kurtarma uyarısı',
    metin: 'Kayıtlı veriniz (<b>' + _kd.boyut + ' bayt</b>) okunamadı — hasarlı görünüyor. ' +
      (_kd.kurtarildi ? 'İçeriği <b>silinmedi</b>: kopyası kurtarma alanına alındı (yksOto_arsiv_kurtarma_v1). ' : 'Kopyalama alanı yazılamadı, ancak veri hâlâ yerinde. ') +
      'Uygulama şimdilik boş/demo veriyle açıldı. Kurtarma kopyasını dosya olarak indirmek için onaylayın.',
    onay: 'Kurtarma kopyasını indir', tehlikeli: true },
    function () {
      try {
        var _zarf = { uygulama: 'YKS Birebir Takip', surum: 1, kurtarma: true, tarih: new Date().toISOString(), hamVeri: _kd.raw };
        /* Ham veri çözülebiliyorsa `veri` de yazılır: dosya 'Yedekten Veri Yükle' zarf kontrolünden geçebilsin. */
        try { var _c = JSON.parse(_kd.raw); if (_c && Array.isArray(_c.dersler)) _zarf.veri = _c; } catch (_pe) {}
        var _paket = JSON.stringify(_zarf);
        var _b = new Blob([_paket], { type: 'application/json' });
        var _u = URL.createObjectURL(_b);
        var _a = document.createElement('a');
        _a.href = _u; _a.download = 'yks-kurtarma-' + todayKey() + '.json';
        document.body.appendChild(_a); _a.click(); _a.remove();
        setTimeout(function () { URL.revokeObjectURL(_u); }, 4000);
        toast('Kurtarma kopyası indirildi ✓');
      } catch (e) { toast('Kurtarma kopyası indirilemedi: ' + e.message, 'hata'); }
    });
} /* SINIF-OGRT-UYUM-YAMASI + GENISLETME: boot'ta TAM onarım (tüm dönemler) */

/* SINIF-OGRT-UYUM-YAMASI: Sınıf programı ↔ öğretmen haftalık program uyumu (tek kaynaklı yazım, idempotent).
   Kural: öğretmenin avail.sinif["G-K"]=sınıfAd kaydı VARSA, aynı G-K o sınıfın aktif dönem
   programında (sinifProgDonemler[sinifProgDonemId]) da OLMALI. Eksikse EKLENİR;
   mevcut hücreler ASLA silinmez/taşınmaz; isimle tahmin yapılmaz (sınıf adı kayıttan gelir).
   avail.musait (Kapalı) ile çakışan öğretmen kayıtları atlanır — ders sessizce kaybolmaz,
   duzeltmeBul'un mevcut 'musait' uyarı davranışı korunur. Dönüş: { e: eklenen }. */
function sinifOgrtUyumOnar(db, tumDonemler) {
  /* SINIF-PROG-UYUM-GENISLETME: tumDonemler=true → onarım HER hedef dönemde çalışır (grid DB.sinifProg[ad] =
     sinifProgDonemler[hedef] okuduğu için avail.sinif kaynaklı slotlar her aktif dönemin
     canonical haritasına yazılmalı). normalize/loadDB yolu tumDonemler=false geçer ve
     dönemli programlara DOKUNMAZ (mevcut sözleşme korunur). boot + dönem geçişi/oluşturma
     TAM onarım yapar. Kaynak hâlâ yalnızca ogretmen avail.sinif; mevcut dolu hücreler
     silinmez/taşınmaz; duplicate push YOK. */
  if (!db || typeof db !== "object" || !db.sinifProg || typeof db.sinifProg !== "object") return { e: 0 };
  var hedef = (typeof db.sinifProgDonemId === "string" && db.sinifProgDonemId) || db.aktifDonemId || DONEM_ILK_ID;
  if (!tumDonemler && hedef !== DONEM_ILK_ID) return { e: 0 }; /* normalize/loadDB yolu: dönemli programlara dokunmaz */
  if (!db.sinifProgDonemler || typeof db.sinifProgDonemler !== "object") db.sinifProgDonemler = {};
  if (!db.sinifProgDonemler[hedef] || typeof db.sinifProgDonemler[hedef] !== "object") db.sinifProgDonemler[hedef] = db.sinifProg;
  var prog = db.sinifProgDonemler[hedef];
  var eklenen = 0;
  (Array.isArray(db.ogretmenler) ? db.ogretmenler : []).forEach(function (t) {
    if (!t || !t.avail || !t.avail.sinif || typeof t.avail.sinif !== "object") return;
    Object.keys(t.avail.sinif).forEach(function (k) {
      var cls = t.avail.sinif[k];
      if (!cls || typeof cls !== "string" || cls === "Sınıf Dersi") return;
      if (Array.isArray(t.avail.musait) && t.avail.musait.indexOf(k) >= 0) return; /* Kapalı: atla */
      if (!prog[cls]) prog[cls] = [];
      if (prog[cls].indexOf(k) < 0) { prog[cls].push(k); eklenen++; }
    });
  });
  return { e: eklenen };
}
if (typeof donemleriBaslat === "function") donemleriBaslat(DB); /* DONEM-ILK-YAMASI: boot sonrası eksik dönem alanları kapanır ve kaydedilir */
saveDB();
var __KS_RAPOR = ksGec(); saveDB();

// ---------- Varsayılan başlangıç verileri (depo boşsa ilk açılışta yüklenir) ----------
function seedDB() {
  var db = bosDB();
  var mon = addDaysKey(todayKey(), -dowIdx(todayKey()));

  db.ogretmenler = [
    { id: uid(), ad: "SONER AÇIKGÖZ", brans: "mat", avail: { sinif: {"0-1":"MEZUN SAY 1","1-1":"MEZUN SAY 2","2-1":"MEZUN SAY 3","3-1":"MEZUN EA 1"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "MEHMET ŞAŞAR", brans: "mat", avail: { sinif: {"0-1":"MEZUN EA 1","1-1":"MEZUN EA 2","2-1":"12 SAY 1","3-1":"12 SAY 2"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "TAHSİN ASLAN", brans: "mat", avail: { sinif: {"0-1":"12 SAY 2","2-1":"12 SAY CAL","3-1":"12 EA 1","4-1":"12 DİL"}, musait: ["5-1","0-2"] } },
    { id: uid(), ad: "MİNE GÜRKAN", brans: "mat", avail: { sinif: {"0-1":"12 DİL","1-1":"11 SAY 1","2-1":"11 SAY 2","3-1":"11 SAY 3"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "MERVE GEREK", brans: "mat", avail: { sinif: {"0-1":"11 SAY 3","1-1":"11 SAYCAL","2-1":"11 SAYISAL FEN","3-1":"11 EA 1"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "SALİM URTİMUR", brans: "mat", avail: { sinif: {"0-1":"11 EA 1","1-1":"10.SINIF","2-1":"9.SINIF","3-1":"MEZUN SAY 1"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "MUSTAFA GÜRKAN", brans: "fiz", avail: { sinif: {"0-1":"MEZUN SAY 1","1-1":"MEZUN SAY 2","2-1":"MEZUN SAY 3","3-1":"MEZUN EA 1"}, musait: ["5-1","0-2"] } },
    { id: uid(), ad: "RAVİDE DERYA", brans: "fiz", avail: { sinif: {"1-1":"MEZUN EA 1","2-1":"MEZUN EA 2","3-1":"12 SAY 1","4-1":"12 SAY 2"}, musait: ["5-1","0-2"] } },
    { id: uid(), ad: "BELGİN ÇOLAK", brans: "kim", avail: { sinif: {"0-1":"12 SAY 2","1-1":"12 SAY CAL","2-1":"12 EA 1","3-1":"12 DİL"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "KARDELEN ASLAN", brans: "kim", avail: { sinif: {"0-1":"12 DİL","1-1":"11 SAY 1","2-1":"11 SAY 2","3-1":"11 SAY 3"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "SELİNA KUTLU", brans: "kim", avail: { sinif: {"0-1":"11 SAY 3","1-1":"11 SAYCAL","2-1":"11 SAYISAL FEN","3-1":"11 EA 1"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "ŞAHİN DOĞANAY", brans: "biy", avail: { sinif: {"0-1":"11 EA 1","1-1":"10.SINIF","3-1":"9.SINIF","4-1":"MEZUN SAY 1"}, musait: ["5-1","0-2"] } },
    { id: uid(), ad: "EREN BİLGİLİ", brans: "tur", avail: { sinif: {"0-1":"MEZUN SAY 1","1-1":"MEZUN SAY 2","2-1":"MEZUN SAY 3","3-1":"MEZUN EA 1"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "FATMA KURT", brans: "tur", avail: { sinif: {"0-1":"MEZUN EA 1","1-1":"MEZUN EA 2","2-1":"12 SAY 1","3-1":"12 SAY 2"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "FİKRİYE KIYAR", brans: "cgr", avail: { sinif: {"0-1":"12 SAY 2","1-1":"12 SAY CAL","2-1":"12 EA 1","3-1":"12 DİL"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "NİHAT KANARIĞ", brans: "tar", avail: { sinif: {"0-1":"12 DİL","1-1":"11 SAY 1","2-1":"11 SAY 2","3-1":"11 SAY 3"}, musait: ["4-1","5-1"] } },
    { id: uid(), ad: "MERT ASİL", brans: "ing", avail: { sinif: {"0-1":"11 SAY 3","1-1":"11 SAYCAL","2-1":"11 SAYISAL FEN","3-1":"11 EA 1"}, musait: ["4-1","5-1"] } }
  ];
  db.ogrenciler = [
    { id: uid(), ad: "Ayşe Demir", sinif: "12 SAY 1", tel: "" },
    { id: uid(), ad: "Ecrin Şahin", sinif: "12 DİL", tel: "" },
    { id: uid(), ad: "Zeynep Kaya", sinif: "12 SAY 2", tel: "" },
    { id: uid(), ad: "Emir Aydın", sinif: "MEZUN SAY 1", tel: "" },
    { id: uid(), ad: "Elif Koç", sinif: "MEZUN EA 1", tel: "" },
    { id: uid(), ad: "Yusuf Can", sinif: "MEZUN SAY 2", tel: "" }
  ];
  db.sinifProg = {
    "MEZUN SAY 1": ["0-1","2-1","3-1","5-1","0-2","4-1"],
    "MEZUN SAY 2": ["0-1","1-1","2-1","3-1","4-1"],
    "MEZUN SAY 3": [],
    "MEZUN EA 1": ["0-1","1-1","3-1","4-1","5-1"],
    "MEZUN EA 2": [],
    "12 SAY 1": ["0-1","1-1","2-1","3-1","4-1"],
    "12 SAY 2": ["1-1","2-1","3-1","4-1","5-1"],
    "12 SAY CAL": [],
    "12 EA 1": [],
    "12 DİL": ["0-1","1-1","2-1","3-1","4-1"],
    "11 SAY 1": [],
    "11 SAY 2": [],
    "11 SAY 3": [],
    "11 SAYCAL": [],
    "11 SAYISAL FEN": [],
    "11 EA 1": [],
    "10.SINIF": [],
    "9.SINIF": []
  };

  function ogr(ad) { return db.ogretmenler.find(function (t) { return kucuk(t.ad) === kucuk(ad); }).id; }
  function ogn(ad) { return db.ogrenciler.find(function (s) { return kucuk(s.ad) === kucuk(ad); }).id; }

  var plan = [[0,0,16,"Ayşe Demir","mat","Fonksiyonlarda Uygulama","SONER AÇIKGÖZ"],[0,0,14,"Zeynep Kaya","mat","Denklem Çözme","MİNE GÜRKAN"],[0,1,9,"Emir Aydın","mat","Sayılar ve İşlemler","TAHSİN ASLAN"],[0,3,12,"Emir Aydın","mat","Türev Temelleri","MERVE GEREK"],[0,4,16,"Ayşe Demir","mat","Problemler","SALİM URTİMUR"],[0,2,13,"Ayşe Demir","fiz","Kuvvet ve Hareket","RAVİDE DERYA"],[0,5,13,"Emir Aydın","fiz","Newton Yasaları","MUSTAFA GÜRKAN"],[0,1,11,"Elif Koç","kim","Periyodik Tablo","BELGİN ÇOLAK"],[0,3,16,"Elif Koç","kim","Asitler ve Bazlar","KARDELEN ASLAN"],[0,5,11,"Elif Koç","kim","Organik Kimya Giriş","SELİNA KUTLU"],[0,2,17,"Zeynep Kaya","biy","Hücre ve Organelleri","ŞAHİN DOĞANAY"],[0,1,15,"Ecrin Şahin","tur","Paragrafta Anlam","FATMA KURT"],[0,4,11,"Ecrin Şahin","tur","Sözcükte Anlam","EREN BİLGİLİ"],[0,5,15,"Elif Koç","tur","Dil Bilgisi Tekrarı","FATMA KURT"],[0,4,14,"Yusuf Can","cgr","Türkiye'nin Yer Şekilleri","FİKRİYE KIYAR"],[0,5,10,"Zeynep Kaya","tar","Kurtuluş Savaşı","NİHAT KANARIĞ"],[0,2,10,"Yusuf Can","ing","Tense & Preposition Tekrarı","MERT ASİL"],[-1,0,13,"Ayşe Demir","mat","Problemler","SONER AÇIKGÖZ"],[-1,0,11,"Emir Aydın","mat","Polinomlar","MEHMET ŞAŞAR"],[-1,2,11,"Yusuf Can","kim","Gaz Yasaları","SELİNA KUTLU"],[-1,3,10,"Ayşe Demir","mat","Limit","TAHSİN ASLAN"],[-1,3,14,"Emir Aydın","mat","İntegral","MİNE GÜRKAN"],[-1,4,15,"Zeynep Kaya","mat","Üçgende Benzerlik","MERVE GEREK"],[-1,1,14,"Ecrin Şahin","tur","Paragraf Analizi","FATMA KURT"],[-1,4,13,"Yusuf Can","tar","İlk Türk Devletleri","NİHAT KANARIĞ"],[-1,2,9,"Elif Koç","biy","Ekoloji","ŞAHİN DOĞANAY"],[-1,2,15,"Yusuf Can","cgr","İklim Bilgisi","KARDELEN ASLAN"],[-1,1,16,"Zeynep Kaya","kim","Mol Kavramı","BELGİN ÇOLAK"],[-1,0,11,"Ecrin Şahin","ing","Reading Practice","MERT ASİL"],[-2,0,9,"Zeynep Kaya","fiz","Elektrik","RAVİDE DERYA"],[-2,1,11,"Elif Koç","mat","Sayılar","SONER AÇIKGÖZ"],[-2,2,13,"Yusuf Can","tur","Sözcükte Anlam","EREN BİLGİLİ"],[-2,2,16,"Ayşe Demir","mat","Fonksiyonlar","MEHMET ŞAŞAR"],[-2,3,11,"Ecrin Şahin","ing","Vocabulary","MERT ASİL"],[-2,4,9,"Emir Aydın","fiz","İş ve Enerji","MUSTAFA GÜRKAN"],[-2,4,16,"Zeynep Kaya","mat","Denklem Sistemleri","SALİM URTİMUR"],[-2,5,12,"Elif Koç","tar","İnkılap Tarihi","NİHAT KANARIĞ"]];
  plan.forEach(function (r) {
    var _h = r[2];
    var _no = ksKodOf((_h < 10 ? "0" + _h : "" + _h) + ":00") || "4"; /* 12:00 belirsiz → 4. ders (11:20-12:00) */
    var _k = KISA_KOD.filter(function (k) { return k.no === _no; })[0];
    db.dersler.push({
      id: uid(), ogrenciId: ogn(r[3]), ogrenciAd: r[3], dersId: r[4], konu: r[5],
      ogretmenId: ogr(r[6]), ogretmenAd: r[6],
      tarih: addDaysKey(addDaysKey(mon, r[0] * 7), r[1]),
      saat: _k.b, kod: _k.no,
      durum: r[0] === 0 ? "planlandi" : "tamamlandi",
      olusturma: todayKey()
    });
  });

  db.istekler = [
    { id: uid(), ogrenciId: ogn("Zeynep Kaya"), ogrenciAd: "Zeynep Kaya", dersId: "mat", konu: "Limit ve Süreklilik", durum: "bekliyor", olusturma: addDaysKey(todayKey(), -3), saat: "15:30" },
    { id: uid(), ogrenciId: ogn("Yusuf Can"), ogrenciAd: "Yusuf Can", dersId: "ing", konu: "Reading Stratejileri", durum: "bekliyor", olusturma: addDaysKey(todayKey(), -3), saat: "14:40" },
    { id: uid(), ogrenciId: ogn("Ayşe Demir"), ogrenciAd: "Ayşe Demir", dersId: "fiz", konu: "İş, Güç ve Enerji", durum: "bekliyor", olusturma: addDaysKey(todayKey(), -2), saat: "11:20" }
  ];
  /* KADRO-YAMASI: seed DB'si gerçek kadroyla hizalanır (idempotent davranışsal katman) */
  kadroDuzelt(db);
  return db;
}

// ===== SECTION: ARAYÜZ DURUMU VE GENEL KONTROLLER =====
// ---------- Arayüz durumu ----------
var ui = {
  filtre: "hafta", anchor: todayKey(), sekme: "" /* YONETIM-ACCORDION: "" = Yönetim'de hepsi kapalı; "ogretmen"|"ogrenci"|"sinif"|"ekders"|"ayar" = yalnız o panel açık (tek doğruluk kaynağı) */,
  sablonKaynak: "", sablonHedef: "" /* SABLON-SECIM-KORUMA: sekme geçişinde seçim hatırlanır */,
  editId: null, aktifIstekId: null, ogrId: null, sinifAd: null, analizAcik: false, istekFiltre: "",
  /* KATLA: açılır-kapanır bölüm durumu (id → açık mı). Varsayılan her bölüm için burada açıkça yazılır. */
  katla: {
    analiz: false,
    "ayar-wa-sablon": false,
    "ayar-excel-csv": false,
    "ayar-aylik-excel": false,
    "ayar-cakisma": false,
    "ayar-dis-liste": false,
    "ayar-bakim": false,
    "detay-deneme": false,
    "detay-birebir": true,
    "detay-odev": false,
    "deneme-form": false,
    /* YONETIM-ACCORDION: Yönetim ana panelleri (exclusive; ui.sekme'den senkronlanır) */
    "yonetim-ogretmen": false,
    "yonetim-ogrenci": false,
    "yonetim-sinif": false,
    "yonetim-ekders": false,
    "yonetim-ayar": false,
    /* YENI-ÖĞRENCI-FORM: Öğrenci paneli içindeki yeni öğrenci formu (varsayılan kapalı) */
    "yonetim-ogrenci-form": false
  },
  ogrenciArama: "" /* OGRENCI-LISTE-ARAMA: Öğrenci paneli Kayıtlı Öğrenciler arama sorgusu */,
  ogrenciSinifFiltre: "" /* OGRENCI-LISTE-ARAMA: Öğrenci paneli sınıf filtresi ("" = Tüm Sınıflar, "__bos__" = Sınıfı boş) */,
  ogrArama: "" /* OGRETMEN-ARAMA: Öğretmen Tanımlama listesi arama sorgusu (ad/soyad) */,
  seciliDurum: null, seciliOgrId: null,
  ekOgrenciIds: null /* GRUP PANEL: secili ek ogrenci id dizisi (sinirsiz; 10+ yalnizca uyari) */,
  panelSecim: null /* GRUP PANEL: { acik, arama, sinif } */,
  grupPanelBaglam: "plan" /* GRUP İSTEK: panelin aktif form bağlamı ("plan" | "havuz") */,
  havuzAnaId: null /* GRUP İSTEK: havuz bağlamında İLK seçilen öğrenci (ana/sahip) */,
  grupAcikOgrId: null /* GRUP GORUNUM: tum uye adlari acik olan ders id'si (badge toggle) */,
  istekUyeArama: "" /* D39-UYE-ARAMA: havuz grup üyesi editörü öğrenci arama sorgusu (açılış/kart değişimi/kapanış/İptal/Kaydet'te TEMİZLENİR) */,
  sayfa: 1 /* DERS-LISTE-SAYFALAMA: ders tablosu geçerli sayfa (1 tabanlı) */,
  gunSecim: null /* GUN-FILTRE: tek seçili gün (geriye dönük uyum) */,
  gunSecimler: [] /* GUN-FILTRE: çoklu seçili günler (tarih dizisi) */,
  gunGorunum: "liste" /* GUN-GORUNUM: haftalık gün görünümü — "liste" (tarihli tablo) | "tablo" (öğretmen × saat ızgarası) */,
  sayfaBoyut: 20 /* DERS-LISTE-SAYFALAMA: sayfa başına kayıt (9999 = Tümünü Göster) */,
  aramaMetni: "" /* DERS-ARAMA: ders tablosu arama çubuğu sorgusu (öğrenci / öğretmen / konu) */,
  veliSinif: "" /* VELI-SINIF-FILTRESI: haftalık veli özetinde sınıf süzgeci ("" = tüm sınıflar) */,
  ayRaporSinif: "" /* AYLIK-VELI-SINIF: aylık veli raporunda öğrenci listesini süzen sınıf */,
  cizelgeKilitli: true, /* CIZELGE-KILIT: haftalık öğretmen çizelgesi KİLİTLİ (varsayılan) — düzenleme yalnız kilit açıkken */
  topluMenuAcik: false /* TOPLU-YAPILDI: kapsam menüsü açık mı (renderDersler ile çizilir) */
};
/* CIZELGE-KILIT: kilit tercihi kalıcıdır (yksOto_cizelgeKilitli_v1). Kayıt yoksa varsayılan KİLİTLİ kalır;
   yalnız açıkça "0" yazılmışsa kilit açılır. Okuma try/catch içinde: localStorage'sız ortamda (test/SSR) varsayılan korunur. */
(function () {
  try {
    var _ckHam = localStorage.getItem("yksOto_cizelgeKilitli_v1");
    if (_ckHam !== null && _ckHam !== "") ui.cizelgeKilitli = _ckHam !== "0";
  } catch (e) {}
})();
/* GUN-GORUNUM: Liste | Tablo tercihi kalıcıdır (yksOto_gunGorunum_v1). Kayıt yoksa varsayılan Liste'dir;
   yalnız açıkça "tablo" yazılmışsa ızgara (öğretmen × saat) görünümü açılır. */
var GUN_GORUNUM_KEY = "yksOto_gunGorunum_v1";
(function () {
  try {
    if (localStorage.getItem(GUN_GORUNUM_KEY) === "tablo") ui.gunGorunum = "tablo";
  } catch (e) {}
})();

// ---------- Tema (açık / karanlık) ----------
var TEMA_KEY = "yksOto_tema_v1";
function temaOku() {
  try { return localStorage.getItem(TEMA_KEY) === "koyu" ? "koyu" : "acik"; } catch (e) { return "acik"; }
}
function temaUygula(t) {
  var tema = t === "koyu" ? "koyu" : "acik";
  if (typeof document !== "undefined" && document.documentElement && document.documentElement.setAttribute) {
    if (tema === "koyu") document.documentElement.setAttribute("data-tema", "koyu");
    else document.documentElement.removeAttribute("data-tema");
  }
  var yazi = $("temaBtnYazi");
  if (yazi) yazi.textContent = tema === "koyu" ? "Açık Tema" : "Karanlık Tema";
  var btn = $("temaBtn");
  if (btn && btn.setAttribute) btn.setAttribute("aria-pressed", tema === "koyu" ? "true" : "false");
  return tema;
}
function temaKaydet(t) {
  try { localStorage.setItem(TEMA_KEY, t === "koyu" ? "koyu" : "acik"); } catch (e) {}
  return temaUygula(t);
}
function temaDegistir() {
  var yeni = temaOku() === "koyu" ? "acik" : "koyu";
  temaKaydet(yeni);
  grafikTemaYenile();
  if (typeof toast === "function") toast(yeni === "koyu" ? "Karanlık tema açık 🌙" : "Açık tema açık ☀️");
  return yeni;
}
/* GRAFIK-TEMA: Chart.js eksen/lejant renkleri temaya göre değişir.
   Eklenti her grafiğin çiziminden önce renkleri yazar; tema değişince
   var olan grafikler update() ile anında yenilenir. */
function grafikTemaRenkleri() {
  var koyu = temaOku() === "koyu";
  return {
    yazi: koyu ? "#cbd5e1" : "#475569",
    izgara: koyu ? "rgba(148,163,184,.22)" : "rgba(148,163,184,.35)",
    lejant: koyu ? "#e2e8f0" : "#334155",
    ipucu: koyu ? "#0b1220" : "#0f172a",
    ipucuYazi: koyu ? "#e6edf7" : "#f8fafc"
  };
}
function grafikTemaUygula(c) {
  if (!c || (!c.options && !(c.config && c.config.options))) return c;
  var r = grafikTemaRenkleri();
  /* Ham konfigürasyonu yaz: çözülmüş (proxy) options üzerinde yazmak Chart.js
     çözücüsünde özyineleme hatasına yol açıyor. */
  var hedef = (c.config && c.config.options) ? c.config.options : c.options;
  hedef.color = r.yazi;
  var olcekler = hedef.scales || {};
  Object.keys(olcekler).forEach(function (k) {
    var s = olcekler[k];
    if (!s || typeof s !== "object") return;
    /* Yerinde yaz: kopya nesne Chart.js'in çözülmüş ölçek ayarlarını bozabiliyor. */
    if (s.ticks && typeof s.ticks === "object") s.ticks.color = r.yazi;
    if (s.grid && typeof s.grid === "object") s.grid.color = r.izgara;
    if (s.pointLabels && typeof s.pointLabels === "object") s.pointLabels.color = r.yazi;
    if (s.title && typeof s.title === "object") s.title.color = r.yazi;
  });
  var p = hedef.plugins || {};
  if (p.legend) {
    if (!p.legend.labels || typeof p.legend.labels !== "object") p.legend.labels = {};
    p.legend.labels.color = r.lejant;
  }
  if (p.title) p.title.color = r.yazi;
  if (p.tooltip) {
    p.tooltip.backgroundColor = r.ipucu;
    p.tooltip.titleColor = r.ipucuYazi;
    p.tooltip.bodyColor = r.ipucuYazi;
  }
  hedef.plugins = p;
  hedef.scales = olcekler;
  return c;
}
function grafikTemaEklentisi() {
  /* GRAFIK-TEMA-KUR: Chart.js tembel yüklenir. Yüklendiğinde varsayılan renkler
     yazılır ve kurucu sarmalanır; sonradan çizilen her grafik temayı otomatik alır. */
  if (typeof Chart === "undefined") return false;
  var r = grafikTemaRenkleri();
  if (Chart.defaults && typeof Chart.defaults === "object") {
    Chart.defaults.color = r.yazi;
    Chart.defaults.borderColor = r.izgara;
  }
  if (Chart.__temaSar) return true;
  var Orijinal = Chart;
  function Sarmal(ctx, cfg) {
    var c = new Orijinal(ctx, cfg);
    try { grafikTemaUygula(c); c.update("none"); } catch (e) {}
    return c;
  }
  Object.keys(Orijinal).forEach(function (k) { try { Sarmal[k] = Orijinal[k]; } catch (e) {} });
  Sarmal.prototype = Orijinal.prototype;
  Sarmal.__temaSar = true;
  try { window.Chart = Sarmal; Chart = Sarmal; } catch (e) {}
  return true;
}
function grafikTemaYenile() {
  grafikTemaEklentisi();
  if (typeof Chart === "undefined" || !Chart.instances) return 0;
  var n = 0;
  Object.keys(Chart.instances).forEach(function (k) {
    var c = Chart.instances[k];
    if (!c) return;
    grafikTemaUygula(c);
    try { c.update("none"); n++; } catch (e) {}
  });
  return n;
}
temaUygula(temaOku());

// ---------- Durum seçici çubuk (takvim düzenlemesi) ----------
/* Kapalı = eski "Müsait Değil" (kaydın temsili değişmedi, yalnızca görünür etiket) */
function durumSeciciHTML() {
  var sDurum = ui.seciliDurum, sOgr = ui.seciliOgrId;
  var btn = function (val, ogrId, metin, cls) {
    var on = sDurum !== null && sDurum === val && (ogrId ? sOgr === ogrId : true);
    var args = ogrId ? "'" + val + "','" + esc(ogrId) + "'" : "'" + val + "'";
    return '<button onclick="durumSec(' + args + ')" class="px-3.5 py-1.5 rounded-full text-[11.5px] font-bold border transition-all ' + (on ? "ring-2 ring-teal-300 " : "") + cls + '">' + esc(metin) + "</button>";
  };
  var h = '<div id="durumSecici" class="no-print flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2 mb-4">' +
    '<span class="text-[11px] font-extrabold text-slate-400 uppercase tracking-wide mr-1 whitespace-nowrap"><i class="fa-solid fa-sliders mr-1"></i>Durum</span>';
  tumSiniflar().forEach(function (s) {
    if (ui.seciliDurum === "sinif" && ui.seciliOgrId === s) h += btn("sinif", s, s, "bg-amber-300 border-amber-400 text-amber-900 hover:bg-amber-400");
    else h += btn("sinif", s, s, "bg-white border-slate-200 text-slate-600 hover:bg-amber-50");
  });
  if (ui.seciliDurum === "kapali") h += btn("kapali", null, "Kapalı", "bg-rose-300 border-rose-400 text-rose-900 hover:bg-rose-400");
  else h += btn("kapali", null, "Kapalı", "bg-white border-rose-200 text-rose-500 hover:bg-rose-50");
  h += "</div>";
  return h;
}
function durumSec(val, snfAd) {
  if (val === "sinif" && snfAd) {
    if (ui.seciliDurum === "sinif" && ui.seciliOgrId === snfAd) { ui.seciliDurum = null; ui.seciliOgrId = null; }
    else { ui.seciliDurum = "sinif"; ui.seciliOgrId = snfAd; }
  } else if (val === "kapali") {
    if (ui.seciliDurum === "kapali") ui.seciliDurum = null;
    else ui.seciliDurum = "kapali";
  } else return;
  renderYonetim();
}
function togOgrSecili(tid, di, saat) {
  console.log("togOgrSecili çağrıldı, kilit:", ui.cizelgeKilitli, "(aktif:", cizelgeKilitAktifMi(), ")"); /* GEÇİCİ TEŞHİS */
  if (cizelgeKilitAktifMi()) { toast("Çizelge kilitli — önce kilidi açın.", "uyari"); return; }
  if (!ui.seciliDurum) { togOgr(tid, di, saat); return; }
  var t = DB.ogretmenler.find(function (x) { return x.id === tid; });
  if (!t) return;
  var k = di + "-" + saat;
  var mevcutDurum = (t.avail.sinif && k in t.avail.sinif) ? "sinif" : (t.avail.musait.indexOf(k) >= 0 ? "kapali" : "bos");
  var isSame = ui.seciliDurum === "kapali" ? mevcutDurum === "kapali"
    : ui.seciliDurum === "sinif" ? (mevcutDurum === "sinif" && t.avail.sinif[k] === ui.seciliOgrId)
    : false;
  if (isSame) {
    if (mevcutDurum === "kapali") t.avail.musait = t.avail.musait.filter(function (x) { return x !== k; });
    else delete t.avail.sinif[k];
    yenile();
    return;
  }
  if (ui.seciliDurum === "kapali") {
    if (mevcutDurum === "sinif") delete t.avail.sinif[k];
    if (t.avail.musait.indexOf(k) < 0) t.avail.musait.push(k);
    yenile();
    return;
  }
  /* sinif: sınıf adı kaydet */
  if (t.avail.musait.indexOf(k) >= 0) t.avail.musait = t.avail.musait.filter(function (x) { return x !== k; });
  t.avail.sinif[k] = ui.seciliOgrId;
  yenile();
}
var donutChart = null, pngChart = null, onayCb = null;

// ---------- Dönem / pencere ----------
function pencere() {
  var f = ui.filtre, a = ui.anchor;
  if (f === "gun") { return { start: a, end: a }; }
  if (f === "hafta") { var s = addDaysKey(a, -dowIdx(a)); return { start: s, end: addDaysKey(s, 6) }; }
  if (f === "ay") { var s2 = a.slice(0, 7) + "-01"; var d = fromKey(s2); if (!d) return { start: null, end: null }; var son = new Date(d.getFullYear(), d.getMonth() + 1, 0); return { start: s2, end: toKey(son) }; }
  if (f === "yil") { return { start: a.slice(0, 4) + "-01-01", end: a.slice(0, 4) + "-12-31" }; }
  return { start: null, end: null };
}
/* GUN-FILTRE: etkin seçili günler — gunSecimler (çoklu) esastır; yalnız gunSecim
   yazılmışsa (eski testler / tek seçim) tek günlük dizi döner. Sıralı, benzersiz. */
function gunSecimDizisi() {
  var arr = Array.isArray(ui.gunSecimler) ? ui.gunSecimler : [];
  var temiz = [];
  arr.forEach(function (k) { if (k && typeof k === "string" && temiz.indexOf(k) < 0) temiz.push(k); });
  if (!temiz.length && ui.gunSecim) temiz.push(ui.gunSecim);
  temiz.sort();
  return temiz;
}
/* GUN-FILTRE: tek yazma kapısı — dizi + tek gün alanı senkron tutulur.
   Tek gün seçiliyken ui.gunSecim o gündür; çoklu/boşken null olur. */
function gunSecimYaz(dizi) {
  var arr = [];
  (dizi || []).forEach(function (k) { if (k && arr.indexOf(k) < 0) arr.push(k); });
  arr.sort();
  ui.gunSecimler = arr;
  ui.gunSecim = arr.length === 1 ? arr[0] : null;
}
/* GUN-GORUNUM: Liste | Tablo değiştiricinin tek yazma kapısı — tercih localStorage'da kalıcıdır. */
function gunGorunumSec(g) {
  ui.gunGorunum = g === "tablo" ? "tablo" : "liste";
  try { localStorage.setItem(GUN_GORUNUM_KEY, ui.gunGorunum); } catch (e) {}
  ui.sayfa = 1;
  renderDersler();
}
function haftaGunleri() {
  var p = pencere(); var out = [];
  if (!p.start) return out;
  for (var i = 0; i < 7; i++) out.push(addDaysKey(p.start, i));
  return out;
}
function gunAdi(key) {
  var d = fromKey(key);
  if (!d) return "—";
  var gunler = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
  return gunler[d.getDay()] + ", " + d.getDate() + " " + AYLAR[d.getMonth()] + " " + d.getFullYear();
}
/* KS-GRID-HIZALA (A seçeneği): kısa tarih — "15 Aralık" (gün adının alt satırı; yıl yok). */
function kisaTarihTR(key) {
  var d = fromKey(key);
  if (!d) return "";
  return d.getDate() + " " + AYLAR[d.getMonth()];
}
function pencereAdi() {
  var p = pencere();
  if (!p.start) return "Tüm arşiv";
  if (ui.filtre === "gun") return gunAdi(p.start);
  if (ui.filtre === "hafta") return haftaEtiket(p.start);
  if (ui.filtre === "ay") { var d = fromKey(p.start); if (!d) return "—"; return AYLAR[d.getMonth()] + " " + d.getFullYear(); }
  var dy = fromKey(p.start); return dy ? String(dy.getFullYear()) : "—";
}
function donemAdi() {
  return { gun: "Bugün", hafta: "Bu Hafta", ay: "Bu Ay", yil: "Bu Yıl", tumu: "Tüm Zamanlar" }[ui.filtre];
}
function donemAlt() {
  return { gun: "bugün", hafta: "bu hafta", ay: "bu ay", yil: "bu yıl", tumu: "tüm zamanlar" }[ui.filtre];
}
function penceredeDersler() {
  var p = pencere();
  var liste = aktifDonemKayitlari(DB.dersler).filter(function (l) {
    if (!p.start) return true;
    return l.tarih >= p.start && l.tarih <= p.end;
  }); /* DONEM-SECICI-YAMASI: yalnız aktif dönemin dersleri */
  liste.sort(function (a, b) { return a.tarih === b.tarih ? (a.saat < b.saat ? -1 : 1) : (a.tarih < b.tarih ? -1 : 1); });
  return liste;
}
/* DERS-ARAMA: arama YALNIZ ders tablosuna uygulanır — Özet / Analiz / PNG / WhatsApp / kopyala
   penceredeDersler()'i filtresiz kullanmaya devam eder. Sıralama bozulmasın diye
   filtre, sıralanmış listenin üzerine uygulanır ve tek kaynak bu yardımcıdır. */
function dersAramaUygula(liste) {
  var q = trNormalize(ui.aramaMetni);
  if (!q) return liste;
  return liste.filter(function (l) {
    if (trNormalize(l.ogrenciAd).includes(q) ||
      trNormalize(l.ogretmenAd).includes(q) ||
      trNormalize(l.konu).includes(q)) return true;
    /* GRUP-UYESI: grup üyesi arandığında da ders görünür (kayıt tek kez döner). */
    var uyeler = dersOgrenciIds(l);
    for (var i = 0; i < uyeler.length; i++) {
      var o = (DB.ogrenciler || []).find(function (x) { return x && x.id === uyeler[i]; });
      if (o && trNormalize(o.ad).includes(q)) return true;
    }
    return false;
  });
}
function aktif(liste) { return liste.filter(function (l) { return l.durum !== "iptal"; }); }

// ---------- Bildirim / onay ----------
function toast(msg, tip, opts) {
  var alan = $("toastAlan"); if (!alan) return;
  opts = opts || {};
  /* TOAST-TEKIL: aynı anda tek bildirim — yenisi gelince eskisi temizlenir (üst üste birikme YOK). */
  try {
    var eskiler = alan.querySelectorAll ? alan.querySelectorAll(".toast") : [];
    for (var i = 0; i < eskiler.length; i++) {
      try { if (eskiler[i] && eskiler[i].remove) eskiler[i].remove(); } catch (eRm) {}
    }
  } catch (eT0) {}
  var renk = tip === "hata" ? "bg-rose-500" : (tip === "uyari" ? "bg-amber-500" : "bg-slate-900");
  var ikon = tip === "hata" ? "fa-triangle-exclamation" : (tip === "uyari" ? "fa-circle-exclamation" : "fa-circle-check");
  var t = document.createElement("div");
  var geriAlBtn = opts.geriAl ? '<button type="button" data-toast-geri-al="1" onclick="' + (opts.geriAlFn || "topluGeriAl") + '()" class="ml-1 rounded-full bg-white/15 hover:bg-white/25 px-2.5 py-1 text-[12px] font-extrabold text-white whitespace-nowrap transition-colors">Geri Al</button>' : "";
  t.className = "toast flex items-center gap-2.5 text-white text-[13px] font-semibold rounded-full pl-3.5 " + (opts.geriAl ? "pr-2" : "pr-5") + " py-2.5 shadow-lg max-w-xs " + renk;
  t.innerHTML = '<i class="fa-solid ' + ikon + '"></i><span>' + esc(msg) + "</span>" + geriAlBtn;
  alan.appendChild(t);
  /* TOAST-SURE: normal bildirim 3 saniye; Geri Al'lı bildirim 12 saniye görünür kalır. */
  if (opts.geriAl) {
    setTimeout(function () { t.style.transition = "opacity .3s"; t.style.opacity = "0"; setTimeout(function () { if (t.remove) t.remove(); }, 300); }, 12000);
  } else {
    setTimeout(function () { t.style.transition = "opacity .3s"; t.style.opacity = "0"; setTimeout(function () { if (t.remove) t.remove(); }, 300); }, 2700);
  }
}
function onayAc(opts, cb) {
  onayCb = cb;
  $("onayBaslik").textContent = opts.baslik || "Emin misiniz?";
  $("onayMetin").innerHTML = opts.metin || "";
  var but = $("onayButon");
  but.textContent = opts.onay || "Onayla";
  but.className = "rounded-full px-5 py-2 text-[13px] font-bold text-white shadow-sm transition-colors bg-teal-500 hover:bg-teal-600";
  var ik = $("onayIkon");
  ik.className = "w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0 text-lg bg-teal-500";
  if (opts.tehlikeli) {
    but.className = "rounded-full px-5 py-2 text-[13px] font-bold text-white bg-rose-500 hover:bg-rose-600 shadow-sm transition-colors";
    ik.className = "w-11 h-11 rounded-full flex items-center justify-center text-white shrink-0 text-lg bg-rose-500";
    ik.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
  } else {
    ik.innerHTML = '<i class="fa-solid fa-circle-question"></i>';
  }
  $("onayModal").classList.remove("hidden");
  modalAcildi("onayModal");
}
function onayKapat() { modalKapandi("onayModal"); $("onayModal").classList.add("hidden"); onayCb = null; }
function onayOnayla() { var cb = onayCb; onayKapat(); if (cb) cb(); }

/* ---- U4-ERISILEBILIRLIK: modal odak tuzağı + Escape ----
   - Açılışta odak modalın içine girer, kapanışta açan elemana döner.
   - Tab / Shift+Tab odak modalın içinde döner.
   - Escape: onay ve PNG penceresi kapanır; WhatsApp penceresi KAPANMAZ (D64 kuralı). */
var __modalSonOdak = {};
var MODAL_IDLERI = ["onayModal", "katilimNotModal", "waModal", "pngModal", "ogrenciDetayModal", "odWaModal", "veliHaftaModal", "komutPaletiModal", "topluAyModal", "dersDetayModal"];
function modalOdakElemanlari(el) {
  if (!el || !el.querySelectorAll) return [];
  var sec = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  var liste = [];
  try { liste = Array.prototype.slice.call(el.querySelectorAll(sec)); } catch (e) { liste = []; }
  return liste.filter(function (x) { return !x.hasAttribute("hidden") && !x.disabled; });
}
function modalAcildi(id) {
  var el = (typeof document !== "undefined") ? document.getElementById(id) : null;
  if (!el) return;
  try { __modalSonOdak[id] = document.activeElement || null; } catch (e) { __modalSonOdak[id] = null; }
  if (typeof el.setAttribute !== "function") return; /* mini-DOM stub: erişilebilirlik kancası sessizce atlanır */
  el.setAttribute("aria-hidden", "false");
  var od = modalOdakElemanlari(el);
  var hedef = (typeof el.querySelector === "function" ? el.querySelector("[data-otomatik-odak]") : null) || od[0] || el;
  try { hedef.focus(); } catch (e2) {}
}
function modalKapandi(id) {
  var el = (typeof document !== "undefined") ? document.getElementById(id) : null;
  if (el && typeof el.setAttribute === "function") el.setAttribute("aria-hidden", "true");
  var geri = __modalSonOdak[id];
  __modalSonOdak[id] = null;
  if (geri && geri.focus && geri !== (typeof document !== "undefined" ? document.body : null)) { try { geri.focus(); } catch (e) {} }
}
function acikModallar() {
  if (typeof document === "undefined") return [];
  return MODAL_IDLERI.filter(function (id) {
    var el = document.getElementById(id);
    return el && el.classList && !el.classList.contains("hidden");
  });
}
function modalEscapeKapat(id) {
  if (id === "onayModal") { if (typeof onayKapat === "function") onayKapat(); return; }
  if (id === "katilimNotModal") { if (typeof katilimNotKapat === "function") katilimNotKapat(); return; }
  if (id === "pngModal") { if (typeof pngKapat === "function") pngKapat(); return; }
  if (id === "ogrenciDetayModal") { if (typeof ogrenciDetayKapat === "function") ogrenciDetayKapat(); return; }
  if (id === "odWaModal") { if (typeof window.__odWaKapat === "function") window.__odWaKapat(); return; }
  if (id === "veliHaftaModal") { if (typeof veliHaftaKapat === "function") veliHaftaKapat(); return; }
  if (id === "komutPaletiModal") { if (typeof komutPaletiKapat === "function") komutPaletiKapat(); return; }
  if (id === "topluAyModal") { if (typeof topluAyKapat === "function") topluAyKapat(); return; }
  if (id === "dersDetayModal") { if (typeof dersDetayKapat === "function") dersDetayKapat(); return; }
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("keydown", function (e) {
    var acik = acikModallar();
    if (!acik.length) return;
    var id = acik[acik.length - 1];
    var el = document.getElementById(id);
    if (!el) return;
    if (e.key === "Escape" || e.key === "Esc") {
      if (id === "waModal") return; /* WhatsApp penceresi Escape ile kapanmaz */
      e.preventDefault();
      modalEscapeKapat(id);
      return;
    }
    if (e.key === "Tab") {
      var od = modalOdakElemanlari(el);
      if (!od.length) return;
      var ilk = od[0], son = od[od.length - 1];
      var aktif = document.activeElement;
      var icinde = (typeof el.contains === "function") ? el.contains(aktif) : true;
      if (e.shiftKey && (!icinde || aktif === ilk)) { e.preventDefault(); try { son.focus(); } catch (e1) {} }
      else if (!e.shiftKey && (!icinde || aktif === son)) { e.preventDefault(); try { ilk.focus(); } catch (e2) {} }
    }
  });
  document.addEventListener("focusin", function (e) {
    var acik = acikModallar();
    if (!acik.length) return;
    var el = document.getElementById(acik[acik.length - 1]);
    if (el && typeof el.contains === "function" && !el.contains(e.target)) {
      var od = modalOdakElemanlari(el);
      if (od.length) { try { od[0].focus(); } catch (e0) {} }
    }
  });
}

// ===== SECTION: RENDER: ÖZET VE ANALİZ =====
// ---------- Tamamlama (yeniden çizim) ----------
function yenile() {
  saveDB();
  renderOzet();
  renderAnaliz();
  renderYonetim();
  renderHavuz();
  renderDersler();
  renderFormDestek();
  donemHostOnarZincir();
  renderDonemRozet(); /* rozet aktif dönem adını gösterir */
  gunSeritTazele(); /* şerit dolu/boş noktaları ders değişiminde tazelenir */
  renderBirebirKatilimOzet(); /* D70-KATILIM: Takip kartı ders/katılım değişiminde anında tazelenir */
}

/* ---- DONEM-SECICI-UI-YAMASI: kalıcı dönem kontrolü (host onarımı) ----
   Gerçek sayfada ek-ders.js (defer) renderYonetim'i 4 sekmeli sarmalayıcıyla ezer ve
   yonetimBolum.innerHTML'i donemSeciciKutu OLMADAN yeniden yazar. Bu durumda seçici
   kart-içinden silinir; donemHostOnar() bunu saptayıp #yonetimBolum'un hemen ÜSTÜNE
   (yan gözükür, alt sekmelerden bağımsız) TEK kalıcı #donem-ui-host kurar.
   Kart-içi seçici DOM'da VARSA host'u kaldırır → çift kayıt/duplicate imkânsız.
   Options'lar her yenileme akışında (donemSec/sec/yeniDonemOlustur → yenile) tazelenir. */
function donemHostOnar() {
  /* DONEM-YONETIMI-TASIMA: dönem kartı artık yalnız Ayarlar alt sekmesinde,
     yonetimBolum.innerHTML içinde üretilir. Eski kardeş #donem-ui-host kalıntısı
     varsa (kart yonetimBolum'da değilse) DOM'dan çıkarılır; yeni host kurulmaz. */
  var yb = null;
  try { yb = (typeof document !== "undefined") ? document.getElementById("yonetimBolum") : null; } catch (e0) { yb = null; }
  if (!yb) return;
  var host = null;
  try { host = document.getElementById("donem-ui-host"); } catch (e2) { host = null; }
  if (!host) return;
  var kartIci = false;
  try { kartIci = !!(yb.innerHTML && yb.innerHTML.indexOf('id="donem-ui-host"') !== -1); } catch (e1) { kartIci = false; }
  if (!kartIci) { try { host.remove(); } catch (e3) {} return; }
  donemHostTazele(host);
}
/* Tazelik kuralı: kart yeniden çizildiğinde seçimler DOM/ui'den okunarak korunur;
   burada yalnız uyarı satırı tazelenir. */
function donemHostTazele(host) {
  try { sablonKopyaOnayTazele(); } catch (eSk3) {}
}
/* Zincirleme onarım: microtask (aynı tikte sonradan yazan render'dan SONRA koşar) —
   yenile() → renderYonetim → (defer) ek-ders override sırasını kapatır. */
/* DONEM-DOM-DÜZELTMESİ (idempotent ensureDonemUI): kök neden — ek-ders.js (defer) görevi
   renderYonetim'i 4 sekmeli sarmalayıcıyla EZER ve yonetimBolum.innerHTML'i donemSeciciKutu
   OLMADAN yeniden yazar; donemHostOnarZincir'in microtask+setTimeout-0 zinciri TEK atımlıktır
   → defer görevi bu timer'ı geçtiğinde (script ağ/cache gecikmesi) onarım hiç koşmaz ve
   gerçek tarayıcıda #donem-secici 0 kalır. donemOnarimPlanla(): yb.innerHTML'e bağlı TEK
   seferlik MutationObserver kurar; kart-içi seçici silinen her yb yazımında donemHostOnar()'ı
   setTimeout 0 ile planlar. Observer tek kez kurulur (idempotent); host zaten kuruluysa veya
   kart-içi seçici varsa işlem yapmaz → her render'da çoğaltma/console spam YOK. */
function donemOnarimPlanla() {
  try {
    if (typeof document === "undefined") return;
    var yb0 = document.getElementById("yonetimBolum");
    if (!yb0 || yb0.__donemOnarimBagli) return;
    yb0.__donemOnarimBagli = true;
    if (typeof MutationObserver !== "function") return;
    var mo = new MutationObserver(function () {
      var k = null;
      try { k = document.getElementById("yonetimBolum"); } catch (e1) { k = null; }
      if (k && k.__donemOnarimBagli === false) return; /* yb yeniden kurulduysa eski observer yok sayar */
      var ici = false;
      try { ici = !!(k && k.innerHTML && k.innerHTML.indexOf('id="donemSeciciKutu"') !== -1); } catch (e2) { ici = false; }
      if (ici) return; /* kart-içi seçici mevcut — host gerekmez */
      var h = null;
      try { h = document.getElementById("donem-ui-host"); } catch (e3) { h = null; }
      if (h) return; /* host zaten kurulu — işlem yok */
      try { setTimeout(donemHostOnar, 0); } catch (e4) {}
    });
    try { mo.observe(yb0, { childList: true, subtree: false, attributes: false, characterData: false }); } catch (e5) {}
  } catch (e6) {}
}
/* DONEM-DOM-SELF-CHECK: #donem-ui-host / #donem-secici / #yeni-donem-btn DOM'da eksikse
   console.error ile AÇIK hata; varsa sayıları + aktif dönem id'sini raporlar.
   Yalnızca boot'un en sonunda 1 kez çağrılır (bkz. Başlangıç bölümü) — render başına DEĞİL. */
function donemOzDenetim() {
  try {
    if (typeof document === "undefined") return;
    var sayac = function (id) {
      try { if (document.querySelectorAll) { var n = document.querySelectorAll('[id="' + id + '"]').length; if (n) return n; } } catch (e1) {}
      try { return document.getElementById(id) ? 1 : 0; } catch (e2) { return 0; }
    };
    if (typeof ui !== "undefined" && ui && ui.sekme !== "ayar") return; /* kart yalnız Ayarlar alt sekmesinde */
    var h = sayac("donem-ui-host"), s = sayac("donem-secici"), b = sayac("yeni-donem-btn");
    var yb = null;
    try { yb = document.getElementById("yonetimBolum"); } catch (e3) { yb = null; }
    var kartIci = false;
    try { kartIci = !!(yb && yb.innerHTML && yb.innerHTML.indexOf('id="donemSeciciKutu"') !== -1); } catch (e4) { kartIci = false; }
    if ((h < 1 && !kartIci) || s < 1 || b < 1) {
      console.error("[DONEM-DOM-SELF-CHECK] Dönem kontrolü DOM'da EKSİK: host=" + h + " secici=" + s + " buton=" + b + " kartIciSecici=" + kartIci + " — Ayarlar alt sekmesindeki Dönem Yönetimi kartı kontrol edilmeli.");
      return;
    }
    var ak = "";
    try { ak = (typeof aktifDonemId === "function") ? String(aktifDonemId()) : String((typeof DB !== "undefined") && DB ? DB.aktifDonemId : "?"); } catch (e5) { ak = "?"; }
    console.info("[DONEM-DOM-SELF-CHECK] host=" + h + " secici=" + s + " buton=" + b + " kartIciSecici=" + kartIci + " · aktifDonemId=" + ak);
  } catch (e6) { try { console.error("[DONEM-DOM-SELF-CHECK] öz-denetim hatası: " + e6); } catch (e7) {} }
}
function donemHostOnarZincir() {
  try { Promise.resolve().then(donemHostOnar); } catch (e1) {}
  try { setTimeout(donemHostOnar, 0); } catch (e2) {}
}
function sec(ad) { ui.sekme = ad; renderYonetim(); donemOnarimPlanla(); kartKolonOnar(); } /* DONEM-DOM-DÜZELTMESİ: alt sekme değişimlerinde de tek onarım planlanır (idempotent guard) · KART-KOLON-YAMASI: sekme değişiminde iki-kolon wrapper onarımı */

/* ================================================================
   1) ÖZET RAPOR: istatistik kartları + pasta grafik
   ================================================================ */
function renderOzet() {
  var win = penceredeDersler(), ak = aktif(win);
  var f = ui.filtre;
  var c1Ad = f === "gun" ? "Bugünkü Ders" : f === "hafta" ? "Bu Haftaki Ders" : f === "ay" ? "Bu Ayki Ders" : f === "yil" ? "Bu Yılki Ders" : "Toplam Ders";
  var c3Ad = f === "gun" ? "Bugün Planlanan" : f === "hafta" ? "Bu Hafta Planlanan" : f === "ay" ? "Bu Ay Planlanan" : f === "yil" ? "Bu Yıl Planlanan" : "Bekleyen Dersler";
  var toplam = ak.length;
  var ogrenciSay = {}; ak.forEach(function (l) {
    var kimlikler = dersOgrenciIds(l);
    if (!kimlikler.length) kimlikler = [l.ogrenciId || l.ogrenciAd];
    kimlikler.forEach(function (k) { if (k) ogrenciSay[k] = 1; });
  });
  var ogrenciSayi = Object.keys(ogrenciSay).length;
  var planlanan = ak.filter(function (l) { return l.durum === "planlandi"; }).length;
  var tumArsiv = aktif(DB.dersler).length;

  /* MOBIL-SUTUN: telefonda sığmazsa butonlar alt alta/satır sonuna sarar; md+ ekranda eski pill görünümü korunur */
  var seg = '<div class="flex flex-wrap justify-center gap-1 items-center rounded-2xl md:rounded-full bg-slate-100 p-1 shadow-inner">';
  [["gun","Bugün"],["hafta","Bu Hafta"],["ay","Bu Ay"],["yil","Bu Yıl"],["tumu","Tümü"]].forEach(function (o) {
    var aktifMi = ui.filtre === o[0];
    seg += '<button onclick="setFiltre(\'' + o[0] + '\')" class="px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-all ' +
      (aktifMi ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600") + '">' + o[1] + "</button>";
  });
  seg += "</div>";

  function kart(tint, ikonBg, ikon, baslik, sayi, alt) {
    return '<div class="kart p-4 flex flex-col gap-3 relative overflow-hidden" style="background:' + tint + '">' +
      '<div class="flex items-center justify-between"><span class="text-[11px] font-bold tracking-wide text-slate-500/80">' + baslik.toLocaleUpperCase("tr-TR") + "</span>" +
      '<span class="w-8 h-8 rounded-full flex items-center justify-center text-white text-[13px] shadow-sm" style="background:' + ikonBg + '"><i class="' + ikon + '"></i></span></div>' +
      '<div><div class="text-[30px] font-extrabold leading-none text-slate-900" style="font-variant-numeric:tabular-nums">' + fmtSayi(sayi) + "</div>" +
      '<div class="text-[11px] text-slate-500 mt-1.5">' + alt + "</div></div></div>";
  }

  var ekDerslerAktif = aktifDonemKayitlari(Array.isArray(DB.ekDersler) ? DB.ekDersler : []).filter(function (l) { return l && l.durum !== "iptal"; }); /* EKDERS-OZET-CSV-YAMASI: ayrı kategori; toplam birebir ders sayısına EKLENMEZ */
var kartlar =
    kart("#e6fffa", "#2dd4bf", "fa-regular fa-clock", c1Ad, toplam, "birebir ders · " + donemAlt()) +
    kart("#ebf8ff", "#60a5fa", "fa-solid fa-users", "Aktif Öğrenci", ogrenciSayi, "takip edilen öğrenci · " + donemAlt()) +
    kart("#fefcbf", "#f59e0b", "fa-solid fa-calendar-check", c3Ad, planlanan, "planlanan ders sayısı") +
    kart("#faf5ff", "#a78bfa", "fa-solid fa-book-open", "Toplam Ders", tumArsiv, "tüm zamanlar") +
    kart("#fffbeb", "#f59e0b", "fa-solid fa-clipboard-list", "Ek Ders", ekDerslerAktif.length, "sınıf ek dersi · " + donemAlt()) + /* EKDERS-OZET-CSV-YAMASI: ayrı "Ek Ders" kategorisi */
    (function () {
      var geciken = gecikenOdevSayisi();
      return geciken > 0
        ? kart("#fff1f2", "#e11d48", "fa-solid fa-triangle-exclamation", "Geciken Ödev", geciken, "teslim tarihi geçti · hemen kontrol edin")
        : kart("#f8fafc", "#94a3b8", "fa-solid fa-triangle-exclamation", "Geciken Ödev", 0, "geciken ödev yok");
    })(); /* ODEV-GECIKEN: Bakış panosunda kırmızı uyarı kartı */

  // Ders dağılımı
  var dagilim = {}, sirali = [];
  ak.forEach(function (l) { dagilim[l.dersId || "?"] = (dagilim[l.dersId || "?"] || 0) + 1; });
  Object.keys(dagilim).forEach(function (k) { sirali.push({ id: k, adet: dagilim[k] }); });
  sirali.sort(function (a, b) { return b.adet - a.adet; });

  var donutIcerik;
  if (sirali.length === 0) {
    donutIcerik = '<div class="flex flex-col items-center justify-center text-center py-8"><div class="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-300 text-2xl mb-3"><i class="fa-solid fa-chart-pie"></i></div><p class="text-[12px] text-slate-400 font-medium">Bu dönemde ders yok.<br>İlk dersinizi planlayın.</p></div>';
  } else {
    var lej = '<div class="flex-1 min-w-0 w-full space-y-2">';
    sirali.forEach(function (d) {
      var D = DERS[d.id];
      lej += '<div class="flex items-center justify-between gap-2 text-[12px] py-1 border-b border-slate-50 last:border-0">' +
        '<span class="flex items-center gap-2 font-semibold text-slate-600 min-w-0"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' + (D ? D.seg : "#cbd5e1") + '"></span>' +
        '<span class="truncate">' + esc(D ? D.ad : d.id) + "</span></span>" +
        '<span class="text-slate-400 font-medium whitespace-nowrap" style="font-variant-numeric:tabular-nums">' + d.adet + ' saat</span></div>';
    });
    lej += "</div>";
    /* MOBIL-DONUT: 320px'te donut ve lejant yan yana sığmaz; sm altında alt alta dizilir */
    donutIcerik = '<div class="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5 w-full min-w-0">' +
      '<div class="relative w-40 h-40 shrink-0 mx-auto"><canvas id="donutCanvas" class="w-full h-full"></canvas>' +
      '<div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"><div class="text-[26px] font-extrabold text-slate-900 leading-none" style="font-variant-numeric:tabular-nums">' + toplam + "</div>" +
      '<div class="text-[11px] text-slate-400 font-semibold mt-1">toplam ders</div></div></div>' + lej + "</div>";
  }

  /* RİSK-RADARI-KARTI: hesap tek kaynakta (riskRadarHesapla). Kart boş durumda da
     görünür — yeşil tikli "risk yok" mesajı kullanıcıya güven verir. */
  var riskPanosu = riskRadarHTML(riskRadarHesapla());

  $("ozetBolum").innerHTML =
    '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
      '<div><h2 class="text-[15px] font-bold text-slate-900">Özet Rapor</h2>' +
      '<p class="text-[11.5px] text-slate-400 font-medium">İstatistikler ve grafikler seçili döneme göre anlık hesaplanır</p></div>' + seg + "</div>" +
    '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-4">' +
      '<div class="xl:col-span-8 min-w-0">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">' + kartlar + "</div>" + riskPanosu + "</div>" +
      '<div class="kart p-5 xl:col-span-4 flex flex-col min-w-0"><div class="flex items-start justify-between gap-3 flex-wrap"><div><h3 class="text-[13px] font-bold text-slate-900">En Çok Birebir Ders Yazılan Dersler</h3><p class="text-[11px] text-slate-400 font-medium mt-0.5">' + donemAdi() + " dağılımı</p></div>" +
        '<span class="text-[11px] font-bold text-teal-600 bg-teal-50 border border-teal-100 rounded-full px-2.5 py-1 whitespace-nowrap"><i class="fa-regular fa-clock mr-1"></i>' + pencereAdi() + "</span></div>" +
        '<div class="mt-4 flex-1 flex items-center w-full min-w-0">' + donutIcerik + "</div></div>" +
    "</div>";
  drawDonut(sirali);
}

var donutCizildi = 0;
function drawDonut(sirali) {
  /* P1-LAZY: Chart.js ilk yükte DEĞİL; ilk donut çizimi istendiğinde asenkron yüklenir
     ve yükleme bitince aynı çizim tekrarlanır. */
  if (typeof Chart === "undefined") {
    __libYukle("chart").then(function () { drawDonut(sirali); }).catch(function () {});
    return;
  }
  if (donutChart) { donutChart.destroy(); donutChart = null; }
  var cv = $("donutCanvas");
  if (!cv || sirali.length === 0) return;
  donutCizildi++;
  var ctx = cv.getContext("2d");
  var veri = sirali.map(function (d) { return d.adet; });
  var renkler = sirali.map(function (d) { var D = DERS[d.id]; return D ? D.seg : "#cbd5e1"; });
  var etiketler = sirali.map(function (d) { var D = DERS[d.id]; return D ? D.ad : d.id; });
  donutChart = new Chart(ctx, {
    type: "doughnut",
    data: { labels: etiketler, datasets: [{ data: veri, backgroundColor: renkler, borderColor: "#ffffff", borderWidth: 3, hoverOffset: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: "74%",
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0f172a", padding: 10, cornerRadius: 8, titleFont: { family: "Inter", size: 12 },
          bodyFont: { family: "Inter", size: 12 }, displayColors: true,
          callbacks: { label: function (c) { return " " + c.label + ": " + c.parsed + " saat"; } }
        }
      }
    }
  });
}

/* ================================================================
   ANALIZ-GENISLETME: Detaylı Analiz'in ek bölümleri (öğretmen haftalık yük,
   sınıf katılım oranı, dönem karşılaştırma, deneme net trendi) + Excel/PDF.
   Yalnız aktif dönem dersleri (iptal hariç) esas alınır; salt-okuma.
   ================================================================ */
function analizSayiYaz(n) {
  if (n == null || !isFinite(Number(n))) return "—";
  return String(Math.round(Number(n) * 10) / 10).replace(".", ",");
}
function analizEklentiVerisi() {
  var tumDers = Array.isArray(DB.dersler) ? DB.dersler : [];
  var aktifDersler = aktifDonemKayitlari(tumDers).filter(function (l) { return l && l.durum !== "iptal"; });
  var bugun = todayKey();
  var haftaBas = addDaysKey(bugun, -dowIdx(bugun));
  var haftaBit = addDaysKey(haftaBas, 6);
  var ogrtAd = {}, ogrSinif = {};
  (Array.isArray(DB.ogrenciler) ? DB.ogrenciler : []).forEach(function (o) { if (o && o.id) ogrSinif[o.id] = String(o.sinif || "").trim(); });
  (Array.isArray(DB.ogretmenler) ? DB.ogretmenler : []).forEach(function (t) { if (t && t.id) ogrtAd[t.id] = t.ad || ""; });

  /* 1) Öğretmen haftalık yük: bu hafta (Pzt–Paz) ders sayısı */
  var haftaMap = {};
  aktifDersler.forEach(function (l) {
    if (!l.tarih || l.tarih < haftaBas || l.tarih > haftaBit) return;
    var k = l.ogretmenId || l.ogretmenAd; if (!k) return;
    if (!haftaMap[k]) haftaMap[k] = { k: k, ad: l.ogretmenAd || ogrtAd[k] || k, ders: 0 };
    haftaMap[k].ders++;
  });
  var ogrtHafta = Object.keys(haftaMap).map(function (k) { return haftaMap[k]; }).sort(function (a, b) { return b.ders - a.ders || a.ad.localeCompare(b.ad, "tr"); }).slice(0, 5);

  /* 2) Sınıf katılım oranı: yalnız katılımı işaretlenmiş dersler (Yapıldı / Öğrenci Gelmedi) */
  var sinifMap = {};
  aktifDersler.forEach(function (l) {
    var k = katilimDurumu(l); if (k !== "yapildi" && k !== "katilmadi") return;
    dersOgrenciIds(l).forEach(function (oid) {
      var s = ogrSinif[oid]; if (!s) return;
      if (!sinifMap[s]) sinifMap[s] = { sinif: s, yapildi: 0, katilmadi: 0 };
      if (k === "yapildi") sinifMap[s].yapildi++; else sinifMap[s].katilmadi++;
    });
  });
  var sinifKatilim = Object.keys(sinifMap).map(function (s) {
    var x = sinifMap[s], top = x.yapildi + x.katilmadi;
    x.toplam = top; x.oran = top > 0 ? Math.round(x.yapildi / top * 100) : 0;
    return x;
  }).sort(function (a, b) { return b.oran - a.oran || a.sinif.localeCompare(b.sinif, "tr"); });

  /* 3) Dönem karşılaştırma: dönem başına ders / yapıldı / ek ders (iptal hariç) */
  var donemler = Array.isArray(DB.donemler) ? DB.donemler : [];
  var tumEk = Array.isArray(DB.ekDersler) ? DB.ekDersler : [];
  var donemSatir = [];
  donemler.forEach(function (d) {
    if (!d || !d.id) return;
    var ders = tumDers.filter(function (l) { return l && (l.donemId || DONEM_ILK_ID) === d.id && l.durum !== "iptal"; });
    var ek = tumEk.filter(function (l) { return l && (l.donemId || DONEM_ILK_ID) === d.id && l.durum !== "iptal"; });
    var tamam = ders.filter(function (l) { return durumBirlesik(l) === "yapildi"; }).length;
    if (!ders.length && !ek.length && d.id !== aktifDonemId()) return;
    donemSatir.push({ id: d.id, ad: d.ad || d.id, aktif: d.id === aktifDonemId(), ders: ders.length, tamam: tamam, ek: ek.length });
  });

  /* 4) Deneme net trendi: tür başına son 3 ortalaması, önceki 3 ortalamasına göre fark */
  var denemeler = (Array.isArray(DB.denemeler) ? DB.denemeler : []).filter(function (k) { return k && k.tur && (k.toplamNet != null || k.net != null); });
  var turMap = {};
  denemeler.forEach(function (k) {
    var tur = String(k.tur).toLowerCase();
    if (!turMap[tur]) turMap[tur] = [];
    turMap[tur].push({ tarih: String(k.tarih || ""), id: String(k.id || ""), net: Number(k.toplamNet != null ? k.toplamNet : k.net) || 0 });
  });
  function netOrt(arr) { if (!arr.length) return null; var t = 0; arr.forEach(function (x) { t += x.net; }); return Math.round(t / arr.length * 10) / 10; }
  var netTrend = Object.keys(turMap).map(function (tur) {
    var dizi = turMap[tur].slice().sort(function (a, b) { return a.tarih.localeCompare(b.tarih) || a.id.localeCompare(b.id); });
    var son = netOrt(dizi.slice(-3));
    var onceki = dizi.length > 3 ? netOrt(dizi.slice(-6, -3)) : null;
    return { tur: tur, adet: dizi.length, son: son, onceki: onceki, fark: onceki != null ? Math.round((son - onceki) * 10) / 10 : null };
  }).sort(function (a, b) {
    var sira = { tyt: 0, ayt: 1 };
    return (sira[a.tur] == null ? 9 : sira[a.tur]) - (sira[b.tur] == null ? 9 : sira[b.tur]) || a.tur.localeCompare(b.tur, "tr");
  });

  return { haftaBas: haftaBas, haftaBit: haftaBit, ogrtHafta: ogrtHafta, sinifKatilim: sinifKatilim, donemSatir: donemSatir, netTrend: netTrend, aktifDonemAd: aktifDonemAdi() };
}
function analizEklentiHTML(v) {
  v = v || analizEklentiVerisi();
  function kart(ikon, ikonSinif, baslik, ic) {
    return '<div class="rounded-2xl border border-slate-100 p-4"><h4 class="text-[12px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-2 mb-2"><i class="' + ikon + ' ' + ikonSinif + '"></i> ' + baslik + '</h4>' + ic + '</div>';
  }
  var haftaHTML;
  if (!v.ogrtHafta.length) haftaHTML = '<p class="text-[12px] text-slate-400 py-4 text-center">Bu hafta (Pzt–Paz) ders kaydı yok.</p>';
  else haftaHTML = '<p class="text-[11px] text-slate-400 mb-2">' + esc(fmtTR(v.haftaBas)) + ' – ' + esc(fmtTR(v.haftaBit)) + ' · Pzt–Paz haftası</p>' + v.ogrtHafta.map(function (x, i) {
    return '<div class="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0"><span class="w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ' + (i === 0 ? "bg-violet-100 text-violet-700" : "bg-slate-50 text-slate-400") + '">' + (i + 1) + '</span><span class="flex-1 min-w-0 text-[13px] font-semibold text-slate-700 truncate">' + esc(x.ad) + '</span><span class="text-[11px] font-bold text-slate-400 bg-slate-50 rounded-full px-2.5 py-1 whitespace-nowrap" style="font-variant-numeric:tabular-nums">' + x.ders + ' ders · ' + x.ders + ' saat</span></div>';
  }).join("");
  var sinifHTML;
  if (!v.sinifKatilim.length) sinifHTML = '<p class="text-[12px] text-slate-400 py-4 text-center">Bu dönemde işaretlenmiş katılım yok.</p>';
  else sinifHTML = v.sinifKatilim.map(function (x) {
    var renk = x.oran >= 80 ? "text-emerald-600 bg-emerald-50" : (x.oran >= 60 ? "text-amber-600 bg-amber-50" : "text-rose-600 bg-rose-50");
    var barRenk = x.oran >= 80 ? "bg-emerald-500" : (x.oran >= 60 ? "bg-amber-500" : "bg-rose-500");
    return '<div class="py-2 border-b border-slate-50 last:border-0"><div class="flex items-center justify-between gap-2"><span class="text-[13px] font-semibold text-slate-700 truncate">' + esc(x.sinif) + '</span><span class="text-[11px] font-extrabold rounded-full px-2 py-0.5 whitespace-nowrap ' + renk + '" style="font-variant-numeric:tabular-nums">%' + x.oran + ' · ' + x.yapildi + '/' + x.toplam + '</span></div><div class="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mt-1"><div class="h-full rounded-full ' + barRenk + '" style="width:' + x.oran + '%"></div></div></div>';
  }).join("");
  var donemHTML;
  if (v.donemSatir.length < 2) donemHTML = '<p class="text-[12px] text-slate-400 py-4 text-center">Karşılaştırma için kayıtlı ikinci dönem yok.</p>';
  else donemHTML = '<table class="w-full text-[12px]"><thead><tr class="text-slate-400 text-[11px] uppercase"><th class="text-left py-1 font-bold">Dönem</th><th class="text-right py-1 font-bold">Ders</th><th class="text-right py-1 font-bold">Yapıldı</th><th class="text-right py-1 font-bold">Ek Ders</th></tr></thead><tbody>' + v.donemSatir.map(function (x) {
    return '<tr class="border-t border-slate-50 ' + (x.aktif ? "bg-teal-50/50 font-bold text-teal-800" : "text-slate-600") + '"><td class="py-1.5 pr-2"><span class="truncate">' + esc(x.ad) + (x.aktif ? ' <span class="text-[10px] font-extrabold text-teal-600">(aktif)</span>' : "") + '</span></td><td class="py-1.5 text-right" style="font-variant-numeric:tabular-nums">' + x.ders + '</td><td class="py-1.5 text-right" style="font-variant-numeric:tabular-nums">' + x.tamam + '</td><td class="py-1.5 text-right" style="font-variant-numeric:tabular-nums">' + x.ek + '</td></tr>';
  }).join("") + '</tbody></table>';
  var netHTML;
  if (!v.netTrend.length) netHTML = '<p class="text-[12px] text-slate-400 py-4 text-center">Deneme kaydı yok.</p>';
  else netHTML = v.netTrend.map(function (x) {
    var farkYazi = x.fark == null ? "—" : ((x.fark > 0 ? "+" : "") + analizSayiYaz(x.fark) + " net");
    var farkRenk = x.fark == null ? "text-slate-400" : (x.fark > 0 ? "text-emerald-600" : (x.fark < 0 ? "text-rose-600" : "text-slate-500"));
    return '<div class="flex items-center justify-between gap-3 py-2 border-b border-slate-50 last:border-0"><span class="flex items-center gap-2 min-w-0"><span class="text-[11px] font-extrabold rounded-full bg-sky-50 text-sky-700 px-2 py-0.5">' + esc(x.tur.toUpperCase()) + '</span><span class="text-[12px] text-slate-500 truncate">' + x.adet + ' deneme · son 3 ortalama <b class="text-slate-700">' + analizSayiYaz(x.son) + ' net</b></span></span><span class="text-[11px] font-bold whitespace-nowrap ' + farkRenk + '">' + (x.onceki == null ? "önceki yok" : "önceki 3'e göre " + farkYazi) + '</span></div>';
  }).join("");
  return '<div class="px-5 pb-5 grid grid-cols-1 lg:grid-cols-2 gap-4">' +
    kart("fa-solid fa-chalkboard-user", "text-violet-500", "Öğretmen haftalık yük", haftaHTML) +
    kart("fa-solid fa-school", "text-teal-500", "Sınıf katılım oranı", sinifHTML) +
    kart("fa-solid fa-layer-group", "text-indigo-500", "Dönem karşılaştırma", donemHTML) +
    kart("fa-solid fa-chart-line", "text-sky-500", "Deneme net trendi", netHTML) +
    "</div>";
}
function analizYazdirHTML(v) {
  v = v || analizEklentiVerisi();
  function tablo(basliklar, satirlar) {
    return '<table><thead><tr>' + basliklar.map(function (b) { return '<th>' + esc(b) + '</th>'; }).join("") + '</tr></thead><tbody>' + satirlar.map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td>' + esc(String(c)) + '</td>'; }).join("") + '</tr>';
    }).join("") + '</tbody></table>';
  }
  return '<div class="sayfa"><h1>Detaylı Analiz</h1><p class="alt">' + esc(v.aktifDonemAd) + ' · ' + esc(fmtTR(todayKey())) + '</p>' +
    '<div class="k"><h2>Öğretmen haftalık yük (' + esc(fmtTR(v.haftaBas)) + ' – ' + esc(fmtTR(v.haftaBit)) + ')</h2>' + (v.ogrtHafta.length ? tablo(["Öğretmen", "Ders", "Saat"], v.ogrtHafta.map(function (x) { return [x.ad, x.ders, x.ders]; })) : '<p class="alt">Bu hafta ders kaydı yok.</p>') + '</div>' +
    '<div class="k"><h2>Sınıf katılım oranı</h2>' + (v.sinifKatilim.length ? tablo(["Sınıf", "Oran (%)", "Yapıldı", "Katılmadı", "Toplam"], v.sinifKatilim.map(function (x) { return [x.sinif, "%" + x.oran, x.yapildi, x.katilmadi, x.toplam]; })) : '<p class="alt">Bu dönemde işaretlenmiş katılım yok.</p>') + '</div>' +
    '<div class="k"><h2>Dönem karşılaştırma</h2>' + (v.donemSatir.length >= 2 ? tablo(["Dönem", "Ders", "Yapıldı", "Ek Ders"], v.donemSatir.map(function (x) { return [x.ad + (x.aktif ? " (aktif)" : ""), x.ders, x.tamam, x.ek]; })) : '<p class="alt">Karşılaştırma için kayıtlı ikinci dönem yok.</p>') + '</div>' +
    '<div class="k"><h2>Deneme net trendi</h2>' + (v.netTrend.length ? tablo(["Tür", "Deneme", "Son 3 Ortalama", "Önceki 3 Ortalama", "Fark"], v.netTrend.map(function (x) { return [x.tur.toUpperCase(), x.adet, analizSayiYaz(x.son), x.onceki == null ? "—" : analizSayiYaz(x.onceki), x.fark == null ? "—" : ((x.fark > 0 ? "+" : "") + analizSayiYaz(x.fark))]; })) : '<p class="alt">Deneme kaydı yok.</p>') + '</div>' +
    '</div>';
}
function analizExcelIndir() {
  if (typeof XLSX === "undefined") {
    if (typeof __libYukle === "function") __libYukle("xlsx").then(analizExcelIndir).catch(function () { toast("Excel kütüphanesi yüklenemedi, internet bağlantınızı kontrol edin.", "hata"); });
    else toast("Excel kütüphanesi yüklenemedi.", "hata");
    return;
  }
  var v = analizEklentiVerisi();
  var wb = XLSX.utils.book_new();
  function sayfa(ad, rows, cols) { var ws = XLSX.utils.aoa_to_sheet(rows); ws["!cols"] = cols; XLSX.utils.book_append_sheet(wb, ws, ad); }
  sayfa("Öğretmen Haftalık Yük", [["Öğretmen", "Ders", "Saat", "Hafta Başı", "Hafta Sonu"]].concat(v.ogrtHafta.map(function (x) { return [x.ad, x.ders, x.ders, v.haftaBas, v.haftaBit]; })), [{ wch: 32 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 14 }]);
  sayfa("Sınıf Katılım Oranı", [["Sınıf", "Oran (%)", "Yapıldı", "Katılmadı", "Toplam"]].concat(v.sinifKatilim.map(function (x) { return [x.sinif, x.oran, x.yapildi, x.katilmadi, x.toplam]; })), [{ wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }]);
  sayfa("Dönem Karşılaştırma", [["Dönem", "Aktif", "Ders", "Yapıldı", "Ek Ders"]].concat(v.donemSatir.map(function (x) { return [x.ad, x.aktif ? "Evet" : "Hayır", x.ders, x.tamam, x.ek]; })), [{ wch: 24 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }]);
  sayfa("Deneme Net Trendi", [["Tür", "Deneme", "Son 3 Ortalama", "Önceki 3 Ortalama", "Fark"]].concat(v.netTrend.map(function (x) { return [x.tur.toUpperCase(), x.adet, x.son, x.onceki == null ? "" : x.onceki, x.fark == null ? "" : x.fark]; })), [{ wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 20 }, { wch: 10 }]);
  try {
    XLSX.writeFile(wb, "yks-detayli-analiz-" + aktifDonemId() + "-" + todayKey() + ".xlsx");
    toast("Analiz Excel dosyası indirildi ✓");
  } catch (e) { toast("Excel dosyası oluşturulamadı: " + e.message, "hata"); }
}
function analizYazdir() {
  var w = window.open("", "_blank");
  if (!w) { toast("Yazdırma penceresi engellendi. Açılır pencerelere izin verin.", "uyari"); return; }
  try {
    w.document.open();
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Detaylı Analiz</title><style>body{margin:0;background:#fff;font-family:Inter,system-ui,sans-serif;color:#0f172a}@page{size:A4 landscape;margin:8mm}.sayfa{padding:24px 30px}.k{margin-top:16px}.k h2{font-size:13px;margin:0 0 6px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border-bottom:1px solid #e2e8f0;padding:5px 6px;text-align:left}th{background:#f1f5f9}.alt{color:#64748b;font-size:11px;margin:0 0 8px}</style></head><body>' + analizYazdirHTML() + "</body></html>");
    w.document.close();
    w.focus();
    w.print();
  } catch (e) { toast("Yazdırma penceresi açılamadı.", "hata"); }
}

/* ================================================================
   DETAYLI ANALİZ
   ================================================================ */
function renderAnaliz() {
  var ak = aktif(penceredeDersler());
  function grup(key) {
    var m = {};
    ak.forEach(function (l) { var k = key(l); if (k) m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function (k) { return { k: k, n: m[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
  }
  /* GRUP: öğrenci bazlı istatistikte grup dersi HER üyesine sayılır; ders sayısı tek kalır */
  var topOgr = (function () {
    var m = {};
    ak.forEach(function (l) {
      var kimlikler = dersOgrenciIds(l);
      (kimlikler.length ? kimlikler : [null]).forEach(function (oid) {
        var k = oid || l.ogrenciId || l.ogrenciAd;
        if (k) m[k] = (m[k] || 0) + 1;
      });
    });
    return Object.keys(m).map(function (k) { return { k: k, n: m[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
  })();
  var topOgrAd = {}; DB.ogrenciler.forEach(function (s) { topOgrAd[s.id] = s.ad; });
  var topOgrt = grup(function (l) { return l.ogretmenId || l.ogretmenAd; });
  var topOgrtAd = {}; DB.ogretmenler.forEach(function (t) { topOgrtAd[t.id] = t.ad; });

  var dag = {};
  ak.forEach(function (l) { dag[l.dersId || "?"] = (dag[l.dersId || "?"] || 0) + 1; });
  var sirali = Object.keys(dag).map(function (k) { return { id: k, n: dag[k] }; }).sort(function (a, b) { return b.n - a.n; });
  /* EKDERS-OZET-CSV-YAMASI: ek dersler ayrı "Ek Ders" kategorisi — birebir/grup sayımlarına KARIŞMAZ, her kayıt TEK kez sayılır */
  var ekDerslerAktif = aktifDonemKayitlari(Array.isArray(DB.ekDersler) ? DB.ekDersler : []).filter(function (l) { return l && l.durum !== "iptal"; });
  var ekToplam = ekDerslerAktif.length;
  var ekOgrt = {};
  ekDerslerAktif.forEach(function (l) { var k = l.ogretmenAd || "Bilinmiyor"; ekOgrt[k] = (ekOgrt[k] || 0) + 1; });
  var ekOgrtSirali = Object.keys(ekOgrt).map(function (k) { return { k: k, n: ekOgrt[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
  var uyari = "";
  if (sirali.length === 0) {
    uyari = '<div class="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-[13px] text-slate-400"><i class="fa-solid fa-circle-info text-slate-300"></i> Bu dönemde analiz yapılabilecek ders bulunmuyor.</div>';
  } else {
    var top = sirali[0], ikinci = sirali[1];
    var D0 = DERS[top.id], D1 = ikinci ? DERS[ikinci.id] : null;
    var pct = Math.round(top.n / ak.length * 100);
    if (!D1 || top.n - ikinci.n <= Math.max(2, Math.round(ak.length * 0.12))) {
      uyari = '<div class="flex items-start gap-3.5 bg-teal-50/70 border border-teal-100 rounded-2xl px-5 py-4">' +
        '<span class="w-9 h-9 rounded-full bg-teal-500 text-white flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-scale-balanced"></i></span>' +
        '<div><b class="text-slate-800 text-[13px]">Ders dağılımı dengeli</b>' +
        '<p class="text-[12.5px] text-slate-500 mt-1 leading-relaxed">En yoğun branş ' + (D0 ? D0.ad : top.id) + " (" + top.n + " saat)" +
        (D1 ? " ile " + D1.ad + " (" + ikinci.n + " saat)" : "") + ". Branşlar arasında belirgin bir yığılma görünmüyor.</p></div></div>";
    } else if (top.id === "reh") {
      uyari = '<div class="flex items-start gap-3.5 bg-amber-50 border border-amber-100 rounded-2xl px-5 py-4">' +
        '<span class="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-triangle-exclamation"></i></span>' +
        '<div><b class="text-slate-800 text-[13px]">Rehberlik görüşmeleri yığılma gösteriyor</b>' +
        '<p class="text-[12.5px] text-slate-500 mt-1 leading-relaxed">' + donemAdi() + " derslerinin %" + pct + "'i Rehberlik (" + top.n + " saat). Öğrencilerin sınav kaygısı, hedef ve motivasyon görüşmeleri için ek rehberlik saati açmayı değerlendirin.</p></div></div>";
    } else {
      uyari = '<div class="flex items-start gap-3.5 bg-amber-50 border border-amber-100 rounded-2xl px-5 py-4">' +
        '<span class="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-triangle-exclamation"></i></span>' +
        '<div><b class="text-slate-800 text-[13px]">' + (D0 ? D0.ad : top.id) + " dersine yığılma var</b>" +
        '<p class="text-[12.5px] text-slate-500 mt-1 leading-relaxed">' + donemAdi() + " derslerinin %" + pct + "'i " + (D0 ? D0.ad : top.id) + " (" + top.n + " saat). Bu branş için öğretmen kontenjanını artırmayı ya da grup dersi planlamayı değerlendirin.</p></div></div>";
    }
  }

  function liste(liste, adSoyle, bosMetin) {
    if (liste.length === 0) return '<p class="text-[12px] text-slate-400 py-4 text-center">' + bosMetin + "</p>";
    return '<div class="space-y-1">' + liste.map(function (x, i) {
      var ad = adSoyle(x.k);
      return '<div class="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">' +
        '<span class="w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ' +
        (i === 0 ? "bg-amber-100 text-amber-700" : i === 1 ? "bg-slate-100 text-slate-500" : "bg-slate-50 text-slate-400") + '">' + (i + 1) + "</span>" +
        avatar(ad, i) +
        '<span class="flex-1 min-w-0 text-[13px] font-semibold text-slate-700 truncate">' + esc(ad) + "</span>" +
        '<span class="text-[11px] font-bold text-slate-400 bg-slate-50 rounded-full px-2.5 py-1 whitespace-nowrap" style="font-variant-numeric:tabular-nums">' + x.n + ' ders · ' + x.n + " saat</span></div>";
    }).join("") + "</div>";
  }

  var _analizEklenti = analizEklentiVerisi();
  var _analizIcerik =
        '<div class="px-5 pt-4 pb-1 flex flex-wrap items-center gap-2">' +
          '<button type="button" id="analizExcelBtn" onclick="analizExcelIndir()" class="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm transition-colors"><i class="fa-solid fa-file-excel mr-1.5"></i>Excel İndir</button>' +
          '<button type="button" id="analizPdfBtn" onclick="analizYazdir()" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-print mr-1.5"></i>Yazdır / PDF</button>' +
        "</div>" +
        '<div class="px-5 pb-5 grid grid-cols-1 lg:grid-cols-2 gap-4">' +
          '<div class="rounded-2xl border border-slate-100 p-4"><h4 class="text-[12px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-2 mb-2"><i class="fa-solid fa-user-graduate text-teal-500"></i> En çok ders alan öğrenciler</h4>' +
            liste(topOgr, function (k) { return topOgrAd[k] || k; }, "Bu dönemde ders kaydı yok.") + "</div>" +
          '<div class="rounded-2xl border border-slate-100 p-4"><h4 class="text-[12px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-2 mb-2"><i class="fa-solid fa-chalkboard-user text-violet-500"></i> En çok ders veren öğretmenler</h4>' +
            liste(topOgrt, function (k) { return topOgrtAd[k] || k; }, "Bu dönemde ders kaydı yok.") + "</div>" +
        "</div>" +
        '<div class="px-5 pb-5">' + uyari + "</div>" +
        /* EKDERS-OZET-CSV-YAMASI: ayrı "Ek Ders" kategorisi kartı (yalnız aktif dönem, iptal hariç) */
        '<div class="px-5 pb-5"><div class="rounded-2xl border border-amber-100 bg-amber-50/50 p-4"><h4 class="text-[12px] font-bold text-amber-700 uppercase tracking-wide flex items-center gap-2 mb-2"><i class="fa-solid fa-clipboard-list"></i> Ek Ders kategorisi</h4>' +
          (ekToplam ? '<p class="text-[12.5px] text-slate-600"><b>' + ekToplam + " ek ders</b> bu dönemde planlandı (birebir/grup ders sayılarına dahil değildir). Ek Ders ayrı bir kategoridir.</p>" +
            (ekOgrtSirali.length ? '<div class="mt-2 space-y-1">' + ekOgrtSirali.map(function (x, i) {
              return '<div class="flex items-center gap-3 py-1.5 border-b border-amber-100/60 last:border-0"><span class="w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 bg-amber-100 text-amber-700">' + (i + 1) + "</span><span class='flex-1 min-w-0 text-[13px] font-semibold text-slate-700 truncate'>" + esc(x.k) + "</span><span class='text-[11px] font-bold text-slate-400 bg-white rounded-full px-2.5 py-1 whitespace-nowrap'>" + x.n + " ek ders</span></div>";
            }).join("") + "</div>" : "")
          : '<p class="text-[12px] text-slate-400 py-2 text-center">Bu dönemde ek ders kaydı yok.</p>') +
        "</div></div>" +
        analizEklentiHTML(_analizEklenti);
  $("analizBolum").innerHTML = katlaHTML({
    id: "analiz",
    baslik: "Detaylı Analiz",
    ikon: "fa-solid fa-chart-line",
    ikonSinif: "w-7 h-7 rounded-lg bg-indigo-100 text-indigo-500 flex items-center justify-center shrink-0",
    ozet: '<span class="text-slate-300 shrink-0" aria-hidden="true">·</span><span class="text-[11.5px] font-semibold text-slate-400 truncate">' + donemAdi() + '</span>',
    acik: false,
    sinif: "kart no-print overflow-hidden",
    barId: "analizBar",
    okId: "analizOk",
    panelId: "analizIcerik",
    icerik: _analizIcerik
  });
}
function analizToggle() { return katlaToggle("analiz"); }

/* ================================================================
   GENEL BAKIŞ ŞERİDİ: Yönetim üstünde kalıcı özet (accordion DEĞİL)
   Sayaçlar + uyarılar TEK geçişte hesaplanır: localStorage/JSON.parse döngü içinde tekrarlanmaz.
   Eksik veli ve geciken ödev için mevcut tek kaynaklar (veliTelEksikMi · gecikenOdevSayisi) kullanılır. */
function veliTelDegeri(o) { return String((o && (o.veliTel || o.anneTel || o.babaTel)) || "").trim(); }
function veliTelEksikMi(o) { return !veliTelDegeri(o); }
function eksikVeliOgrencileri() {
  return ((DB && Array.isArray(DB.ogrenciler)) ? DB.ogrenciler : []).filter(veliTelEksikMi);
}
function eksikVeliSayisi() { return eksikVeliOgrencileri().length; }
function sonYedekBilgisi() {
  var bilgi = { varMi: false, etiket: "Hiç yedek yok", ton: "kirmizi", ms: 0, sinif: "text-rose-600 bg-rose-50 border-rose-200" };
  var sy = null;
  try { sy = localStorage.getItem(SON_YEDEK_KEY); } catch (e) { sy = null; }
  if (!sy) return bilgi;
  var ts = new Date(sy).getTime();
  if (!isFinite(ts) || isNaN(ts)) return bilgi;
  var fark = Math.max(0, Date.now() - ts);
  var dk = Math.floor(fark / 60000), saat = Math.floor(dk / 60), gun = Math.floor(saat / 24);
  var etiket = dk < 1 ? "az önce" : dk < 60 ? dk + " dakika önce" : saat < 24 ? saat + " saat önce" : gun + " gün önce";
  var yesil = saat < 24;
  bilgi.varMi = true;
  bilgi.ms = ts;
  bilgi.etiket = etiket;
  bilgi.ton = yesil ? "yesil" : "sari";
  bilgi.sinif = yesil ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-amber-700 bg-amber-50 border-amber-200";
  return bilgi;
}
function genelBakisVeri() {
  var ogr = (DB && Array.isArray(DB.ogrenciler)) ? DB.ogrenciler : [];
  var ogrt = (DB && Array.isArray(DB.ogretmenler)) ? DB.ogretmenler : [];
  var eksikVeli = 0;
  for (var i = 0; i < ogr.length; i++) { if (veliTelEksikMi(ogr[i])) eksikVeli++; }
  return {
    donemAd: aktifDonemAdi(),
    ogrenci: ogr.length,
    ogretmen: ogrt.length,
    sinif: Object.keys((DB && DB.sinifProg) || {}).length,
    eksikVeli: eksikVeli,
    gecikenOdev: gecikenOdevSayisi(),
    ekDers: ((DB && Array.isArray(DB.ekDersler)) ? DB.ekDersler : []).length,
    sonYedek: sonYedekBilgisi()
  };
}
function genelBakisSeridiHTML(v) {
  v = v || genelBakisVeri();
  var sayacBtn = function (id, sayiId, etiket, deger, hedef, ikon) {
    return '<button type="button" id="' + id + '" onclick="genelBakisGit(\'' + hedef + '\')" title="' + etiket + ' — ilgili alt sekmeye git" class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 px-2.5 py-1 text-[11.5px] font-bold text-slate-600 transition-colors">' +
      '<i class="' + ikon + ' text-[10px] text-teal-500"></i>' + etiket + ': <span id="' + sayiId + '" style="font-variant-numeric:tabular-nums" class="text-slate-900">' + deger + '</span></button>';
  };
  return '<div id="genelBakisSerit" data-genel-bakis="1" class="no-print mb-4 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 flex flex-wrap items-center gap-2">' +
    '<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400 mr-0.5"><i class="fa-solid fa-gauge-high mr-1 text-teal-400"></i>Genel Bakış</span>' +
    '<button type="button" id="gbDonemRozet" onclick="genelBakisGit(\'donem\')" title="Aktif dönem — Ayarlar › Dönem Yönetimi" class="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-100 hover:bg-teal-100 px-2.5 py-1 text-[11px] font-bold text-teal-700 transition-colors whitespace-nowrap"><i class="fa-solid fa-layer-group text-[10px]"></i><span id="gbDonemRozetYazi">' + esc(v.donemAd) + '</span></button>' +
    sayacBtn("gbOgrenciBtn", "gbOgrenciSayac", "Öğrenci", v.ogrenci, "ogrenci", "fa-solid fa-user-graduate") +
    sayacBtn("gbOgretmenBtn", "gbOgretmenSayac", "Öğretmen", v.ogretmen, "ogretmen", "fa-solid fa-chalkboard-user") +
    sayacBtn("gbSinifBtn", "gbSinifSayac", "Sınıf", v.sinif, "sinif", "fa-solid fa-school") +
    '<button type="button" id="gbEksikVeliBtn" onclick="genelBakisGit(\'eksik-numara\')" title="Rapor Merkezi › Eksik Veli Numarası" class="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-700 transition-colors"><i class="fa-solid fa-phone-slash text-[10px]"></i>Eksik veli numarası: <span id="gbEksikVeliSayi" style="font-variant-numeric:tabular-nums">' + v.eksikVeli + '</span></button>' +
    '<button type="button" id="gbGecikenOdevBtn" onclick="genelBakisGit(\'odevler\')" title="Ödevler alt sekmesi" class="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-600 transition-colors"><i class="fa-regular fa-clock text-[10px]"></i>Geciken ödev: <span id="gbGecikenOdevSayi" style="font-variant-numeric:tabular-nums">' + v.gecikenOdev + '</span></button>' +
    '<button type="button" id="gbSonYedekBtn" onclick="genelBakisGit(\'arsiv\')" title="Ayarlar › Arşiv Güvenliği" class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ' + v.sonYedek.sinif + '"><i class="fa-solid fa-database text-[10px]"></i>Son yedek: <span id="gbSonYedekYazi">' + esc(v.sonYedek.etiket) + '</span></button>' +
    '<div class="flex flex-wrap items-center gap-1.5 sm:ml-auto">' +
      '<button type="button" id="gbAksiyonYedek" onclick="yedekAl()" class="rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[11px] font-bold px-2.5 py-1 shadow-sm transition-colors whitespace-nowrap"><i class="fa-solid fa-download mr-1"></i>Yedek al</button>' +
      '<button type="button" id="gbAksiyonYukle" onclick="document.getElementById(\'dosyaYukle\').click()" class="rounded-full border border-teal-200 text-teal-600 hover:bg-teal-50 text-[11px] font-bold px-2.5 py-1 transition-colors whitespace-nowrap"><i class="fa-solid fa-upload mr-1"></i>Yedekten yükle</button>' +
      '<button type="button" id="gbAksiyonYeniDonem" onclick="yeniDonemOlustur()" class="rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold px-2.5 py-1 transition-colors whitespace-nowrap"><i class="fa-solid fa-plus mr-1"></i>Yeni dönem</button>' +
      '<button type="button" id="gbAksiyonKopya" onclick="donemRozeteGit()" class="rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold px-2.5 py-1 transition-colors whitespace-nowrap"><i class="fa-regular fa-clone mr-1"></i>Program kopyala</button>' +
    '</div>' +
  '</div>';
}
function genelBakisGit(hedef) {
  /* YONETIM-ACCORDION: şerit tıklamaları yonetimPanelAc üzerinden ilgili paneli açar */
  if (hedef === "donem") { yonetimPanelAc("ayar", "donemYonetimiKart"); return; }
  if (hedef === "arsiv") { yonetimPanelAc("ayar", "arsivGuvenligiKart"); return; }
  if (hedef === "ogretmen" || hedef === "ogrenci" || hedef === "sinif" || hedef === "ekders" || hedef === "ayar") { yonetimPanelAc(hedef); return; }
  if (hedef === "eksik-numara") {
    try { if (window.__rpDurum) { window.__rpDurum.bolum = "numara"; window.__rpDurum.donem = "buDonem"; } } catch (e) {}
    /* TAKIP-BOLUM: derin bağlantı → çubuk açılır + Rapor Merkezi sekmesi + #takipBolum kaydırması */
    try {
      if (typeof window.takipSekmeAc === "function") window.takipSekmeAc("raporlar", "takipBolum");
      else if (typeof window.gosterAlt === "function") window.gosterAlt("raporlar");
    } catch (e2) {}
    try {
      var t = document.getElementById("takipBolum");
      if (t && typeof t.scrollIntoView === "function") t.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e3) {}
    return;
  }
  if (hedef === "odevler") {
    /* TAKIP-BOLUM: derin bağlantı → çubuk açılır + Ödevler sekmesi + #takipBolum kaydırması */
    try {
      if (typeof window.takipSekmeAc === "function") window.takipSekmeAc("odevler", "takipBolum");
      else if (typeof window.gosterAlt === "function") window.gosterAlt("odevler");
    } catch (e) {}
    try {
      var t2 = document.getElementById("takipBolum");
      if (t2 && typeof t2.scrollIntoView === "function") t2.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e2) {}
  }
}

/* ================================================================
   2) VERİ YÖNETİMİ SEKMELERİ
   ================================================================ */
// ===== SECTION: YÖNETİM — ÖĞRETMEN · ÖĞRENCİ · AYAR =====
/* YONETIM-ACCORDION: Yönetim'in 5 alanı açılır-kapanır başlıklardır (exclusive accordion).
   ui.sekme tek doğruluk kaynağıdır: "ogretmen"|"ogrenci"|"sinif"|"ekders"|"ayar" → yalnız o panel açık;
   "" (veya null) → hepsi kapalı. Yalnız AÇIK panelin içeriği çizilir; kapalı panel boştur
   (mevcut "tek panel DOM'da" değişmezi korunur). Genel Bakış şeridi accordion'ın dışındadır. */
var YONETIM_PANELLERI = ["ogretmen", "ogrenci", "sinif", "ekders", "ayar"];
function yonetimKatlaDurumSenkron() {
  if (!ui.katla || typeof ui.katla !== "object") ui.katla = {};
  for (var i = 0; i < YONETIM_PANELLERI.length; i++) {
    ui.katla["yonetim-" + YONETIM_PANELLERI[i]] = (ui.sekme === YONETIM_PANELLERI[i]);
  }
}
function yonetimKatlaToggle(id) {
  var anahtar = String(id || "").replace(/^yonetim-/, "");
  if (YONETIM_PANELLERI.indexOf(anahtar) < 0) return false;
  ui.sekme = (ui.sekme === anahtar) ? "" : anahtar; /* exclusive: tek açık panel */
  renderYonetim();
  return ui.sekme === anahtar;
}
function yonetimEkDersTabHTML() {
  var fn = null;
  try { if (typeof window !== "undefined" && typeof window.ekDersTab === "function") fn = window.ekDersTab; } catch (e1) {}
  if (!fn) { try { if (typeof ekDersTab === "function") fn = ekDersTab; } catch (e2) {} }
  if (!fn) return '<p class="text-[12px] text-slate-400 text-center py-6">Ek Ders modülü henüz yüklü değil.</p>';
  return fn();
}
function yonetimPanelIcerik(ad) {
  if (ad === "ogretmen") return ogretmenTab();
  if (ad === "ogrenci") return ogrenciTab();
  if (ad === "sinif") return sinifTab();
  if (ad === "ekders") return yonetimEkDersTabHTML();
  if (ad === "ayar") return ayarTab();
  return "";
}
function yonetimPanelAc(ad, odakId) {
  /* Derin bağlantıların tek yardımcısı: paneli açar, UI durumunu kurar, render eder, hedefe kaydırır. */
  if (YONETIM_PANELLERI.indexOf(ad) < 0) ad = "";
  ui.sekme = ad;
  renderYonetim();
  try {
    var hedef = null;
    if (odakId) hedef = document.getElementById(odakId);
    if (!hedef) hedef = document.getElementById("yonetimBolum");
    if (hedef && typeof hedef.scrollIntoView === "function") hedef.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (e) {}
}
function yonetimAccordionHTML(v) {
  v = v || genelBakisVeri();
  var tonSinif = v.sonYedek.ton === "kirmizi" ? "text-rose-600" : v.sonYedek.ton === "yesil" ? "text-emerald-700" : "text-amber-700";
  var ozet = function (metin, sinif) { return '<span class="text-[11.5px] font-semibold whitespace-nowrap ' + (sinif || "text-slate-400") + '">· ' + metin + '</span>'; };
  var paneller = [
    { ad: "ogretmen", baslik: "Öğretmen Tanımlama", ikon: "fa-solid fa-chalkboard-user", ozet: ozet(v.ogretmen + " öğretmen") },
    { ad: "ogrenci", baslik: "Öğrenci", ikon: "fa-solid fa-user-graduate", ozet: ozet(v.ogrenci + " öğrenci") },
    { ad: "sinif", baslik: "Sınıf", ikon: "fa-solid fa-school", ozet: ozet(v.sinif + " sınıf") },
    { ad: "ekders", baslik: "Ek Ders", ikon: "fa-solid fa-layer-group", ozet: ozet(v.ekDers + " kayıt") },
    { ad: "ayar", baslik: "Ayarlar & Yedekleme", ikon: "fa-solid fa-gear", ozet: ozet("Son yedek: " + esc(v.sonYedek.etiket), tonSinif) }
  ];
  var html = "";
  paneller.forEach(function (p) {
    var acik = ui.sekme === p.ad;
    html += katlaHTML({
      id: "yonetim-" + p.ad,
      baslik: p.baslik,
      baslikSinif: "text-[14px] font-extrabold text-slate-900 whitespace-nowrap",
      baslikSarSinif: "flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0",
      ikon: p.ikon,
      ikonSinif: "w-9 h-9 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center text-[14px] shrink-0",
      ozet: p.ozet,
      acik: acik,
      toggle: "yonetimKatlaToggle",
      sinif: "rounded-2xl border border-slate-200 bg-white mb-3 overflow-hidden no-print",
      barSinif: "w-full flex items-start justify-between gap-3 px-4 md:px-5 py-3.5 text-left hover:bg-slate-50/70 transition-colors",
      icerik: acik ? '<div class="px-4 md:px-5 pb-5 pt-3 border-t border-slate-100">' + yonetimPanelIcerik(p.ad) + "</div>" : ""
    });
  });
  return html;
}
function yonetimBolumHTML() {
  /* Yönetim alanının tek üreticisi: şerit (dışarıda, kalıcı) + başlık + 5 accordion paneli. */
  yonetimKatlaDurumSenkron();
  var v = genelBakisVeri(); /* tek geçiş: hem şerit hem başlık özetleri bu değerden beslenir */
  return genelBakisSeridiHTML(v) +
    '<div class="kart p-5"><div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
      '<h2 class="text-[15px] font-bold text-slate-900 flex items-center gap-2"><i class="fa-solid fa-sliders text-slate-300"></i> Veri Yönetimi ve Program Tanımlama</h2>' +
    "</div>" + yonetimAccordionHTML(v) + "</div>";
}
function renderYonetim() {
  /* DONEM-SECICI-V2: dönem seçici açık panelin İÇİNDE (ayar) üretilir; innerHTML her render'da
     yeniden yazılır; insertAdjacentHTML YOK. YONETIM-ACCORDION: açık panel ui.sekme'den türetilir. */
  $("yonetimBolum").innerHTML = yonetimBolumHTML();
}

/* ---- Öğretmenler ---- */
/* OGRETMEN-ARAMA: yazdıkça filtrele; render sonrası odak + imleç korunur (kutu yazarken kaybolmaz) */
function ogrArama(v) {
  ui.ogrArama = v == null ? "" : String(v);
  renderYonetim();
  var el = null;
  try { el = document.getElementById("ogrAramaInput"); } catch (e) { el = null; }
  if (el) {
    try { if (typeof el.focus === "function") el.focus(); } catch (e1) {}
    try { if (typeof el.setSelectionRange === "function") { var n = String(el.value || "").length; el.setSelectionRange(n, n); } } catch (e2) {}
  }
}
function ogretmenTab() {
  var ogretmenler = DB.ogretmenler.slice();
  if (ui.ogrArama) { var q = trNormalize(ui.ogrArama); ogretmenler = ogretmenler.filter(function (t) { return trNormalize(t.ad).indexOf(q) >= 0; }); }
  if (ogretmenler.length && !ui.ogrId) ui.ogrId = ogretmenler[0].id;
  var secili = ogretmenler.find(function (t) { return t.id === ui.ogrId; }) || ogretmenler[0];
  ui.ogrId = secili ? secili.id : null;

  var duzOgr = ui.ogrDuzenleId ? DB.ogretmenler.find(function(x){return x.id===ui.ogrDuzenleId;}) : null;
  if (duzOgr) { var el1 = $("y-ad"); if(el1) el1.value = duzOgr.ad; var el2 = $("y-brans"); if(el2) el2.value = duzOgr.brans; }

  var bransOps = '<option value="" disabled>Branş seçin</option>';
  DERSLER.forEach(function (d) { bransOps += '<option value="' + d.id + '">' + d.ad + "</option>"; });

  var listeHtml = '<div class="space-y-2 max-h-[340px] overflow-y-auto pr-1">';
  if (!ogretmenler.length) listeHtml += ui.ogrArama
    ? '<p class="text-[12px] text-slate-400 text-center py-8">Aramayla eşleşen öğretmen yok.</p>'
    : '<p class="text-[12px] text-slate-400 text-center py-8">Henüz öğretmen yok.<br>Üstteki formdan ilk öğretmeni ekleyin.</p>';
  ogretmenler.forEach(function (t, i) {
    var d = DERS[t.brans];
    var sinifSay = (t.avail.sinif || []).length, mdSay = (t.avail.musait || []).length;
    var a = secili && secili.id === t.id;
    listeHtml += '<div onclick="secOgr(\'' + t.id + '\')" class="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer border transition-all ' +
      (a ? "border-teal-200 bg-teal-50/60 shadow-sm" : "border-transparent hover:bg-slate-50") + '">' +
      avatar(t.ad, i) +
      '<div class="flex-1 min-w-0"><div class="text-[13px] font-bold text-slate-700 truncate">' + esc(t.ad) + "</div>" +
      '<div class="text-[11px] text-slate-400">' + (d ? '<span class="inline-block rounded-full px-1.5 py-px font-semibold ' + d.bg + " " + d.tx + '">' + d.ad + "</span>" : '<span class="italic">branş yok</span>') +
      " · " + sinifSay + " sınıf saati" + (mdSay ? " · " + mdSay + " kapalı" : "") + "</div></div>" +
      '<button onclick="event.stopPropagation();ogrDuzenle(\'' + t.id + '\')" title="Öğretmeni düzenle" class="w-7 h-7 rounded-full text-slate-300 hover:text-amber-500 hover:bg-amber-50 shrink-0"><i class="fa-solid fa-pen text-[11px]"></i></button>' +
      '<button onclick="event.stopPropagation();ogrSil(\'' + t.id + '\')" title="Öğretmeni sil" class="w-7 h-7 rounded-full text-slate-300 hover:text-rose-500 hover:bg-rose-50 shrink-0"><i class="fa-solid fa-trash-can text-[12px]"></i></button></div>';
  });
  listeHtml += "</div>";

  var grid = "";
  if (secili) {
    var t2 = secili;
    grid = '<div class="rounded-2xl border border-slate-100 p-4 md:p-5">' +        durumSeciciHTML() +
        '<div class="flex items-center justify-between gap-3 flex-wrap mb-4">' +
        '<div><h4 class="text-[14px] font-bold text-slate-900 flex items-center gap-2">' + avatar(t2.ad, 0) + esc(t2.ad) + "</h4>" +
        '<p class="text-[11px] text-slate-400 mt-0.5">Haftalık çizelge — üstten bir durum seçin, sonra hücreye tıklayın</p></div>' +
        '<div class="flex items-center gap-3 text-[11px] font-semibold text-slate-500 flex-wrap">' +
          '<span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded border border-slate-200 bg-white inline-block"></span> Boş (ders verilebilir)</span>' +
          tumSiniflar().map(function (s) {
            return '<span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-amber-200 border border-amber-300 inline-block"></span> ' + esc(s) + '</span>';
          }).join("") +
          '<span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-slate-100 border border-slate-300 inline-block"></span> Kapalı</span> /* KAPALI-GORUNUM-YAMASI */' +
        "</div></div>" +
      gridTablo("togOgrSecili('" + t2.id + "'", t2.avail, "ogretmen") +
      "</div>";
  } else {
    grid = '<div class="rounded-2xl border border-dashed border-slate-200 flex items-center justify-center text-[12.5px] text-slate-400 py-16">Bir öğretmen seçin veya ekleyin</div>';
  }

  return '<div class="grid grid-cols-1 xl:grid-cols-12 gap-4">' +
    '<div class="xl:col-span-4 rounded-2xl border border-slate-100 p-4">' +
      '<h4 class="text-[12px] font-bold text-slate-500 uppercase tracking-wide mb-3"><i class="fa-solid ' + (duzOgr ? 'fa-pen text-amber-500' : 'fa-plus text-teal-500') + ' mr-1"></i>' + (duzOgr ? 'Öğretmeni Düzenle' : 'Yeni Öğretmen') + '</h4>' +
      '<div class="space-y-2.5">' +
        '<input id="y-ad" placeholder="Ad Soyad (örn. Soner Açıkgöz)" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
        '<select id="y-brans" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40">' + bransOps + "</select>" +
        (duzOgr
          ? '<div class="flex gap-2"><button onclick="ogretmenEkle()" class="flex-1 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[13px] font-bold py-2.5 shadow-sm transition-colors"><i class="fa-solid fa-check mr-1.5"></i>Güncelle</button><button onclick="ogrDuzenleIptal()" class="rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 text-[13px] font-bold px-4 py-2.5 shadow-sm transition-colors">İptal</button></div>'
          : '<button onclick="ogretmenEkle()" class="w-full rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-bold py-2.5 shadow-sm transition-colors"><i class="fa-solid fa-plus mr-1.5"></i>Öğretmeni Kaydet</button>') +
      "</div>" +
      '<h4 class="text-[12px] font-bold text-slate-500 uppercase tracking-wide mt-5 mb-2"><i class="fa-solid fa-list-ul text-teal-500 mr-1"></i>Kayıtlı Öğretmenler <span class="text-slate-300">(' + ogretmenler.length + ')</span></h4>' +
      '<div class="mb-2"><input type="text" id="ogrAramaInput" value="' + esc(ui.ogrArama) + '" oninput="ogrArama(this.value)" placeholder="Öğretmen ara..." class="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] focus:outline-none focus:ring-1 focus:ring-teal-400"></div>' +
      listeHtml +
    "</div>" +
    '<div class="xl:col-span-8">' + grid + "</div></div>";
}

/* DV-ETIKET-YAMASI: dolu sınıf slotu için authoritative "Ders Adı - Öğretmen Adı" eşleşmeleri.
   aktifDonem + sinifAd + gun + kod → avail.sinif → ogretmen → branş → ders adı.
   Kaynak yoksa [] döner — hücrede uydurma isim YAZILMAZ. */
function dvSlotEtiketleri(sinifAd, key) {
  var sonuc = [];
  try {
    var prog = (DB.sinifProgDonemler && DB.sinifProgDonemler[aktifDonemId()] && DB.sinifProgDonemler[aktifDonemId()][sinifAd]) || DB.sinifProg[sinifAd] || [];
    if (prog.indexOf(key) < 0) return sonuc; /* yalnız aktif dönemin dolu slotu */
    (DB.ogretmenler || []).forEach(function (t) {
      if (!t || !t.avail || !t.avail.sinif || t.avail.sinif[key] !== sinifAd) return;
      var ad = String(t.ad || "").trim();
      if (!ad) return; /* uydurma etiket yok */
      var D = DERS[t.brans];
      var dersAd = D && D.ad ? D.ad : "";
      sonuc.push(dersAd ? dersAd + " - " + ad : ad);
    });
  } catch (e) { return []; }
  return sonuc;
}
/* HAYALET-DERS-YAMASI: bir sınıf slotu yalnız GERÇEK ders kaydı varsa geçerlidir.
   Kaynak: öğretmenin avail.sinif["G-K"] === sınıfAd kaydı ve boş olmayan öğretmen adı.
   Böyle bir kaynak yoksa slot "hayalet"tir: renklendirilmez, kilit uyarısı vermez, temizlenir. */
function slotDersKaynagiVarMi(sinifAd, key) {
  if (!sinifAd || !key) return false;
  var liste = Array.isArray(DB.ogretmenler) ? DB.ogretmenler : [];
  for (var i = 0; i < liste.length; i++) {
    var t = liste[i];
    if (!t || !t.ad || !String(t.ad).trim()) continue;
    if (t.avail && t.avail.sinif && t.avail.sinif[key] === sinifAd) return true;
  }
  return false;
}
/* HAYALET-DERS-YAMASI: sınıf programındaki geçersiz (orphaned) slotları veritabanından siler.
   Kapalı işaretleri de temizlenir. Dönüş: silinen slot sayısı. */
function sinifHayaletTemizle(sinifAd) {
  if (!sinifAd || !DB || !DB.sinifProg) return 0;
  var prog = DB.sinifProg[sinifAd];
  if (!Array.isArray(prog) || !prog.length) return 0;
  var temiz = prog.filter(function (k) { return slotDersKaynagiVarMi(sinifAd, k); });
  if (temiz.length === prog.length) return 0;
  var silinen = prog.length - temiz.length;
  DB.sinifProg[sinifAd] = temiz;
  if (DB.sinifKapali && DB.sinifKapali[sinifAd] && typeof DB.sinifKapali[sinifAd] === "object") {
    Object.keys(DB.sinifKapali[sinifAd]).forEach(function (k) { if (temiz.indexOf(k) < 0) delete DB.sinifKapali[sinifAd][k]; });
    if (!Object.keys(DB.sinifKapali[sinifAd]).length) delete DB.sinifKapali[sinifAd];
  }
  try { saveDB(); } catch (e) {}
  return silinen;
}
function gridTablo(onclickOnce, avail, tip, sinifAd) { /* DV-ETIKET-YAMASI */
  var h = "<thead><tr><th class='sticky left-0 bg-slate-50/80'></th>";
  for (var g = 0; g < 7; g++) h += '<th class="py-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wide">' + GUN_KISA[g] + "</th>";
  h += "</tr></thead><tbody>";
  KISA_KOD.forEach(function (ks) {
    var saatYazi = ks.no + " · " + ks.b + "-" + ks.e;
    h += "<tr>";
    h += '<td class="sticky left-0 bg-white pr-2 text-[11px] font-bold text-slate-400 text-right whitespace-nowrap">' + saatYazi + "</td>";
    for (var g2 = 0; g2 < 7; g2++) {
      var key = g2 + "-" + ks.no;
      var durum = tip === "ogretmen"
        ? ((avail.sinif && key in avail.sinif && String(avail.sinif[key] || "").trim()) ? "sinif" : avail.musait.indexOf(key) >= 0 ? "kapali" : "") /* KAPALI-GORUNUM-YAMASI: musait → kapali dalına bağlandı (gri/soluk görünüm) */
        : (avail.indexOf(key) >= 0 && slotDersKaynagiVarMi(sinifAd, key) ? "var" : ""); /* HAYALET-DERS-YAMASI: kaynaksız slot renklenmez */
      var cls = "hucreBtn border ";
      var baslik = GUN_KISA[g2] + " " + saatYazi;
      if (durum === "sinif") { cls += "bg-amber-200 border-amber-300 hover:bg-amber-300"; baslik += " · Sınıf Dersi"; }
      else if (durum === "kapali") { cls += "bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-400 opacity-70"; baslik += " · Kapalı"; } /* KAPALI-GORUNUM-YAMASI: kapalı hücre soluk/gri — tıklanabilir kalır */
      else if (durum === "var") { cls += "bg-blue-200 border-blue-300 hover:bg-blue-300 overflow-hidden"; var es5 = sinifAd ? dvSlotEtiketleri(sinifAd, key) : []; baslik += " · Toplu ders" + (es5.length ? " — " + es5.join(" · ") : ""); } /* DV-ETIKET-YAMASI */
      else { cls += "bg-white border-slate-200 hover:border-teal-300 hover:bg-teal-50"; baslik += " · Boş"; }
      h += '<td class="p-0.5"><button class="' + cls + '" title="' + baslik + '" onclick="' + onclickOnce + "," + g2 + "," + ks.no + ')">' +
        (durum === "sinif" ? '<span class="text-[7.5px] font-extrabold text-amber-700/80 leading-tight whitespace-nowrap">' + esc((avail.sinif[key] || "SD").substring(0, 14)) + '</span>' :
         durum === "kapali" ? "" : /* KAPALI-GORUNUM-YAMASI: "K" kırmızı etiketi kaldırıldı — Kapalı bilgisi title'da */
         durum === "var" ? (function () { var es = dvSlotEtiketleri(sinifAd, key); return es.length ? '<span class="block min-w-0 max-w-[72px] mx-auto px-0.5 text-[7.5px] font-extrabold text-blue-700/80 leading-tight truncate text-left">' + esc(es.join(" · ")) + '</span>' : ""; })() : "") + /* DV-ETIKET-YAMASI: DV kaldırıldı; kaynaklı eşleşme yoksa uydurma YOK */
        "</button></td>";
    }
    h += "</tr>";
  });
  h += "</tbody>";
  /* CIZELGE-KILIT: YÖNETİM grid'i başlık şeridi — kilit butonu çizelgenin EN ÜSTÜNDE.
     Buton cizelgeKilitBtnHTML()'den gelir: inline stilli (kırmızı= kilitli / yeşil= açık). */
  var kilitBar = '<div data-cizelge-baslik-yonetim="1" style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-bottom:8px;">' +
    '<span style="font-size:11px;font-weight:700;color:' + (cizelgeKilitAktifMi() ? "#be123c" : "#047857") + ';">' + (cizelgeKilitAktifMi() ? "Hücreler kilitli" : "Hücreler düzenlenebilir") + '</span>' +
    cizelgeKilitBtnHTML() + '</div>';
  return kilitBar + '<div class="overflow-x-auto rounded-xl border border-slate-100"><table class="w-full min-w-[640px] text-center border-separate border-spacing-0.5">' + h + "</table></div>";
}

function ogretmenEkle() {
  var ad = $("y-ad").value.trim();
  var brans = $("y-brans").value;
  if (!ad) { toast("Öğretmen adı boş olamaz.", "hata"); return; }
  // Düzenleme modunda
  if (ui.ogrDuzenleId) {
    var mevcut = DB.ogretmenler.find(function(t){return t.id === ui.ogrDuzenleId;});
    if (mevcut) {
      // Başka biriyle aynı isim kontrolü (kendisi hariç)
      var cakisiyor = DB.ogretmenler.some(function(t){ return t.id !== ui.ogrDuzenleId && kucuk(t.ad) === kucuk(ad); });
      if (cakisiyor) { toast("Bu isimde başka bir öğretmen zaten var.", "hata"); return; }
      mevcut.ad = ad;
      mevcut.brans = brans;
      ui.ogrId = mevcut.id;
      ui.ogrDuzenleId = null;
      toast("Öğretmen güncellendi: " + ad);
      renderYonetim(); renderFormDestek();
      return;
    }
  }
  // Yeni ekleme modunda
  var varMi = DB.ogretmenler.some(function (t) { return kucuk(t.ad) === kucuk(ad); });
  if (varMi) { toast("Bu öğretmen zaten kayıtlı.", "uyari"); return; }
  var yeni = { id: uid(), ad: ad, brans: brans, avail: { sinif: [], musait: [] } };
  DB.ogretmenler.push(yeni);
  ui.ogrId = yeni.id;
  toast("Öğretmen eklendi: " + ad);
  renderYonetim(); renderFormDestek();
}
function secOgr(id) { ui.ogrId = id; renderYonetim(); }
function togOgr(tid, di, saat) {
  if (cizelgeKilitAktifMi()) { toast("Çizelge kilitli — önce kilidi açın.", "uyari"); return; }
  var t = DB.ogretmenler.find(function (x) { return x.id === tid; });
  if (!t) return;
  var k = di + "-" + saat;
  if (t.avail.musait.indexOf(k) >= 0) {
    t.avail.musait = t.avail.musait.filter(function (x) { return x !== k; });
  } else if (t.avail.sinif[k]) {
    var mevcut = t.avail.sinif[k];
    var val = prompt("Sınıf / Grup adı düzenleyin (boş bırakırsanız Kapalı olur):", mevcut);
    if (val === null) return;
    val = val.trim();
    if (val === "") { delete t.avail.sinif[k]; t.avail.musait.push(k); }
    else t.avail.sinif[k] = val;
  } else {
    var snf = tumSiniflar();
    var ornek = snf.slice(0, 5).join(", ");
    var val2 = prompt("Sınıf / Grup adı yazın\n\nMevcut sınıflar: " + ornek + (snf.length > 5 ? " ..." : ""), snf[0] || "");
    if (val2 === null) return;
    val2 = val2.trim();
    if (val2 !== "") t.avail.sinif[k] = val2;
  }
  yenile();
}
// Öğretmen düzenleme
function ogrDuzenle(id) {
  ui.ogrDuzenleId = id;
  renderYonetim();
  var el = document.getElementById('y-ad'); if (el) el.focus();
}
function ogrDuzenleIptal() {
  ui.ogrDuzenleId = null;
  renderYonetim();
}
// Öğretmen düzenleme
function ogrSil(id) {
  var t = DB.ogretmenler.find(function (x) { return x.id === id; });
  if (!t) return;
  onayAc({
    baslik: "Öğretmen silinsin mi?",
    metin: "<b>" + esc(t.ad) + "</b> öğretmeni listeden kaldırılacak. Geçmiş ders kayıtları (öğretmen adıyla birlikte) arşivde kalır.",
    onay: "Evet, Sil", tehlikeli: true
  }, function () {
    DB.ogretmenler = DB.ogretmenler.filter(function (x) { return x.id !== id; });
    if (ui.ogrId === id) ui.ogrId = DB.ogretmenler.length ? DB.ogretmenler[0].id : null;
    toast("Öğretmen silindi.");
    yenile();
  });
}

/* ---- Öğrenciler & Sınıf programı ---- */
function tumSiniflar() {
  var set = {};
  Object.keys(DB.sinifProg).forEach(function (s) { set[s] = 1; });
  DB.ogrenciler.forEach(function (o) { if (o.sinif) set[o.sinif] = 1; });
  return Object.keys(set).sort();
}
/* ================================================================
   OGRENCI-DETAY: Öğrenci Detay Sayfası (salt-okunur modal).
   - Kaynak: aktif dönemin birebir ders kayıtları (grup üyeleri dahil).
   - Sıra: en yeni tarih önce; aynı gün en geç saat önce.
   - Yazma/düzenleme YOK. Kapatma: sağ üst buton, Escape, arka plan.
   - Katılım oranı: katıldı / (katıldı + katılmadı) — işaretlenmemiş ders sayılmaz.
   ================================================================ */
function ogrenciBirebirKayitlari(ogrenciId) {
  if (!ogrenciId) return [];
  var liste = aktifDonemKayitlari(DB.dersler).filter(function (l) {
    return l && dersOgrenciyeAitMi(l, ogrenciId);
  });
  liste.sort(function (a, b) {
    var t = String(b.tarih || "").localeCompare(String(a.tarih || ""));
    if (t !== 0) return t;
    return String(b.saat || "").localeCompare(String(a.saat || ""));
  });
  return liste;
}
function ogrenciDetayOzet(ogrenciId) {
  var liste = ogrenciBirebirKayitlari(ogrenciId);
  var katildi = 0, katilmadi = 0;
  liste.forEach(function (l) {
    var k = katilimDurumu(l);
    if (k === "yapildi") katildi++;
    else if (k === "katilmadi") katilmadi++;
  });
  var isaretli = katildi + katilmadi;
  return {
    toplam: liste.length,
    katildi: katildi,
    katilmadi: katilmadi,
    oran: isaretli > 0 ? Math.round((katildi / isaretli) * 100) : 0,
    liste: liste
  };
}
function ogrenciDetayDersAd(dersId) {
  var d = DERS[dersId];
  return d ? d.ad : (dersId || "—");
}
function ogrenciDetayDurumHTML(l) {
  var k = katilimDurumu(l);
  /* KATILIM-NOTU: Gelmedi açıklaması öğrenci detay geçmişinde rozetin altında görünür. */
  var not = k === "katilmadi" ? katilimNotu(l) : "";
  var notHTML = not ? '<div data-ogrenci-not="1" class="mt-1 text-[10.5px] font-semibold text-rose-700 max-w-[170px] whitespace-normal break-words text-left"><i class="fa-solid fa-note-sticky mr-1 text-[9px]"></i>' + esc(not) + '</div>' : "";
  if (k === "yapildi") return '<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5"><i class="fa-solid fa-check text-[10px]"></i>Katıldı</span>';
  if (k === "katilmadi") return '<div class="inline-flex flex-col items-end"><span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-50 text-rose-700 font-bold px-2 py-0.5"><i class="fa-solid fa-xmark text-[10px]"></i>Katılmadı</span>' + notHTML + '</div>';
  return '<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 text-slate-500 font-bold px-2 py-0.5"><i class="fa-regular fa-clock text-[10px]"></i>İşaretlenmedi</span>';
}
function ogrenciDetayKart(baslik, deger, alt, renk) {
  return '<div class="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">' +
    '<div class="text-[10px] font-extrabold uppercase tracking-wide ' + renk + '">' + esc(baslik) + '</div>' +
    '<div class="text-[18px] font-extrabold text-slate-900 leading-tight mt-0.5 break-words">' + esc(deger) + '</div>' +
    (alt ? '<div class="text-[10.5px] text-slate-400 font-semibold truncate">' + esc(alt) + '</div>' : '') +
  '</div>';
}
/* ODEV-GECMIS: ödev durumu Öğrenci Detay'da ve Bakış panosunda tek kaynaktan okunur. */
function odevDurumEtiketi(d) {
  return ({ bekliyor: "Verildi", yapildi: "Kontrol Edildi", yapmadi: "Yapılmadı", eksik: "Eksik", gec: "Geç" })[d] || String(d || "—");
}
function arsivOdevListesi() {
  try {
    var d = JSON.parse(localStorage.getItem(LS_KEY) || "null");
    if (d && typeof d === "object" && Array.isArray(d.odevler)) return d.odevler;
  } catch (e) { /* bozuk kayıt: DB'ye düş */ }
  return (DB && Array.isArray(DB.odevler)) ? DB.odevler : [];
}
function ogrenciOdevKayitlari(ogrenciId) {
  if (!ogrenciId) return [];
  var liste = arsivOdevListesi().filter(function (o) {
    return o && o.durumlar && Object.prototype.hasOwnProperty.call(o.durumlar, ogrenciId);
  }).map(function (o) {
    return { odev: o, durum: o.durumlar[ogrenciId] };
  });
  liste.sort(function (a, b) {
    return String((b.odev && b.odev.olusturmaTarihi) || "").localeCompare(String((a.odev && a.odev.olusturmaTarihi) || ""));
  });
  return liste;
}
/* Geciken = teslim tarihi geçmiş ve öğrenci durumu hâlâ "bekliyor" (Verildi). */
function gecikenOdevSayisi() {
  var bugun = todayKey();
  var n = 0;
  arsivOdevListesi().forEach(function (o) {
    if (!o || !o.teslimTarihi || !o.durumlar) return;
    if (String(o.teslimTarihi) >= bugun) return;
    Object.keys(o.durumlar).forEach(function (id) { if (o.durumlar[id] === "bekliyor") n++; });
  });
  return n;
}
/* ===== RİSK RADARI (TEK HESAP KAYNAĞI) =====
   Kural penceresi: son 4 hafta = 28 gün (bugün dahil). Üç kuraldan BİRİ yeterli:
   1) Devamsızlık: pencerede 2+ birebir derste "Öğrenci Gelmedi".
      GRUP-UYESI: grup dersi ortak katılım kaydıyla tüm üyelerin hesabına girer.
   2) Ödev: pencerede verilen 2+ ödev "Yapılmadı"/"Eksik" VEYA teslimi geçmiş
      ve durumu hâlâ "Verildi" (bekliyor) olan ödevler.
   3) Deneme: son deneme neti, aynı türdeki bir önceki denemeden düşük.
      Aynı tür karşılaştırması TYT ile AYT netini karıştırmaz.
   Dönen her satır: { ogrenciId, ad, sinif, nedenler[], neden } */
var RISK_PENCERE_GUN = 28;
var RISK_ROZET_SINIF = {
  devamsizlik: "bg-rose-100 text-rose-700 border-rose-200",
  odev: "bg-amber-100 text-amber-700 border-amber-200",
  net: "bg-sky-100 text-sky-700 border-sky-200"
};
function riskPencereBas() { return addDaysKey(todayKey(), -(RISK_PENCERE_GUN - 1)); }
/* RİSK-BAGLAM: pahalı okumalar ve tekrar eden taramalar DÖNGÜ DIŞINDA bir kez yapılır.
   - odevler: arsivOdevListesi() TEK kez okunur (eskiden öğrenci başına JSON.parse vardı).
   - dersIndex: ogrenciId → pencere içindeki tek öğrencili dersler
     (eskiden her öğrenci için tüm ders listesi taranıyordu: O(öğrenci × ders)). */
function riskBaglam() {
  var bas = riskPencereBas(), dersIndex = {};
  (DB.dersler || []).forEach(function (l) {
    if (!l || !l.tarih || String(l.tarih) < bas) return;
    /* GRUP-UYESI: grup dersi ortak katılım kaydıyla her üyenin risk hesabına girer. */
    dersOgrenciIds(l).forEach(function (id) {
      if (id == null || id === "") return;
      if (!dersIndex[id]) dersIndex[id] = [];
      dersIndex[id].push(l);
    });
  });
  return { bas: bas, bugun: todayKey(), dersIndex: dersIndex, odevler: arsivOdevListesi() };
}
function riskGelmediSayisi(ogrenciId, baglam) {
  var b = baglam || riskBaglam(), dersler = b.dersIndex[ogrenciId] || [], n = 0;
  for (var i = 0; i < dersler.length; i++) if (durumBirlesik(dersler[i]) === "gelmedi") n++;
  return n;
}
function riskOdevSorunSayisi(ogrenciId, baglam) {
  var b = baglam || riskBaglam(), bas = b.bas, bugun = b.bugun, n = 0;
  b.odevler.forEach(function (o) {
    if (!o || !o.durumlar) return;
    var d = o.durumlar[ogrenciId];
    if (!d) return;
    if (d === "yapmadi" || d === "eksik") {
      if (!o.olusturmaTarihi || String(o.olusturmaTarihi) >= bas) n++;
    } else if (d === "bekliyor" && o.teslimTarihi && String(o.teslimTarihi) < bugun) {
      n++;
    }
  });
  return n;
}
function riskNetDususu(ogrenciId) {
  var liste = null;
  try {
    if (typeof window !== "undefined" && typeof window.__dsOgrenciNetler === "function") liste = window.__dsOgrenciNetler(ogrenciId);
  } catch (e) { liste = null; }
  if (!liste || !liste.length) {
    liste = (DB.denemeler || []).filter(function (k) { return k && k.ogrenciId === ogrenciId; })
      .map(function (k) { return { tur: k.tur, tarih: k.tarih, id: k.id, net: Number(k.toplamNet) || 0 }; })
      .sort(function (a, b) {
        return String(b.tarih || "").localeCompare(String(a.tarih || "")) || String(b.id || "").localeCompare(String(a.id || ""));
      });
  }
  if (!liste || liste.length < 2) return null;
  var son = liste[0], onceki = null;
  for (var i = 1; i < liste.length; i++) {
    if (liste[i] && liste[i].tur === son.tur) { onceki = liste[i]; break; }
  }
  if (!onceki) return null;
  var sonNet = Number(son.net) || 0, oncekiNet = Number(onceki.net) || 0;
  if (!(sonNet < oncekiNet)) return null;
  return { son: sonNet, onceki: oncekiNet, dusus: Math.round((oncekiNet - sonNet) * 100) / 100 };
}
/* TEK ÖĞRENCİ KAYDI: riskRadarHesapla ve riskliMesajMetni aynı kuralları kullanır.
   Paylaşılan baglam sayesinde öğrenci başına ders/ödev taraması tekrarlanmaz. */
function riskOgrenciKaydi(o, baglam) {
  if (!o || !o.id) return null;
  var b = baglam || riskBaglam();
  var nedenler = [];
  var gelmedi = riskGelmediSayisi(o.id, b);
  if (gelmedi >= 2) {
    nedenler.push({ kod: "devamsizlik", etiket: "Devamsızlık", detay: "Son 4 haftada " + gelmedi + " birebir derse gelmedi", sayi: gelmedi });
  }
  var odev = riskOdevSorunSayisi(o.id, b);
  if (odev >= 2) {
    nedenler.push({ kod: "odev", etiket: "Ödev Eksik", detay: "Son 4 haftada " + odev + " ödev sorunlu", sayi: odev });
  }
  var net = riskNetDususu(o.id);
  if (net) {
    nedenler.push({ kod: "net", etiket: "Net Düşüşü", detay: "Son deneme " + net.son + " net (önceki " + net.onceki + ")", fark: net.dusus });
  }
  if (!nedenler.length) return null;
  return {
    ogrenciId: o.id, ad: o.ad, sinif: o.sinif || "",
    nedenler: nedenler,
    neden: nedenler.map(function (x) { return x.detay; }).join(" · ")
  };
}
function riskRadarHesapla() {
  var b = riskBaglam(), liste = [];
  (DB.ogrenciler || []).forEach(function (o) {
    var kayit = riskOgrenciKaydi(o, b);
    if (kayit) liste.push(kayit);
  });
  return liste;
}
/* RİSK-MESAJI: riskli öğrenciye giden WhatsApp metni — TEK metin kaynağı.
   Cümle sırası SABİT: devamsızlık → ödev → net düşüşü (en ağırı seçilmez, hepsi girer). */
var RISK_NEDEN_SIRA = ["devamsizlik", "odev", "net"];
function riskNedenCumlesi(n) {
  if (!n) return "";
  if (n.kod === "devamsizlik") return (Number(n.sayi) || 0) + " derse gelmedin";
  if (n.kod === "odev") return (Number(n.sayi) || 0) + " ödevin eksik";
  if (n.kod === "net") return "deneme netin " + Math.abs(Math.round(Number(n.fark) || 0)) + " geriledi";
  return "";
}
function riskMesaji(ad, nedenler) {
  var liste = (Array.isArray(nedenler) ? nedenler : []).slice();
  liste.sort(function (a, b) {
    return RISK_NEDEN_SIRA.indexOf(a && a.kod) - RISK_NEDEN_SIRA.indexOf(b && b.kod);
  });
  var cumleler = [];
  liste.forEach(function (n) { var c = riskNedenCumlesi(n); if (c) cumleler.push(c); });
  if (!cumleler.length) return "";
  return "Merhaba " + (ad || "") + ", son 4 haftada " + cumleler.join("; ") + ". Birlikte bir plan yapalım.";
}
/* Riskli öğrencide risk metni; risksizde mevcut ogrenciMesajMetni aynen korunur. */
function riskliMesajMetni(ogrenciId) {
  /* Yalnız bu öğrenci hesaplanır: tüm radarı kurup aramak (çift hesap) YOK. */
  var o = (DB.ogrenciler || []).filter(function (x) { return x && x.id === ogrenciId; })[0] || null;
  var kayit = riskOgrenciKaydi(o, riskBaglam());
  if (!kayit) return ogrenciMesajMetni(ogrenciId);
  return riskMesaji(kayit.ad, kayit.nedenler);
}
/* Risk satırının "Mesaj" butonu: mevcut WhatsApp altyapısı (waAliciBilgisi + waUrl +
   window.open + günlük) AYNEN kullanılır; yalnız metin riske özeldir. URL biçimi değişmez. */
function riskMesajGonder(ogrenciId) {
  waAliciTipi = waAliciTipiElle || waTaslakAliciTipi(waAktifTaslak);
  var metin = riskliMesajMetni(ogrenciId);
  if (!metin) { toast("Bu öğrencinin seçili dönemde dersi yok.", "uyari"); return; }
  var a = waAliciBilgisi(ogrenciId, waAliciTipi);
  if (!a.varMi) { toast(a.etiket + " numarası eksik", "uyari"); return; }
  waMesajAc(metin, a.telefon);
  waGonderimKaydet(ogrenciId, a.telefon);
  /* Metin sonrası "Son: GG.AA.YYYY" rozeti hemen görünsün: kart yeniden çizilir. */
  if (typeof renderOzet === "function") renderOzet();
}
function riskRadarRozetHTML(n) {
  var renk = RISK_ROZET_SINIF[n.kod] || "bg-slate-100 text-slate-600 border-slate-200";
  return '<span class="inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ' + renk + '" title="' + esc(n.detay) + '">' + esc(n.etiket) + "</span>";
}
/* RİSK-UX: sınıf filtresi + "en çok neden üstte" sıralaması.
   Filtre yalnız GÖRÜNÜMÜ daraltır; hesaplama (riskRadarHesapla) ve mesaj metni değişmez. */
var riskSinifFiltresi = "";
function riskSinifListesi(liste) {
  var s = [];
  (Array.isArray(liste) ? liste : []).forEach(function (r) { if (r && r.sinif && s.indexOf(r.sinif) < 0) s.push(r.sinif); });
  s.sort(function (a, b) { return String(a).localeCompare(String(b), "tr"); });
  return s;
}
function riskSirali(liste) {
  return (Array.isArray(liste) ? liste : []).slice().sort(function (a, b) {
    var fark = (b && b.nedenler ? b.nedenler.length : 0) - (a && a.nedenler ? a.nedenler.length : 0);
    if (fark) return fark;
    return String(a && a.ad).localeCompare(String(b && b.ad), "tr");
  });
}
function riskSinifSec(deger) {
  riskSinifFiltresi = String(deger || "");
  if (typeof yenile === "function") yenile();
}
function riskSinifBarHTML(liste) {
  var siniflar = riskSinifListesi(liste);
  if (!siniflar.length) return "";
  return '<div class="flex items-center gap-2 mt-3 flex-wrap">' +
    '<label for="riskSinifFiltre" class="text-[11px] font-bold text-slate-400">Sınıf</label>' +
    '<select id="riskSinifFiltre" onchange="riskSinifSec(this.value)" class="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-semibold text-slate-600">' +
      '<option value="">Tüm sınıflar</option>' +
      siniflar.map(function (s) {
        return '<option value="' + esc(s) + '"' + (riskSinifFiltresi === s ? " selected" : "") + ">" + esc(s) + "</option>";
      }).join("") +
    "</select>" +
    (riskSinifFiltresi ? '<span class="text-[11px] text-slate-400 font-semibold">' + esc(riskSinifFiltresi) + " · yalnız bu sınıf</span>" : "") +
    "</div>";
}
window.riskSinifSec = riskSinifSec;
function riskRadarHTML(liste) {
  var riskli = Array.isArray(liste) ? liste : [];
  var bas = '<div class="kart p-4 mt-4" id="riskRadarKart">' +
    '<div class="flex items-center justify-between gap-2 flex-wrap">' +
      '<div class="flex items-center gap-2.5 min-w-0">' +
        '<span class="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center text-[16px] shrink-0">🚨</span>' +
        '<div class="min-w-0"><h3 class="text-[13px] font-bold text-slate-900">Risk Radarı</h3>' +
        '<p class="text-[11px] text-slate-400 font-medium">Son 4 hafta · devamsızlık, ödev ve deneme neti</p></div>' +
      '</div>' +
      (riskli.length ? '<span class="rounded-full bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-1 text-[11px] font-bold whitespace-nowrap">' + riskli.length + " öğrenci</span>" : "") +
    '</div>';
  if (!riskli.length) {
    return bas + '<div class="flex items-center gap-2.5 mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3">' +
      '<span class="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-check text-[11px]"></i></span>' +
      '<span class="text-[12.5px] font-semibold text-emerald-700">Harika! Şu an risk altında öğrenci yok.</span></div></div>';
  }
  var sirali = riskSirali(riskli);
  var gonderim = waSonGonderimHaritasi(); /* günlük BİR kez: satır başına parse YOK */
  var gorunen = riskSinifFiltresi ? sirali.filter(function (r) { return r.sinif === riskSinifFiltresi; }) : sirali;
  var satirlar = gorunen.map(function (r) {
    var rozetler = r.nedenler.map(riskRadarRozetHTML).join("");
    return '<div class="flex items-center justify-between gap-2 flex-wrap rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5" data-risk-ogr="' + esc(r.ogrenciId) + '">' +
      '<div class="min-w-0 flex items-center gap-2.5">' + avatar(r.ad, 0) +
        '<div class="min-w-0"><div class="text-[12.5px] font-bold text-slate-800 truncate">' + esc(r.ad) + waSonGonderimRozetTarihHTML(gonderim[r.ogrenciId]) + "</div>" +
        '<div class="flex flex-wrap items-center gap-1 mt-1">' + (r.sinif ? '<span class="text-[10.5px] font-bold text-slate-400">' + esc(r.sinif) + "</span>" : "") + rozetler + "</div></div></div>" +
      '<div class="flex items-center gap-1.5 shrink-0">' +
        '<button type="button" onclick="ogrenciDetayAc(\'' + esc(r.ogrenciId) + '\')" class="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:border-teal-300 hover:text-teal-700"><i class="fa-solid fa-eye mr-1"></i>Detay</button>' +
        '<button type="button" onclick="riskMesajGonder(\'' + esc(r.ogrenciId) + '\')" class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"><i class="fa-brands fa-whatsapp mr-1"></i>Mesaj</button>' +
      "</div></div>";
  }).join("");
  return bas + riskSinifBarHTML(riskli) +
    (gorunen.length
      ? '<div class="mt-3 space-y-2">' + satirlar + "</div></div>"
      : '<p class="text-[11.5px] text-slate-400 mt-3">' + esc(riskSinifFiltresi) + " sınıfında riskli öğrenci yok.</p></div>");
}
function riskRadarToast() {
  if (riskRadarToast.gosterildi) return;
  riskRadarToast.gosterildi = true;
  var liste = riskRadarHesapla();
  if (!liste.length) return;
  toast("Dikkat: " + liste.length + " öğrenci risk altında!", "uyari");
}
window.riskRadarHesapla = riskRadarHesapla;
window.__riskliOgrencileriHesapla = riskRadarHesapla;
window.riskMesaji = riskMesaji;
window.riskliMesajMetni = riskliMesajMetni;
window.riskMesajGonder = riskMesajGonder;

var katlaAcHooklari = {}; /* KATLA: panel açılış hook kaydı (id → işlev) */
function ogrenciDetayIcerikHTML(ogrenciId) {
  var o = DB.ogrenciler.filter(function (x) { return x.id === ogrenciId; })[0] || null;
  var ad = o ? o.ad : "";
  var oz = ogrenciDetayOzet(ogrenciId);
  var telO = (o && o.tel) ? o.tel : "—";
  var telV = o ? (o.veliTel || o.anneTel || o.babaTel || "") : "";
  var kartlar = '<div class="grid grid-cols-2 md:grid-cols-3 gap-2 mb-4">' +
    ogrenciDetayKart("Toplam Birebir Ders", String(oz.toplam), "aktif dönem", "text-slate-400") +
    ogrenciDetayKart("Katıldığı Ders", String(oz.katildi), "yapıldı", "text-emerald-500") +
    ogrenciDetayKart("Katılmadığı Ders", String(oz.katilmadi), "gelmedi", "text-rose-500") +
    ogrenciDetayKart("Katılım Oranı", "%" + oz.oran, "katıldı / işaretli ders", "text-teal-500") +
    ogrenciDetayKart("Öğrenci Telefonu", telO, "", "text-slate-400") +
    ogrenciDetayKart("Veli Telefonu", telV || "—", "", "text-slate-400") +
  '</div>';
  var satirlar = oz.liste.map(function (l) {
    return '<tr class="border-t border-slate-100 align-top">' +
      '<td class="py-2 pr-2 whitespace-nowrap text-[11.5px] font-semibold text-slate-600">' + esc(fmtTR(l.tarih)) +
        (l.saat ? ' <span class="text-slate-400 font-normal">' + esc(l.saat) + '</span>' : '') + '</td>' +
      '<td class="py-2 pr-2 text-[11.5px] text-slate-600">' + esc(l.ogretmenAd || "—") + '</td>' +
      '<td class="py-2 pr-2 text-[11.5px] font-semibold text-slate-700">' + esc(ogrenciDetayDersAd(l.dersId)) + '</td>' +
      '<td class="py-2 pr-2 text-[11.5px] text-slate-500">' + esc(l.konu || "—") + '</td>' +
      '<td class="py-2 text-right">' + ogrenciDetayDurumHTML(l) + '</td>' +
    '</tr>';
  }).join("");
  /* MOBIL-DETAY: dar ekranda tablo yerine kart listesi — katılım durumu kaydırmadan görünür. */
  var mobilSatirlar = oz.liste.map(function (l) {
    return '<div class="rounded-xl border border-slate-100 px-3 py-2.5">' +
      '<div class="flex items-start justify-between gap-2">' +
        '<span class="text-[11.5px] font-bold text-slate-600">' + esc(fmtTR(l.tarih)) +
          (l.saat ? ' <span class="text-slate-400 font-normal">' + esc(l.saat) + '</span>' : '') + '</span>' +
        ogrenciDetayDurumHTML(l) +
      '</div>' +
      '<div class="mt-1 text-[12px] font-bold text-slate-800">' + esc(ogrenciDetayDersAd(l.dersId)) + '</div>' +
      '<div class="text-[11px] text-slate-500">' + esc(l.ogretmenAd || "—") + '</div>' +
      '<div class="text-[11px] text-slate-400 mt-0.5">Eksik konu: ' + esc(l.konu || "—") + '</div>' +
    '</div>';
  }).join("");
  var odKayitlar = ogrenciOdevKayitlari(ogrenciId);
  var odSayac = { yapildi: 0, yapmadi: 0 };
  odKayitlar.forEach(function (k) {
    if (k.durum === "yapildi") odSayac.yapildi++;
    else if (k.durum === "yapmadi" || k.durum === "eksik") odSayac.yapmadi++;
  });
  function odRenk(d) {
    if (d === "yapildi") return "bg-emerald-50 text-emerald-700";
    if (d === "yapmadi") return "bg-rose-50 text-rose-700";
    if (d === "eksik") return "bg-amber-50 text-amber-700";
    if (d === "gec") return "bg-orange-50 text-orange-700";
    return "bg-slate-100 text-slate-500";
  }
  function odKonu(o) {
    var k = o.konu || "—";
    if (o.tur === "kitap") k += " · Kitap: " + (o.kitapAdi || "-") + (o.kitapSayfa ? " · " + o.kitapSayfa : "");
    return k;
  }
  var odSatirlar = odKayitlar.map(function (k) {
    var o = k.odev;
    return '<tr class="border-t border-slate-100 align-top">' +
      '<td class="py-2 pr-2 whitespace-nowrap text-[11.5px] font-semibold text-slate-600">' + esc(fmtTR(o.olusturmaTarihi)) + '</td>' +
      '<td class="py-2 pr-2 text-[11.5px] text-slate-600">' + esc(o.ders || "—") + '</td>' +
      '<td class="py-2 pr-2 text-[11.5px] text-slate-600">' + esc(odKonu(o)) + '</td>' +
      '<td class="py-2 pr-2 whitespace-nowrap text-[11.5px] text-slate-500">' + esc(o.teslimTarihi ? fmtTR(o.teslimTarihi) : "—") + '</td>' +
      '<td class="py-2 text-right"><span class="inline-flex items-center whitespace-nowrap rounded-full ' + odRenk(k.durum) + ' font-bold px-2 py-0.5">' + esc(odevDurumEtiketi(k.durum)) + '</span></td>' +
    '</tr>';
  }).join("");
  var odMobil = odKayitlar.map(function (k) {
    var o = k.odev;
    return '<div class="rounded-xl border border-slate-100 px-3 py-2.5">' +
      '<div class="flex items-start justify-between gap-2">' +
        '<span class="text-[11.5px] font-bold text-slate-600">' + esc(fmtTR(o.olusturmaTarihi)) + '</span>' +
        '<span class="inline-flex items-center whitespace-nowrap rounded-full ' + odRenk(k.durum) + ' font-bold px-2 py-0.5">' + esc(odevDurumEtiketi(k.durum)) + '</span>' +
      '</div>' +
      '<div class="mt-1 text-[12px] font-bold text-slate-800">' + esc(o.ders || "—") + '</div>' +
      '<div class="text-[11px] text-slate-500">' + esc(odKonu(o)) + '</div>' +
      '<div class="text-[11px] text-slate-400 mt-0.5">Teslim: ' + esc(o.teslimTarihi ? fmtTR(o.teslimTarihi) : "—") + '</div>' +
    '</div>';
  }).join("");
  var odevIcerik = (odKayitlar.length
      ? '<div class="md:hidden p-3 space-y-2">' + odMobil + '</div>' +
        '<div class="hidden md:block overflow-x-auto px-3.5 pb-2"><table class="w-full min-w-[480px] text-left"><thead><tr class="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">' +
        '<th class="py-2 pr-2">Verildi</th><th class="py-2 pr-2">Ders</th><th class="py-2 pr-2">Konu / Kitap</th><th class="py-2 pr-2">Teslim</th><th class="py-2 text-right">Durum</th></tr></thead><tbody>' + odSatirlar + '</tbody></table></div>'
      : '<p class="text-[12px] text-slate-400 text-center py-6">Bu öğrenciye verilmiş ödev yok.</p>');
  var odevBolum = katlaHTML({
    id: "detay-odev",
    baslik: '<i class="fa-solid fa-book-open mr-1"></i>Ödev Geçmişi',
    baslikSinif: "text-[11.5px] font-extrabold uppercase tracking-wide text-slate-500",
    ozet: '<span class="text-[11px] font-semibold text-slate-400 whitespace-nowrap">' + odKayitlar.length + ' kayıt · ' + odSayac.yapildi + ' yapıldı · ' + odSayac.yapmadi + ' yapılmadı</span>',
    acik: false,
    sinif: "mt-3 rounded-xl border border-slate-100 overflow-hidden",
    barSinif: "w-full flex flex-wrap items-center justify-between gap-1 px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-100 text-left hover:bg-slate-100/60 transition-colors",
    icerik: odevIcerik
  });
  /* DENEME-DETAY-ENTEGRASYON: "Deneme Sınavları" bölümü index.html modülünden gelir (tek kayıt deposu). */
  var denemeBolum = (typeof window !== "undefined" && typeof window.__dsOgrenciBolumHTML === "function") ? window.__dsOgrenciBolumHTML(ogrenciId) : "";
  var birebirIcerik = (oz.liste.length
      ? '<div class="md:hidden p-3 space-y-2">' + mobilSatirlar + '</div>' +
        '<div class="hidden md:block overflow-x-auto px-3.5 pb-2"><table class="w-full min-w-[460px] text-left"><thead><tr class="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">' +
        '<th class="py-2 pr-2">Tarih</th><th class="py-2 pr-2">Öğretmen</th><th class="py-2 pr-2">Ders</th><th class="py-2 pr-2">Eksik Konu</th><th class="py-2 text-right">Katılım Durumu</th></tr></thead><tbody>' + satirlar + '</tbody></table></div>'
      : '<p class="text-[12px] text-slate-400 text-center py-8">Bu öğrenci için birebir ders kaydı yok.</p>');
  var tablo = katlaHTML({
    id: "detay-birebir",
    baslik: '<i class="fa-solid fa-clock-rotate-left mr-1"></i>Birebir Ders Geçmişi',
    baslikSinif: "text-[11.5px] font-extrabold uppercase tracking-wide text-slate-500",
    ozet: '<span class="text-[11px] font-semibold text-slate-400 whitespace-nowrap">' + oz.toplam + ' kayıt · en yeni önce</span>',
    acik: true,
    sinif: "mt-3 rounded-xl border border-slate-100 overflow-hidden",
    barSinif: "w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-100 text-left hover:bg-slate-100/60 transition-colors",
    icerik: birebirIcerik
  });
  return '<div class="flex items-center gap-3 mb-4">' + avatar(ad, 0) +
    '<div class="min-w-0"><div class="text-[14px] font-bold text-slate-900 truncate">' + esc(ad) + '</div>' +
    '<div class="text-[11px] text-slate-400">' + esc((o && o.sinif) ? o.sinif : "Sınıf yok") + '</div>' +
    (o && o.numara ? '<div class="text-[11px] font-bold text-teal-600">Numara: ' + esc(o.numara) + '</div>' : "") +
    '</div></div>' +
    kartlar + denemeBolum + tablo + odevBolum;
}
function ogrenciDetayAc(id) {
  var o = DB.ogrenciler.filter(function (x) { return x.id === id; })[0] || null;
  if (!o) { toast("Öğrenci bulunamadı.", "hata"); return; }
  var bas = $("ogrenciDetayBaslik"); if (bas) bas.textContent = "Öğrenci Detayı — " + o.ad;
  var alt = $("ogrenciDetayAlt"); if (alt) alt.textContent = ((o.sinif || "Sınıf yok") + " · salt okunur");
  var ic = $("ogrenciDetayIcerik"); if (ic) ic.innerHTML = ogrenciDetayIcerikHTML(o.id);
  var m = $("ogrenciDetayModal"); if (!m) return;
  m.classList.remove("hidden");
  modalAcildi("ogrenciDetayModal");
  try { if (ic) ic.scrollTop = 0; } catch (e) {}
  /* DENEME-DETAY-ENTEGRASYON: modal göründükten sonra deneme grafiği çizilir (gizli canvas ölçülemez).
     Deneme paneli katlıysa çizim ertelenir; panel açılınca katlaAcinca hook'u çizer. */
  try {
    if (ui.katla && ui.katla["detay-deneme"] === true && typeof window.__dsOgrGrafikCiz === "function") {
      setTimeout(function () { window.__dsOgrGrafikCiz(o.id); }, 60);
    }
  } catch (e2) {}
}
function ogrenciDetayKapat() {
  var m = $("ogrenciDetayModal"); if (!m) return;
  modalKapandi("ogrenciDetayModal");
  m.classList.add("hidden");
}
/* KATLA hook: Deneme Sınavları paneli açılınca grafik görünür canvas'ta yeniden çizilir. */
katlaAcinca("detay-deneme", function () {
  try { if (typeof window.__dsOgrGrafikCiz === "function") window.__dsOgrGrafikCiz(); } catch (e) {}
});
/* ---- Öğrenci paneli: arama + sınıf filtresi yardımcıları ---- */
var OGR_SINIF_BOS = "__bos__";
function ogrenciListeSiniflar() {
  var set = {};
  (DB && Array.isArray(DB.ogrenciler) ? DB.ogrenciler : []).forEach(function (o) {
    var s = String((o && o.sinif) || "").trim();
    if (s) set[s] = 1;
  });
  return Object.keys(set).sort(function (a, b) { return a.localeCompare(b, "tr"); });
}
function ogrenciListeEslesir(o, arama) {
  var hamMetin = String(arama == null ? "" : arama).trim();
  var q = trNormalize(hamMetin);
  if (!q) return true;
  var ad = trNormalize(((o && o.ad) || "") + " " + ((o && o.soyad) || ""));
  var sinif = trNormalize(o && o.sinif);
  if (ad.indexOf(q) >= 0 || sinif.indexOf(q) >= 0) return true;
  if (!/^[\d\s()+\-./]+$/.test(hamMetin)) return false;
  var qNumara = numaraNorm(hamMetin);
  var oNumara = numaraNorm(o && o.numara);
  if (qNumara && oNumara && (/^\d+$/.test(qNumara) ? oNumara === qNumara : oNumara.indexOf(qNumara) >= 0)) return true;
  var qRakam = hamMetin.replace(/\D/g, "");
  if (!qRakam) return false;
  var hamTel = [o && o.tel, o && o.veliTel, o && o.anneTel, o && o.babaTel].map(function (x) { return String(x == null ? "" : x).replace(/\D/g, ""); });
  if (hamTel.some(function (x) { return x.indexOf(qRakam) >= 0; })) return true;
  var qTel = telNorm(hamMetin);
  return !!(qTel && ogrTelefonlari(o).some(function (t) { return t.indexOf(qTel) >= 0; }));
}
function ogrenciListeSuz(liste) {
  var arama = ui.ogrenciArama || "";
  var filtre = ui.ogrenciSinifFiltre || "";
  return (liste || []).filter(function (o) {
    if (filtre === OGR_SINIF_BOS) { if (String((o && o.sinif) || "").trim()) return false; }
    else if (filtre && trNormalize(o && o.sinif) !== trNormalize(filtre)) return false;
    return ogrenciListeEslesir(o, arama);
  });
}
function ogrenciListeAra(v) {
  ui.ogrenciArama = v == null ? "" : String(v);
  renderYonetim();
  var el = null;
  try { el = document.getElementById("ogrListeArama"); } catch (e) { el = null; }
  if (el) {
    try { if (typeof el.focus === "function") el.focus(); } catch (e1) {}
    try { if (typeof el.setSelectionRange === "function") { var n = String(el.value || "").length; el.setSelectionRange(n, n); } } catch (e2) {}
  }
}
function ogrenciSinifFiltrele(v) {
  ui.ogrenciSinifFiltre = v == null ? "" : String(v);
  renderYonetim();
}
function ogrenciFiltreTemizle() {
  ui.ogrenciArama = "";
  ui.ogrenciSinifFiltre = "";
  renderYonetim();
}
function ogrenciTab() {
  var siniflar = tumSiniflar();
  var dlSinif = '<datalist id="dl-sinif">' + siniflar.map(function (s) { return '<option value="' + esc(s) + '"></option>'; }).join("") + "</datalist>";

  // ─── Öğrenci listesi (arama + sınıf filtresi AND) ───
  var arama = ui.ogrenciArama || "";
  var filtre = ui.ogrenciSinifFiltre || "";
  var sinifSecenekleri = ogrenciListeSiniflar();
  if (filtre && filtre !== OGR_SINIF_BOS && sinifSecenekleri.indexOf(filtre) < 0) { ui.ogrenciSinifFiltre = filtre = ""; }
  var toplam = DB.ogrenciler.length;
  var gosterilenListe = ogrenciListeSuz(DB.ogrenciler);
  var gosterilen = gosterilenListe.length;
  var filtreliMi = !!String(arama).trim() || !!filtre;
  var sayacMetin = filtreliMi ? (gosterilen + " / " + toplam + " öğrenci") : (toplam + " öğrenci");
  var sinifOps = '<option value=""' + (filtre === "" ? " selected" : "") + '>Tüm Sınıflar</option>';
  sinifSecenekleri.forEach(function (s) { sinifOps += '<option value="' + esc(s) + '"' + (filtre === s ? " selected" : "") + ">" + esc(s) + "</option>"; });
  sinifOps += '<option value="' + OGR_SINIF_BOS + '"' + (filtre === OGR_SINIF_BOS ? " selected" : "") + '>Sınıfı boş</option>';

  /* Liste kapsayıcısı: ~40px satır adımıyla 800px → 1280'de ~20, 375'te 16 satır aynı anda görünür. */
  var listeHtml = '<div class="space-y-0.5 h-[800px] min-h-[640px] overflow-y-auto pr-1">';
  if (toplam && gosterilen) {
  gosterilenListe.forEach(function (o, i) {
    var dersSay = DB.dersler.filter(function (l) { return (dersOgrenciyeAitMi(l, o.id) || l.ogrenciAd === o.ad) && l.durum !== "iptal"; }).length;
    listeHtml += '<div class="flex items-center gap-2 px-2 py-0.5 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">' +
      avatar(o.ad, i) +
      '<div class="flex-1 min-w-0"><div class="text-[12.5px] leading-[15px] font-bold text-slate-700 truncate">' +
      (o.numara ? '<span class="inline-block mr-1 align-middle rounded-md bg-teal-50 border border-teal-200 text-teal-700 px-1.5 py-px text-[10px] font-extrabold" title="Öğrenci numarası">' + esc(o.numara) + "</span>" : "") +
      esc(o.ad) + "</div>" +
      '<div class="mt-0.5 flex items-center gap-1.5 min-w-0 text-[10.5px] leading-[13px] text-slate-400">' +
      (o.sinif ? '<span class="shrink-0 bg-slate-100 text-slate-500 font-bold rounded-full px-1.5 py-px">' + esc(o.sinif) + "</span>" : "") +
      (o.tel ? '<span class="font-medium truncate min-w-0" title="' + esc(o.tel) + '">' + esc(o.tel) + "</span>" : "") +
      '<span class="shrink-0 whitespace-nowrap">· ' + dersSay + " ders</span></div></div>" +
      '<div class="grid grid-cols-2 sm:flex sm:items-center gap-0.5 sm:gap-0 shrink-0">' +
      '<button onclick="ogrenciDetayAc(\'' + o.id + '\')" title="Öğrenci detayını görüntüle" class="w-5 h-5 rounded-full flex items-center justify-center text-slate-300 hover:text-teal-600 hover:bg-teal-50 shrink-0"><i class="fa-solid fa-eye text-[10px]"></i></button>' +
      '<button onclick="waGonder(\'' + o.id + '\')" title="WhatsApp bilgilendirmesi" class="w-5 h-5 rounded-full flex items-center justify-center text-emerald-500 hover:bg-emerald-50 shrink-0"><i class="fa-brands fa-whatsapp text-[11px]"></i></button>' +
      '<button onclick="ogrenciDuzenle(\'' + o.id + '\')" title="Öğrenciyi düzenle" class="w-5 h-5 rounded-full flex items-center justify-center text-slate-300 hover:text-amber-500 hover:bg-amber-50 shrink-0"><i class="fa-solid fa-pen text-[10px]"></i></button>' +
      '<button onclick="oSil(\'' + o.id + '\')" title="Öğrenciyi sil" class="w-5 h-5 rounded-full flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 shrink-0"><i class="fa-solid fa-trash-can text-[10px]"></i></button></div></div>';
  });
  listeHtml += "</div>";
  }
  if (!toplam) listeHtml = '<p class="text-[12px] text-slate-400 text-center py-6">Henüz öğrenci yok.</p>';
  else if (!gosterilen) listeHtml = '<p id="ogrListeBos" class="text-[12px] text-slate-400 text-center py-6">Eşleşen öğrenci yok.</p>';

  // ─── Öğrenciyi Düzenle formu (sadece düzenleme modunda görünür) ───
  var duzO = ui.ogrenciDuzenleId ? DB.ogrenciler.find(function(x){return x.id===ui.ogrenciDuzenleId;}) : null;
  var duzForm = "";
  if (duzO) {
    duzForm = '<div class="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 mt-3">' +
      '<h4 class="text-[12px] font-bold text-amber-600 uppercase tracking-wide mb-3"><i class="fa-solid fa-pen mr-1"></i>Öğrenciyi Düzenle — ' + esc(duzO.ad) + '</h4>' +
      '<div class="space-y-2.5">' +
        '<input id="d-ad" value="' + esc(duzO.ad) + '" placeholder="Ad Soyad" class="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-amber-400/40" />' +
        '<input id="d-sinif" list="dl-sinif2" value="' + esc(duzO.sinif || "") + '" placeholder="Sınıf" class="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-amber-400/40" />' +
        /* OGR-NUMARA: opsiyonel numara alanı (düzenleme) */
        '<input id="d-numara" inputmode="text" value="' + esc(duzO.numara || "") + '" placeholder="Numara (opsiyonel)" class="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-amber-400/40" />' +
        '<datalist id="dl-sinif2">' + siniflar.map(function (s) { return '<option value="' + esc(s) + '"></option>'; }).join("") + '</datalist>' +
        /* D61-VELI-TEL: tek "Veli Telefonu" alanı — anne/baba ikilisi formdan kaldırıldı
           (legacy alanlar DB'de + kadro CSV şemasında KORUNUR).
           Ön doldurma: veliTel || anneTel || babaTel — legacy iki-numaralı kayıt düzenlenirken
           mevcut numara BOŞ görünmez (kullanıcı bilinçli olarak tek numaraya indirir). */
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">' +
          '<div><label class="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Öğrenci Telefonu</label>' +
          '<input id="d-tel" type="tel" inputmode="tel" value="' + esc(duzO.tel || "") + '" placeholder="Öğrenci telefonu" class="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-amber-400/40" /></div>' +
          '<div><label class="text-[11px] font-bold text-slate-500 uppercase tracking-wide block mb-1">Veli Telefonu</label>' +
          '<input id="d-veli-tel" type="tel" inputmode="tel" value="' + esc(duzO.veliTel || duzO.anneTel || duzO.babaTel || "") + '" placeholder="Veli telefonu" class="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-amber-400/40" /></div>' +
        '</div>' +
        '<div class="flex gap-2">' +
          '<button onclick="ogrenciGuncelle()" class="flex-1 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[13px] font-bold py-2.5 shadow-sm transition-colors"><i class="fa-solid fa-check mr-1.5"></i>Güncelle</button>' +
          '<button onclick="ogrenciDuzenleIptal()" class="rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 text-[13px] font-bold px-4 py-2.5 shadow-sm transition-colors">İptal</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  var aracHtml = '<div id="ogrArac" class="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">' +
    '<input type="text" id="ogrListeArama" value="' + esc(arama) + '" oninput="ogrenciListeAra(this.value)" placeholder="Öğrenci ara..." autocomplete="off" class="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
    '<div class="flex items-center gap-1.5 flex-wrap sm:flex-nowrap shrink-0">' +
      '<label for="ogrSinifFiltre" class="text-[11px] font-bold text-slate-500 uppercase tracking-wide whitespace-nowrap">Sınıf:</label>' +
      '<select id="ogrSinifFiltre" onchange="ogrenciSinifFiltrele(this.value)" class="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold focus:outline-none focus:ring-2 focus:ring-teal-400/40">' + sinifOps + "</select>" +
      '<button type="button" id="ogrFiltreTemizle" onclick="ogrenciFiltreTemizle()" class="rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-teal-600 hover:bg-teal-50 transition-colors whitespace-nowrap">Filtreleri Temizle</button>' +
      '<span id="ogrListeSayac" class="ml-auto sm:ml-1 rounded-full bg-slate-100 text-slate-500 px-2 py-0.5 text-[11px] font-bold whitespace-nowrap" style="font-variant-numeric:tabular-nums">' + esc(sayacMetin) + "</span>" +
    "</div>" +
  "</div>";

  // ── Yeni Öğrenci: varsayılan kapalı accordion (katlaHTML deseni, ui.katla: yonetim-ogrenci-form) ──
  var formIcerik = '<div class="p-4 md:p-5 pt-3">' +
    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
      '<input id="o-ad" placeholder="Ad Soyad (örn. Ayşe Demir)" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
      '<input id="o-sinif" list="dl-sinif" placeholder="Sınıf / Grup (örn. MEZUN SAY 1)" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' + dlSinif +
      /* OGR-NUMARA: opsiyonel öğrenci numarası (string; baştaki sıfır korunur) */
      '<input id="o-numara" inputmode="text" placeholder="Numara (opsiyonel, örn. 001)" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
      /* D61-VELI-TEL: "Öğrenci Telefonu" + tek "Veli Telefonu" (anne/baba ikilisi kaldırıldı) */
      '<input id="o-tel" type="tel" inputmode="tel" aria-label="Öğrenci Telefonu" placeholder="Öğrenci Telefonu" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
      '<input id="o-veli-tel" type="tel" inputmode="tel" aria-label="Veli Telefonu" placeholder="Veli Telefonu" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
      '<button onclick="ogrenciEkle()" class="w-full rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-bold py-2 shadow-sm transition-colors"><i class="fa-solid fa-plus mr-1.5"></i>Öğrenciyi Kaydet</button>' +
    "</div></div>";
  var formKatla = katlaHTML({
    id: "yonetim-ogrenci-form",
    acik: false,
    sinif: "rounded-2xl border border-slate-100 overflow-hidden",
    barSinif: "w-full flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50/60 transition-colors",
    baslik: '<i class="fa-solid fa-plus text-teal-500 mr-1"></i>Yeni Öğrenci',
    baslikSinif: "text-[12px] font-bold text-slate-500 uppercase tracking-wide",
    icerik: formIcerik
  });

  return '<div class="space-y-4">' +
    '<div class="rounded-2xl border border-slate-100 p-4 md:p-5">' +
      // ── Yeni Öğrenci (kapalı accordion) ──
      formKatla +
      // ── Düzenleme formu (koşullu) ──
      duzForm +
      // ── Kayıtlı Öğrenciler ──
      '<h4 class="text-[12px] font-bold text-slate-500 uppercase tracking-wide mt-5 mb-2"><i class="fa-solid fa-list-ul text-teal-500 mr-1"></i>Kayıtlı Öğrenciler</h4>' +
      aracHtml +
      listeHtml +
    "</div></div>";
}

function sinifTab() {
  var siniflar = tumSiniflar();
  if (!ui.sinifAd || siniflar.indexOf(ui.sinifAd) < 0) ui.sinifAd = siniflar[0] || null;

  // ─── Sınıf ekleme alanı ───
  var sinifEkleHtml = '<div class="flex gap-2 mb-3">' +
    '<input id="yeniSinifAd" placeholder="Yeni sınıf adı (örn. 11-B)" class="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-blue-400/40" />' +
    '<button onclick="sinifEkle()" class="rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[12px] font-bold px-4 py-2 shadow-sm transition-colors whitespace-nowrap"><i class="fa-solid fa-plus mr-1"></i>Ekle</button>' +
  '</div>';

  // ─── Sınıf seçici + düzenle + sil ───
  var sinifSecHtml = '<div class="flex items-center gap-2 flex-wrap">' +
    '<label class="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Sınıf:</label>' +
    '<select id="sinifSec" onchange="sinifDegistir(this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold focus:outline-none focus:ring-2 focus:ring-teal-400/40">' +
    siniflar.map(function (s) { return '<option value="' + esc(s) + '"' + (s === ui.sinifAd ? " selected" : "") + ">" + esc(s) + "</option>"; }).join("") + "</select>" +
    '<button onclick="sinifAdiDegistir()" title="Sınıf adını değiştir" class="w-8 h-8 rounded-full text-slate-300 hover:text-amber-500 hover:bg-amber-50 border border-slate-100"><i class="fa-solid fa-pen text-[11px]"></i></button>' +
    '<button onclick="sinifSil()" title="Sınıf programını sil" class="w-8 h-8 rounded-full text-slate-300 hover:text-rose-500 hover:bg-rose-50 border border-slate-100"><i class="fa-solid fa-trash-can text-[11px]"></i></button></div>';

  // ─── Sınıf programı ───
  var prog = "";
  if (ui.sinifAd) {
    /* HAYALET-DERS-YAMASI: sınıf açılınca geçersiz (orphaned) kayıtlar veritabanından silinir. */
    try { sinifHayaletTemizle(ui.sinifAd); } catch (eHayalet) {}
    var program = DB.sinifProg[ui.sinifAd] || [];
    prog = '<div class="rounded-2xl border border-slate-100 p-4 md:p-5">' +
      '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
        '<div><h4 class="text-[14px] font-bold text-slate-900">Sınıf Toplu Ders Programı — ' + esc(ui.sinifAd) + "</h4>" +
        '<p class="text-[11px] text-slate-400 mt-0.5">Bu saatlerde sınıf derste olduğu için öğrencilere birebir ders planlanamaz</p></div>' +
        '<span class="flex items-center gap-3 text-[11px] font-semibold text-slate-500">' +
          '<span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded border border-slate-200 bg-white inline-block"></span> Boş</span>' +
          '<span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-blue-200 border border-blue-300 inline-block"></span> Toplu ders var</span></span></div>' +
      gridTablo("togSinif('" + esc(ui.sinifAd).replace(/'/g, "\'") + "'", program, "sinif", ui.sinifAd) + "</div>"; /* DV-ETIKET-YAMASI */
  } else {
    prog = '<div class="rounded-2xl border border-dashed border-slate-200 flex items-center justify-center text-[12.5px] text-slate-400 py-16 text-center px-6">Henüz sınıf yok.<br>Yukarıdaki alandan yeni sınıf ekleyin.</div>';
  }

  return '<div>' +
    '<div class="flex items-center justify-between gap-3 mb-3 flex-wrap px-1"><h4 class="text-[12px] font-bold text-slate-500 uppercase tracking-wide"><i class="fa-solid fa-calendar-week text-teal-500 mr-1"></i>Sınıf Programı</h4>' + sinifSecHtml + "</div>" +
    sinifEkleHtml +
    prog +
  "</div>";
}
function ogrenciEkle() {
  var ad = $("o-ad").value.trim();
  var sinif = $("o-sinif").value.trim();
  var tel = $("o-tel").value.trim();
  /* D61-VELI-TEL: tek veli telefonu alanı okunur (normalize YOK, aynen saklanır). */
  var veliTel = $("o-veli-tel") ? $("o-veli-tel").value.trim() : "";
  if (!ad) { toast("Öğrenci adı boş olamaz.", "hata"); return; }
  /* OGR-ESLESME: mükerrer kontrolü normalize ad + normalize sınıf (aynı adlı farklı sınıf öğrencisi eklenebilir). */
  var adNorm = ogrAdNorm(ad);
  var sinifNorm = ogrSinifNorm(sinif);
  var varMi = DB.ogrenciler.some(function (o) { return ogrAdNorm(o.ad) === adNorm && ogrSinifNorm(o.sinif) === sinifNorm; });
  if (varMi) { toast("Bu öğrenci zaten kayıtlı (aynı ad ve sınıf).", "uyari"); return; }
  var numara = $("o-numara") ? disListeNumara($("o-numara").value) : "";
  /* OGR-NUMARA: sayısal normal üzerinden çakışma kontrolü ('001' = '1'). */
  var numaraN = numaraNorm(numara);
  if (numaraN && DB.ogrenciler.some(function (o) { return numaraNorm(o.numara) === numaraN; })) { toast("Bu numara başka bir öğrencide kayıtlı.", "uyari"); return; }
  /* D61-VELI-TEL: canonical veliTel + legacy ayna (anneTel = veliTel, babaTel = ""). */
  var yeni = { id: uid(), ad: ad, sinif: sinif, numara: numara, tel: tel, veliTel: veliTel, anneTel: veliTel, babaTel: "" };
  DB.ogrenciler.push(yeni);
  if (sinif && !DB.sinifProg[sinif]) DB.sinifProg[sinif] = [];
  ui.sinifAd = sinif || ui.sinifAd;
  toast("Öğrenci eklendi: " + ad);
  $("o-ad").value = "";
  $("o-sinif").value = "";
  $("o-tel").value = "";
  if ($("o-numara")) $("o-numara").value = ""; /* OGR-NUMARA */
  if ($("o-veli-tel")) $("o-veli-tel").value = ""; /* D61-VELI-TEL */
  renderYonetim(); renderFormDestek();
}
// Öğrenci düzenleme

// Öğrenci düzenleme
function ogrenciDuzenle(id) {
  ui.ogrenciDuzenleId = id;
  renderYonetim();
}
function ogrenciDuzenleIptal() {
  ui.ogrenciDuzenleId = null;
  renderYonetim();
}
function ogrenciGuncelle() {
  var id = ui.ogrenciDuzenleId;
  if (!id) return;
  var mevcut = DB.ogrenciler.find(function(o){return o.id === id;});
  if (!mevcut) return;
  var ad = $("d-ad").value.trim();
  var sinif = $("d-sinif").value.trim();
  var tel = $("d-tel").value.trim();
  /* D61-VELI-TEL: tek veli telefonu yazılır; alan yoksa mevcut değer (veliTel → legacy anne/baba) korunur. */
  var veliTel = $("d-veli-tel") ? $("d-veli-tel").value.trim() : (mevcut.veliTel || mevcut.anneTel || mevcut.babaTel || "");
  if (!ad) { toast("Öğrenci adı boş olamaz.", "hata"); return; }
  /* OGR-ESLESME: mükerrer kontrolü normalize ad + normalize sınıf (aynı adlı farklı sınıf öğrencisi kaydedilebilir). */
  var adNorm = ogrAdNorm(ad);
  var sinifNorm = ogrSinifNorm(sinif);
  var cakisiyor = DB.ogrenciler.some(function(o){ return o.id !== id && ogrAdNorm(o.ad) === adNorm && ogrSinifNorm(o.sinif) === sinifNorm; });
  if (cakisiyor) { toast("Bu isim ve sınıfta başka bir öğrenci zaten var.", "hata"); return; }
  var numara = $("d-numara") ? disListeNumara($("d-numara").value) : (mevcut.numara || "");
  /* OGR-NUMARA: sayısal normal üzerinden çakışma kontrolü ('001' = '1'); kendi numarası çakışma değildir. */
  var numaraN = numaraNorm(numara);
  if (numaraN && DB.ogrenciler.some(function (o) { return o.id !== id && numaraNorm(o.numara) === numaraN; })) { toast("Bu numara başka bir öğrencide kayıtlı.", "hata"); return; }
  var eskiAd = mevcut.ad;
  mevcut.ad = ad;
  mevcut.sinif = sinif;
  mevcut.numara = numara; /* OGR-NUMARA: opsiyonel, string */
  mevcut.tel = tel;
  mevcut.veliTel = veliTel; /* D61-VELI-TEL: canonical alan */
  mevcut.anneTel = veliTel; /* legacy ayna (eski okuyucular + kadro CSV) */
  mevcut.babaTel = "";      /* legacy ayna: tek numara artık baba alanında tutulmaz */
  // Ders kayıtlarındaki öğrenci adını güncelle
  DB.dersler.forEach(function(l){
    if (l.ogrenciAd === eskiAd) l.ogrenciAd = ad;
    if (l.ogrenciId === id) l.ogrenciAd = ad;
  });
  // İsteklerdeki öğrenci adını güncelle
  if (DB.istekler) DB.istekler.forEach(function(r){
    if (r.ogrenciAd === eskiAd) r.ogrenciAd = ad;
    if (r.ogrenciId === id) r.ogrenciAd = ad;
  });
  if (sinif && !DB.sinifProg[sinif]) DB.sinifProg[sinif] = [];
  ui.sinifAd = sinif || ui.sinifAd;
  ui.ogrenciDuzenleId = null;
  toast("Öğrenci güncellendi: " + ad);
  renderYonetim(); renderFormDestek();
}
// Öğrenci düzenleme

// Öğrenci düzenleme
function oSil(id) {
  var o = DB.ogrenciler.find(function (x) { return x.id === id; });
  if (!o) return;
  onayAc({
    baslik: "Öğrenci silinsin mi?",
    metin: "<b>" + esc(o.ad) + "</b> öğrencisi listeden kaldırılacak. Geçmiş ders kayıtları arşivde kalır.",
    onay: "Evet, Sil", tehlikeli: true
  }, function () {
    DB.ogrenciler = DB.ogrenciler.filter(function (x) { return x.id !== id; });
    toast("Öğrenci silindi.");
    yenile();
  });
}
function sinifEkle() {
  var ad = $("yeniSinifAd").value.trim();
  if (!ad) { toast("Sınıf adı boş olamaz.", "hata"); return; }
  if (DB.sinifProg[ad]) { toast("\"" + ad + "\" adında bir sınıf zaten var.", "uyari"); return; }
  DB.sinifProg[ad] = [];
  /* KİMLİK-YAMASI-BÖLGE2: yeni sınıfa kalıcı kimlik (sinifIds) */
  if (!DB.sinifIds || typeof DB.sinifIds !== "object") DB.sinifIds = {};
  if (DB.sinifIds[ad] == null || DB.sinifIds[ad] === "") DB.sinifIds[ad] = kimlikUret("snf", Object.keys(DB.sinifIds).length);
  ui.sinifAd = ad;
  toast("Sınıf eklendi: " + ad);
  renderYonetim(); renderFormDestek();
}
function sinifDegistir(s) { ui.sinifAd = s; renderYonetim(); }
function sinifAdiDegistir() {
  if (!ui.sinifAd) return;
  var eski = ui.sinifAd;
  var yeni = prompt('Sınıf adını değiştirin:', eski);
  if (!yeni || yeni.trim() === '' || yeni.trim() === eski) return;
  yeni = yeni.trim();
  if (DB.sinifProg[yeni]) { toast('"' + yeni + '" adında bir sınıf zaten var.', 'hata'); return; }
  // Sınıf programını taşı
  if (DB.sinifProg[eski]) { DB.sinifProg[yeni] = DB.sinifProg[eski]; delete DB.sinifProg[eski]; }
  /* KİMLİK-YAMASI-BÖLGE2: sınıf kimliği ada değil kayda bağlı — yeniden adlandırmada KORUNUR */
  if (DB.sinifIds && typeof DB.sinifIds === "object") {
    if (DB.sinifIds[eski] != null && DB.sinifIds[eski] !== "" && (DB.sinifIds[yeni] == null || DB.sinifIds[yeni] === "")) DB.sinifIds[yeni] = DB.sinifIds[eski];
    if (yeni !== eski) delete DB.sinifIds[eski];
  }
  // Bu sınıftaki öğrencilerin sınıf bilgisini güncelle
  DB.ogrenciler.forEach(function(o){ if (o.sinif === eski) o.sinif = yeni; });
  // Bu sınıftaki planlanmış derslerin öğrenci sınıf bilgisini güncelle
  DB.dersler.forEach(function(l){
    var o = DB.ogrenciler.find(function(x){return x.id === l.ogrenciId;});
    if (o && o.sinif === yeni) l.sinif = yeni;
  });
  ui.sinifAd = yeni;
  toast('Sınıf adı değiştirildi: ' + eski + ' → ' + yeni);
  yenile();
}
function sinifSil() {
  if (!ui.sinifAd) return;
  var s = ui.sinifAd;
  onayAc({
    baslik: "Sınıf programı silinsin mi?",
    metin: "<b>" + esc(s) + "</b> sınıfının toplu ders programı kaldırılacak. Öğrenciler silinmez.",
    onay: "Evet, Sil", tehlikeli: true
  }, function () {
    delete DB.sinifProg[s];
    /* KİMLİK-YAMASI-BÖLGE2: silinen sınıfın kimliği de arşivden kalkar */
    if (DB.sinifIds) delete DB.sinifIds[s];
    ui.sinifAd = tumSiniflar()[0] || null;
    toast("Sınıf programı silindi.");
    yenile();
  });
}
function togSinif(sinifAd, di, saat) {
  if (cizelgeKilitAktifMi()) { toast("Çizelge kilitli — önce kilidi açın.", "uyari"); return; }
  if (!DB.sinifProg[sinifAd]) DB.sinifProg[sinifAd] = [];
  var key = di + "-" + saat;
  var prog = DB.sinifProg[sinifAd];
  if (prog.indexOf(key) >= 0 && !slotDersKaynagiVarMi(sinifAd, key)) {
    /* HAYALET-DERS-YAMASI: geçersiz kayıt tıklamayla silinir; hücre boş kalır. */
    DB.sinifProg[sinifAd] = prog.filter(function (k) { return k !== key; });
    toast("Geçersiz ders kaydı silindi — hücre artık boş.", "uyari");
    yenile();
    return;
  }
  if (prog.indexOf(key) >= 0) DB.sinifProg[sinifAd] = prog.filter(function (k) { return k !== key; });
  else if (!slotDersKaynagiVarMi(sinifAd, key)) {
    /* HAYALET-DERS-YAMASI: ders adı/öğretmeni olmayan yeni kayıt açılmaz (hayalet üretmez). */
    toast("Sınıf Dersi atamak için Öğretmen Tanımlama çizelgesini kullanın.", "uyari");
    return;
  } else prog.push(key);
  yenile();
}


/* ================================================================
   EXCEL-CSV-YAMASI: Excel uyumlu CSV dışa/içe aktarma (aktif dönem)
   - Teknik karar: SheetJS/dış kütüphane YOK. Sandbox çevrimdışı çalışır;
     UTF-8 BOM + noktalı virgül (;) ayraç + CRLF satır sonu → Türkçe Excel'de
     doğrudan açılır. Serializer/parser küçük ve test edilebilir.
   - Dışa: kadro (GLOBAL, dönem filtresi YOK), dersler-<aktifDonemId> ve
     istekler-<aktifDonemId> (yalnız aktifDonemKayitlari() sonucu —
     başka dönem ASLA girmez).
   - İçe: multi-file atomik upsert; ID-birincil eşleştirme; ada göre
     öğrenci/öğretmen birleştirme YOK; referans/dönem doğrulama satır bazlı;
     hata durumunda DB/localStorage değişmez; başarılı işlem tek saveDB + yenile;
     "Son İçe Aktarmayı Geri Al" oturum-içi snapshot ile tersine çevirir.
   - Bu katman sinifProg/sinifProgDonemler, dönemi damgalama (DONEM-DAMGA),
     dönem seçici (DONEM-SECICI), yedek formatı ve mevcut analiz mantığına DOKUNMAZ.
   ================================================================ */
var CSV_SCHEMA = "yks-csv-v1";
var CSV_SCHEMA_KADRO = "yks-csv-v2"; /* KADRO-KOLON-YAMASI: yalnızca dataset=kadro v2; diğer dataset'ler v1 kalır */
/* TELEFON3-YAMASI: v3 kadro header — telefon;anneTelefon;babaTelefon üst düzey kolonlar (sıra sabittir). Yalnız dataset=kadro. */
var CSV_SCHEMA_KADRO_V3 = "yks-csv-v3";
var CSV_BASLIK_KADRO_V3 = ["schema","dataset","donemId","tip","id","ad","soyad","telefon","anneTelefon","babaTelefon","brans","sinifId","sinifAd","ekAlanlarJson"];
/* v3 ekAlanlarJson'dan ÇIKARILAN anahtarlar — telefona üst düzey kolonlar authoritative; JSON'da tekrar etmez */
var TELEFON3_JSON_CIKAR = ["tel","veliTel","anneTel","babaTel","anneTelefon","babaTelefon"]; /* D61-VELI-TEL: veliTel de üst düzey kolonların yetkisinde (JSON'da tekrar etmez; round-trip normalize ile geri gelir) */
var CSV_SEP = ";";
var CSV_EOL = "\r\n";
var EXCEL_CSV_SNAPSHOT = null; /* son BAŞARILI içe aktarma öncesi DB snapshot (oturum içi) */

/* ---- CSV serializer: quote-aware, UTF-8 BOM + ; + CRLF ---- */

/* ---- EKDERS-OZET-CSV-YAMASI: Ek Ders CSV dışa aktarma (yalnızca export; import ayrı dilim) ----
   Kolon şeması: schema;dataset;donemId;tip;id;... (mevcut yardımcılarla UTF-8 BOM + ; + CRLF).
   ID alanları korunur; isimle eşleştirme/birleştirme YOK. Yalnız aktif dönemin kayıtları girer. */
var CSV_BASLIK_EKDERS = ["schema","dataset","donemId","tip","id","sinif","sinifId","dersId","dersAd","konu","ogretmenId","ogretmenAd","tarih","saat","kod","durum","olusturma","ekAlanlarJson"];
function csvEkDersSatirlari() {
  var donem = aktifDonemId();
  return aktifDonemKayitlari(Array.isArray(DB.ekDersler) ? DB.ekDersler : []).filter(function (l) { return l && l.durum !== "iptal"; }).map(function (l) {
    return [CSV_SCHEMA, "ekders", l.donemId || donem, "ekders", l.id || "", l.sinif || "", sinifId(l.sinif) || "", l.dersId || "", csvDersAd(l.dersId), l.konu || "", l.ogretmenId || "", l.ogretmenAd || "", l.tarih || "", l.saat || "", l.kod || "", l.durum || "", l.olusturma || "", csvEkAlanlar(l)];
  });
}
function csvEkDersIndir() {
  var id = aktifDonemId();
  csvIndir("yks-ek-dersler-" + id + ".csv", CSV_BASLIK_EKDERS, csvEkDersSatirlari());
  toast("Aktif dönem ek ders CSV indirildi ✓ (" + id + ")");
}
function csvHucre(v) {
  var s = (v == null) ? "" : String(v);
  if (s.indexOf('"') !== -1 || s.indexOf(CSV_SEP) !== -1 || s.indexOf("\n") !== -1 || s.indexOf("\r") !== -1) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}
function csvSatir(alanlar) { return alanlar.map(csvHucre).join(CSV_SEP); }
function csvDosya(basliklar, satirlar) {
  var out = "\uFEFF"; /* UTF-8 BOM — Excel TR için şart */
  out += csvSatir(basliklar) + CSV_EOL;
  satirlar.forEach(function (r) { out += csvSatir(r) + CSV_EOL; });
  return out;
}
/* ---- CSV parser: BOM kaldırır, quoted alanları ve çok satırlı alanları okur ---- */
function csvParse(metin) {
  var s = String(metin || "");
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
  var satirlar = [], alan = "", satir = [], i = 0, icindeTirnak = false, c, n;
  for (i = 0; i < s.length; i++) {
    c = s[i];
    if (icindeTirnak) {
      if (c === '"') {
        n = s[i + 1];
        if (n === '"') { alan += '"'; i++; }
        else icindeTirnak = false;
      } else alan += c;
    } else if (c === '"') {
      icindeTirnak = true;
    } else if (c === CSV_SEP) {
      satir.push(alan); alan = "";
    } else if (c === "\r") {
      if (s[i + 1] === "\n") i++;
      satir.push(alan); alan = ""; satirlar.push(satir); satir = [];
    } else if (c === "\n") {
      satir.push(alan); alan = ""; satirlar.push(satir); satir = [];
    } else alan += c;
  }
  /* Dosya sonu: son alan/satır boşsa ekleme yapılmaz (trailing EOL güvenli) */
  if (alan !== "" || satir.length) { satir.push(alan); satirlar.push(satir); }
  return satirlar;
}

/* ---- CSV kolon şemaları (sabit ve tam) ---- */
var CSV_BASLIK_KADRO = ["schema","dataset","donemId","tip","id","ad","brans","sinifId","sinifAd","ekAlanlarJson"];
/* KADRO-KOLON-YAMASI: v2 kadro header — ad;soyad;telefon üst düzey kolonlar (sıra sabittir) */
var CSV_BASLIK_KADRO_V2 = ["schema","dataset","donemId","tip","id","ad","soyad","telefon","brans","sinifId","sinifAd","ekAlanlarJson"];
/* Tam adı ad+soyad'a ayırır: son boşlukla ayrılan kelime = soyad, önceki kısım = ad.
   Boş ad → {ad:"", soyad:""}; tek kelimelik ad → ad dolu, soyad boş. Biçimlendirme YOK (örn. +90 korunur). */
function kadroAdSoyadAyir(tamAd) {
  var s = String(tamAd || "").replace(/\s+/g, " ").trim();
  if (!s) return { ad: "", soyad: "" };
  var i = s.lastIndexOf(" ");
  if (i === -1) return { ad: s, soyad: "" };
  return { ad: s.slice(0, i).trim(), soyad: s.slice(i + 1).trim() };
}
/* DB telefon alanı: ogrenciler[].tel — string olarak korunur (+90, baştaki 0, boşluk, tire silinmez) */
function kadroTelOf(kayit) {
  var t = kayit && kayit.tel;
  return t == null ? "" : String(t);
}
/* TELEFON3-YAMASI: anne/baba telefon okuma yardımcıları — string, normalize YOK */
function kadroAnneTelOf(kayit) { var t = kayit && kayit.anneTel; return t == null ? "" : String(t); }
function kadroBabaTelOf(kayit) { var t = kayit && kayit.babaTel; return t == null ? "" : String(t); }
/* v3 kadro satırları — emission sırası aynen: ogretmen → sinif → ogrenci.
   Öğretmen ve sınıf satırlarında telefon;anneTelefon;babaTelefon BOŞ. Öğrenci satırında
   telefon = o.tel, anneTelefon = o.anneTel, babaTelefon = o.babaTel (string, kayıpsız). */
function kadroV3Satirlari() {
  var satirlar = [];
  DB.ogretmenler.forEach(function (t) {
    var a = kadroAdSoyadAyir(t.ad);
    satirlar.push([CSV_SCHEMA_KADRO_V3,"kadro","","ogretmen", t.id || "", a.ad, a.soyad, "", "", "", t.brans || "", "", "", csvEkAlanlar(t)]);
  });
  Object.keys(DB.sinifIds || {}).forEach(function (ad) {
    satirlar.push([CSV_SCHEMA_KADRO_V3,"kadro","","sinif", DB.sinifIds[ad] || "", ad, "", "", "", "", "", "", ad, "{}"]);
  });
  DB.ogrenciler.forEach(function (o) {
    var a = kadroAdSoyadAyir(o.ad);
    satirlar.push([CSV_SCHEMA_KADRO_V3,"kadro","","ogrenci", o.id || "", a.ad, a.soyad, kadroTelOf(o), kadroAnneTelOf(o), kadroBabaTelOf(o), "", sinifId(o.sinif) || "", o.sinif || "", csvEkAlanlar(o)]);
  });
  return satirlar;
}
var CSV_BASLIK_DERS  = ["schema","dataset","donemId","tip","id","ogrenciId","ogrenciIds","ogrenciAd","ogretmenId","ogretmenAd","dersId","dersAd","konu","tarih","saat","kod","sinif","durum","ekAlanlarJson"];
var CSV_BASLIK_ISTEK = ["schema","dataset","donemId","tip","id","ogrenciId","ogrenciIds","ogrenciAd","ogretmenId","ogretmenAd","dersId","dersAd","konu","tarih","saat","kod","sinif","durum","olusturma","ekAlanlarJson"];
/* ekAlanlarJson içinde KORUNAMAYAN (korumalı) alanlar — geri yüklenmez */
var CSV_KORUMALI_ALANLAR = ["id","donemId","ogrenciId","ogrenciIds","ogretmenId","dersId","sinif","tip"];

function csvEkAlanlar(kayit) {
  var ek = {};
  Object.keys(kayit || {}).forEach(function (k) {
    if (CSV_KORUMALI_ALANLAR.indexOf(k) !== -1) return;
    if (TELEFON3_JSON_CIKAR.indexOf(k) !== -1) return; /* TELEFON3-YAMASI: v3 export JSON'unda telefon alanları tekrar edilmez (diğer sürümlerde de zararsız — üst düzey kolonlar yoksa ekAlanJson tel v1 fallback'i çalışır) */
    ek[k] = kayit[k];
  });
  return JSON.stringify(ek);
}
function csvEkAlanUygula(hedef, ekJson) {
  if (!ekJson) return;
  var ek;
  try { ek = JSON.parse(ekJson); } catch (e) { return; } /* bozuk JSON sessizce yoksayılır */
  if (!ek || typeof ek !== "object") return;
  Object.keys(ek).forEach(function (k) {
    if (CSV_KORUMALI_ALANLAR.indexOf(k) !== -1) return; /* korumalı alanlar uygulanmaz */
    if (ek[k] !== undefined) hedef[k] = ek[k];
  });
}
function csvDersAd(dersId) {
  var D = (typeof DERS === "object" && DERS && DERS[dersId]) ? DERS[dersId] : null;
  return D ? D.ad : "";
}

/* ---- DIŞA AKTARMA ---- */
function csvKayitSatiri(kayit, dataset) {
  var baslik = dataset === "istekler" ? CSV_BASLIK_ISTEK : CSV_BASLIK_DERS;
  var m = {
    schema: CSV_SCHEMA, dataset: dataset, donemId: kayit.donemId || "", tip: dataset === "istekler" ? "istek" : "ders",
    id: kayit.id || "",
    ogrenciId: kayit.ogrenciId || "",
    ogrenciIds: (Array.isArray(kayit.ogrenciIds) ? kayit.ogrenciIds : []).join("|"), /* "|" birleşik ek öğrenci ID'leri */
    ogrenciAd: kayit.ogrenciAd || "",
    ogretmenId: kayit.ogretmenId || "",
    ogretmenAd: kayit.ogretmenAd || "",
    dersId: kayit.dersId || "",
    dersAd: csvDersAd(kayit.dersId),
    konu: kayit.konu || "",
    tarih: kayit.tarih || "",
    saat: kayit.saat || "",
    kod: kayit.kod || "",
    sinif: kayit.sinif || "",
    durum: kayit.durum || "",
    olusturma: kayit.olusturma || ""
  };
  return baslik.map(function (k) {
    if (k === "ekAlanlarJson") return csvEkAlanlar(kayit);
    return m[k] != null ? m[k] : "";
  });
}
function csvAktifDonemKayitSatirlari(dataset) {
  var kaynak = dataset === "istekler" ? DB.istekler : DB.dersler;
  return aktifDonemKayitlari(kaynak).map(function (k) { return csvKayitSatiri(k, dataset); });
}
function csvIndir(dosyaAd, basliklar, satirlar) {
  var blob = new Blob([csvDosya(basliklar, satirlar)], { type: "text/csv;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = dosyaAd;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
}
function csvKadroIndir() {
  /* TELEFON3-YAMASI: dışa aktarma v3 (telefon;anneTelefon;babaTelefon) — v1/v2 içe aktarma KORUNUR */
  csvIndir("yks-kadro-global.csv", CSV_BASLIK_KADRO_V3, kadroV3Satirlari());
  toast("Kadro CSV indirildi ✓ (v3 — tüm öğrenci/öğretmen/sınıf — dönem filtresi yok)");
}
function csvDersIndir() {
  var id = aktifDonemId();
  csvIndir("yks-dersler-" + id + ".csv", CSV_BASLIK_DERS, csvAktifDonemKayitSatirlari("dersler"));
  toast("Aktif dönem ders CSV indirildi ✓ (" + id + ")");
}
function csvIstekIndir() {
  var id = aktifDonemId();
  csvIndir("yks-istekler-" + id + ".csv", CSV_BASLIK_ISTEK, csvAktifDonemKayitSatirlari("istekler"));
  toast("Aktif dönem istek CSV indirildi ✓ (" + id + ")");
}
function csvTumunuIndir() {
  csvKadroIndir(); csvDersIndir(); csvIstekIndir(); csvEkDersIndir(); /* EKDERS-OZET-CSV-YAMASI: ek ders dosyası eklendi */
  toast("4 CSV indirildi ✓ — tarayıcı engellerse ayrı butonları kullanın.", "uyari");
}

/* ---- İÇE AKTARMA (atomik upsert) ----
   1) Tüm dosyaları parse et → 2) tüm satırları doğrula → 3) DB kopyası üzerinde uygula →
   4) her şey başarılıysa DB=copy + TEK saveDB + yenile; aksi hâlde hiçbir şey yazılmaz. */
function csvHata(dataset, satir, kolon, sebep) {
  return { dataset: dataset, satir: satir, kolon: kolon, sebep: sebep };
}
function csvCozDosya(metin, dosyaAdi) {
  var satirlar = csvParse(metin);
  if (!satirlar.length) return { dataset: "", schema: "", baslik: [], veriler: [], hata: csvHata(dosyaAdi, 1, "dosya", "Dosya boş") };
  var baslik = satirlar[0];
  var schema = "", dataset = "";
  /* schema + dataset İÇERİKTEN okunur (dosya adına güvenilmez); schema kolonu yoksa ilk satır veri gibi değerlendirilir */
  if (baslik[0] === "schema" && baslik[1] === "dataset") {
    schema = satirlar[1] ? satirlar[1][0] : "";
    dataset = satirlar[1] ? satirlar[1][1] : "";
    satirlar = satirlar.slice(1);
  } else if (baslik.indexOf("schema") !== -1 && baslik.indexOf("dataset") !== -1) {
    var si = baslik.indexOf("schema"), di = baslik.indexOf("dataset");
    var ilk = satirlar[1] || [];
    schema = ilk[si] || ""; dataset = ilk[di] || "";
  } else {
    return { dataset: "", schema: "", baslik: [], veriler: [], hata: csvHata(dosyaAdi, 1, "başlık", "schema/dataset başlıkları yok") };
  }
  /* KADRO-KOLON-YAMASI: yks-csv-v2 yalnızca kadro için; diğer schema reddedilir (aşağıda dataset kontrolü) */
  if (schema !== CSV_SCHEMA && schema !== CSV_SCHEMA_KADRO && schema !== CSV_SCHEMA_KADRO_V3) return { dataset: dataset, schema: schema, baslik: [], veriler: [], hata: csvHata(dosyaAdi, 1, "schema", "Bilinmeyen schema: " + (schema || "(boş)")) }; /* TELEFON3-YAMASI: v3 kabul */
  var veriler = satirlar.map(function (r) {
    var o = {};
    baslik.forEach(function (k, i) { o[k] = r[i] != null ? r[i] : ""; });
    return o;
  });
  return { dataset: dataset, schema: schema, baslik: baslik, veriler: veriler };
}
function csvIdVarmi(db, id) {
  if (!id) return "";
  if (db.ogrenciler.some(function (x) { return x.id === id; })) return "ogrenci";
  if (db.ogretmenler.some(function (x) { return x.id === id; })) return "ogretmen";
  return "";
}
function csvImportUygula(dosyalar) {
  /* dosyalar: [{ad, metin}] — hepsi birlikte doğrulanır; tek işlem uygulanır */
  var hatalar = [], cozulen = [];
  dosyalar.forEach(function (d) {
    var c = csvCozDosya(d.metin, d.ad);
    if (c.hata) { hatalar.push(c.hata); return; }
    if (c.dataset === "sinifProg") { hatalar.push(csvHata(d.ad, 1, "dataset", "sinifProg dataset'i genel içe aktarmada desteklenmez — Sınıf Programı CSV İçe Aktar butonunu kullanın")); return; }
    if (["kadro", "dersler", "istekler"].indexOf(c.dataset) === -1) { hatalar.push(csvHata(d.ad, 1, "dataset", "Bilinmeyen dataset: " + c.dataset)); return; }
    /* KADRO-KOLON-YAMASI: v2 şema YALNIZ kadro CSV'sinde geçerli */
    if ((c.schema === CSV_SCHEMA_KADRO || c.schema === CSV_SCHEMA_KADRO_V3) && c.dataset !== "kadro") { hatalar.push(csvHata(d.ad, 1, "schema", "yks-csv-v2/v3 yalnızca dataset=kadro için kullanılabilir")); return; } /* TELEFON3-YAMASI */
    cozulen.push(c);
  });
  if (hatalar.length) return { ok: false, hatalar: hatalar };

  /* Kural: kadro dosyası önce uygulanmış gibi doğrulanır */
  var siralama = cozulen.slice().sort(function (a, b) {
    var r = { kadro: 0, dersler: 1, istekler: 2 };
    return r[a.dataset] - r[b.dataset];
  });
  var kadroVar = cozulen.some(function (c) { return c.dataset === "kadro"; });
  var dersVar = cozulen.some(function (c) { return c.dataset === "dersler"; });
  var istekVar = cozulen.some(function (c) { return c.dataset === "istekler"; });
  if (dersVar && !kadroVar) { /* referans kontrolü mevcut kadroyla da yapılabilir; kadro opsiyonel */
    kadroVar = false;
  }

  /* Derin kopya üzerinde çalış */
  var kopya = JSON.parse(JSON.stringify(DB));
  var uretilen = 0, guncellenen = 0, eklenen = 0;
  var hedefDonem = aktifDonemId();

  /* ---- 1) KADRO (önce) ---- */
  cozulen.filter(function (c) { return c.dataset === "kadro"; }).forEach(function (c) {
    /* KADRO-KOLON-YAMASI: v2 → ad/soyad üst düzey + telefon authoritative; v1 → tam ad + ekAlanlarJson.tel fallback */
    var v2 = c.schema === CSV_SCHEMA_KADRO;
    var v3 = c.schema === CSV_SCHEMA_KADRO_V3; /* TELEFON3-YAMASI */
    var kadroAdBirlesik = function (vv) { return v2 ? (String(vv.ad || "") + " " + String(vv.soyad || "")).trim() : (vv.ad || ""); };
    var goren = {}; /* aynı dosya içinde yinelenen ID kontrolü */
    c.veriler.forEach(function (v, idx) {
      var sn = idx + 2; /* 1 = başlık */
      var tip = v.tip, id = (v.id || "").trim();
      if (["ogrenci", "ogretmen", "sinif"].indexOf(tip) === -1) { hatalar.push(csvHata("kadro", sn, "tip", "Bilinmeyen tip: " + tip)); return; }
      if (!id) {
        /* Eksik ID üretimi (UPSERT-1.5): öğrenci/öğretmen → kimlikUret + benzersiz savunması;
           sınıf → ada göre mevcut sınıfa bağlan, yoksa kadroSnfId ile üret (deterministik) */
        if (tip === "sinif") {
          var _snfAd = (v.ad || v.sinifAd || "").trim();
          var _snfMevcut = kopya.sinifIds[_snfAd];
          if (_snfMevcut != null && _snfMevcut !== "") id = _snfMevcut;
          else { id = (typeof kadroSnfId === "function" ? kadroSnfId(_snfAd) : ("ks-snf-" + _snfAd)); uretilen++; }
        } else if (tip === "ogrenci" || tip === "ogretmen") {
          var _aday = kimlikUret("ogr", tip === "ogrenci" ? kopya.ogrenciler.length : kopya.ogretmenler.length);
          var _n = 2;
          var _cak = function (h) { return kopya.ogrenciler.some(function (x) { return x.id === h; }) || kopya.ogretmenler.some(function (x) { return x.id === h; }); };
          while (_cak(_aday)) _aday = kimlikUret("ogr", 9999) + "-" + (_n++);
          id = _aday;
          uretilen++;
        } else { hatalar.push(csvHata("kadro", sn, "id", "ID boş")); return; }
      }
      var donem = (v.donemId || "").trim();
      if (donem && donem !== hedefDonem && tip !== "sinif") { hatalar.push(csvHata("kadro", sn, "donemId", "Kadro satırı farklı dönem ID'si taşıyor")); return; }
      if (tip === "ogrenci") {
        if (goren[id]) { hatalar.push(csvHata("kadro", sn, "id", "Yinelenen ID: " + id)); return; }
        goren[id] = 1;
        var mevcut = kopya.ogrenciler.find(function (x) { return x.id === id; });
        if (mevcut) {
          var eskiO = Object.assign({}, mevcut);
          mevcut.ad = kadroAdBirlesik(v); mevcut.sinif = v.sinifAd || mevcut.sinif;
          csvEkAlanUygula(mevcut, v.ekAlanlarJson);
          if (v2) mevcut.tel = String(v.telefon == null ? "" : v.telefon); /* v2: üst düzey telefon AUTHORITATIVE */
          /* TELEFON3-YAMASI: v3 — telefon;anneTelefon;babaTelefon AUTHORITATIVE (boş kolon → bilinçli ""); v1/v2 anne/baba KORUNUR */
          if (v3) {
            mevcut.tel = String(v.telefon == null ? "" : v.telefon);
            mevcut.anneTel = String(v.anneTelefon == null ? "" : v.anneTelefon);
            mevcut.babaTel = String(v.babaTelefon == null ? "" : v.babaTelefon);
          }
          guncellenen++;
        } else {
          kopya.ogrenciler.push({ id: id, ad: kadroAdBirlesik(v), sinif: v.sinifAd || "", tel: v2 ? String(v.telefon == null ? "" : v.telefon) : "" });
          csvEkAlanUygula(kopya.ogrenciler[kopya.ogrenciler.length - 1], v.ekAlanlarJson);
          if (v2) kopya.ogrenciler[kopya.ogrenciler.length - 1].tel = String(v.telefon == null ? "" : v.telefon); /* v2 authoritative */
          /* TELEFON3-YAMASI: v3 — üç telefon alanı üst düzey kolonlardan; v1/v2'de anne/baba "" başlar */
          if (v3) {
            kopya.ogrenciler[kopya.ogrenciler.length - 1].tel = String(v.telefon == null ? "" : v.telefon);
            kopya.ogrenciler[kopya.ogrenciler.length - 1].anneTel = String(v.anneTelefon == null ? "" : v.anneTelefon);
            kopya.ogrenciler[kopya.ogrenciler.length - 1].babaTel = String(v.babaTelefon == null ? "" : v.babaTelefon);
          } else {
            kopya.ogrenciler[kopya.ogrenciler.length - 1].anneTel = "";
            kopya.ogrenciler[kopya.ogrenciler.length - 1].babaTel = "";
          }
          eklenen++;
        }
      } else if (tip === "ogretmen") {
        if (goren[id]) { hatalar.push(csvHata("kadro", sn, "id", "Yinelenen ID: " + id)); return; }
        goren[id] = 1;
        var mevcutT = kopya.ogretmenler.find(function (x) { return x.id === id; });
        if (mevcutT) {
          mevcutT.ad = kadroAdBirlesik(v); mevcutT.brans = v.brans || mevcutT.brans;
          csvEkAlanUygula(mevcutT, v.ekAlanlarJson);
          guncellenen++;
        } else {
          kopya.ogretmenler.push({ id: id, ad: kadroAdBirlesik(v), brans: v.brans || "", avail: { sinif: {}, musait: [] } });
          csvEkAlanUygula(kopya.ogretmenler[kopya.ogretmenler.length - 1], v.ekAlanlarJson);
          eklenen++;
        }
      } else { /* sinif */
        var ad = v.ad || v.sinifAd || "";
        if (!ad) { hatalar.push(csvHata("kadro", sn, "ad", "Sınıf adı boş")); return; }
        var mevcutS = kopya.sinifIds[ad];
        if (mevcutS == null || mevcutS === "") {
          kopya.sinifIds[ad] = id || (typeof kadroSnfId === "function" ? kadroSnfId(ad) : ("ks-snf-" + ad));
          if (!kopya.sinifProg[ad]) kopya.sinifProg[ad] = [];
          eklenen++;
        } else guncellenen++;
      }
    });
  });
  /* Kadro upsERT sonrası ID seti (referans doğrulaması bu set üzerinden) */
  var ogrSet = {}, ortSet = {};
  kopya.ogrenciler.forEach(function (o) { if (o.id) ogrSet[o.id] = 1; });
  kopya.ogretmenler.forEach(function (t) { if (t.id) ortSet[t.id] = 1; });

  /* ---- 2) DERSLER / ISTEKLER (aktif dönem zorunlu) ---- */
  cozulen.filter(function (c) { return c.dataset === "dersler" || c.dataset === "istekler"; }).forEach(function (c) {
    var isDers = c.dataset === "dersler";
    var hedefListe = isDers ? kopya.dersler : kopya.istekler;
    var goren = {};
    c.veriler.forEach(function (v, idx) {
      var sn = idx + 2;
      var id = (v.id || "").trim();
      /* donemId ZORUNLU ve aktif dönem — sessizce düzeltilmez */
      var dn = (v.donemId || "").trim();
      if (!dn) { hatalar.push(csvHata(c.dataset, sn, "donemId", "donemId boş (zorunlu)")); return; }
      if (dn !== hedefDonem) { hatalar.push(csvHata(c.dataset, sn, "donemId", "donemId aktif dönemle uyuşmuyor (" + dn + " ≠ " + hedefDonem + ")")); return; }
      if (goren[id]) { hatalar.push(csvHata(c.dataset, sn, "id", "Yinelenen ID: " + id)); return; }
      goren[id] = 1;
      /* Referans doğrulama: ada göre tahmin YOK; eksik referans → satır reddedilir */
      var ogrId = (v.ogrenciId || "").trim();
      if (!ogrId || !ogrSet[ogrId]) { hatalar.push(csvHata(c.dataset, sn, "ogrenciId", "Bilinmeyen öğrenci ID: " + (ogrId || "(boş)"))); return; }
      var ekIds = (v.ogrenciIds || "").split("|").map(function (s) { return s.trim(); }).filter(function (s) { return s; });
      for (var e = 0; e < ekIds.length; e++) if (!ogrSet[ekIds[e]]) { hatalar.push(csvHata(c.dataset, sn, "ogrenciIds", "Bilinmeyen öğrenci ID: " + ekIds[e])); return; }
      var ortId = (v.ogretmenId || "").trim();
      /* istek kayıtlarında ogretmenId alanı yok — yalnız derslerde zorunlu; doluysa yine doğrulanır */
      if (isDers && (!ortId || !ortSet[ortId])) { hatalar.push(csvHata(c.dataset, sn, "ogretmenId", "Bilinmeyen öğretmen ID: " + (ortId || "(boş)"))); return; }
      if (!isDers && ortId && !ortSet[ortId]) { hatalar.push(csvHata(c.dataset, sn, "ogretmenId", "Bilinmeyen öğretmen ID: " + ortId)); return; }
      var snf = (v.sinif || "").trim();
      if (snf && !(kopya.sinifIds && kopya.sinifIds[snf] != null)) { hatalar.push(csvHata(c.dataset, sn, "sinif", "Bilinmeyen sınıf: " + snf)); return; }
      /* dersId doğrulaması: DERS tanımı mevcutsa ve değer bilinmiyorsa satır reddedilir (sessiz değişim yok) */
      var dersK = (v.dersId || "").trim();
      if (typeof DERS === "object" && DERS && Object.keys(DERS).length && !DERS[dersK]) { hatalar.push(c.dataset === "dersler" ? csvHata(c.dataset, sn, "dersId", "Bilinmeyen ders tanımı: " + (dersK || "(boş)")) : csvHata(c.dataset, sn, "dersId", "Bilinmeyen ders tanımı: " + (dersK || "(boş)"))); return; }
      /* E2-BOZUK-TARIH: ders satırında tarih zorunlu ve YYYY-AA-GG olmalı; istek satırında doluysa aynı kural.
         Hatalı satır TÜM dosyayı reddettirir (atomik içe aktarma) — hiçbir veri yazılmaz, toast ile bildirilir. */
      var csvTarih = String(v.tarih == null ? "" : v.tarih).trim();
      if (isDers && !csvTarih) { hatalar.push(csvHata(c.dataset, sn, "tarih", "Tarih boş (beklenen YYYY-AA-GG)")); return; }
      if (csvTarih && !tarihKeyGecerli(csvTarih)) { hatalar.push(csvHata(c.dataset, sn, "tarih", "Geçersiz tarih: " + csvTarih + " (beklenen YYYY-AA-GG)")); return; }

      /* Upsert: mevcut kaydın donemId'si ASLA değiştirilmez; farklı dönem → satır reddedilir */
      var mevcutKayit = id ? hedefListe.find(function (x) { return x.id === id; }) : null;
      if (mevcutKayit) {
        if ((mevcutKayit.donemId || DONEM_ILK_ID) !== hedefDonem) {
          hatalar.push(csvHata(c.dataset, sn, "id", "Aynı ID başka döneme ait (donemId değiştirilemez)"));
          return;
        }
        mevcutKayit.ogrenciId = ogrId;
        if (ekIds.length) mevcutKayit.ogrenciIds = ekIds; else delete mevcutKayit.ogrenciIds;
        mevcutKayit.ogrenciAd = v.ogrenciAd || mevcutKayit.ogrenciAd;
        mevcutKayit.ogretmenId = ortId;
        mevcutKayit.ogretmenAd = v.ogretmenAd || mevcutKayit.ogretmenAd;
        mevcutKayit.dersId = dersK;
        mevcutKayit.dersAd = csvDersAd(dersK);
        mevcutKayit.konu = v.konu;
        mevcutKayit.durum = v.durum || mevcutKayit.durum;
        if (isDers) {
          mevcutKayit.tarih = v.tarih; mevcutKayit.saat = v.saat; mevcutKayit.kod = v.kod;
        } else {
          mevcutKayit.olusturma = v.olusturma || mevcutKayit.olusturma;
          if (v.tarih) mevcutKayit.tarih = v.tarih;
          if (v.saat) mevcutKayit.saat = v.saat;
        }
        csvEkAlanUygula(mevcutKayit, v.ekAlanlarJson);
        guncellenen++;
      } else {
        /* yeni kayıt: eksik ID üretimi mevcut helper'larla */
        if (!id) {
          id = kimlikUret(isDers ? "ders" : "ist", hedefListe.length);
          /* çakışma savunması (benzersiz() deseni) */
          var n2 = 2, aday = id;
          var cak = function (h) { return hedefListe.some(function (x) { return x.id === h; }); };
          while (cak(aday)) aday = id + "-" + (n2++);
          id = aday;
          uretilen++;
        }
        var yeni = { id: id, donemId: hedefDonem, ogrenciId: ogrId, ogrenciAd: v.ogrenciAd || "", ogretmenId: ortId || "", ogretmenAd: v.ogretmenAd || "", dersId: dersK, dersAd: csvDersAd(dersK), konu: v.konu, durum: v.durum || "bekliyor" };
        if (isDers && !ortId) { /* ders için ogretmenId zaten zorunlu — buraya gelmez */ }
        if (ekIds.length) yeni.ogrenciIds = ekIds;
        if (isDers) { yeni.tarih = v.tarih; yeni.saat = v.saat; yeni.kod = v.kod; yeni.olusturma = v.olusturma || todayKey(); }
        else { yeni.olusturma = v.olusturma || todayKey(); }
        csvEkAlanUygula(yeni, v.ekAlanlarJson);
        hedefListe.push(yeni);
        eklenen++;
      }
    });
  });

  if (hatalar.length) {
    return { ok: false, hatalar: hatalar, uretilen: 0 };
  }
  return { ok: true, kopya: kopya, eklenen: eklenen, guncellenen: guncellenen, uretilen: uretilen, kadroVar: kadroVar, dersVar: dersVar, istekVar: istekVar };
}
function csvDosyalarOku(input, cb) {
  var files = input && input.files ? Array.prototype.slice.call(input.files) : [];
  input.value = "";
  if (!files.length) { toast("Dosya seçilmedi.", "uyari"); return; }
  var okunanlar = [], kalan = files.length;
  files.forEach(function (f) {
    var r = new FileReader();
    r.onload = function () {
      okunanlar.push({ ad: f.name || "dosya", metin: String(r.result || "") });
      kalan--;
      if (kalan === 0) cb(okunanlar);
    };
    r.onerror = function () { kalan--; if (kalan === 0) cb(okunanlar.length ? okunanlar : [{ ad: f.name || "dosya", metin: "", hata: true }]); };
    r.readAsText(f, "utf-8");
  });
}
/* ---- CSV KURU ÇALIŞTIRMA (dry-run): dosya YAZILMADAN önce satır + hata sayısı gösterilir.
   csvImportUygula() zaten DB kopyası üzerinde çalışır ve hiçbir şey yazmaz; bu yüzden
   aynı sonuç önizleme olarak kullanılır. Kullanıcı onaylayınca tek işlem uygulanır. */
function csvSatirSayisi(dosyalar) {
  var n = 0;
  (dosyalar || []).forEach(function (d) {
    var s = csvParse(String((d && d.metin) || ""));
    n += Math.max(0, s.length - 1); /* ilk satır başlık (schema satırı da başlık sayılır) */
  });
  return n;
}
function csvOnizlemeMetni(sonuc, okunan) {
  var satir = "<b>" + okunan + " satır okundu</b> · ";
  if (!sonuc.ok) {
    var hatalar = sonuc.hatalar || [];
    var ilk = hatalar.slice(0, 3).map(function (h) {
      return esc("[" + h.dataset + " satır " + h.satir + (h.kolon ? " · " + h.kolon : "") + "] " + h.sebep);
    }).join("<br>");
    return satir + "<b>" + hatalar.length + " hata</b> — hiçbir değişiklik yapılmadı." + (ilk ? "<br>" + ilk : "");
  }
  return satir + "<b>0 hata</b><br>Eklenecek: " + (sonuc.eklenen || 0) + " · Güncellenecek: " + (sonuc.guncellenen || 0) +
    (sonuc.uretilen ? " · Yeni ID: " + sonuc.uretilen : "") + ". Onaylarsanız uygulanır.";
}
function csvImportTetik(input) {
  csvDosyalarOku(input, function (dosyalar) {
    var okunan = csvSatirSayisi(dosyalar);
    var sonuc = csvImportUygula(dosyalar);
    if (!sonuc.ok) {
      var mesaj = okunan + " satır okundu · " + ((sonuc.hatalar || []).length) + " hata — İçe aktarma REDDEDİLDİ, hiçbir değişiklik yapılmadı.";
      if (sonuc.hatalar && sonuc.hatalar.length) {
        mesaj += " İlk hatalar: " + sonuc.hatalar.slice(0, 4).map(function (h) {
          return "[" + h.dataset + " satır " + h.satir + (h.kolon ? " · " + h.kolon : "") + "] " + h.sebep;
        }).join(" | ");
      }
      toast(mesaj, "hata");
      if ($("csvMesaj")) $("csvMesaj").innerHTML = '<span class="text-rose-600 font-bold">' + esc(mesaj) + "</span>";
      return; /* snapshot TEMİZLENMEZ — başarılı işlem olmadan geri al butonu çıkmaz */
    }
    /* KURU ÇALIŞTIRMA bitti (yazım YOK): onay modalında önizleme göster, onayda uygula */
    var uygula = function () {
      /* Başarılı: snapshot'ı AL, DB'yi değiştir, TEK saveDB + yenile */
      EXCEL_CSV_SNAPSHOT = JSON.stringify(DB);
      DB = sonuc.kopya;
      saveDB();
      yenile();
      var ozet = "İçe aktarma tamamlandı ✓ — eklenen: " + sonuc.eklenen + ", güncellenen: " + sonuc.guncellenen + (sonuc.uretilen ? ", üretilen yeni ID: " + sonuc.uretilen : "");
      toast(ozet);
      if ($("csvMesaj")) $("csvMesaj").innerHTML = '<span class="text-teal-600 font-bold">' + esc(ozet) + "</span>";
      if ($("csvGeriBtn")) $("csvGeriBtn").classList.remove("hidden");
    };
    var onizleme = csvOnizlemeMetni(sonuc, okunan);
    if (typeof onayAc === "function" && $("onayModal")) {
      if ($("csvMesaj")) $("csvMesaj").innerHTML = '<span class="text-slate-600 font-bold">Kuru çalıştırma: ' + esc(okunan + " satır okundu, hata yok — onay bekleniyor.") + "</span>";
      onayAc({ baslik: "CSV içe aktarma önizlemesi", metin: onizleme, onay: "İçe aktar" }, uygula);
      return;
    }
    uygula(); /* mini-DOM / modal yok: doğrudan uygula */
  });
}
function csvGeriAl() {
  if (!EXCEL_CSV_SNAPSHOT) { toast("Geri alınacak içe aktarma yok.", "uyari"); return; }
  DB = JSON.parse(EXCEL_CSV_SNAPSHOT);
  EXCEL_CSV_SNAPSHOT = null;
  saveDB();
  yenile();
  toast("Son içe aktarma geri alındı ✓");
  if ($("csvGeriBtn")) $("csvGeriBtn").classList.add("hidden");
}

/* ---- Yönetim arayüzü: Excel / CSV Veri Yönetimi kartı ---- */
function csvYonetimKartHTML() {
  return katlaHTML({
    id: "ayar-excel-csv",
    kartId: "csvYonetimKart",
    baslik: "Excel / CSV Veri Yönetimi",
    baslikSinif: "text-[14px] font-bold text-slate-900 whitespace-nowrap",
    ikon: "fa-solid fa-file-csv",
    ikonSinif: "w-9 h-9 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center text-[15px] shrink-0",
    acik: false,
    sinif: "self-start rounded-2xl border border-teal-100 bg-teal-50/40 p-5 mt-4",
    barSinif: "w-full flex items-center justify-between gap-3 text-left rounded-xl -mx-1 px-1 py-0.5 hover:bg-white/60 transition-colors",
    icerik: '<p class="text-[11.5px] text-slate-500 mt-3 leading-relaxed">Kadro dosyası <b>globaldir</b> (dönem filtresi yok); ders ve istek dosyaları <b>yalnızca aktif dönemi</b> içerir. CSV dosyaları UTF-8 BOM + noktalı virgül ile Excel\'de doğrudan açılır. İçe aktarma atomiktir: herhangi bir hata varsa hiçbir veri değişmez.</p>' +
      '<div class="flex flex-wrap gap-2 mt-3">' +
        '<button onclick="csvTumunuIndir()" class="rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm transition-colors"><i class="fa-solid fa-download mr-1"></i>Tüm CSV\'leri İndir</button>' +
        '<button onclick="csvKadroIndir()" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-users mr-1"></i>Kadro CSV İndir</button>' +
        '<button onclick="csvDersIndir()" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-calendar-days mr-1"></i>Aktif Dersleri CSV İndir</button>' +
        '<button onclick="csvIstekIndir()" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-inbox mr-1"></i>Aktif İstekleri CSV İndir</button>' +
        '<button onclick="csvEkDersIndir()" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-clipboard-list mr-1"></i>Aktif Ek Dersleri CSV İndir</button>' + /* EKDERS-OZET-CSV-YAMASI */
        '<button onclick="sinifProgCsvIndir()" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-table-cells mr-1"></i>Aktif Sınıf Programı CSV İndir</button>' +
      "</div>" +
      '<div class="flex flex-wrap items-center gap-2 mt-3">' +
        '<input id="csvDosyaInput" type="file" accept=".csv,text/csv" multiple class="hidden" onchange="csvImportTetik(this)" />' +
        '<button onclick="document.getElementById(\'csvDosyaInput\').click()" class="rounded-full border-2 border-teal-200 text-teal-600 hover:bg-teal-50 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-file-import mr-1"></i>CSV İçe Aktar</button>' +
        '<input id="sinifProgCsvInput" type="file" accept=".csv,text/csv" class="hidden" onchange="sinifProgCsvImportTetik(this)" />' +
        '<button onclick="document.getElementById(\'sinifProgCsvInput\').click()" title="Yalnız aktif dönemin sınıf programı (dataset=sinifProg)" class="rounded-full border-2 border-teal-200 text-teal-600 hover:bg-teal-50 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-table-cells mr-1"></i>Sınıf Programı CSV İçe Aktar</button>' +
        '<button id="csvGeriBtn" onclick="csvGeriAl()" class="hidden rounded-full border-2 border-rose-200 text-rose-500 hover:bg-rose-50 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-rotate-left mr-1"></i>Son İçe Aktarmayı Geri Al</button>' +
      "</div>" +
      '<div id="csvMesaj" class="text-[11.5px] text-slate-500 mt-2"></div>'
  });
}

/* ---- AYLIK-EXCEL-RAPORU: ay bazlı 4 sayfalık .xlsx dışa aktarma (SheetJS — index.html:22 CDN) ----
   - Ay listesi TEK kaynaktan türetilir: DB.dersler + DB.ekDersler tarihleri (YYYY-MM), yeniden eskiye.
   - Dönem filtresi ZORUNLU: aktifDonemKayitlari() — başka dönemin kaydı rapora GİRMEZ.
   - "iptal" kayıtlar hiçbir sayfaya yazılmaz (Ek Ders CSV'siyle aynı kural — csvEkDersSatirlari).
   - Sayfalar: Özet · Öğretmen-Branş · Öğrenci · Ek Ders.
   - "Saat" = kayıt sayısı (1 kayıt = 1 ders saati = 40 dk); uygulamanın mevcut sözleşmesi. */
function aylikAylarGetir() {
  var aySet = {};
  function tara(liste) {
    if (!Array.isArray(liste)) return;
    liste.forEach(function (l) {
      if (!l || typeof l !== "object") return;
      var t = String(l.tarih || "");
      if (t.length < 7) return;
      var ay = t.slice(0, 7);
      var yil = parseInt(ay.slice(0, 4), 10);
      var ayNo = parseInt(ay.slice(5, 7), 10);
      if (!/^\d{4}-\d{2}$/.test(ay) || !(yil >= 1900 && yil <= 2999) || !(ayNo >= 1 && ayNo <= 12)) return;
      aySet[ay] = 1;
    });
  }
  tara(DB.dersler);
  tara(Array.isArray(DB.ekDersler) ? DB.ekDersler : []);
  return Object.keys(aySet).sort().reverse().map(function (ay) {
    var ayNo = parseInt(ay.slice(5, 7), 10);
    return { ay: ay, etiket: (AYLAR[ayNo - 1] || ay) + " " + ay.slice(0, 4) };
  });
}
function aylikExcelKartHTML() {
  return katlaHTML({
    id: "ayar-aylik-excel",
    kartId: "aylikExcelKart",
    baslik: "📊 Aylık Excel Raporu",
    baslikSinif: "text-[14px] font-bold text-slate-900 whitespace-nowrap",
    ikon: "fa-solid fa-file-excel",
    ikonSinif: "w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-[15px] shrink-0",
    acik: false,
    sinif: "self-start rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 mt-4",
    barSinif: "w-full flex items-center justify-between gap-3 text-left rounded-xl -mx-1 px-1 py-0.5 hover:bg-white/60 transition-colors",
    icerik: '<p class="text-[11.5px] text-slate-500 mt-3 leading-relaxed">Tüm ayları ve branşları kapsayan detaylı Excel raporu.</p>' +
      '<div class="flex flex-wrap items-center gap-2 mt-3">' +
        '<button onclick="aylikExcelIndir()" class="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm transition-colors">📥 Tüm Raporu İndir (Excel)</button>' +
      "</div>" +
      '<p class="text-[11px] text-slate-400 mt-2"><i class="fa-solid fa-circle-info mr-1"></i>8 sayfa: Genel Özet · Birebir (Çapraz Tablo / Öğrenci / Öğretmen) · Ek Ders (Çapraz Tablo / Sınıf / Öğretmen) · Öğretmen Doluluk Oranları (aylık kırılım). İptal edilen dersler toplamlara girmez.</p>'
  });
}
function aylikExcelIndir() {
  /* P1-LAZY: xlsx (942 KB) yalnız bu butona basıldığında yüklenir; yüklenince fonksiyon
     kendini tekrar çağırır ve aynı senkron akış aynen koşar. */
  if (typeof XLSX === "undefined") {
    __libYukle("xlsx").then(aylikExcelIndir).catch(function () { toast("Excel kütüphanesi yüklenemedi, internet bağlantınızı kontrol edin.", "hata"); });
    return;
  }

  /* Tek kaynak: aktif dönem. İptaller hiçbir toplama girmez; Genel Özet'te ayrı satırda sayılır. */
  var birebirTum = aktifDonemKayitlari(DB.dersler).filter(function (l) { return l && typeof l === "object"; });
  var ekTum = aktifDonemKayitlari(Array.isArray(DB.ekDersler) ? DB.ekDersler : []).filter(function (l) { return l && typeof l === "object"; });
  var birebir = birebirTum.filter(function (l) { return l.durum !== "iptal"; });
  var ekler = ekTum.filter(function (l) { return l.durum !== "iptal"; });
  var birebirIptal = birebirTum.length - birebir.length;
  var ekIptal = ekTum.length - ekler.length;

  /* Çapraz tablo sütunları: kayıtlı tüm aylar (global), eskiden yeniye */
  var tumAylar = aylikAylarGetir().map(function (a) { return a.ay; }).sort();

  function dersAdi(dersId) {
    var D = DERS[dersId];
    return D ? D.ad : (dersId || "Bilinmiyor");
  }
  function tamamlananSayi(liste) {
    return liste.filter(function (l) { return l.durum === "tamamlandi"; }).length;
  }
  function ayAdi(ay) {
    var n = parseInt(String(ay).slice(5, 7), 10);
    return (AYLAR[n - 1] || ay) + " " + String(ay).slice(0, 4);
  }
  function sutunHarf(n) {
    var s = "";
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  /* Branşları DERSLER sırasına göre dizer; tanınmayan ders adları sona (alfabetik) düşer. */
  function dersSirala(adlar) {
    var sira = {};
    DERSLER.forEach(function (d, i) { sira[d.ad] = i; });
    return adlar.slice().sort(function (a, b) {
      var ia = sira[a] == null ? 999 : sira[a];
      var ib = sira[b] == null ? 999 : sira[b];
      return ia - ib || a.localeCompare(b, "tr");
    });
  }
  /* Sayfa kurucu: !cols + başlık autofilter + başlık biçimi (koyu mavi zemin / beyaz kalın yazı). */
  function sayfaKur(rows, cols) {
    var ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = cols;
    ws["!autofilter"] = { ref: "A1:" + sutunHarf(cols.length) + "1" };
    for (var c = 0; c < cols.length; c++) {
      var adres = XLSX.utils.encode_cell({ r: 0, c: c });
      if (ws[adres]) ws[adres].s = { font: { bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "1F4E79" } }, alignment: { horizontal: "center" } };
    }
    return ws;
  }
  function toplamSatiriKalın(ws, satirIdx, kolonSayisi) {
    if (satirIdx < 0) return;
    for (var c = 0; c < kolonSayisi; c++) {
      var adres = XLSX.utils.encode_cell({ r: satirIdx, c: c });
      if (ws[adres]) ws[adres].s = { font: { bold: true } };
    }
  }
  function caprazCols(kolonSayisi) {
    var cols = [{ wch: 20 }];
    for (var i = 0; i < kolonSayisi - 2; i++) cols.push({ wch: 15 });
    cols.push({ wch: 12 });
    return cols;
  }
  /* Çapraz tablo: Branş × Ay (+ TOPLAM) — tüm branşlar sabit sırada, altta TOPLAM satırı. */
  function caprazSatirlar(liste) {
    var didler = DERSLER.map(function (d) { return d.id; });
    var bilinmeyen = {};
    liste.forEach(function (l) { if (didler.indexOf(l.dersId) < 0) bilinmeyen[l.dersId || ""] = 1; });
    Object.keys(bilinmeyen).forEach(function (k) { didler.push(k || ""); });
    var hucre = {};
    liste.forEach(function (l) {
      var k = (l.dersId || "") + "|" + String(l.tarih || "").slice(0, 7);
      hucre[k] = (hucre[k] || 0) + 1;
    });
    var baslik = ["Branş"].concat(tumAylar.map(ayAdi)).concat(["TOPLAM"]);
    var satirlar = [baslik];
    var ayToplam = tumAylar.map(function () { return 0; });
    var genel = 0;
    didler.forEach(function (did) {
      var satir = [dersAdi(did)];
      var satirToplam = 0;
      tumAylar.forEach(function (ay, i) {
        var n = hucre[(did || "") + "|" + ay] || 0;
        satir.push(n); satirToplam += n; ayToplam[i] += n;
      });
      satir.push(satirToplam); genel += satirToplam;
      satirlar.push(satir);
    });
    satirlar.push(["TOPLAM"].concat(ayToplam).concat([genel]));
    return { satirlar: satirlar, kolonSayisi: baslik.length };
  }
  /* Kişi/sınıf tablosu: [Ad, Branşlar, Toplam Saat, Tamamlanan Saat] + TOPLAM satırı. */
  function grupSatirlar(liste, anahtarFn, baslikAdi) {
    var harita = {};
    liste.forEach(function (l) {
      var ad = anahtarFn(l) || "Bilinmiyor";
      var ders = dersAdi(l.dersId);
      if (!harita[ad]) harita[ad] = { ad: ad, dersler: {}, toplam: 0, tamamlanan: 0 };
      harita[ad].dersler[ders] = 1;
      harita[ad].toplam++;
      if (l.durum === "tamamlandi") harita[ad].tamamlanan++;
    });
    var arr = Object.keys(harita).map(function (k) { return harita[k]; });
    arr.sort(function (a, b) { return b.toplam - a.toplam || a.ad.localeCompare(b.ad, "tr"); });
    var satirlar = [[baslikAdi, "Branşlar", "Toplam Saat", "Tamamlanan Saat"]];
    var t = 0, tt = 0;
    arr.forEach(function (x) {
      satirlar.push([x.ad, dersSirala(Object.keys(x.dersler)).join(", "), x.toplam, x.tamamlanan]);
      t += x.toplam; tt += x.tamamlanan;
    });
    satirlar.push(["TOPLAM", "", t, tt]);
    return { satirlar: satirlar, kolonSayisi: 4 };
  }
  /* Öğrenci tablosu: grup derslerinde dersOgrenciIds ile her üye sayılır. */
  function ogrenciSatirlar(liste) {
    var harita = {};
    liste.forEach(function (l) {
      var ders = dersAdi(l.dersId);
      var kimlikler = dersOgrenciIds(l);
      (kimlikler.length ? kimlikler : [null]).forEach(function (oid) {
        var o = oid ? DB.ogrenciler.find(function (x) { return x && x.id === oid; }) : null;
        var ad = o ? o.ad : (l.ogrenciAd || "Bilinmiyor");
        var key = oid || ad;
        if (!harita[key]) harita[key] = { ad: ad, sinif: (o && o.sinif) ? o.sinif : "", dersler: {}, toplam: 0 };
        harita[key].dersler[ders] = 1;
        harita[key].toplam++;
      });
    });
    var arr = Object.keys(harita).map(function (k) { return harita[k]; });
    arr.sort(function (a, b) { return b.toplam - a.toplam || a.ad.localeCompare(b.ad, "tr"); });
    var satirlar = [["Öğrenci Adı", "Sınıfı", "Branşlar", "Toplam Saat"]];
    var t = 0;
    arr.forEach(function (x) {
      satirlar.push([x.ad, x.sinif, dersSirala(Object.keys(x.dersler)).join(", "), x.toplam]);
      t += x.toplam;
    });
    satirlar.push(["TOPLAM", "", "", t]);
    return { satirlar: satirlar, kolonSayisi: 4 };
  }

  var wb = XLSX.utils.book_new();

  /* ---- SAYFA 1: Genel Özet ---- */
  var ozetSatirlar = [
    ["Alan", "Değer"],
    ["Toplam Birebir Ders Saati", birebir.length],
    ["Tamamlanan Birebir Ders Saati", tamamlananSayi(birebir)],
    ["İptal Edilen Birebir Ders Saati", birebirIptal],
    ["Toplam Ek Ders Saati", ekler.length],
    ["Tamamlanan Ek Ders Saati", tamamlananSayi(ekler)],
    ["İptal Edilen Ek Ders Saati", ekIptal],
    ["Toplam Öğrenci Sayısı", DB.ogrenciler.length],
    ["Toplam Öğretmen Sayısı", DB.ogretmenler.length]
  ];
  XLSX.utils.book_append_sheet(wb, sayfaKur(ozetSatirlar, [{ wch: 42 }, { wch: 20 }]), "Genel Özet");

  /* ---- SAYFA 2: Birebir - Çapraz Tablo ---- */
  var capB = caprazSatirlar(birebir);
  var ws2 = sayfaKur(capB.satirlar, caprazCols(capB.kolonSayisi));
  toplamSatiriKalın(ws2, capB.satirlar.length - 1, capB.kolonSayisi);
  XLSX.utils.book_append_sheet(wb, ws2, "Birebir - Çapraz Tablo");

  /* ---- SAYFA 3: Birebir - Öğrenci Toplam ---- */
  var ogrB = ogrenciSatirlar(birebir);
  var ws3 = sayfaKur(ogrB.satirlar, [{ wch: 30 }, { wch: 16 }, { wch: 44 }, { wch: 12 }]);
  toplamSatiriKalın(ws3, ogrB.satirlar.length - 1, ogrB.kolonSayisi);
  XLSX.utils.book_append_sheet(wb, ws3, "Birebir - Öğrenci Toplam");

  /* ---- SAYFA 4: Birebir - Öğretmen Toplam ---- */
  var ogrtB = grupSatirlar(birebir, function (l) { return l.ogretmenAd; }, "Öğretmen Adı");
  var ws4 = sayfaKur(ogrtB.satirlar, [{ wch: 30 }, { wch: 40 }, { wch: 12 }, { wch: 16 }]);
  toplamSatiriKalın(ws4, ogrtB.satirlar.length - 1, ogrtB.kolonSayisi);
  XLSX.utils.book_append_sheet(wb, ws4, "Birebir - Öğretmen Toplam");

  /* ---- SAYFA 5: Ek Ders - Çapraz Tablo ---- */
  var capE = caprazSatirlar(ekler);
  var ws5 = sayfaKur(capE.satirlar, caprazCols(capE.kolonSayisi));
  toplamSatiriKalın(ws5, capE.satirlar.length - 1, capE.kolonSayisi);
  XLSX.utils.book_append_sheet(wb, ws5, "Ek Ders - Çapraz Tablo");

  /* ---- SAYFA 6: Ek Ders - Sınıf Toplam ---- */
  var sinifE = grupSatirlar(ekler, function (l) { return l.sinif; }, "Sınıf");
  var ws6 = sayfaKur(sinifE.satirlar, [{ wch: 18 }, { wch: 40 }, { wch: 12 }, { wch: 16 }]);
  toplamSatiriKalın(ws6, sinifE.satirlar.length - 1, sinifE.kolonSayisi);
  XLSX.utils.book_append_sheet(wb, ws6, "Ek Ders - Sınıf Toplam");

  /* ---- SAYFA 7: Ek Ders - Öğretmen Toplam ---- */
  var ogrtE = grupSatirlar(ekler, function (l) { return l.ogretmenAd; }, "Öğretmen Adı");
  var ws7 = sayfaKur(ogrtE.satirlar, [{ wch: 30 }, { wch: 40 }, { wch: 12 }, { wch: 16 }]);
  toplamSatiriKalın(ws7, ogrtE.satirlar.length - 1, ogrtE.kolonSayisi);
  XLSX.utils.book_append_sheet(wb, ws7, "Ek Ders - Öğretmen Toplam");

  /* ---- SAYFA 8: Öğretmen Doluluk Oranları (ham veriden; ekran/renk OKUNMAZ) ----
     Müsait zaman = (gerçek iş günü × 11 slot) − (o ayda kapalı olan slotlar).
     Kapalı slot sayısı haftalık değil, HER HAFTA GÜNÜNÜN o aydaki tekrar sayısıyla
     ağırlıklandırılır (Cmt/Paz kapalıları müsait zamanı yanlışlıkla düşürmesin).
     DOLULUK YALNIZ BİREBİR + EK DERS ile ölçülür: sınıf dersleri (avail.sinif)
     hiçbir toplama/sayıma GİRMEZ (kullanıcı talebi). Birebir: DB.dersler,
     ek ders: DB.ekDersler — iptaller hiçbir toplama girmez. */
  var DOL_TATIL_SABIT = ["01-01", "04-23", "05-01", "05-19", "07-15", "08-30", "10-29"];
  /* Ramazan/Kurban Bayramı (tam gün kapanış aralıkları; Diyanet takvimine göre yıllık) */
  var DOL_TATIL_DINI = {
    2024: [["04-10", "04-12"], ["06-16", "06-19"]],
    2025: [["03-30", "04-01"], ["06-06", "06-09"]],
    2026: [["03-20", "03-22"], ["05-27", "05-30"]],
    2027: [["03-09", "03-11"], ["05-17", "05-20"]],
    2028: [["02-26", "02-28"], ["05-05", "05-08"]],
    2029: [["02-14", "02-16"], ["04-24", "04-27"]],
    2030: [["02-04", "02-06"], ["04-13", "04-16"]]
  };
  function dolTatilMi(key) {
    var md = String(key).slice(5, 10);
    if (DOL_TATIL_SABIT.indexOf(md) >= 0) return true;
    var araliklar = DOL_TATIL_DINI[parseInt(String(key).slice(0, 4), 10)] || [];
    for (var i = 0; i < araliklar.length; i++) if (md >= araliklar[i][0] && md <= araliklar[i][1]) return true;
    return false;
  }
  /* Ay → gerçek iş günü sayısı + hafta günü başına iş günü sayısı (Pzt-Cum, tatil hariç) */
  var dolIsGunOnbellek = {};
  function dolIsGun(ay) {
    if (dolIsGunOnbellek[ay]) return dolIsGunOnbellek[ay];
    var y = parseInt(ay.slice(0, 4), 10), m = parseInt(ay.slice(5, 7), 10);
    var son = new Date(y, m, 0).getDate();
    var gunSay = [0, 0, 0, 0, 0, 0, 0], isGun = 0;
    for (var g = 1; g <= son; g++) {
      var key = y + "-" + (m < 10 ? "0" + m : "" + m) + "-" + (g < 10 ? "0" + g : "" + g);
      var idx = (new Date(y, m - 1, g, 12, 0, 0).getDay() + 6) % 7;
      if (idx > 4) continue; /* Cmt/Paz */
      if (dolTatilMi(key)) continue;
      gunSay[idx]++; isGun++;
    }
    dolIsGunOnbellek[ay] = { gunSay: gunSay, isGun: isGun };
    return dolIsGunOnbellek[ay];
  }
  function dolOgrAnahtar(l) {
    if (l.ogretmenId) return "id:" + l.ogretmenId;
    return "ad:" + String(l.ogretmenAd || "").trim().toLocaleUpperCase("tr");
  }
  var dolBirebirMap = {}, dolEkMap = {};
  birebir.forEach(function (l) {
    var k = dolOgrAnahtar(l) + "|" + String(l.tarih || "").slice(0, 7);
    dolBirebirMap[k] = (dolBirebirMap[k] || 0) + 1;
  });
  ekler.forEach(function (l) {
    var k = dolOgrAnahtar(l) + "|" + String(l.tarih || "").slice(0, 7);
    dolEkMap[k] = (dolEkMap[k] || 0) + 1;
  });
  var dolDegerler = [];
  /* Dinamik ay sütunları: SADECE o ay en az bir birebir VEYA ek ders atanmış aylar (kayıtlardan taranır). */
  var dolAyKullanim = {};
  tumAylar.forEach(function (ay) { dolAyKullanim[ay] = { birebir: 0, ek: 0 }; });
  birebir.forEach(function (l) {
    var ay = String(l.tarih || "").slice(0, 7);
    if (dolAyKullanim[ay]) dolAyKullanim[ay].birebir++;
  });
  ekler.forEach(function (l) {
    var ay = String(l.tarih || "").slice(0, 7);
    if (dolAyKullanim[ay]) dolAyKullanim[ay].ek++;
  });
  var dolAktifAylar = Object.keys(dolAyKullanim).filter(function (ay) {
    return (dolAyKullanim[ay].birebir + dolAyKullanim[ay].ek) > 0;
  }).sort(); /* YYYY-MM → eskiden yeniye */
  (DB.ogretmenler || []).forEach(function (t) {
    if (!t || !t.ad) return;
    var tk = t.id ? "id:" + t.id : "ad:" + String(t.ad).trim().toLocaleUpperCase("tr");
    var avail = t.avail || {};
    var musait = Array.isArray(avail.musait) ? avail.musait : [];
    /* Haftalık kapalı slotları gün indeksine göre say (sınıf dersi SAYILMAZ) */
    var kapaliGun = [0, 0, 0, 0, 0];
    musait.forEach(function (k) {
      var g = parseInt(String(k).split("-")[0], 10);
      if (g >= 0 && g <= 4) kapaliGun[g]++;
    });
    var topMusait = 0, topBirebir = 0, topEk = 0;
    var trendParcalari = [];
    var aylik = {}; /* ay → { birebir, ek, musait } — dinamik ay sütunları için */
    tumAylar.forEach(function (ay) {
      var ig = dolIsGun(ay);
      var kapali = 0;
      for (var g = 0; g <= 4; g++) kapali += kapaliGun[g] * ig.gunSay[g];
      var musaitSaat = ig.isGun * KISA_KOD.length - kapali;
      var birebirSaat = dolBirebirMap[tk + "|" + ay] || 0;
      var ekSaat = dolEkMap[tk + "|" + ay] || 0;
      var doluSaat = birebirSaat + ekSaat; /* sınıf dersi DAHİL DEĞİL */
      aylik[ay] = { birebir: birebirSaat, ek: ekSaat, musait: musaitSaat };
      topMusait += musaitSaat; topBirebir += birebirSaat; topEk += ekSaat;
      if (doluSaat > 0 && musaitSaat > 0) trendParcalari.push(ayAdi(ay).split(" ")[0] + ": %" + Math.min(100, Math.round((doluSaat / musaitSaat) * 100)));
    });
    var dolu = topBirebir + topEk;
    var bosHam = topMusait - dolu; /* kapalı slota ders girilmişse negatif olur: VERİ HATASI sinyali */
    var bos = Math.max(0, bosHam);
    /* Doluluk, tanım gereği %100'ü geçemez: veri tutarsızsa 100'de kırpılır. */
    var yuzde = topMusait > 0 ? Math.min(100, (dolu / topMusait) * 100) : 0;
    dolDegerler.push({
      ad: t.ad,
      brans: (DERS[t.brans] && DERS[t.brans].ad) ? DERS[t.brans].ad : (t.brans || "Bilinmiyor"),
      birebir: topBirebir, ek: topEk, dolu: dolu, bos: bos, bosHam: bosHam, musait: topMusait, aylik: aylik,
      yuzde: Math.round(yuzde * 10) / 10,
      birebirOran: dolu > 0 ? Math.round((topBirebir / dolu) * 1000) / 10 : 0,
      ekOran: dolu > 0 ? Math.round((topEk / dolu) * 1000) / 10 : 0,
      trend: trendParcalari.length ? trendParcalari.join(", ") : "—"
    });
  });
  dolDegerler.sort(function (a, b) { return b.yuzde - a.yuzde || a.ad.localeCompare(b.ad, "tr"); });
  var dolBaslik = ["Öğretmen Adı", "Branş", "Toplam Verilen Birebir Ders (Saat)", "Toplam Verilen Ek Ders (Saat)", "Boş Zaman (Saat)", "% Toplam Doluluk", "% Birebir Oranı", "% Ek Ders Oranı", "Aylık Trend"];
  dolAktifAylar.forEach(function (ay) {
    var etiket = ayAdi(ay); /* "Ekim 2026" → yıl dahil, iki yıl aynı tabloda karışmaz */
    dolBaslik.push(etiket + " Birebir (Saat)", etiket + " Ek Ders (Saat)", etiket + " Boş Zaman (Saat)");
  });
  dolBaslik.push("Uyarı", "Öneri");
  var dolSatirlar = [dolBaslik];
  dolDegerler.forEach(function (x) {
    /* Ham (kırpılmamış) boş zaman negatifse kapalı bir slota ders girilmiş demektir. */
    var uyari = x.bosHam < 0 ? "⚠️ VERİ HATASI (Kapalı saatte ders var)" : (x.yuzde >= 90 ? "🔴 DOLU" : (x.yuzde < 50 ? "🟢 MÜSAİT" : "🟡 NORMAL"));
    var satir = [x.ad, x.brans, x.birebir, x.ek, x.bos, x.yuzde, x.birebirOran, x.ekOran, x.trend];
    dolAktifAylar.forEach(function (ay) {
      var a = x.aylik[ay] || { birebir: 0, ek: 0, musait: 0 };
      /* O ayın boş zamanı: o ayın müsait saati − o ayın birebir+ek dersi (negatifse 0) */
      satir.push(a.birebir, a.ek, Math.max(0, a.musait - (a.birebir + a.ek)));
    });
    satir.push(uyari, x.yuzde >= 90 ? "Kapasite dolu" : "Yeni öğrenci atanabilir");
    dolSatirlar.push(satir);
  });
  if (!dolDegerler.length) {
    var dolBosSatir = ["Kayıtlı öğretmen yok."];
    for (var dbs = 1; dbs < dolBaslik.length; dbs++) dolBosSatir.push("");
    dolSatirlar.push(dolBosSatir);
  }
  /* --- Ek analiz blokları (tablodan 2 satır boşluk sonra) --- */
  var dolBaslikSatirlari = [];
  dolSatirlar.push([], []);
  dolBaslikSatirlari.push(dolSatirlar.length);
  dolSatirlar.push(["Branş Bazlı Doluluk (ortalama %)"]);
  dolSatirlar.push(["Branş", "Öğretmen Sayısı", "Ortalama % Doluluk"]);
  var bransTop = {};
  dolDegerler.forEach(function (x) {
    if (!bransTop[x.brans]) bransTop[x.brans] = { adet: 0, toplam: 0 };
    bransTop[x.brans].adet++; bransTop[x.brans].toplam += x.yuzde;
  });
  Object.keys(bransTop).sort(function (a, b) { return bransTop[b].toplam / bransTop[b].adet - bransTop[a].toplam / bransTop[a].adet || a.localeCompare(b, "tr"); }).forEach(function (br) {
    dolSatirlar.push([br, bransTop[br].adet, Math.round((bransTop[br].toplam / bransTop[br].adet) * 10) / 10]);
  });
  dolSatirlar.push([], []);
  dolBaslikSatirlari.push(dolSatirlar.length);
  dolSatirlar.push(["En Çok Dolu 3 Öğretmen"]);
  dolSatirlar.push(["Öğretmen Adı", "Branş", "% Doluluk"]);
  dolDegerler.slice(0, 3).forEach(function (x) { dolSatirlar.push([x.ad, x.brans, x.yuzde]); });
  dolSatirlar.push([], []);
  dolBaslikSatirlari.push(dolSatirlar.length);
  dolSatirlar.push(["En Az Dolu 3 Öğretmen"]);
  dolSatirlar.push(["Öğretmen Adı", "Branş", "% Doluluk"]);
  dolDegerler.slice(-3).reverse().forEach(function (x) { dolSatirlar.push([x.ad, x.brans, x.yuzde]); });

  /* !cols dinamik: sabit 9 sütun → her ay için 3 sütun → Uyarı + Öneri */
  var dolKolonlar = [{ wch: 25 }, { wch: 15 }, { wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 40 }];
  dolAktifAylar.forEach(function () { dolKolonlar.push({ wch: 11 }, { wch: 11 }, { wch: 12 }); });
  dolKolonlar.push({ wch: 34 }, { wch: 25 });
  var ws8 = sayfaKur(dolSatirlar, dolKolonlar);
  /* autofilter YALNIZ ana tablo başlığında (dinamik: A1:<son sütun>1); analiz blokları dışarıda kalır */
  ws8["!autofilter"] = { ref: "A1:" + sutunHarf(dolSatirlar[0].length) + "1" };
  dolBaslikSatirlari.forEach(function (r) { toplamSatiriKalın(ws8, r, 3); });
  XLSX.utils.book_append_sheet(wb, ws8, "Öğretmen Doluluk Oranları");

  XLSX.writeFile(wb, "Kapsamli-Rapor-" + new Date().getFullYear() + ".xlsx");
  toast("Kapsamlı Excel raporu indirildi ✓ (8 sayfa)");
}

/* ---- D63-CAKISMA-RAPORU: Öğrenci Saat Çakışma Raporu (SALT-OKUMA) ----
   Tek kaynak: aktifDonemKayitlari(DB.dersler) — iptal edilenler hariç. Ek dersler
   (DB.ekDersler) BİLİNÇLİ olarak rapora GİRMEZ: ayrı veri kümesidir.
   Katılımcılar: dersOgrenciIds(l) → ana öğrenci + grup üyeleri.
   Anahtar: ogrenciId + "|" + l.tarih + "|" + ksKodOf(l.saat).
   Aynı anahtarda 2+ kayıt varsa ÇAKIŞMA (öğretmen aynı olsa bile çakışma sayılır).
   Dönüş: [{ ogrenciId, ad, tarih, saatKod, kayitlar: [{ id, dersId, ogretmenAd, sinif, durum }] }]
   Sıralama: tarih artan, sonra öğrenci adı (tr-TR) artan. Bu fonksiyon DB'ye YAZMAZ. */
function cakismaRaporuBul() {
  var harita = {};
  aktifDonemKayitlari(DB.dersler).forEach(function (l) {
    if (!l || typeof l !== "object" || l.durum === "iptal") return;
    var kod = ksKodOf(l.saat);
    dersOgrenciIds(l).forEach(function (oid) {
      if (oid == null || oid === "") return;
      var anahtar = oid + "|" + l.tarih + "|" + kod;
      if (!harita[anahtar]) harita[anahtar] = { ogrenciId: oid, tarih: l.tarih, saatKod: kod, kayitlar: [] };
      harita[anahtar].kayitlar.push(l);
    });
  });
  var sonuc = [];
  Object.keys(harita).forEach(function (anahtar) {
    var h = harita[anahtar];
    if (h.kayitlar.length < 2) return;
    var ogr = DB.ogrenciler.find(function (o) { return o && o.id === h.ogrenciId; });
    sonuc.push({
      ogrenciId: h.ogrenciId,
      ad: ogr ? (ogr.ad || "") : "",
      tarih: h.tarih,
      saatKod: h.saatKod,
      kayitlar: h.kayitlar.map(function (k) {
        return {
          id: k.id != null ? k.id : "",
          dersId: k.dersId || "",
          ogretmenAd: k.ogretmenAd || "",
          sinif: k.sinif != null ? k.sinif : (ogr && ogr.sinif ? ogr.sinif : ""),
          durum: k.durum || ""
        };
      })
    });
  });
  sonuc.sort(function (a, b) {
    if (a.tarih !== b.tarih) return a.tarih < b.tarih ? -1 : 1;
    var aa = kucuk(a.ad), bb = kucuk(b.ad);
    if (aa !== bb) return aa < bb ? -1 : 1;
    return 0;
  });
  return sonuc;
}
/* Salt-okuma kart: yalnız innerHTML üretir; buton YOK, DB/localStorage'a dokunmaz.
   Görsel dil csvYonetimKartHTML() ile aynı (rounded-2xl border + başlık/ikon satırı). */
function cakismaRaporuHTML() {
  var cakismalar = cakismaRaporuBul();
  var N = cakismalar.length;
  var ogrenciSet = {};
  cakismalar.forEach(function (c) { ogrenciSet[c.ogrenciId] = 1; });
  var M = Object.keys(ogrenciSet).length;
  var govde = N === 0
    ? '<div class="mt-3 rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5 text-[12px] font-bold text-green-700"><i class="fa-solid fa-circle-check mr-1.5"></i>Çakışma yok</div>'
    : cakismalar.map(function (c) {
        var kayitlarHTML = c.kayitlar.map(function (k) {
          return '<span class="inline-block rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600 mr-1 mb-1">' + esc(k.ogretmenAd) + " · " + esc(k.dersId) + "</span>";
        }).join("");
        /* saatKod (KS no) → kanonik saat -> saatEtiket(): "9 · 16:20-17:00" */
        var _kk = KISA_KOD.filter(function (x) { return x.no === c.saatKod; })[0];
        return '<div class="mt-3 rounded-xl border border-slate-200 bg-white p-3.5">' +
          '<div class="text-[12.5px] font-bold text-slate-800">' + esc(c.ad) + '</div>' +
          '<div class="text-[11px] text-slate-400 mt-0.5">' + GUN_KISA[dowIdx(c.tarih)] + " " + fmtTR(c.tarih) + " · " + saatEtiket(_kk ? _kk.b : c.saatKod) + '</div>' +
          '<div class="mt-2">' + kayitlarHTML + '</div>' +
        '</div>';
      }).join("");
  return katlaHTML({
    id: "ayar-cakisma",
    kartId: "cakismaKart",
    baslik: "Öğrenci Saat Çakışma Raporu",
    baslikSinif: "text-[14px] font-bold text-slate-900 whitespace-nowrap",
    ikon: "fa-solid fa-clock",
    ikonSinif: "w-9 h-9 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center text-[15px] shrink-0",
    acik: false,
    sinif: "self-start rounded-2xl border border-teal-100 bg-teal-50/40 p-5 mt-4",
    barSinif: "w-full flex items-center justify-between gap-3 text-left rounded-xl -mx-1 px-1 py-0.5 hover:bg-white/60 transition-colors",
    icerik: '<p class="text-[11.5px] text-slate-500 mt-3 leading-relaxed">Salt-okuma ekran — hiçbir kaydı silmez veya değiştirmez.</p>' +
      '<p class="text-[11.5px] font-bold text-slate-600 mt-2">' + N + " çakışma · " + M + " öğrenci</p>" +
      govde
  });
}

/* WA-SABLON-YAMASI: WhatsApp Mesaj Şablonu — TEK nesne DB.ayarlar.whatsappSablon; yeni localStorage anahtarı YOK. */
/* WA-TASLAK-MERKEZ: tüm WhatsApp mesaj taslakları TEK kaynaktan okunur/yazılır — DB.ayarlar.waTaslaklar.
   Ayarlar kartı ve WhatsApp Bilgilendirmesi penceresi aynı nesneyi kullanır; yeni localStorage anahtarı YOK.
   Bir alan BOŞ bırakılırsa o taslağın varsayılan metni kullanılır; yer tutucular: {ogrenciAdi}, {pencereAdi}, {dersSayisi}. */
var WA_TASLAK_LISTE = [
  ["plan", "Birebir Ders Planı"],
  ["yapildi", "Birebir Ders Yapıldı"],
  ["katilmadi", "Birebir Derse Katılmadı"]
];
var WA_TASLAK_ALANLAR = [
  ["baslik", "Pencere başlığı", "Ders listesinden önceki başlık satırı. Boş bırakılırsa başlık yazılmaz."],
  ["giris", "Açılış", "Öğrenciye/veliye hitap. Yer tutucular: {ogrenciAdi}, {pencereAdi}, {dersSayisi}"],
  ["kapanis", "Kapanış", "Ders listesinden sonraki kapanış cümlesi. Yer tutucular: {ogrenciAdi}, {pencereAdi}, {dersSayisi}"],
  ["imza", "İmza", "Son satır. Yer tutucular: {ogrenciAdi}, {pencereAdi}, {dersSayisi}"]
];
function waTaslakKodu(k) { return WA_TASLAK_LISTE.some(function (a) { return a[0] === k; }) ? k : "plan"; }
function waTaslakAdi(k) {
  k = waTaslakKodu(k);
  var ad = WA_TASLAK_LISTE[0][1];
  WA_TASLAK_LISTE.forEach(function (a) { if (a[0] === k) ad = a[1]; });
  return ad;
}
/* Varsayılan metinler — hiçbir alan kaydedilmemişse mesaj bu metinlerle üretilir (eski D25 metni birebir korunur). */
function waTaslakVarsayilan(k) {
  k = waTaslakKodu(k);
  var imza = "— FORMÜL KURS REHBERLİK SERVİSİ";
  if (k === "yapildi") {
    return {
      baslik: "",
      giris: "Değerli velimiz,\n{ogrenciAdi} adlı öğrencimizin aşağıdaki birebir dersi yapıldı.",
      kapanis: "Katılımı için teşekkür eder, iyi çalışmalar dileriz.",
      imza: imza
    };
  }
  if (k === "katilmadi") {
    return {
      baslik: "",
      giris: "Değerli velimiz,\n{ogrenciAdi} adlı öğrencimiz aşağıdaki birebir derse katılmadı.",
      kapanis: "Bilgilerinize sunar, iyi çalışmalar dileriz.",
      imza: imza
    };
  }
  return {
    baslik: "",
    giris: "Değerli öğrencimiz {ogrenciAdi},\nBirebir ders programın aşağıdaki gibidir:",
    kapanis: "Bu dersler, eksiklerini tamamlaman ve hedeflerine biraz daha yaklaşman için planlandı.\n" +
      "Ders saatinden birkaç dakika önce hazır olman yeterli. Anlamadığın veya zorlandığın konuları öğretmeninle paylaşmayı unutma.\n" +
      "Sen çalışmaya devam et, biz de bu süreçte yanında olalım.\n" +
      "Güzel çalışmalar, başarılar dileriz.",
    imza: imza
  };
}
/* Depo: DB.ayarlar.waTaslaklar. Eski tek şablon (whatsappSablon) varsa plan taslağına BİR KEZ taşınır. */
function waTaslakDepo() {
  if (!DB.ayarlar || typeof DB.ayarlar !== "object") DB.ayarlar = {};
  var depo = DB.ayarlar.waTaslaklar;
  if (!depo || typeof depo !== "object") { depo = {}; DB.ayarlar.waTaslaklar = depo; }
  /* Eski tek-şablon alanı (whatsappSablon) hâlâ yazılıyorsa plan taslağının aynası kabul edilir;
     kaydetme iki alanı birlikte günceller, böylece eski yedekler/araçlar da tutarlı kalır. */
  var eski = DB.ayarlar.whatsappSablon;
  if (eski && typeof eski === "object") {
    depo.plan = { baslik: eski.baslik || "", giris: eski.giris || "", kapanis: eski.kapanis || "", imza: eski.imza || "" };
  }
  return depo;
}
/* Etkin alanlar: kayıtlı alan DOLUYSA o, boş/yoksa taslağın varsayılanı. */
function waTaslakAlanlar(kod) {
  var vars = waTaslakVarsayilan(kod);
  var kayit = waTaslakDepo()[waTaslakKodu(kod)] || {};
  var sonuc = {};
  WA_TASLAK_ALANLAR.forEach(function (a) {
    var v = kayit[a[0]];
    sonuc[a[0]] = (v == null || v === "") ? vars[a[0]] : String(v);
  });
  return sonuc;
}
function waTaslakDoldur(metin, o, dersSayisi) {
  if (!metin) return "";
  return String(metin)
    .replace(/\{ogrenciAdi\}/g, o && o.ad ? o.ad : "")
    .replace(/\{pencereAdi\}/g, typeof pencereAdi === "function" ? pencereAdi() : "")
    .replace(/\{dersSayisi\}/g, String(dersSayisi || 0));
}
/* TEK mesaj üreticisi: başlık + açılış + ders listesi + kapanış + imza.
   Ders listesi daima koddan gelir (şablona alınmaz); kapanış ve imza tek blok gibi bitişik yazılır. */
function waTaslakMetni(kod, o, satirlar) {
  var a = waTaslakAlanlar(kod);
  var n = (satirlar || []).length;
  var parcalar = [];
  var bas = waTaslakDoldur(a.baslik, o, n);
  var giris = waTaslakDoldur(a.giris, o, n);
  var kapanis = waTaslakDoldur(a.kapanis, o, n);
  var imza = waTaslakDoldur(a.imza, o, n);
  if (bas) parcalar.push(bas);
  if (giris) parcalar.push(giris);
  if (n) parcalar.push(satirlar.join("\n"));
  if (kapanis) parcalar.push(kapanis + (imza ? "\n" + imza : ""));
  else if (imza) parcalar.push(imza);
  return parcalar.join("\n\n");
}
/* D64-TASLAK: "WhatsApp Mesaj Taslakları" penceresi (takip-sistem.js) birebir sekmesi
   bu köprüden AYNI depoyu okur; {dersler} yer tutucusu ders listesinin yerini gösterir. */
function waTaslakSablonMetni(kod) {
  var a = waTaslakAlanlar(kod);
  var parcalar = [];
  if (a.baslik) parcalar.push(a.baslik);
  if (a.giris) parcalar.push(a.giris);
  parcalar.push("{dersler}");
  var son = a.kapanis ? (a.imza ? a.kapanis + "\n" + a.imza : a.kapanis) : a.imza;
  if (son) parcalar.push(son);
  return parcalar.join("\n\n");
}
window.waTaslakOnizle = function (kod) { return waTaslakSablonMetni(kod); };
/* Takip > "WhatsApp Mesaj Taslakları" birebir sekmesindeki düğme: tek düzenleme noktasına götürür. */
window.waTaslakDuzenle = function () {
  var ov = document.getElementById("__waTaslakOverlay");
  if (ov && ov.remove) ov.remove();
  /* YONETIM-ACCORDION: derin bağlantı → Ayarlar paneli + WhatsApp şablon kartı */
  yonetimPanelAc("ayar", "waSablonKart");
};
var waSablonKod = "plan";   /* Ayarlar kartında düzenlenen taslak (bellek içi) */
var waAktifTaslak = "plan"; /* WhatsApp penceresinde seçili taslak */
function waSablonSec(kod) {
  waSablonKod = waTaslakKodu(kod);
  var kap = document.getElementById("waSablonKart");
  if (kap) kap.innerHTML = waSablonKartHTML(); /* aynı merkezden tazeleme — duplicate yok */
}
function waSablonKaydet() {
  var depo = waTaslakDepo();
  var sab = {};
  WA_TASLAK_ALANLAR.forEach(function (a) {
    var el = document.getElementById("wa-sablon-" + a[0]);
    sab[a[0]] = el && el.value != null ? el.value : "";
  });
  depo[waSablonKod] = sab;
  /* Geriye-uyum: plan taslağı eski tek-şablon alanına da yazılır (eski yedekler okunabilir kalsın). */
  if (waSablonKod === "plan") DB.ayarlar.whatsappSablon = { baslik: sab.baslik, giris: sab.giris, kapanis: sab.kapanis, imza: sab.imza };
  saveDB();
  var mesajEl = document.getElementById("waSablonMesaj");
  if (mesajEl) mesajEl.textContent = waTaslakAdi(waSablonKod) + " taslağı kaydedildi ✓";
  toast("WhatsApp mesaj taslağı kaydedildi ✓");
  waTaslakTazele(); /* modal açıksa değişiklik ANINDA yansır */
}
/* ---- KATLA: ortak açılır-kapanır bölüm yardımcısı ----
   Gerçek <button> (Enter/Space bedava), aria-expanded + aria-controls, chevron rotate-180,
   panel hidden özniteliğiyle gizlenir. Durum ui.katla[id] içinde tutulur; varsayılan çağrıda açıkça verilir. */
function katlaHTML(o) {
  o = o || {};
  var id = String(o.id || "katla");
  if (!ui.katla || typeof ui.katla !== "object") ui.katla = {};
  if (typeof ui.katla[id] !== "boolean") ui.katla[id] = !!o.acik;
  var acik = ui.katla[id];
  var panelId = o.panelId || (id + "Icerik");
  var okId = o.okId || (id + "Ok");
  var barId = o.barId || (id + "Bar");
  var ikon = o.ikon ? '<span class="' + (o.ikonSinif || "w-9 h-9 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center text-[15px] shrink-0") + '"><i class="' + o.ikon + '"></i></span>' : "";
  return '<div' + (o.kartId ? ' id="' + o.kartId + '"' : "") + ' class="' + (o.sinif || "kart no-print overflow-hidden") + '">' +
    '<button type="button" id="' + barId + '" aria-expanded="' + (acik ? "true" : "false") + '" aria-controls="' + panelId + '" onclick="' + (o.toggle || "katlaToggle") + '(\'' + id + '\')" class="' + (o.barSinif || "w-full flex items-center justify-between gap-3 px-4 md:px-5 py-3 hover:bg-slate-50/60 transition-colors") + '">' +
      '<span class="' + (o.baslikSarSinif || "flex items-center gap-2 min-w-0") + '">' + ikon +
        '<b class="' + (o.baslikSinif || "text-[13px] text-slate-900 whitespace-nowrap") + '">' + (o.baslik || "") + '</b>' +
        (o.ozet || "") + '</span>' +
      '<i id="' + okId + '" class="fa-solid fa-chevron-down text-slate-300 transition-transform shrink-0 ' + (acik ? "" : "rotate-180") + '"></i>' +
    '</button>' +
    '<div id="' + panelId + '"' + (acik ? "" : " hidden") + '>' + (o.icerik || "") + '</div>' +
  '</div>';
}
/* KATLA hook kaydı: panel AÇILDIĞINDA çağrılacak opsiyonel işlev (ör. gizli canvas grafiğini yeniden çiz). */
function katlaAcinca(id, fn) {
  if (id && typeof fn === "function") katlaAcHooklari[String(id)] = fn;
}
function katlaToggle(id) {
  if (!ui.katla || typeof ui.katla !== "object") ui.katla = {};
  ui.katla[id] = !ui.katla[id];
  var acik = !!ui.katla[id];
  if (id === "analiz") { ui.analizAcik = acik; renderAnaliz(); return acik; }
  try {
    var p = document.getElementById(id + "Icerik");
    var b = document.getElementById(id + "Bar");
    var ok = document.getElementById(id + "Ok");
    if (p) {
      p.hidden = !acik;
      if (p.setAttribute) { if (acik) p.removeAttribute("hidden"); else p.setAttribute("hidden", ""); }
    }
    if (b && b.setAttribute) b.setAttribute("aria-expanded", acik ? "true" : "false");
    if (ok && ok.classList && ok.classList.toggle) ok.classList.toggle("rotate-180", !acik);
  } catch (e) {}
  if (acik && typeof katlaAcHooklari[id] === "function") { try { katlaAcHooklari[id](id); } catch (e) {} }
  return acik;
}

function waSablonKartHTML() {
  var a = waTaslakAlanlar(waSablonKod);
  var deger = function (alan) {
    var v = a[alan];
    return v == null ? "" : String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  };
  var secim = WA_TASLAK_LISTE.map(function (t) {
    var aktif = t[0] === waSablonKod;
    return '<button type="button" onclick="waSablonSec(\'' + t[0] + '\')" class="rounded-full px-3 py-1.5 text-[11.5px] font-bold border transition-colors ' + (aktif ? "bg-green-500 text-white border-green-500" : "text-slate-500 border-slate-200 hover:bg-slate-50") + '">' + t[1] + '</button>';
  }).join("");
  var kutular = WA_TASLAK_ALANLAR.map(function (x) {
    return '<div><label for="wa-sablon-' + x[0] + '" class="text-[11.5px] font-bold text-slate-600 block mb-1">' + x[1] + '</label>' +
      '<textarea id="wa-sablon-' + x[0] + '" rows="2" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-[12.5px] text-slate-700 focus:border-teal-400 focus:outline-none">' + deger(x[0]) + '</textarea>' +
      '<p class="text-[11px] text-slate-400 mt-1">' + x[2] + '</p></div>';
  }).join("");
  return katlaHTML({
    id: "ayar-wa-sablon",
    kartId: "waSablonKart",
    baslik: "WhatsApp Mesaj Taslakları",
    baslikSinif: "text-[14px] font-bold text-slate-900 whitespace-nowrap",
    ikon: "fa-brands fa-whatsapp",
    ikonSinif: "w-11 h-11 rounded-2xl bg-green-100 text-green-600 flex items-center justify-center text-lg shrink-0",
    acik: false,
    sinif: "lg:col-span-1 self-start rounded-2xl border border-slate-100 p-5",
    barSinif: "w-full flex items-center justify-between gap-3 text-left rounded-xl -mx-1 px-1 py-0.5 hover:bg-slate-50 transition-colors",
    icerik: '<p class="text-[12px] text-slate-500 mt-3 leading-relaxed">Tüm taslaklar TEK merkezde tutulur: burada yaptığınız değişiklik WhatsApp Bilgilendirmesi penceresine anında yansır. Ders listesi koddan otomatik üretilir. <b>Yer tutucular:</b> {ogrenciAdi}, {pencereAdi}, {dersSayisi} — bilinmeyen yer tutucular olduğu gibi kalır. Bir alanı <b>boş bırakırsanız varsayılan metin</b> kullanılır.</p>' +
    '<div class="flex flex-wrap gap-2 mt-3">' + secim + '</div>' +
    '<div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">' + kutular + '</div>' +
    '<button onclick="waSablonKaydet()" class="rounded-full bg-green-500 hover:bg-green-600 text-white text-[13px] font-bold px-5 py-2.5 shadow-sm transition-colors mt-4"><i class="fa-solid fa-floppy-disk mr-1.5"></i>Şablonu Kaydet</button>' +
    '<span id="waSablonMesaj" class="text-[11.5px] text-slate-400 ml-3"></span>'
  });
}
/* ================================================================
   D61-DIS-LISTE: "Dış Liste Yükle" — dış CSV listesini toplu içe aktarma (Ad/Soyad/Sinif/
   Ogrenci_Ceptel/Veli_Ceptel). Ayrıntılı sözleşme: disListeOnizle/disListeUygula blokları.
   ================================================================ */
var DIS_LISTE_ONIZLE = null; /* oturum içi önizleme; DB'ye YAZILMAZ (kart HTML'i idempotent kalır) */
var DIS_LISTE_ZORUNLU = ["ad", "soyad"]; /* başlıkta bulunması ZORUNLU kolonlar */
/* OGR-NUMARA: numara opsiyoneldir; trim + string, baştaki sıfır korunur ("001" aynen kalır). */
function disListeNumara(deger) {
  return String(deger == null ? "" : deger).trim();
}
/* OGR-ESLESME: ad normalizasyonu — trNormalize (TR harf katlama + küçük harf + boşluk sıkıştırma + kırpma). */
function ogrAdNorm(s) { return trNormalize(s); }
/* OGR-ESLESME: sınıf normalizasyonu — boşluk/tire/nokta gibi ayırıcılar atılır, büyük harf. "11EA1" = "11-EA-1" = "11 EA 1". */
function ogrSinifNorm(s) { return trNormalize(s).replace(/[^a-z0-9]/g, "").toUpperCase(); }
/* OGR-NUMARA: sayısal normal — "000001" = "01" = "1" → "1"; rakam değilse trNormalize metni. Kayıt biçimi korunur. */
function numaraNorm(deger) {
  var s = disListeNumara(deger);
  if (!s) return "";
  if (/^\d+$/.test(s)) return String(parseInt(s, 10));
  return trNormalize(s);
}
/* OGR-TELESLESME: telefon normalizasyonu — rakam dışı atılır; +90/0090/90 ve baştaki 0 atılır.
   "0555 111 22 33" = "+90 555 111 22 33" = "5551112233" → "5551112233". */
function telNorm(deger) {
  var d = String(deger == null ? "" : deger).replace(/\D/g, "");
  if (!d) return "";
  if (d.indexOf("0090") === 0 && d.length > 4) d = d.slice(4);
  else if (d.indexOf("90") === 0 && d.length === 12) d = d.slice(2);
  else if (d.charAt(0) === "0" && d.length === 11) d = d.slice(1);
  return d;
}
function ogrVeliTelefonlari(o) {
  return [o && o.veliTel, o && o.anneTel, o && o.babaTel].map(telNorm).filter(function (t) { return !!t; });
}
function ogrTelefonlari(o) {
  return [telNorm(o && o.tel)].concat(ogrVeliTelefonlari(o)).filter(function (t, i, a) { return !!t && a.indexOf(t) === i; });
}
/* OGR-KURAL: iki kaydın normalize telefon kümeleri karşılaştırılır (ad+soyad aynıyken telefon kararı):
   "yok" = ikisi de boş → mükerrer DEĞİL; "bos" = biri boş, biri dolu → mükerrer/güncelle;
   "ayni" = ikisi dolu, ortak telefon var → mükerrer/güncelle; "farkli" = ikisi dolu, ortak yok → mükerrer DEĞİL. */
function telKarari(a, b) {
  a = Array.isArray(a) ? a : [];
  b = Array.isArray(b) ? b : [];
  if (!a.length && !b.length) return "yok";
  if (!a.length || !b.length) return "bos";
  for (var i = 0; i < a.length; i++) { if (b.indexOf(a[i]) >= 0) return "ayni"; }
  return "farkli";
}
/* Başlık normalizasyonu: aksan (ı/İ/ş/ğ/ü/ö/ç) katlanır; boşluk ve alt çizgi atılır. */
function disListeNorm(s) {
  /* Türkçe katlama trNormalize'dan; burada yalnız alfanümerik süzme kalır. */
  return trNormalize(s).replace(/[^a-z0-9]/g, "");
}
/* Ayraç OTOMATİK: başlık satırında ';' ',' TAB sayılır; en çok geçen seçilir (beraberlik: CSV_SEP önce). */
function disListeAyracBul(metin) {
  var ilk = String(metin || "").replace(/^\uFEFF/, "").split(/\r?\n/)[0] || "";
  var en = CSV_SEP, enSayi = -1;
  [CSV_SEP, ",", "\t"].forEach(function (k) {
    var n = ilk.split(k).length - 1;
    if (n > enSayi) { enSayi = n; en = k; }
  });
  return en;
}
/* Seçilen ayraç CSV_SEP'e çevrilir (TIRNAK-İÇİ korunur) → mevcut csvParse aynen kullanılır. */
function disListeCsvCevir(metin, ayrac) {
  if (ayrac === CSV_SEP) return String(metin || "");
  var s = String(metin || ""), out = "", icinde = false, i, c;
  for (i = 0; i < s.length; i++) {
    c = s[i];
    if (c === '"') { icinde = !icinde; out += c; }
    else if (c === ayrac && !icinde) out += CSV_SEP;
    else out += c;
  }
  return out;
}
function disListeHucre(satir, i) {
  return (i >= 0 && satir && i < satir.length) ? String(satir[i] == null ? "" : satir[i]).trim() : "";
}
/* Başlık → kolon indeksi eşlemesi; zorunlu kolonlar eksikse eksik[] döner (HİÇBİR satır yazılmaz). */
function disListeBasliklar(ham) {
  var esle = { numara: "numara", ad: "ad", soyad: "soyad", sinif: "sinif", ogrenciCeptel: "ogrenciceptel", veliCeptel: "veliceptel" };
  var indeks = {}, eksik = [];
  Object.keys(esle).forEach(function (k) { indeks[k] = -1; });
  (ham && ham.length ? ham[0] : []).forEach(function (h, i) {
    var n = disListeNorm(h);
    Object.keys(esle).forEach(function (k) { if (indeks[k] === -1 && n === esle[k]) indeks[k] = i; });
  });
  DIS_LISTE_ZORUNLU.forEach(function (k) { if (indeks[k] === -1) eksik.push(k); });
  return { indeks: indeks, eksik: eksik };
}
/* BOŞ hücre mevcut değeri EZMEZ: yalnız dolu alanlar yazılır. */
function disListeKayitUygula(kayit, s) {
  if (s.sinif) kayit.sinif = s.sinif;
  if (s.adSoyad && String(kayit.ad == null ? "" : kayit.ad).trim() !== s.adSoyad) {
    /* OGR-ESLESME: ad yazımı farklıysa (büyük/küçük harf, Türkçe katlama, fazla boşluk) Excel'deki yazıma çekilir; ders/istek adı da güncellenir. */
    var eskiAd = kayit.ad;
    kayit.ad = s.adSoyad;
    if (Array.isArray(DB.dersler)) DB.dersler.forEach(function (l) {
      if (l && (l.ogrenciId === kayit.id || l.ogrenciAd === eskiAd)) l.ogrenciAd = kayit.ad;
    });
    if (Array.isArray(DB.istekler)) DB.istekler.forEach(function (r) {
      if (r && (r.ogrenciId === kayit.id || r.ogrenciAd === eskiAd)) r.ogrenciAd = kayit.ad;
    });
  }
  if (s.ogrenciCeptel) kayit.tel = s.ogrenciCeptel;
  if (s.veliCeptel) { kayit.veliTel = s.veliCeptel; kayit.anneTel = s.veliCeptel; kayit.babaTel = ""; } /* D61-VELI-TEL aynası */
  if (s.numara) kayit.numara = s.numara; /* OGR-NUMARA: boş hücre mevcut numarayı ezmez */
  return kayit;
}
function disListeYeniKayit(s) {
  return { id: uid(), ad: s.adSoyad, sinif: s.sinif || "", numara: s.numara || "", tel: s.ogrenciCeptel || "", veliTel: s.veliCeptel || "", anneTel: s.veliCeptel || "", babaTel: "" };
}
/* Önizleme: DB'ye YAZMAZ; yalnız okuma + bellek içi plan üretir (kart HTML'i idempotent). */
function disListeOnizle(dosyalar) {
  var d = Array.isArray(dosyalar) ? dosyalar[0] : null;
  var bos = { yeni: 0, guncelle: 0, atla: 0, hatali: 0, uyari: 0 };
  if (!d) { DIS_LISTE_ONIZLE = { dosya: "", hata: "Dosya okunamadı.", satirlar: [], say: bos }; disListeCiz(); return; }
  var ayrac = disListeAyracBul(d.metin);
  var ham = csvParse(disListeCsvCevir(d.metin, ayrac)); /* mevcut parser yeniden kullanılır */
  if (!ham.length) { DIS_LISTE_ONIZLE = { dosya: d.ad, hata: "Dosya boş.", satirlar: [], say: bos }; disListeCiz(); return; }
  var b = disListeBasliklar(ham);
  if (b.eksik.length) {
    DIS_LISTE_ONIZLE = { dosya: d.ad, ayrac: ayrac, hata: "Zorunlu kolon eksik: " + b.eksik.join(", ") + " — hiçbir satır yazılmadı.", satirlar: [], say: bos };
    disListeCiz(); return;
  }
  var say = { yeni: 0, guncelle: 0, atla: 0, hatali: 0, uyari: 0 };
  var satirlar = [];
  var numaraIlkSatir = {}; /* OGR-NUMARA: dosya içi ilk geçen numara → satır no */
  for (var i = 1; i < ham.length; i++) {
    var r = ham[i];
    var ad = disListeHucre(r, b.indeks.ad);
    var soyad = disListeHucre(r, b.indeks.soyad);
    var sinif = disListeHucre(r, b.indeks.sinif);
    var numara = b.indeks.numara >= 0 ? disListeNumara(disListeHucre(r, b.indeks.numara)) : "";
    if (!ad && !soyad && !sinif && !numara) continue; /* tümü boş satır sayılmaz */
    var s = {
      satir: i + 1, ad: ad, soyad: soyad, adSoyad: (ad + " " + soyad).trim(), sinif: sinif, numara: numara,
      ogrenciCeptel: disListeHucre(r, b.indeks.ogrenciCeptel),
      veliCeptel: disListeHucre(r, b.indeks.veliCeptel),
      uyari: false, sebep: "", hedefId: null, eslesme: ""
    };
    if (!ad) { s.durum = "hata"; s.sebep = "Ad boş"; say.hatali++; satirlar.push(s); continue; }
    /* OGR-ESLESME (yeni kural; sınıf KULLANILMAZ; isim+soyisim BİRİNCİL, telefon yalnız AYIRICI):
       0) numara (varsa + tek sahip; isim uyuşmazlığı hata) → güncelle
       1) normalize Ad + Soyad aynı olan adaylar arasında telefon kararı (telKarari):
          ortak telefon ("ayni") ya da biri boş ("bos") → güncelle;
          ikisi de boş ("yok") ya da ikisi dolu farklı ("farkli") → aday değil → yeni kayıt.
       2) isim aynı değilse telefon eşleşse bile yeni kayıt (kardeş/akraba olabilir).
       3) birden fazla uyan aday kalırsa → atla "belirsiz: birden fazla aday". */
    var adNorm = ogrAdNorm(s.adSoyad);
    var numaraN = numaraNorm(numara);
    var satirTeller = [telNorm(s.ogrenciCeptel), telNorm(s.veliCeptel)].filter(function (t, i, a) { return !!t && a.indexOf(t) === i; });
    var eslesen = null, eslesme = "", belirsiz = false;
    if (numaraN) {
      var numAday = DB.ogrenciler.filter(function (o) { return numaraNorm(o.numara) === numaraN; });
      if (numAday.length === 1) {
        if (ogrAdNorm(numAday[0].ad) === adNorm) { eslesen = numAday[0]; eslesme = "numara"; }
        else { s.durum = "hata"; s.sebep = "Numara başka öğrencide kayıtlı (isim uyuşmuyor)"; }
      }
    }
    if (s.durum !== "hata") {
      if (!eslesen) {
        var adAday = DB.ogrenciler.filter(function (o) { return ogrAdNorm(o.ad) === adNorm; });
        var uyanlar = adAday.filter(function (o) {
          var k = telKarari(ogrTelefonlari(o), satirTeller);
          return k === "ayni" || k === "bos";
        });
        if (uyanlar.length === 1) {
          eslesen = uyanlar[0];
          var karar = telKarari(ogrTelefonlari(uyanlar[0]), satirTeller);
          eslesme = "ad+soyad (" + (karar === "ayni" ? "telefon eşleşiyor" : "telefon boş") + ")";
        } else if (uyanlar.length > 1) belirsiz = true;
      }
      if (eslesen) { s.durum = "guncelle"; s.hedefId = eslesen.id; s.eslesme = eslesme; }
      else if (belirsiz) { s.durum = "atla"; s.sebep = "belirsiz: birden fazla aday"; }
      else { s.durum = "yeni"; }
    }
    /* OGR-NUMARA: sayısal normal üzerinden dosya içi tekrar ('001' = '1') → ikinci satır hata; başka öğrencide kayıtlı numara → hata. */
    if (numaraN) {
      if (numaraIlkSatir[numaraN] != null) {
        s.durum = "hata"; s.sebep = "Numara tekrarı (satır " + numaraIlkSatir[numaraN] + ")";
      } else if (s.durum !== "hata") {
        var numSahibi = null;
        for (var ni = 0; ni < DB.ogrenciler.length; ni++) {
          var no = DB.ogrenciler[ni];
          if (no && numaraNorm(no.numara) === numaraN) { numSahibi = no; break; }
        }
        if (numSahibi && s.durum !== "atla" && !(s.durum === "guncelle" && numSahibi.id === s.hedefId)) {
          s.durum = "hata"; s.sebep = "Numara başka öğrencide kayıtlı (numara+isim tutmuyor)";
        }
      }
      if (s.durum === "yeni" || s.durum === "guncelle") numaraIlkSatir[numaraN] = s.satir;
    }
    if (s.durum === "hata") say.hatali++;
    else if (s.durum === "atla") say.atla++;
    else if (s.durum === "guncelle") say.guncelle++;
    else say.yeni++;
    /* DB.sinifProg'a yeni anahtar AÇILMAZ; kayıtlı olmayan sınıf → satır 'uyarı'. */
    if (sinif && DB.sinifIds[sinif] == null) { s.uyari = true; s.sebep = (s.sebep ? s.sebep + " · " : "") + "sınıf kayıtlı değil (uyarı)"; say.uyari++; }
    satirlar.push(s);
  }
  DIS_LISTE_ONIZLE = { dosya: d.ad, ayrac: ayrac, hata: "", satirlar: satirlar, say: say };
  disListeCiz();
}
/* Kart/section gövdesi (id disListeKok içine yazılır). Önizleme yoksa sayaçlar 0 — HTML kararlı. */
function disListeBolumHTML() {
  var o = DIS_LISTE_ONIZLE;
  var ham = (o && o.say) ? o.say : {};
  var num = function (k) { var n = Number(ham[k]); return isFinite(n) ? n : 0; };
  var sayac = function (etiket, k, renk) {
    return '<div class="rounded-xl border border-slate-200 bg-white px-3 py-2"><div class="text-[17px] font-extrabold text-slate-800">' + num(k) + '</div><div class="text-[11px] font-semibold ' + renk + '">' + etiket + '</div></div>';
  };
  var durumEtiket = { yeni: "Yeni", guncelle: "Güncellenecek", atla: "Atlanacak", hata: "Hatalı" };
  var durumRenk = { yeni: "bg-teal-100 text-teal-700", guncelle: "bg-blue-100 text-blue-700", atla: "bg-slate-200 text-slate-600", hata: "bg-rose-100 text-rose-600" };
  var satirlar = (o && Array.isArray(o.satirlar)) ? o.satirlar : [];
  var onizleme = "";
  if (o && o.hata) {
    onizleme = '<div class="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] font-semibold text-rose-600">' + esc(o.hata) + '</div>';
  } else if (o) {
    var govde = satirlar.slice(0, 10).map(function (s) {
      return '<tr class="border-t border-slate-100">' +
        '<td class="px-2 py-1 text-slate-400">' + s.satir + '</td>' +
        '<td class="px-2 py-1 font-semibold text-teal-700">' + esc(s.numara || "—") + '</td>' +
        '<td class="px-2 py-1 font-semibold text-slate-700">' + esc(s.adSoyad || s.ad) + '</td>' +
        '<td class="px-2 py-1 text-slate-500">' + esc(s.sinif || "—") + '</td>' +
        '<td class="px-2 py-1"><span class="rounded-full px-2 py-0.5 text-[11px] font-bold ' + (durumRenk[s.durum] || "bg-slate-200 text-slate-600") + '">' + (durumEtiket[s.durum] || s.durum) + '</span>' +
        (s.uyari ? ' <span class="rounded-full bg-amber-100 text-amber-700 px-2 py-0.5 text-[11px] font-bold">uyarı</span>' : "") + '</td>' +
        '<td class="px-2 py-1 text-[11px] text-slate-400">' + esc((s.eslesme ? "eşleşme: " + s.eslesme : "") + (s.eslesme && s.sebep ? " · " : "") + (s.sebep || "")) + '</td></tr>';
    }).join("");
    onizleme = '<div class="mt-3 grid grid-cols-2 md:grid-cols-5 gap-2">' +
        sayac("Yeni", "yeni", "text-teal-600") + sayac("Güncellenecek", "guncelle", "text-blue-600") +
        sayac("Atlanacak", "atla", "text-slate-500") + sayac("Hatalı", "hatali", "text-rose-600") +
        sayac("Uyarı", "uyari", "text-amber-600") +
      '</div>' +
      '<div class="text-[11px] text-slate-400 mt-2">Dosya: <b>' + esc(o.dosya || "-") + '</b> · ayraç: <b>' + esc(o.ayrac === "\t" ? "TAB" : o.ayrac) + '</b>' + (satirlar.length > 10 ? " · ilk 10 satır gösteriliyor (" + satirlar.length + " okundu)" : "") + '</div>' +
      '<div class="mt-2 overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="text-[11px] uppercase tracking-wide text-slate-400">' +
        '<th class="px-2 py-1">#</th><th class="px-2 py-1">Numara</th><th class="px-2 py-1">Ad Soyad</th><th class="px-2 py-1">Sınıf</th><th class="px-2 py-1">Durum</th><th class="px-2 py-1">Not</th></tr></thead><tbody>' +
        (govde || '<tr><td class="px-2 py-2 text-slate-400" colspan="6">Satır bulunamadı.</td></tr>') + '</tbody></table></div>';
  }
  var uygulanabilir = num("yeni") + num("guncelle") > 0;
  return katlaHTML({
    id: "ayar-dis-liste",
    kartId: "disListeKart",
    baslik: "Dış Liste Yükle",
    baslikSinif: "text-[14px] font-bold text-slate-900 whitespace-nowrap",
    ikon: "fa-solid fa-list-ul",
    ikonSinif: "w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-[15px] shrink-0",
    acik: false,
    sinif: "lg:col-span-3 self-start rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5 mt-4",
    barSinif: "w-full flex items-center justify-between gap-3 text-left rounded-xl -mx-1 px-1 py-0.5 hover:bg-white/60 transition-colors",
    icerik: '<p class="text-[11.5px] text-slate-500 mt-3 leading-relaxed">Okul/kurum dışı listeden öğrenci aktarın. Kolon başlıkları: <b>Numara</b> (opsiyonel; baştaki sıfır korunur), <b>Ad</b>, <b>Soyad</b>, <b>Sinif</b>, <b>Ogrenci_Ceptel</b>, <b>Veli_Ceptel</b> (büyük/küçük harf, aksan ve alt çizgi farketmez; ayraç otomatik bulunur; 5 sütunlu eski format da çalışır). Eşleştirme: (1) sayısal numara — tek sahip ve isim aynıysa güncelle, isim uyuşmuyorsa hata; (2) normalize Ad + Soyad aynı olan adaylar arasında telefon kararı — öğrenci ya da veli telefonu eşleşiyorsa veya biri boşsa güncelle; ikisi de boşsa ya da ikisi dolu ve farklıysa yeni kayıt aç. İsim aynı değilse telefon eşleşse bile yeni kayıt açılır (kardeş olabilir). Sınıf eşleştirmede kullanılmaz; 001 = 1; telefonlarda boşluk/+90/baştaki 0 farketmez; eşleşen kaydın ID değeri korunur. Birden fazla aday kalan satır "belirsiz" diye atlanır. Boş hücre mevcut değeri ezmez; sınıf programına yeni kayıt açılmaz. Aynı numara iki kez gelirse ikinci satır hata sayılır. Aktarım tek seferde ve atomiktir.</p>' +
      '<div class="flex flex-wrap items-center gap-2 mt-3">' +
        '<input id="disListeInput" type="file" accept=".csv,text/csv" class="hidden" onchange="disListeTetik(this)" />' +
        '<button onclick="document.getElementById(\'disListeInput\').click()" class="rounded-full border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-file-csv mr-1"></i>Dosya Seç</button>' +
        '<button ' + (uygulanabilir ? "" : "disabled ") + 'onclick="disListeUygula()" class="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm transition-colors disabled:opacity-50"><i class="fa-solid fa-file-import mr-1"></i>İçe Aktar</button>' +
        '<button onclick="disListeVazgec()" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11.5px] font-bold px-3.5 py-2 transition-colors">Vazgeç</button>' +
        '<button onclick="csvGeriAl()" class="rounded-full border-2 border-rose-200 text-rose-500 hover:bg-rose-50 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-rotate-left mr-1"></i>Geri Al</button>' +
      '</div>' + onizleme
  });
}
function disListeCiz() {
  var el = document.getElementById("disListeKok");
  if (el) el.innerHTML = disListeBolumHTML();
}
function disListeTetik(input) {
  csvDosyalarOku(input, function (dosyalar) { disListeOnizle(dosyalar); });
}
/* Tek seferde + atomik yazım: snapshot → değiştir → TEK saveDB() + yenile(). */
function disListeUygula() {
  var o = DIS_LISTE_ONIZLE;
  if (!o || o.hata) { toast("Önce bir dış liste önizleyin.", "uyari"); return; }
  var uygulanabilir = o.satirlar.filter(function (s) { return s.durum === "yeni" || s.durum === "guncelle"; });
  if (!uygulanabilir.length) { toast("Uygulanacak satır yok.", "uyari"); return; }
  EXCEL_CSV_SNAPSHOT = JSON.stringify(DB); /* D61-DIS-LISTE: csvGeriAl() aynı snapshot'ı geri yükler */
  var yeniSay = 0, guncelSay = 0;
  uygulanabilir.forEach(function (s) {
    if (s.durum === "guncelle") {
      var kayit = DB.ogrenciler.find(function (x) { return x.id === s.hedefId; });
      if (!kayit) return;
      disListeKayitUygula(kayit, s);
      guncelSay++;
    } else {
      DB.ogrenciler.push(disListeYeniKayit(s));
      yeniSay++;
    }
  });
  DIS_LISTE_ONIZLE = null;
  saveDB(); /* TEK kez */
  yenile(); /* TEK kez */
  toast("Dış liste uygulandı ✓ — yeni: " + yeniSay + ", güncellenen: " + guncelSay + (o.say.uyari ? ", uyarı: " + o.say.uyari : ""));
}
function disListeVazgec() {
  DIS_LISTE_ONIZLE = null;
  disListeCiz();
}

/* ================= OGR-MUKERRER: aynı ad + soyad mükerrerlerini telefon kuralına göre birleştir =================
   - Ön şart: normalize ad + soyad AYNI (yazım farkı AHMET YILDIZ / Ahmet Yıldız, sınıf farkı 11EA1 / 11-EA-1
     engel değil). Farklı isim + aynı telefon (kardeş/akraba) mükerrer SAYILMAZ.
   - Aynı ad grubu içinde telefon kararı (telKarari): ortak telefon (öğrenci/veli) ya da biri boş → mükerrer;
     ikisi de boş ya da ikisi dolu ve farklı → mükerrer DEĞİL (gruba alınmaz).
   - Her mükerrer kümede tutulacak kayıt = ders kaydı olan, yoksa eski (DB.ogrenciler'de önce gelen) kayıt.
   - Uygula: tutulan kaydın numarası boşsa mükerrerden kopyalanır; mükerrer silinir; ders/istek vb.
     kayıtların ogrenciId'si tutulan ID'ye taşınır; tutulan kaydın ID'si yoksa mükerrerden alınır/üretilir.
   - Geri Al: MUKERRER_SNAPSHOT (oturum içi) ile birebir geri dönüş. */
var MUKERRER_SNAPSHOT = null;
var MUKERRER_RAPOR_ACIK = false;
function ogrDersVarMi(o) {
  if (!o || !o.id || !Array.isArray(DB.dersler)) return false;
  var id = o.id;
  return DB.dersler.some(function (d) {
    if (!d || typeof d !== "object") return false;
    if (d.ogrenciId === id) return true;
    return Array.isArray(d.ogrenciIds) && d.ogrenciIds.indexOf(id) >= 0;
  });
}
function mukerrerPlani() {
  var liste = (Array.isArray(DB.ogrenciler) ? DB.ogrenciler : []).filter(function (o) { return o && typeof o === "object"; });
  /* 1) Yalnız normalize ad + soyad aynı olanlar aynı ad grubuna girer (telefon tek başına grup kurmaz). */
  var adGruplar = {}, adSira = [];
  liste.forEach(function (o, idx) {
    var adN = ogrAdNorm(o.ad);
    if (!adN) return;
    if (!adGruplar[adN]) { adGruplar[adN] = []; adSira.push(adN); }
    adGruplar[adN].push({ o: o, idx: idx });
  });
  var plan = [], x = 0, y = 0;
  adSira.forEach(function (adN) {
    var g = adGruplar[adN];
    if (g.length < 2) return;
    /* 2) Aynı ad grubu içinde telefon kararına göre bağlantılı kümeler (union-find):
       ikisi de boş → bağ yok; biri boş → bağ; ikisi dolu ortak telefon → bağ; ikisi dolu farklı → bağ yok. */
    var parent = [];
    g.forEach(function (_, i) { parent[i] = i; });
    function kok(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    function birlestir(a, b) { a = kok(a); b = kok(b); if (a !== b) parent[b] = a; }
    for (var i = 0; i < g.length; i++) {
      for (var j = i + 1; j < g.length; j++) {
        var k = telKarari(ogrTelefonlari(g[i].o), ogrTelefonlari(g[j].o));
        if (k === "ayni" || k === "bos") birlestir(i, j);
      }
    }
    var kumeler = {}, kumeSira = [];
    g.forEach(function (z, idx) {
      var r = kok(idx);
      if (!kumeler[r]) { kumeler[r] = []; kumeSira.push(r); }
      kumeler[r].push(z);
    });
    kumeSira.forEach(function (r) {
      var kume = kumeler[r];
      if (kume.length < 2) return;
      kume.sort(function (a, b) {
        var da = ogrDersVarMi(a.o) ? 0 : 1, db2 = ogrDersVarMi(b.o) ? 0 : 1;
        if (da !== db2) return da - db2;
        return a.idx - b.idx;
      });
      var tut = kume[0].o;
      var digerleri = kume.slice(1).map(function (z) { return z.o; });
      var tasinacak = "";
      if (!disListeNumara(tut.numara)) {
        for (var ti = 0; ti < digerleri.length; ti++) {
          if (disListeNumara(digerleri[ti].numara)) { tasinacak = digerleri[ti].numara; break; }
        }
      }
      if (tasinacak) y++;
      x += digerleri.length;
      plan.push({ anahtar: adN + "|" + r, tut: tut, digerleri: digerleri, numaraTasinacak: tasinacak });
    });
  });
  return { plan: plan, x: x, y: y, z: x };
}
function mukerrerOnayMetni() {
  var p = mukerrerPlani();
  return p.x + " mükerrer bulundu; " + p.y + " kayıt birleştirilecek (numara taşınacak), " + p.z + " kayıt silinecek.";
}
function mukerrerBolumHTML() {
  var p = mukerrerPlani();
  var rapor = "";
  if (MUKERRER_RAPOR_ACIK) {
    if (!p.plan.length) {
      rapor = '<div class="mt-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-[11.5px] font-semibold text-teal-700">Mükerrer kayıt bulunamadı.</div>';
    } else {
      var satirlar = p.plan.map(function (g) {
        var diger = g.digerleri.map(function (d) {
          var kk = telKarari(ogrTelefonlari(g.tut), ogrTelefonlari(d));
          var neden = "aynı ad · " + (kk === "ayni" ? "telefon eşleşiyor" : "biri boş");
          return esc(d.ad) + " (ID: " + esc(d.id || "—") + (disListeNumara(d.numara) ? " · No: " + esc(d.numara) : "") + " · " + neden + ")";
        }).join(", ");
        return '<tr class="border-t border-slate-100">' +
          '<td class="px-2 py-1 font-semibold text-slate-700">' + esc(g.tut.ad) + '</td>' +
          '<td class="px-2 py-1 text-slate-500">' + esc(g.tut.sinif || "—") + '</td>' +
          '<td class="px-2 py-1 text-[11px] text-slate-500">' + esc(g.tut.id || "—") + (ogrDersVarMi(g.tut) ? ' <span class="rounded-full bg-teal-100 text-teal-700 px-1.5 py-0.5 text-[10px] font-bold">dersli</span>' : "") + '</td>' +
          '<td class="px-2 py-1 text-[11px] text-slate-500">' + esc(disListeNumara(g.tut.numara) || "—") + (g.numaraTasinacak ? ' → <b class="text-teal-700">' + esc(g.numaraTasinacak) + '</b> (taşınacak)' : "") + '</td>' +
          '<td class="px-2 py-1 text-[11px] text-rose-600">' + diger + '</td></tr>';
      }).join("");
      rapor = '<div class="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] font-semibold text-amber-700">' + esc(mukerrerOnayMetni()) + '</div>' +
        '<div class="mt-2 overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="text-[11px] uppercase tracking-wide text-slate-400">' +
        '<th class="px-2 py-1">Tutulacak</th><th class="px-2 py-1">Sınıf</th><th class="px-2 py-1">ID</th><th class="px-2 py-1">Numara</th><th class="px-2 py-1">Silinecek mükerrer</th></tr></thead><tbody>' + satirlar + '</tbody></table></div>' +
        '<div class="mt-3"><button onclick="mukerrerUygula()" class="rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm transition-colors"><i class="fa-solid fa-code-merge mr-1"></i>Birleştir</button></div>';
    }
  }
  return katlaHTML({
    id: "mukerrer-bolum",
    kartId: "mukerrerKart",
    baslik: "Mükerrer Öğrencileri Birleştir",
    baslikSinif: "text-[14px] font-bold text-slate-900 whitespace-nowrap",
    ikon: "fa-solid fa-code-merge",
    ikonSinif: "w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-[15px] shrink-0",
    acik: false,
    sinif: "lg:col-span-3 self-start rounded-2xl border border-amber-100 bg-amber-50/40 p-5 mt-4",
    barSinif: "w-full flex items-center justify-between gap-3 text-left rounded-xl -mx-1 px-1 py-0.5 hover:bg-white/60 transition-colors",
    icerik: '<p class="text-[11.5px] text-slate-500 mt-3 leading-relaxed">Aynı normalize ad + soyadı olan kayıtları telefon kuralına göre tarar: yalnız telefonlar eşleşiyorsa ya da biri boşsa mükerrerdir; ikisi de boşsa veya ikisi dolu ve farklıysa mükerrer sayılmaz. Farklı isim + aynı telefon (kardeş/akraba) mükerrer sayılmaz. Sınıf farkı (11EA1 / 11-EA-1) ve yazım farkı (AHMET YILDIZ / Ahmet Yıldız) engel değildir. Önce rapor gösterilir; onaydan sonra tutulan kaydın (ders kaydı olan / eski kayıt) numarası boşsa mükerrerden kopyalanır ve mükerrer kayıt silinir. Tutulan ID ve ders bağlantıları korunur.</p>' +
      '<div class="flex flex-wrap items-center gap-2 mt-3">' +
        '<button onclick="mukerrerTara()" class="rounded-full border-2 border-amber-200 text-amber-700 hover:bg-amber-50 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-magnifying-glass mr-1"></i>Mükerrerleri Tara</button>' +
        '<button onclick="mukerrerUygula()" class="rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm transition-colors"><i class="fa-solid fa-code-merge mr-1"></i>Mükerrer Öğrencileri Birleştir</button>' +
      '</div>' + rapor
  });
}
function mukerrerCiz() {
  var el = document.getElementById("mukerrerKok");
  if (el) el.innerHTML = mukerrerBolumHTML();
}
function mukerrerTara() {
  MUKERRER_RAPOR_ACIK = true;
  mukerrerCiz();
}
function mukerrerDersTasi(kaynakId, hedefId, hedefAd) {
  Object.keys(DB).forEach(function (k) {
    if (k === "ogrenciler") return;
    var arr = DB[k];
    if (!Array.isArray(arr)) return;
    arr.forEach(function (it) {
      if (!it || typeof it !== "object") return;
      var degisti = false;
      if (it.ogrenciId === kaynakId) { it.ogrenciId = hedefId; degisti = true; }
      if (Array.isArray(it.ogrenciIds) && it.ogrenciIds.indexOf(kaynakId) >= 0) {
        var yeni = [];
        it.ogrenciIds.forEach(function (x) { var v = x === kaynakId ? hedefId : x; if (yeni.indexOf(v) < 0) yeni.push(v); });
        it.ogrenciIds = yeni; degisti = true;
      }
      if (degisti && "ogrenciAd" in it && hedefAd) it.ogrenciAd = hedefAd;
    });
  });
}
function mukerrerUygula() {
  var p = mukerrerPlani();
  if (!p.plan.length) { toast("Birleştirilecek mükerrer kayıt yok.", "uyari"); return; }
  onayAc({ baslik: "Mükerrer Öğrencileri Birleştir", metin: esc(mukerrerOnayMetni()), onay: "Evet, Birleştir", tehlikeli: false }, mukerrerUygulaOnayli);
}
function mukerrerUygulaOnayli() {
  var p = mukerrerPlani();
  if (!p.plan.length) { toast("Birleştirilecek mükerrer kayıt yok.", "uyari"); return; }
  MUKERRER_SNAPSHOT = JSON.stringify(DB);
  var silObj = [];
  p.plan.forEach(function (g) {
    var tut = g.tut;
    if (!tut.id) {
      var idli = null;
      for (var ii = 0; ii < g.digerleri.length; ii++) { if (g.digerleri[ii].id) { idli = g.digerleri[ii]; break; } }
      tut.id = idli ? idli.id : uid();
    }
    if (g.numaraTasinacak && !disListeNumara(tut.numara)) tut.numara = g.numaraTasinacak;
    g.digerleri.forEach(function (d) {
      if (d.id) mukerrerDersTasi(d.id, tut.id, tut.ad);
      silObj.push(d);
    });
  });
  DB.ogrenciler = DB.ogrenciler.filter(function (o) { return silObj.indexOf(o) < 0; });
  MUKERRER_RAPOR_ACIK = false;
  saveDB();
  yenile();
  mukerrerCiz();
  toast(p.x + " mükerrer kayıt birleştirildi — " + p.y + " numara taşındı, " + p.x + " kayıt silindi.", "basari", { geriAl: true, geriAlFn: "mukerrerGeriAl" });
}
function mukerrerGeriAl() {
  if (!MUKERRER_SNAPSHOT) { toast("Geri alınacak birleştirme yok.", "uyari"); return; }
  DB = JSON.parse(MUKERRER_SNAPSHOT);
  MUKERRER_SNAPSHOT = null;
  MUKERRER_RAPOR_ACIK = false;
  saveDB();
  yenile();
  mukerrerCiz();
  toast("Mükerrer birleştirme geri alındı ✓");
}

/* ---- Ayarlar & Yedekleme ---- */
function ayarTab() {
  var depolama = depolamaDurumu();
  var boyut = depolama.bayt;
  /* Son yedek zamanı: ayrı localStorage anahtarı; yoksa "Henüz yedek alınmadı" */
  var sonYedek = "Henüz yedek alınmadı";
  try {
    var _sy = localStorage.getItem(SON_YEDEK_KEY);
    if (_sy) { var _sd = new Date(_sy); if (!isNaN(_sd.getTime())) sonYedek = _sd.toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" }); }
  } catch (e) {}
  return '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">' +
    '<div class="lg:col-span-3 flex items-center gap-2 mt-1" data-ayar-grup="veri-yonetimi"><h3 class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 whitespace-nowrap"><i class="fa-solid fa-database mr-1.5 text-teal-400"></i>Veri Yönetimi</h3><div class="h-px flex-1 bg-slate-100"></div></div>' +
    '<div id="arsivGuvenligiKart" class="lg:col-span-1 rounded-2xl border border-slate-100 p-5">' +
      '<div class="w-11 h-11 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center text-lg mb-3"><i class="fa-solid fa-database"></i></div>' +
      '<h4 class="text-[14px] font-bold text-slate-900">Arşiv Güvenliği</h4>' +
      '<p class="text-[12px] text-slate-500 mt-1.5 leading-relaxed">Öğretmenler, öğrenciler, istekler ve <b>tüm ders geçmişi</b> bu bilgisayarın tarayıcısında saklanır. Bilgisayar değişirse veya tarayıcı verisi temizlenirse kaybolmaması için düzenli yedek alın.</p>' +
      '<div class="flex flex-col gap-2 mt-4">' +
        '<button onclick="yedekAl()" class="rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-bold px-5 py-2.5 shadow-sm transition-colors"><i class="fa-solid fa-download mr-1.5"></i>Sistem Verilerini Bilgisayara Yedekle (.json)</button>' +
        '<button onclick="document.getElementById(\'dosyaYukle\').click()" class="rounded-full border-2 border-teal-200 text-teal-600 hover:bg-teal-50 text-[13px] font-bold px-5 py-2.5 transition-colors"><i class="fa-solid fa-upload mr-1.5"></i>Yedekten Veri Yükle</button>' +
        /* D67-OTOMATIK-YEDEK: depo-indexeddb.js'in yazdığı yerel yedeği geri yükler (ikizi: yedekOku). */
        '<button onclick="otomatikYedektenYukle()" class="rounded-full border-2 border-slate-200 text-slate-600 hover:bg-slate-50 text-[13px] font-bold px-5 py-2.5 transition-colors"><i class="fa-solid fa-clock-rotate-left mr-1.5"></i>Otomatik Yedekten Geri Yükle</button>' +
      "</div>" +
      '<p class="text-[11px] text-slate-400 mt-3"><i class="fa-solid fa-circle-info mr-1"></i>Yedek dosyası tek bir .json dosyasıdır; USB belleğe veya buluta kopyalayabilirsiniz.</p>' +
    "</div>" +
    '<div class="lg:col-span-1 rounded-2xl border border-slate-100 p-5">' +
      '<div class="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center text-lg mb-3"><i class="fa-solid fa-layer-group"></i></div>' +
      '<h4 class="text-[14px] font-bold text-slate-900">Arşiv Durumu</h4>' +
      '<div class="grid grid-cols-2 gap-2.5 mt-3">' +
        '<div class="bg-slate-50 rounded-xl px-3 py-2.5"><div class="text-[18px] font-extrabold text-slate-800" style="font-variant-numeric:tabular-nums">' + DB.ogretmenler.length + '</div><div class="text-[11px] text-slate-400 font-semibold">Öğretmen</div></div>' +
        '<div class="bg-slate-50 rounded-xl px-3 py-2.5"><div class="text-[18px] font-extrabold text-slate-800" style="font-variant-numeric:tabular-nums">' + DB.ogrenciler.length + '</div><div class="text-[11px] text-slate-400 font-semibold">Öğrenci</div></div>' +
        '<div class="bg-slate-50 rounded-xl px-3 py-2.5"><div class="text-[18px] font-extrabold text-slate-800" style="font-variant-numeric:tabular-nums">' + Object.keys(DB.sinifProg).length + '</div><div class="text-[11px] text-slate-400 font-semibold">Sınıf programı</div></div>' +
        '<div class="bg-slate-50 rounded-xl px-3 py-2.5"><div class="text-[18px] font-extrabold text-slate-800" style="font-variant-numeric:tabular-nums">' + DB.dersler.length + '</div><div class="text-[11px] text-slate-400 font-semibold">Ders kaydı</div></div>' +
      "</div>" +
      '<div class="text-[11px] text-slate-400 mt-3"><i class="fa-solid fa-hard-drive mr-1"></i>Yerel depolama: ~' + depolama.kb + " KB (%" + depolama.oran + ") · Kuruluş: " + fmtTR(DB.kurulus || todayKey()) + "</div>" +
      depolamaKartiHTML(depolama) +
      '<div class="text-[11px] text-slate-400 mt-1">Son Yedek: <b>' + esc(sonYedek) + "</b></div>" +
    "</div>" +
    katlaHTML({
      id: "ayar-bakim",
      kartId: "bakimKart",
      baslik: "Bakım",
      baslikSinif: "text-[14px] font-bold text-slate-900 whitespace-nowrap",
      ikon: "fa-solid fa-rotate-left",
      ikonSinif: "w-11 h-11 rounded-2xl bg-rose-100 text-rose-500 flex items-center justify-center text-lg shrink-0",
      acik: false,
      sinif: "lg:col-span-1 self-start rounded-2xl border border-slate-100 p-5",
      barSinif: "w-full flex items-center justify-between gap-3 text-left rounded-xl -mx-1 px-1 py-0.5 hover:bg-slate-50 transition-colors",
      icerik: '<p class="text-[12px] text-slate-500 mt-3 leading-relaxed">Programı denemek için örnek veriler yükleyebilir ya da tüm arşivi sıfırlayabilirsiniz.</p>' +
        '<div class="flex flex-col gap-2 mt-4">' +
          '<button onclick="ornekYukle()" class="rounded-full border-2 border-slate-200 text-slate-600 hover:bg-slate-50 text-[13px] font-bold px-5 py-2 transition-colors"><i class="fa-solid fa-wand-magic-sparkles mr-1.5"></i>Örnek Verileri Yükle</button>' +
          '<button onclick="tumunuSil()" class="rounded-full border-2 border-rose-200 text-rose-500 hover:bg-rose-50 text-[13px] font-bold px-5 py-2 transition-colors"><i class="fa-solid fa-trash-can mr-1.5"></i>Tüm Verileri Sıfırla</button>' +
        "</div>" +
        '<p class="text-[11px] text-slate-400 mt-3"><i class="fa-solid fa-shield-halved mr-1"></i>Sıfırlamadan önce mutlaka yedek alın.</p>'
    }) + csvYonetimKartHTML() + cakismaRaporuHTML() + /* D63-CAKISMA-RAPORU: CSV kartının HEMEN SONRASI */ aylikExcelKartHTML() + /* AYLIK-EXCEL-RAPORU: aynı kart zinciri, CSV/çakışma kartlarının hemen yanında */ '<div id="disListeKok" class="lg:col-span-3">' + disListeBolumHTML() + "</div>" + /* D61-DIS-LISTE: csvYonetimKartHTML DIŞINDA (o kart ayrı assert edilir) */ '<div id="mukerrerKok" class="lg:col-span-3">' + mukerrerBolumHTML() + "</div>" + /* OGR-MUKERRER: mükerrer temizliği aynı Dış Liste kartının hemen altında */
    waSablonKartHTML() + /* WHATSAPP-GRUP: WhatsApp Mesaj Taslakları, Veri Yönetimi grubunun son kartı */
    '<div class="lg:col-span-3 flex items-center gap-2 mt-2" data-ayar-grup="program-tanimlama"><h3 class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 whitespace-nowrap"><i class="fa-solid fa-layer-group mr-1.5 text-teal-400"></i>Program Tanımlama</h3><div class="h-px flex-1 bg-slate-100"></div></div>' +
    donemYonetimiKartHTML() + "</div>";
}

/* ================================================================
   SINIFPROG-CSV-YAMASI: aktif dönem sınıf programı CSV dışa/içe aktarma
   - Dosya: yks-sinif-programi-<aktifDonemId>.csv — TEK dönem taşır.
   - Kolon başlığı (tam): schema;dataset;donemId;donemAd;sinifId;sinifAd;gun;kod;saat;durum;deger;degerJson
   - schema=yks-csv-v1 (mevcut CSV_SCHEMA), dataset=sinifProg.
   - sinifId DB.sinifIds'ten gelir (ID-birincil; ada göre eşleştirme YOK);
     sinifAd yalnız görüntüleme alanıdır.
   - gun/kod/saat KS kısa kod semantiği: sinifProg hücre anahtarı "G-K" biçimindedir
     (G = 0..6 gün, K = KISA_KOD no); saat = KISA_KOD[K].b başlangıç saati.
   - durum: "sinif" (sınıf dersi hücresi); boş hücreler satır üretilmez ama import'ta
     mevcut satır silinerek temsil edilir (round-trip kayıpsız).
   - deger/degerJson: sinifProg yapısını kayıpsız taşıyan bilgi alanları.
   - İçe aktarma atomiktir: tüm satırlar doğrulanmadan DB/localStorage değişmez;
     başarılı işlem TEK saveDB + identity-rebind + yenile.
   - Mevcut csvHucre/csvSatir/csvDosya/csvParse/csvIndir YENİDEN KULLANILIR (parser yazılmaz).
   ================================================================ */
var SINIFPROG_CSV_BASLIK = ["schema","dataset","donemId","donemAd","sinifId","sinifAd","gun","kod","saat","durum","deger","degerJson"];
var SINIFPROG_CSV_SNAPSHOT = null; /* son BAŞARILI sinifProg içe aktarması öncesi DB snapshot (oturum içi) */

function sinifProgCsvSaatOf(kod) {
  var k = KISA_KOD.filter(function (x) { return String(x.no) === String(kod); })[0];
  return k ? k.b : "";
}
function sinifProgCsvSatirlari() {
  var donemId = aktifDonemId();
  var donemAd = "";
  ((DB && Array.isArray(DB.donemler)) ? DB.donemler : []).forEach(function (d) {
    if (d && d.id === donemId) donemAd = d.ad || "";
  });
  var prog = sinifProgAktif(donemId) || {};
  var satirlar = [];
  Object.keys(prog).forEach(function (sinifAd) {
    var cells = prog[sinifAd];
    if (!Array.isArray(cells)) return;
    var sinifId = (DB.sinifIds && DB.sinifIds[sinifAd] != null) ? String(DB.sinifIds[sinifAd]) : "";
    cells.slice().sort(function (a, b) {
      var pa = String(a).split("-"), pb = String(b).split("-");
      return (Number(pa[0]) - Number(pb[0])) || (Number(pa[1]) - Number(pb[1]));
    }).forEach(function (key) {
      var p = String(key).split("-");
      var gun = p[0], kod = p.slice(1).join("-");
      var saat = sinifProgCsvSaatOf(kod);
      if (!saat) return; /* bilinmeyen kod: satır üretme (import zaten reddeder) */
      satirlar.push([
        CSV_SCHEMA, "sinifProg", donemId, donemAd, sinifId, sinifAd,
        gun, kod, saat, "sinif", key, JSON.stringify({ key: key })
      ]);
    });
  });
  return satirlar;
}
function sinifProgCsvIndir() {
  var donemId = aktifDonemId();
  csvIndir("yks-sinif-programi-" + donemId + ".csv", SINIFPROG_CSV_BASLIK, sinifProgCsvSatirlari());
  toast("Aktif dönem sınıf programı CSV indirildi ✓ (" + donemId + ")");
}
/* ---- sinifProg içe aktarma: parse → validate (tam) → TEK commit ---- */
function sinifProgCsvUygula(dosyalar) {
  var hedefDonem = aktifDonemId();
  var hatalar = [];
  var satirlar = []; /* { sn, sinifId, sinifAd, gun, kod, saat, durum, deger, degerJson } */
  dosyalar.forEach(function (d) {
    var satirMatrisi = csvParse(d.metin);
    if (!satirMatrisi.length) { hatalar.push(csvHata(d.ad, 1, "dosya", "Dosya boş")); return; }
    var baslik = satirMatrisi[0];
    var beklenen = SINIFPROG_CSV_BASLIK.join(";");
    if (baslik.join(";") !== beklenen) { hatalar.push(csvHata(d.ad, 1, "başlık", "Kolon başlığı uyuşmuyor: " + baslik.join(";"))); return; }
    satirMatrisi.slice(1).forEach(function (r, idx) {
      var sn = idx + 2;
      if (!r || !r.length || r.every(function (c) { return String(c).trim() === ""; })) return; /* tamamen boş satır yoksayılır */
      var o = {};
      SINIFPROG_CSV_BASLIK.forEach(function (k, i) { o[k] = r[i] != null ? r[i] : ""; });
      o._sn = sn;
      satirlar.push(o);
    });
  });
  if (!hatalar.length) {
    if (!satirlar.length) hatalar.push(csvHata("sinifProg", 1, "dosya", "Veri satırı yok"));
    var goren = {};
    satirlar.forEach(function (v) {
      var sn = v._sn;
      if ((v.schema || "").trim() !== CSV_SCHEMA) { hatalar.push(csvHata("sinifProg", sn, "schema", "Bilinmeyen schema: " + (v.schema || "(boş)"))); return; }
      if ((v.dataset || "").trim() !== "sinifProg") { hatalar.push(csvHata("sinifProg", sn, "dataset", "Bilinmeyen dataset: " + (v.dataset || "(boş)"))); return; }
      var dn = (v.donemId || "").trim();
      if (!dn) { hatalar.push(csvHata("sinifProg", sn, "donemId", "donemId boş (zorunlu)")); return; }
      if (dn !== hedefDonem) { hatalar.push(csvHata("sinifProg", sn, "donemId", "Dosya dönemi aktif dönemle uyuşmuyor (" + dn + " ≠ " + hedefDonem + ") — karışık/başka dönem RED")); return; }
      var sinifId = (v.sinifId || "").trim();
      var sinifAd = (v.sinifAd || "").trim();
      if (!sinifId) { hatalar.push(csvHata("sinifProg", sn, "sinifId", "sinifId boş (zorunlu)")); return; }
      if (!sinifAd) { hatalar.push(csvHata("sinifProg", sn, "sinifAd", "sinifAd boş")); return; }
      /* ID-birincil eşleştirme: ada göre tahmin YOK. sinifId DB.sinifIds'ten gelmeli. */
      var adById = null;
      Object.keys(DB.sinifIds || {}).forEach(function (ad) { if (String(DB.sinifIds[ad]) === sinifId) adById = ad; });
      if (!adById) { hatalar.push(csvHata("sinifProg", sn, "sinifId", "Bilinmeyen sinifId: " + sinifId)); return; }
      if (adById !== sinifAd) { hatalar.push(csvHata("sinifProg", sn, "sinifAd", "sinifAd sinifId ile uyuşmuyor (" + sinifAd + " ≠ " + adById + ") — ada göre eşleştirme yapılmaz")); return; }
      var gun = String(v.gun || "").trim();
      if (!/^\d+$/.test(gun) || Number(gun) < 0 || Number(gun) > 6) { hatalar.push(csvHata("sinifProg", sn, "gun", "Geçersiz gün: " + gun)); return; }
      var kod = String(v.kod || "").trim();
      var kodGecerli = KISA_KOD.some(function (x) { return String(x.no) === kod; });
      if (!kodGecerli) { hatalar.push(csvHata("sinifProg", sn, "kod", "Geçersiz KS kısa kod: " + kod)); return; }
      var saat = String(v.saat || "").trim();
      var kodSaat = sinifProgCsvSaatOf(kod);
      if (saat !== kodSaat) { hatalar.push(csvHata("sinifProg", sn, "saat", "Saat KS koduyla uyuşmuyor (" + saat + " ≠ " + kodSaat + ")")); return; }
      var durum = String(v.durum || "").trim();
      if (durum !== "sinif") { hatalar.push(csvHata("sinifProg", sn, "durum", "Geçersiz durum: " + (durum || "(boş)") + " (yalnız sinif)")); return; }
      var deger = String(v.deger || "").trim();
      var key = gun + "-" + kod;
      if (deger !== key) { hatalar.push(csvHata("sinifProg", sn, "deger", "deger hücre anahtarıyla uyuşmuyor (" + deger + " ≠ " + key + ")")); return; }
      var degerJson = String(v.degerJson || "").trim();
      if (degerJson) { try { var _j = JSON.parse(degerJson); if (!_j || typeof _j !== "object") throw 0; } catch (e) { hatalar.push(csvHata("sinifProg", sn, "degerJson", "Bozuk JSON")); return; } }
      var dupKey = sinifId + "|" + key;
      if (goren[dupKey]) { hatalar.push(csvHata("sinifProg", sn, "satır", "Yinelenen satır: " + sinifAd + " " + key)); return; }
      goren[dupKey] = 1;
    });
  }
  if (hatalar.length) return { ok: false, hatalar: hatalar };
  /* Tüm satırlar doğrulandı → derin kopya üzerinde uygula (mevcut programdan round-trip: silinen satır = boş hücre) */
  var kopya = JSON.parse(JSON.stringify(DB));
  var yeniProg = {};
  var adlardan = {};
  satirlar.forEach(function (v) {
    var sinifId = String(v.sinifId).trim();
    adlardan[sinifId] = String(v.sinifAd).trim();
  });
  Object.keys(adlardan).forEach(function (sid) { yeniProg[adlardan[sid]] = []; });
  satirlar.forEach(function (v) {
    yeniProg[String(v.sinifAd).trim()].push(String(v.deger).trim());
  });
  Object.keys(yeniProg).forEach(function (ad) { yeniProg[ad].sort(function (a, b) { var pa = a.split("-"), pb = b.split("-"); return (Number(pa[0]) - Number(pb[0])) || (Number(pa[1]) - Number(pb[1])); }); });
  kopya.sinifProgDonemler[hedefDonem] = yeniProg;
  kopya.sinifProgDonemId = hedefDonem;
  kopya.sinifProg = kopya.sinifProgDonemler[hedefDonem]; /* identity-rebind (JSON döngüsü sonrası referans eşitliği korunur) */
  return { ok: true, kopya: kopya, satir: satirlar.length, sinif: Object.keys(yeniProg).length };
}
function sinifProgCsvImportTetik(input) {
  csvDosyalarOku(input, function (dosyalar) {
    var sonuc = sinifProgCsvUygula(dosyalar);
    if (!sonuc.ok) {
      var mesaj = "Sınıf programı içe aktarma REDDEDİLDİ — hiçbir değişiklik yapılmadı.";
      if (sonuc.hatalar && sonuc.hatalar.length) {
        mesaj += " İlk hatalar: " + sonuc.hatalar.slice(0, 4).map(function (h) {
          return "[satır " + h.satir + (h.kolon ? " · " + h.kolon : "") + "] " + h.sebep;
        }).join(" | ");
      }
      toast(mesaj, "hata");
      if ($("csvMesaj")) $("csvMesaj").innerHTML = '<span class="text-rose-600 font-bold">' + esc(mesaj) + "</span>";
      return;
    }
    /* Başarılı: snapshot al → identity-rebind commit → TEK saveDB + yenile */
    SINIFPROG_CSV_SNAPSHOT = JSON.stringify(DB);
    DB = sonuc.kopya;
    saveDB();
    yenile();
    var ozet = "Sınıf programı içe aktarıldı ✓ — " + sonuc.sinif + " sınıf, " + sonuc.satir + " hücre (" + aktifDonemId() + ")";
    toast(ozet);
    if ($("csvMesaj")) $("csvMesaj").innerHTML = '<span class="text-teal-600 font-bold">' + esc(ozet) + "</span>";
  });
}
/* SINIFPROG-CSV-YAMASI sonu */


/* ================================================================
   SABLON-KOPYA-YAMASI: boş döneme kaynak dönem SINIF PROGRAMINI kopyalama
   - Kapsam: YALNIZ sınıf programı (DB.sinifProgDonemler). Dersler/istekler KOPYALANMAZ.
   - Dolu hedef ASLA ezilmez: hedefte tek bir hücre bile varsa işlem RED, veri değişmez.
   - Deep-copy zorunlu: kök ve iç içe tüm nesne/dizi referansları kaynakla PAYLAŞILMAZ.
   - Hedef aktifse DB.sinifProg yeniden identity-rebind edilir; inaktifse görünüm değişmez.
   - DB.aktifDonemId ve DB.sinifProgDonemId bu işlemden ETKİLENMEZ.
   - Başarılı akış TEK saveDB() + mevcut yenile(); onay mevcut onayAc/onayOnayla altyapısıyla.
   ================================================================ */
function sablonKopyaProgramBosMu(prog) {
  if (!prog || typeof prog !== "object" || Array.isArray(prog)) return true;
  var adlar = Object.keys(prog);
  for (var i = 0; i < adlar.length; i++) {
    var hucreler = prog[adlar[i]];
    if (Array.isArray(hucreler) && hucreler.length > 0) return false;
  }
  return true;
}
function sablonKopyaDonemAdi(id) {
  var d = ((DB && Array.isArray(DB.donemler)) ? DB.donemler : []).filter(function (x) { return x && x.id === id; })[0];
  return d ? (d.ad || d.id) : String(id || "?");
}
function sablonKopyaUygula(kaynakId, hedefId) {
  /* Güvenlik: herhangi bir koşul bozuksa HİÇBİR veri değişmez */
  if (!kaynakId || !hedefId || kaynakId === hedefId) return false;
  if (!DB || !DB.sinifProgDonemler || typeof DB.sinifProgDonemler !== "object") return false;
  if (!DB.donemler || !Array.isArray(DB.donemler)) return false;
  var donemVar = function (id) { return DB.donemler.some(function (d) { return d && d.id === id; }); };
  if (!donemVar(kaynakId) || !donemVar(hedefId)) return false; /* kaynak/hedef yok */
  var kaynakProg = DB.sinifProgDonemler[kaynakId];
  if (!kaynakProg || typeof kaynakProg !== "object" || Array.isArray(kaynakProg)) return false; /* kaynak canonical değil */
  var hedefProg = DB.sinifProgDonemler[hedefId];
  if (!sablonKopyaProgramBosMu(hedefProg)) return false; /* hedef dolu — ezme YOK */
  var aktifId = aktifDonemId();
  if (aktifId === kaynakId && kaynakId !== hedefId) {
    /* kaynak aktif dönem: DB.sinifProg TEK canonical kaynak olmalı; bağlantısız eski görünüm kopyalanamaz */
  }
  var kaynakView = DB.sinifProg;
  if (kaynakId === aktifId && kaynakView && typeof kaynakView === "object" && !Array.isArray(kaynakView)) {
    var ayni = JSON.stringify(kaynakView) === JSON.stringify(kaynakProg);
    if (!ayni) return false; /* kaynak aktif ama canonical depo ile uyumsuz — RED (veri değişmez) */
  }
  /* AÇIK onay: kaynak + hedef adları metin içinde; mevcut onayAc/onayOnayla altyapısı */
  var kaynakAd = sablonKopyaDonemAdi(kaynakId);
  var hedefAd = sablonKopyaDonemAdi(hedefId);
  onayAc({
    baslik: "Sınıf programı kopyalansın mı?",
    metin: "<b>" + esc(kaynakAd) + "</b> döneminin sınıf programı, BOŞ olan <b>" + esc(hedefAd) + "</b> dönemine kopyalanacak. " +
      "Yalnızca sınıf programı kopyalanır — <b>dersler ve istekler kopyalanmaz</b>. Hedefteki mevcut program yoktur (boş).",
    onay: "Evet, Programı Kopyala"
  }, function () {
    /* Onay verildi; koşullar YENİDEN doğrulanır (onay beklerken veri değişmiş olabilir) */
    var k2 = DB.sinifProgDonemler[kaynakId];
    var h2 = DB.sinifProgDonemler[hedefId];
    if (!k2 || typeof k2 !== "object" || Array.isArray(k2)) return;
    if (!sablonKopyaProgramBosMu(h2)) { toast("Hedef dönem bu arada doldu — kopyalama iptal, hiçbir veri değişmedi.", "uyari"); return; }
    /* DEEP-COPY: JSON döngüsü → kök ve iç içe tüm referanslar kaynakla AYNI OLAMAZ */
    var kopya = JSON.parse(JSON.stringify(k2));
    if (kopya === k2) return; /* paranoia: referans paylaşımı olamaz */
    DB.sinifProgDonemler[hedefId] = kopya;
    /* Hedef aktif dönem ise DB.sinifProg yeniden identity-rebind (depodaki TA KENDİSİ) */
    if (aktifDonemId() === hedefId) {
      DB.sinifProg = DB.sinifProgDonemler[hedefId];
      if (DB.sinifProg !== DB.sinifProgDonemler[hedefId]) return; /* rebind assert'i — başarısızsa yazma yok */
    }
    /* DB.aktifDonemId ve DB.sinifProgDonemId ASLA değişmez (dokunulmadı) */
    saveDB();
    yenile();
    toast("Sınıf programı kopyalandı ✓ — " + kaynakAd + " → " + hedefAd);
  });
  return true;
}
/* SABLON-KOPYA-YAMASI sonu */

function yedekAl() {
  var simdi = new Date();
  /* Yerel saat/dakika (UTC DEĞİL): aynı gün alınan yedekler ad çakışmasın */
  var saatDk = String(simdi.getHours()).padStart(2, "0") + "-" + String(simdi.getMinutes()).padStart(2, "0");
  var paket = { uygulama: "YKS Birebir Takip", surum: 1, tarih: simdi.toISOString(), veri: DB };
  var blob = new Blob([JSON.stringify(paket, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "yks-birebir-yedek-" + todayKey() + "_" + saatDk + ".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  try { localStorage.setItem(SON_YEDEK_KEY, new Date().toISOString()); } catch(e) {}
  toast("Yedek dosyası indirildi ✓");
}
function yedekOku(input) {
  var f = input.files && input.files[0];
  input.value = "";
  if (!f) return;

  var asama = 'okuma';
  var oku = new FileReader();
  oku.onload = function () {
    try {
      var p = JSON.parse(oku.result);
      var v = p.veri && p.veri.dersler ? p.veri : p;
      if (p.veri && p.veri.dersler && (p.uygulama !== 'YKS Birebir Takip' || p.surum !== 1)) { toast('Bu yedek dosyası bu uygulamaya ait değil veya sürümü desteklenmiyor — yüklenmedi.', 'hata'); return; }
      if (!v || !Array.isArray(v.dersler)) throw new Error("format");
      asama = 'onay';
      onayAc({
        baslik: "Yedekten veri yüklensin mi?",
        metin: "Dosyadaki arşiv (<b>" + esc(f.name) + "</b>) yüklenecek ve <b>mevcut tüm veriler</b> bununla değiştirilecek. Bu işlem geri alınamaz.",
        onay: "Evet, Yükle",
        tehlikeli: true
      }, function () {
        DB = normalize(v);
        ksGec();
        saveDB();
        ui.editId = null; ui.ogrId = null; ui.sinifAd = null;
        yenile();
        toast("Arşiv başarıyla yüklendi ✓ (" + DB.dersler.length + " ders kaydı)");
      });
    } catch (e) {
      toast(asama === 'okuma' ? "Dosya okunamadı — geçerli bir YKS Birebir Takip yedek dosyası seçin." : "Beklenmeyen bir hata oluştu (dosya okundu, onay adımı başarısız) — sayfayı yenileyip tekrar deneyin.", "hata");
    }
  };
  oku.readAsText(f);
}
/* D67-OTOMATIK-YEDEK: depo-indexeddb.js'in tuttuğu yerel yedekten geri yükleme.
   - Yedek yok / IndexedDB yok / depo bozuk → HİÇBİR veri değişmez (yalnız toast).
   - Onay sonrası yol yedekOku ile AYNI kapıdır: LS → DB(normalize) → ksGec → saveDB → yenile.
   - LS ÖNCE yazılır: D66 sarmalayıcısı saveDB'de LS'ten merge ettiği için, eski arşivin
     yoklama/görüşme alanları geri yüklenen verinin üstüne geri gelmesin.
   - Zarf kontrolü: uygulama/sürüm uyuşmazsa RED (yedekOku ile aynı sözleşme). */
window.otomatikYedektenYukle = function () {
  if (!window.indexedDB) { toast("Tarayıcı IndexedDB desteklemiyor.", "hata"); return; }
  var req;
  try { req = indexedDB.open("yksOto_yedekDB", 1); }
  catch (e) { toast("Otomatik yedek deposu açılamadı.", "hata"); return; }
  /* İlk açılış / boş profil: store yoksa oluştur (yoksa transaction NotFoundError atar). */
  req.onupgradeneeded = function (e) {
    var db = e.target.result;
    if (!db.objectStoreNames.contains("yedekler")) db.createObjectStore("yedekler", { keyPath: "tarih" });
  };
  req.onerror = function () { toast("Otomatik yedek deposu açılamadı.", "hata"); };
  req.onsuccess = function (e) {
    var db = e.target.result;
    var okuma;
    try { okuma = db.transaction("yedekler", "readonly").objectStore("yedekler").getAll(); }
    catch (err) { db.close(); toast("Otomatik yedek bulunamadı.", "uyari"); return; }
    okuma.onerror = function () { db.close(); toast("Otomatik yedekler okunamadı.", "hata"); };
    okuma.onsuccess = function () {
      db.close();
      var yedekler = (okuma.result || []).filter(function (y) {
        return y && typeof y.tarih === "string" && y.uygulama === "YKS Birebir Takip" && y.surum === 1 && y.veri && Array.isArray(y.veri.dersler);
      }).sort(function (a, b) { return b.tarih.localeCompare(a.tarih); });
      if (!yedekler.length) { toast("Otomatik yedek bulunamadı.", "uyari"); return; }
      var son = yedekler[0];
      var o = son.ozet || {};
      var metin = "Son otomatik yedek: " + new Date(son.tarih).toLocaleString("tr-TR") + "<br>Ders: " + (o.ders || 0) + " · Öğrenci: " + (o.ogrenci || 0) + " · Öğretmen: " + (o.ogretmen || 0) + "<br><br>Mevcut tüm veriler bununla değiştirilecek. Onaylıyor musunuz?";
      onayAc({ baslik: "Otomatik Yedekten Geri Yükle", metin: metin, onay: "Evet, Yükle", tehlikeli: true }, function () {
        try { localStorage.setItem(LS_KEY, JSON.stringify(son.veri)); } catch (eLS) { /* LS dolu: DB yine yüklenir, saveDB uyarır */ }
        DB = normalize(son.veri);
        ksGec();
        saveDB();
        ui.editId = null; ui.ogrId = null; ui.sinifAd = null;
        yenile();
        toast("Otomatik yedek başarıyla geri yüklendi ✓");
      });
    };
  };
};
function ornekYukle() {
  onayAc({
    baslik: "Örnek veriler yüklensin mi?",
    metin: "Demo için hazır öğretmen, öğrenci ve ders arşivi yüklenecek. Mevcut veriler silinir.",
    onay: "Yükle", tehlikeli: true
  }, function () {
    DB = seedDB(); saveDB();
    ui.editId = null; ui.ogrId = null; ui.sinifAd = null;
    yenile();
    toast("Örnek veriler yüklendi ✓");
  });
}
/* ================= DONEM-OLUSTURMA-YAMASI: dönemli sınıf programı + yeni dönem =================
   - DB.sinifProgDonemler: { donemId: { sınıfAdı: [hücre anahtarları] } } — dönemli sınıf programı deposu.
   - Uyumluluk katmanı: DB.sinifProg her zaman AKTİF dönemin programını gösterir (renderer'lar değişmez).
   - sinifProgDonemleriBaslat: normalize/loadDB/yedek yükleme kapısından migration (idempotent, kayıpsız).
   - yeniDonemOlustur: Yönetim butonu; 2027/2028'i TEK kez oluşturur, o döneme geçer; ders/istek KOPYALAMAZ. */
var DONEM_YENI_ID = "donem-2027-2028";
var DONEM_YENI_AD = "2027/2028";
function sinifProgDonemleriBaslat(db) {
  if (!db || typeof db !== "object") return { p: 0 };
  var say = { p: 0 };
  if (!db.sinifProgDonemler || typeof db.sinifProgDonemler !== "object" || Array.isArray(db.sinifProgDonemler)) db.sinifProgDonemler = {};
  var hedef = (typeof db.sinifProgDonemId === "string" && db.sinifProgDonemId) || db.aktifDonemId || DONEM_ILK_ID;
  var mevcutHedef = db.sinifProgDonemler[hedef];
  /* Eski tek dönemlik DB.sinifProg içeriği hedef döneme KAYIPSIZ bağlanır (kopya, referans değil) */
  if (mevcutHedef == null && db.sinifProg && typeof db.sinifProg === "object") {
    db.sinifProgDonemler[hedef] = JSON.parse(JSON.stringify(db.sinifProg));
    say.p++;
  }
  /* Eksik dönem kayıtları: yalnız EKLENECEK anahtarlar; mevcut programlar ASLA silinmez/üzerine yazılmaz */
  (Array.isArray(db.donemler) ? db.donemler : []).forEach(function (d) {
    if (!d || !d.id) return;
    if (db.sinifProgDonemler[d.id] == null) { db.sinifProgDonemler[d.id] = {}; say.p++; }
  });
  if (db.sinifProgDonemId == null || db.sinifProgDonemId === "") { db.sinifProgDonemId = hedef; say.p++; }
  db.sinifProg = db.sinifProg && typeof db.sinifProg === "object" ? db.sinifProg : {};
  var aktifProg = db.sinifProgDonemler[hedef] || {};
  /* Uyumluluk: DB.sinifProg depodaki programın TA KENDİSİNE bağlanır (identity) — aksi halde program
     düzenlemeleri depoya ulaşmaz ve dönem değişiminde kaybolur. Sayaç yalnız İÇERİK değişince artar. */
  var __ayni = JSON.stringify(db.sinifProg) === JSON.stringify(aktifProg);
  db.sinifProg = aktifProg;
  if (!__ayni) say.p++;
  return say;
}
function sinifProgAktif(id) {
  var d = (typeof DB !== "undefined" && DB) || null;
  if (!d || !d.sinifProgDonemler || typeof d.sinifProgDonemler !== "object") return d ? d.sinifProg : {};
  return d.sinifProgDonemler[id] || d.sinifProgDonemler[DONEM_ILK_ID] || {};
}
function sinifProguDonemeBagla(id) {
  /* Dönem geçişi: DB.sinifProg aktif dönemin programına bağlanır; başka dönemin programı ÜZERİNE YAZILMAZ */
  if (!DB || typeof DB !== "object") return;
  var baglanacak = sinifProgAktif(id);
  DB.sinifProg = baglanacak;
}
function yeniDonemOlustur() {
  /* Hedef dönem zaten varsa: YENİ dönem/program kopyası OLUŞTURULMAZ, veri SİLİNMEZ — yalnız o döneme geçilir */
  if (DB.donemler.some(function (d) { return d && (d.id === DONEM_YENI_ID || d.ad === DONEM_YENI_AD); })) {
    donemSec(DONEM_YENI_ID);
    toast("2027/2028 dönemi zaten var — mevcut döneme geçildi.", "uyari");
    return;
  }
  /* İlk oluşturma: donemler'e YALNIZ BİR kayıt; dersler[]/istekler[] içine KOPYALAMA YOK */
  DB.donemler.push({ id: DONEM_YENI_ID, ad: DONEM_YENI_AD, aktif: false });
  /* Dönemli program: yalnız eksik anahtar; mevcut (2026/2027) programına DOKUNULMAZ */
  if (!DB.sinifProgDonemler || typeof DB.sinifProgDonemler !== "object" || Array.isArray(DB.sinifProgDonemler)) DB.sinifProgDonemler = {};
  if (DB.sinifProgDonemler[DONEM_YENI_ID] == null) DB.sinifProgDonemler[DONEM_YENI_ID] = {};
  /* Geçiş: aktifDonemId + sinifProgDonemId aynı id; DB.sinifProg yeni dönemin BOŞ programı */
  DB.aktifDonemId = DONEM_YENI_ID;
  DB.sinifProgDonemId = DONEM_YENI_ID;
  DB.donemler.forEach(function (d) { if (d) d.aktif = (d.id === DONEM_YENI_ID); });
  sinifProguDonemeBagla(DONEM_YENI_ID);
  saveDB();
  ui.editId = null; ui.ogrId = null; ui.sinifAd = null;
  yenile();
  toast("2027/2028 dönemi oluşturuldu ✓ — aktif dönem bu dönem oldu.");
}

function tumunuSil() {
  onayAc({
    baslik: "Tüm veriler silinsin mi?",
    metin: "Bütün arşiv (öğretmenler, öğrenciler, istekler, dersler) kalıcı olarak silinecek. Bu işlem geri alınamaz!",
    onay: "Evet, Sıfırla", tehlikeli: true
  }, function () {
    DB = bosDB(); saveDB();
    ui.editId = null; ui.ogrId = null; ui.sinifAd = null; ui.anchor = todayKey();
    yenile();
    toast("Tüm veriler sıfırlandı.", "uyari");
  });
}

/* ================================================================
   3) ÖĞRENCİ BİREBİR İSTEK HAVUZU
   ================================================================ */
// ===== SECTION: TALEP HAVUZU =====
function renderHavuz() {
  var bekleyen = aktifDonemKayitlari(DB.istekler).filter(function (r) { return r.durum === "bekliyor"; }).length; /* DONEM-SECICI-YAMASI: yalnız aktif dönem */
  var dersOps = '<option value="" disabled>Ders seçin</option>';
  DERSLER.forEach(function (d) { dersOps += '<option value="' + d.id + '">' + d.ad + "</option>"; });

  // -- Ders filtresi çipleri: Tüm Dersler + her ders için ayrı anlık filtre --
  var aktif = ui.istekFiltre || "";
  var gosterilen = aktifDonemKayitlari(DB.istekler).filter(function (r) { return !aktif || r.dersId === aktif; }); /* DONEM-SECICI-YAMASI: yalnız aktif dönem */
  var chips = '<div class="flex flex-wrap items-center gap-1.5 mb-3">' +
    '<span class="text-[11px] font-bold text-slate-400 uppercase tracking-wide mr-1"><i class="fa-solid fa-filter mr-1"></i>İstek Filtresi:</span>';
  chips += '<button onclick="istekFiltrele(\'\')" class="rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ' + (!aktif ? "bg-slate-800 text-white shadow-sm" : "bg-slate-100 text-slate-500 hover:bg-slate-200") + '">Tüm Dersler <span class="opacity-60">(' + DB.istekler.length + ")</span></button>";
  DERSLER.forEach(function (d) {
    var n = aktifDonemKayitlari(DB.istekler).filter(function (r) { return r.dersId === d.id; }).length; /* DONEM-SECICI-YAMASI: yalnız aktif dönem */
    if (!n) return;
    chips += '<button onclick="istekFiltrele(\'' + d.id + '\')" class="rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ' + (aktif === d.id ? d.bg + " " + d.tx + " ring-2 ring-offset-1 ring-slate-300" : d.bg + " " + d.tx + " opacity-60 hover:opacity-100") + '">' + d.ad + " (" + n + ")</button>";
  });
  chips += "</div>";

  // -- Kronolojik sıralama: tarih + saat, eskiden yeniye --
  var sirali = gosterilen.slice().sort(function (a, b) {
    var ka = (a.olusturma || "9999") + " " + String(a.saat || "00:00");
    var kb = (b.olusturma || "9999") + " " + String(b.saat || "00:00");
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });

  /* DÖNGÜ-28-YAMASI: kart listesi geniş ekranda İKİ SÜTUN grid (zigzag: 1 sol, 2 sağ, 3 sol…);
     dar ekranda tek sütun. Ayırıcı: sarmalayıcı relative + %50'de absolute 1px dikey çizgi
     (pointer-events-none; divide-x yerine — TEK çizgi garantisi). Üst filtreler, boş-havuz
     mesajı ve kart içeriği DEĞİŞMEDİ; kart sıralaması (sirali) ve draggable zinciri aynen. */
  var liste = '<div class="relative space-y-2 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-2 md:space-y-0">' +
    '<div aria-hidden="true" class="havuz-ayirici pointer-events-none absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-slate-200 md:block"></div>';
  if (!sirali.length) {
    liste += '<div class="md:col-span-2 border border-dashed border-slate-200 rounded-2xl py-10 text-center"><p class="text-[12px] text-slate-400">' + (aktif ? "Bu derse ait istek yok." : "Havuz boş — rehberlik servisinin öğrenci talepleri burada toplanır.") + "</p></div>";
  }
  sirali.forEach(function (r, i) {
    var o = DB.ogrenciler.find(function (x) { return x.id === r.ogrenciId; });
    var D2 = DERS[r.dersId];
    /* GRUP İSTEK: tüm üyeler istekOgrenciIds() üzerinden dinamik isimle, TEK kayıt olarak gösterilir */
    var uyeHtml = istekOgrenciIds(r).length > 1 ? ' <span class="grup-istek-uyeler inline-flex flex-wrap items-center gap-1 align-middle">' +
      istekOgrenciIds(r).slice(1).map(function (oid) {
        var mo = DB.ogrenciler.find(function (x) { return x.id === oid; });
        return mo ? '<span class="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-500 whitespace-normal break-words">' + birebirEtiketHTML(mo.ad, mo.sinif || "") + "</span>" : "";
      }).join("") + "</span>" : "";
    var bekliyor = r.durum === "bekliyor";
    var kartHTML = '<div draggable="' + bekliyor + '" data-istek="' + r.id + '" class="istek-kart flex flex-wrap items-center gap-3 rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 px-3.5 py-2.5 ' + (bekliyor ? "border-slate-100 hover:border-teal-300 cursor-grab active:cursor-grabbing" : "border-green-100 bg-green-50/40") + '"' +
      (bekliyor ? ' ondragstart="istekDrag(event, \'' + r.id + '\'); this.style.opacity=\'0.45\'" ondragend="istekDropHedef=null; this.style.opacity=\'\'"' : "") + ">" +
      avatar((o ? o.ad : r.ogrenciAd), i) +
      '<div class="flex-1 min-w-0"><div class="flex items-center gap-2 flex-wrap">' + '<span class="inline-flex rounded-full bg-slate-50 border border-slate-200 px-2.5 py-1 text-[13px] font-bold text-slate-800">' + (o ? birebirEtiketHTML(o.ad, o.sinif || "") : birebirEtiketHTML(r.ogrenciAd, null)) + '</span>' + uyeHtml +
      (D2 ? '<span class="rounded-full px-2 py-0.5 text-[11px] font-semibold ' + D2.bg + " " + D2.tx + '">' + D2.ad + "</span>" : "") +
      '<span class="text-[11px] font-medium rounded-full px-2 py-0.5 ' + (bekliyor ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700") + '">' + (bekliyor ? "Bekliyor" : "Planlandı") + "</span></div>" +
      '<div class="text-[11px] font-medium text-slate-500 whitespace-normal break-words mt-0.5">' + (r.konu ? "<i>Eksik konu:</i> " + esc(r.konu) : '<span class="italic text-slate-300">Konu belirtilmedi</span>') + "</div>" +
      '<div class="text-[11px] font-medium text-slate-400 mt-0.5"><i class="fa-regular fa-calendar mr-1"></i>📅 ' + fmtTR(r.olusturma) + (r.saat ? " · <i class=\'fa-regular fa-clock ml-1 mr-1\'></i>🕒 " + saatEtiket(r.saat) : "") + "</div></div>" +
      (bekliyor
        ? '<button onclick="formaAktar(\'' + r.id + '\')" title="Sürükleyip planlama formuna bırakın veya tıklayın" class="shrink-0 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm hover:shadow-md transition-all duration-200"><i class="fa-solid fa-calendar-plus"></i>Eşleştir &amp; Planla</button>'
        : '<span class="text-[11px] text-emerald-600 font-bold shrink-0"><i class="fa-solid fa-check mr-1"></i>Derse dönüştürüldü</span>') +
      '<button type="button" onclick="istekSil(\'' + r.id + '\')" aria-label="İsteği sil" title="İsteği sil" class="w-7 h-7 rounded-full text-slate-300 hover:text-rose-500 hover:bg-rose-50 shrink-0"><i class="fa-solid fa-trash-can text-[12px]"></i></button>' +
      (bekliyor ? istekUyeButonHTML(r) : "") + /* D37-HUCRE-GRUP: buton kart DOM'unun İÇİNDE (w-full satır — ayrı grid öğesi DEĞİL) */
      '</div>';
    /* D37-HUCRE-GRUP: her istek kart + (açıksa) editör TEK dış grid hücresinde gruplanır; editör kartın ALTINDA,
       kartla AYNI genişlikte. Hücre col-span ALMAZ → D28 zigzag + %50 ayırıcı çizgi aynen korunur. */
    liste += '<div class="istek-hucre min-w-0" data-istek-hucre="' + r.id + '">' + kartHTML + (bekliyor ? istekUyeEditorHTML(r) : "") + '</div>';
  });
  liste += "</div>";

  $("havuzBolum").innerHTML =
    '<div class="kart p-5">' +
      '<div class="flex flex-wrap items-center justify-between gap-3 mb-4">' +
        '<div><h2 class="text-[15px] font-bold text-slate-900 flex items-center gap-2"><i class="fa-solid fa-inbox text-slate-300"></i> Öğrenci Birebir İstek Havuzu</h2>' +
        '<p class="text-[11.5px] text-slate-400 font-medium">Kronolojik sıralı · Kartları sürükleyip planlama formuna bırakabilirsiniz</p></div>' +
        '<span class="rounded-full px-3 py-1.5 text-[11.5px] font-bold ' + (bekleyen ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-400") + '">' + bekleyen + " bekleyen istek</span></div>" +
      '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">' +
        /* DÖNGÜ-22: h-ogrenci KENDİ relative sarmalayıcısında — öneri popup'ı grid'e değil input'a ankrajlı (sol-üst yüzme düzeltmesi) */
        '<div class="relative min-w-0"><input id="h-ogrenci" list="dl-ogrenci" placeholder="Öğrenci adı" autocomplete="off" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-teal-400/40" /></div>' +
        '<select id="h-ders" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-teal-400/40">' + dersOps + "</select>" +
        '<input id="h-konu" placeholder="Eksik konu (örn. Paragraf)" autocomplete="off" class="lg:col-span-2 rounded-xl border border-slate-200 px-3 py-2.5 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
        '<button onclick="istekEkle()" class="rounded-full border-2 border-teal-200 text-teal-600 hover:bg-teal-50 text-[13px] font-bold px-4 py-2 transition-colors"><i class="fa-solid fa-plus mr-1.5"></i>İsteği Havuza Ekle</button>' +
        '<button onclick="istekGrupPanelAc()" class="rounded-full border-2 border-slate-200 text-slate-500 hover:border-teal-300 hover:text-teal-600 hover:bg-teal-50 text-[13px] font-bold px-4 py-2 transition-colors"><i class="fa-solid fa-user-group mr-1.5"></i>Ortak Grup İsteği</button>' +
      "</div>" +
      istekGrupOzetHTML() + chips + liste + "</div>";
  /* GRUP İSTEK: havuz bağlamında panel bu formdadır — render sonrası yeniden yerleştir (id çoğaltmadan) */
  if (grupPanelBaglami() === "havuz") {
    if (!document.getElementById("ek-ogrenciler")) renderFormDestek();
    else grupPanelYerlestir();
  }
}
function istekFiltrele(id) { ui.istekFiltre = id || ""; renderHavuz(); }
function istekDrag(ev, id) { istekDropHedef = id; if (ev.dataTransfer) { ev.dataTransfer.effectAllowed = "copy"; try { ev.dataTransfer.setData("text/plain", id); } catch (e) {} } }

function istekEkle() {
  var ad = $("h-ogrenci").value.trim();
  var dersId = $("h-ders").value;
  var konu = $("h-konu").value.trim();
  if (!ad) { toast("Öğrenci adı girin.", "hata"); return; }
  if (!dersId) { toast("Ders seçin.", "hata"); return; }
  var o = DB.ogrenciler.find(function (x) { return kucuk(x.ad) === kucuk(ad); });
  /* OTOMATIK-KAYIT-KAPALI: havuz isteği kayıtsız öğrenci oluşturmaz */
  if (!o) { toast("Bu isimde öğrenci bulunamadı. Lütfen önce kayıt edin.", "hata"); return; }
  DB.istekler.push({ id: uid(), ogrenciId: o.id, ogrenciAd: o.ad, dersId: dersId, konu: konu, durum: "bekliyor", olusturma: todayKey(), donemId: aktifDonemId() /* DONEM-DAMGA-YAMASI: yeni istek aktif döneme damgalanır */ });
  toast("İstek havuza eklendi ✓");
  renderHavuz(); renderFormDestek();
}
function formaAktar(id) {
  var r = DB.istekler.find(function (x) { return x.id === id; });
  if (!r || r.durum !== "bekliyor") return;
  var o = DB.ogrenciler.find(function (x) { return x.id === r.ogrenciId; });
  $("f-ogrenci").value = o ? o.ad : r.ogrenciAd;
  $("f-ders").value = r.dersId;
  $("f-konu").value = r.konu;
  ui.aktifIstekId = r.id;
  ui.editId = null;
  /* ISTEK-GRUP: grup İSTEĞİNDE tüm üyeler panele otomatik yüklenir (ilki ana/sahip, kalanı seçili);
     tekli istekte eski davranış birebir korunur (boş seçim, kapalı panel) */
  var _istekUyeleri = istekOgrenciIds(r).filter(function (oid) { return oid !== r.ogrenciId; });
  ui.grupPanelBaglam = "plan"; ui.havuzAnaId = null; /* istekten planlama her zaman plan bağlamında */
  ui.ekOgrenciIds = _istekUyeleri;
  if (ui.panelSecim) { ui.panelSecim.acik = _istekUyeleri.length > 0; ui.panelSecim.arama = ""; ui.panelSecim.sinif = ""; ui.panelSecim.anaId = r.ogrenciId; }
  duzenleBannerGuncelle();
  $("f-tarih").value = todayKey();
  gunSeritTazele(); /* istekten planlama bugüne döner → "Bugün" hapı seçili kalır */
  $("f-saat").value = "15:30";
  $("planKart").scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(function () { $("planKart").classList.add("ring-2", "ring-teal-300"); }, 500);
  setTimeout(function () { $("planKart").classList.remove("ring-2", "ring-teal-300"); }, 2600);
  toast("İstek planlama formuna aktarıldı. Tarih ve saati seçip kaydedin.");
  renderHavuz(); /* DÖNGÜ-26: havuz kartı anında tazelenir — eski hâliyle takılı kalmaz */
}
/* ================================================================
   D34-GRUP-UYE-YAZ ADIM-4 — HAVUZ İSTEĞİ: "Grup Üyelerini Ekle/Çıkar"
   Bekleyen bir isteğin üyeleri doğrudan kart üzerinden düzenlenir; kaydedince
   grupUyeYaz TEK KAPISINDAN ogrenciId + ogrenciIds SENKRON yazılır. Mevcut chip düzeni korunur.
   ================================================================ */
/* D37-HUCRE-GRUP: "Grup üyelerini ekle/çıkar" butonu TEK üreticiden — kart DOM'unun İÇİNE
   yerleşir (ayrı dış grid hücresi DEĞİL). Editör paneli ise kartın ALTINA, AYNI hücreye çizilir. */
function istekUyeButonHTML(r) {
  var uyeler = istekOgrenciIds(r);
  /* D38-UYE-BUTON-TOGGLE: aynı buton AÇ/KAPA — editör AÇIKKEN metin "Kapat" olur (2. tıklama kapatır). */
  var uyeAcik = ui.istekUyeId === r.id;
  return '<div class="istek-uye-buton w-full pt-0.5"><button type="button" onclick="istekUyeAc(\'' + esc(r.id) + '\')" class="text-[11px] font-bold ' + (uyeAcik ? "text-teal-600" : "text-slate-400 hover:text-teal-600") + ' inline-flex items-center gap-1 transition-colors"><i class="fa-solid fa-user-group text-[11px]"></i>' + (uyeAcik ? "Kapat" : "Grup üyelerini ekle/çıkar (" + uyeler.length + ")") + '</button></div>';
}
/* D39-UYE-ARAMA: arama normalizasyonu — hem SORGU hem AD aynı kuraldan geçer (Unicode NFC + Türkçe küçük harf). */
function istekUyeAramaNorm(s) {
  return trNormalize(String(s == null ? "" : s).normalize("NFC"));
}
/* D39-UYE-ARAMA: editör açıkken listelenecek öğrenci satırları (TEK üretici).
   KURAL: SEÇİLİ üye (ui.istekUyeTaslak) aramayla eşleşmese bile listede KALIR ve İŞARETLİ kalır;
   yalnız eşleşmeyen SEÇİLMEMİŞ öğrenciler gizlenir. Sorgu BOŞSA liste bugünkü hâliyle BİREBİR. */
function istekUyeListeHTML(rid) {
  var taslak = Array.isArray(ui.istekUyeTaslak) ? ui.istekUyeTaslak : [];
  var q = istekUyeAramaNorm(ui.istekUyeArama);
  var gorunur = q ? DB.ogrenciler.filter(function (o) {
    return taslak.indexOf(o.id) >= 0 || istekUyeAramaNorm(o.ad).indexOf(q) >= 0;
  }) : DB.ogrenciler;
  if (!gorunur.length) return '<div class="px-2 py-1.5 text-[11.5px] text-slate-400 italic">Sonuç yok</div>';
  return gorunur.map(function (o) {
    var sec = taslak.indexOf(o.id) >= 0;
    return '<label class="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white cursor-pointer"><input type="checkbox"' + (sec ? " checked" : "") +
      ' onchange="istekUyeSec(\'' + esc(rid) + '\',\'' + esc(o.id) + '\')" class="w-3.5 h-3.5 shrink-0 accent-teal-600" />' +
      '<span class="text-[11.5px] text-slate-600 truncate">' + esc(o.ad) + (o.sinif ? ' <span class="text-slate-300">· ' + esc(o.sinif) + "</span>" : "") + "</span></label>";
  }).join("");
}
/* D39-UYE-ARAMA: her tuşta TÜM editör yeniden çizilmez — YALNIZ #istek-uye-liste içeriği tazelenir;
   böylece arama input'u ODAĞI ve imleç konumu KORUNUR. Taslak/asgari seçim mantığı değişmez. */
function istekUyeAra(v) {
  ui.istekUyeArama = (v == null ? "" : String(v));
  var kutu = document.getElementById("istek-uye-liste");
  if (kutu && ui.istekUyeId) kutu.innerHTML = istekUyeListeHTML(ui.istekUyeId);
}
function istekUyeEditorHTML(r) {
  if (ui.istekUyeId !== r.id) return '';
  var taslak = Array.isArray(ui.istekUyeTaslak) ? ui.istekUyeTaslak : [];
  return '<div class="istek-uye-editor mt-1 rounded-xl border border-teal-200 bg-teal-50/40 p-2.5">' +
    '<div class="text-[11px] font-extrabold text-teal-700 mb-1"><i class="fa-solid fa-user-group mr-1"></i>Grup Üyelerini Ekle/Çıkar</div>' +
    /* D39-UYE-ARAMA: üstte sabit arama input'u — yazarken YALNIZ liste konteyneri tazelenir (odak/imleç korunur). */
    '<div class="relative mb-1.5">' +
      '<input id="istek-uye-arama" type="text" autocomplete="off" placeholder="Öğrenci ara…" value="' + esc(ui.istekUyeArama || "") + '" oninput="istekUyeAra(this.value)" class="w-full rounded-xl border border-slate-200 bg-white pl-7 pr-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
      '<i class="fa-solid fa-magnifying-glass absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-300 pointer-events-none"></i>' +
    '</div>' +
    '<div id="istek-uye-liste" class="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-x-3">' + istekUyeListeHTML(r.id) + "</div>" +
    '<div class="flex items-center gap-2 mt-2 flex-wrap">' +
      '<button type="button" onclick="istekUyeKaydet(\'' + esc(r.id) + '\')" class="rounded-full bg-teal-500 hover:bg-teal-600 text-white text-[11px] font-bold px-3 py-1.5 transition-colors">Kaydet</button>' +
      '<button type="button" onclick="istekUyeIptal()" class="rounded-full border border-slate-200 bg-white text-slate-500 hover:text-slate-700 text-[11px] font-bold px-3 py-1.5 transition-colors">İptal</button>' +
      '<span class="text-[11px] text-slate-400 ml-auto">' + (taslak.length ? taslak.length + " üye seçili" : "üye seçilmedi — en az 1 gerekli") + "</span>" +
    "</div></div>";
}
function istekUyeAc(id) {
  var r = DB.istekler.find(function (x) { return x.id === id; });
  if (!r || r.durum !== "bekliyor") { toast("Yalnızca bekleyen isteğin üyeleri düzenlenebilir.", "uyari"); return; }
  /* D38-UYE-BUTON-TOGGLE: AYNI kartın butonu 2. kez → editör KAPANIR (taslak atılır, editör durumu temizlenir). */
  if (ui.istekUyeId === id) { ui.istekUyeId = null; ui.istekUyeTaslak = []; ui.istekUyeArama = ""; renderHavuz(); return; } /* D39: kapanışta arama TEMİZLENİR */
  ui.istekUyeId = id; /* D38: başka kartın butonu → önceki editör bu TEK alan üzerinden KAPANIR (TEK açık editör) */
  ui.istekUyeTaslak = istekOgrenciIds(r).slice();
  ui.istekUyeArama = ""; /* D39: açılışta ve kart DEĞİŞİMİNDE arama temiz başlar */
  renderHavuz();
}
function istekUyeSec(id, oid) {
  if (ui.istekUyeId !== id) return;
  if (!Array.isArray(ui.istekUyeTaslak)) ui.istekUyeTaslak = [];
  var i = ui.istekUyeTaslak.indexOf(oid);
  if (i === -1) ui.istekUyeTaslak.push(oid); else ui.istekUyeTaslak.splice(i, 1);
  renderHavuz();
}
function istekUyeIptal() { ui.istekUyeId = null; ui.istekUyeTaslak = []; ui.istekUyeArama = ""; renderHavuz(); } /* D39: İptal'de arama TEMİZLENİR */
function istekUyeKaydet(id) {
  var r = DB.istekler.find(function (x) { return x.id === id; });
  if (!r) { istekUyeIptal(); return; }
  if (!Array.isArray(ui.istekUyeTaslak) || !ui.istekUyeTaslak.length) { toast("En az 1 üye seçin.", "hata"); return; }
  var ana = ui.istekUyeTaslak[0], ekler = ui.istekUyeTaslak.slice(1);
  grupUyeYaz(r, ana, ekler); /* D34-GRUP-UYE-YAZ ADIM-4: istek.ogrenciIds SENKRON güncellenir (tek kapı) */
  var anaO = DB.ogrenciler.find(function (x) { return x.id === ana; });
  if (anaO) r.ogrenciAd = anaO.ad;
  saveDB();
  ui.istekUyeId = null; ui.istekUyeTaslak = []; ui.istekUyeArama = ""; /* D39: başarılı Kaydet'te arama TEMİZLENİR */
  renderHavuz();
  toast("İstek üyeleri güncellendi ✓ (" + istekOgrenciIds(r).length + " üye)");
}
/* İSTEK-SIL: havuz kartındaki Sil butonu (bekleyen ve dönüştürülmüş kartlarda aynı) önce
   mevcut onayAc modalıyla onay ister. Onay sonrası YALNIZ DB.istekler'den kaldırılır;
   ders kayıtlarına (DB.dersler) dokunulmaz. Toast'ta Geri Al snapshot ile kaydı eski sırasına koyar. */
var istekSilSnapshot = null;
function istekSil(id) {
  var r = DB.istekler.find(function (x) { return x.id === id; });
  if (!r) return;
  onayAc({
    baslik: "İsteği Sil",
    metin: "Bu isteği silmek istediğinize emin misiniz?",
    onay: "Sil",
    tehlikeli: true
  }, function () { istekSilOnayli(id); });
}
function istekSilOnayli(id) {
  var sira = -1;
  for (var i = 0; i < DB.istekler.length; i++) { if (DB.istekler[i].id === id) { sira = i; break; } }
  if (sira === -1) return;
  if (ui.istekUyeId === id) { ui.istekUyeId = null; ui.istekUyeTaslak = []; ui.istekUyeArama = ""; } /* D39 */
  var kayit = DB.istekler[sira];
  istekSilSnapshot = { kayit: kayit, sira: sira };
  DB.istekler.splice(sira, 1);
  saveDB();
  yenile();
  toast("İstek silindi", "basari", { geriAl: true, geriAlFn: "istekSilGeriAl" });
}
function istekSilGeriAl() {
  var s = istekSilSnapshot;
  if (!s || !s.kayit) return;
  istekSilSnapshot = null;
  if (!DB.istekler.some(function (x) { return x.id === s.kayit.id; })) {
    var idx = s.sira < 0 ? 0 : (s.sira > DB.istekler.length ? DB.istekler.length : s.sira);
    DB.istekler.splice(idx, 0, s.kayit);
  }
  saveDB();
  yenile();
  toast("İstek geri alındı.");
}


// -- Havuz kartı, planlama formu kartına sürüklenip bırakıldığında isteği forma aktar --
// ===== SECTION: BOOT VE DERS PLANLAMA =====
document.addEventListener("DOMContentLoaded", function () {
  gunSeritOlustur();
  var pk = $("planKart");
  if (!pk) return;
  pk.addEventListener("dragover", function (e) {
    if (!istekDropHedef) return;
    e.preventDefault();
    if (ev_dnd) ev_dnd.dataTransfer.dropEffect = "copy";
    pk.classList.add("ring-2", "ring-teal-300");
  });
  pk.addEventListener("dragleave", function () { pk.classList.remove("ring-2", "ring-teal-300"); });
  pk.addEventListener("drop", function (e) {
    pk.classList.remove("ring-2", "ring-teal-300");
    if (!istekDropHedef) return;
    e.preventDefault();
    formaAktar(istekDropHedef);
    istekDropHedef = null;
  });
  /* DÖNGÜ-29-YAMASI: havuzBolum drop-zone — çizelgeden sürüklenen birebir dersi geri alır.
     Yalnız dersDropHedef doluysa aktifleşir; havuz isteği akışına DOKUNMAZ. Geçersiz/boş
     drop'ta veri DEĞİŞMEZ (dersHavuzaGeriBurak guard'ları + onay mekanizması). */
  var hv = $("havuzBolum");
  if (hv && !hv.__geriAlmaBagli) {
    hv.__geriAlmaBagli = true;
    hv.addEventListener("dragover", function (e) {
      if (!dersDropHedef) return;
      e.preventDefault();
      if (ev_dnd) ev_dnd.dataTransfer.dropEffect = "move";
      hv.classList.add("ring-2", "ring-teal-300");
    });
    hv.addEventListener("dragleave", function () { hv.classList.remove("ring-2", "ring-teal-300"); });
    hv.addEventListener("drop", function (e) {
      hv.classList.remove("ring-2", "ring-teal-300");
      if (!dersDropHedef) return;
      e.preventDefault();
      dersHavuzaGeriBurak(dersDropHedef);
    });
  }
});
var ev_dnd = null, istekDropHedef = null;
var dersDropHedef = null; /* DERS-TASI-YAMASI: haftalık tablo birebir ders kartının kaynak ID'si — aynı drop yolu, paralel sistem yok */
document.addEventListener("dragstart", function (e) { ev_dnd = e; });
document.addEventListener("dragend", function () { ev_dnd = null; dersDropHedef = null; }); /* DERS-TASI-RENDER: iptal edilen sürüklemede bayat hedef kalmasın */

/* ================================================================
   4) PLAN FORMU — hızlı öğretmen, liste destekleri, banner
   ================================================================ */
function dersOpsi() {
  var s = "";
  DERSLER.forEach(function (d) { s += '<option value="' + d.id + '">' + d.ad + "</option>"; });
  return s;
}
/* DÖNGÜ-19: Custom suggestion — native datalist popup'ı biçimlendirilemez; TÜM hostlar
   (birebir planlama öğrenci/öğretmen + havuz öğrenci) TEK renderer (ksSugSatirHTML) ile listelenir.
   Input değeri HAM ad kalır; list="..." kaldırılmadığı için native davranış da bozulmaz (listeler gizli). */
function ksSugOgrenci(q) {
  var s = trNormalize(q);
  return DB.ogrenciler.filter(function (o) { return !s || trNormalize(o.ad).indexOf(s) !== -1; })
    .map(function (o) { return { deger: o.ad, html: birebirEtiketHTML(o.ad, o.sinif || "") }; });
}
function ksSugOgretmen(q) {
  var s = trNormalize(q);
  return DB.ogretmenler.filter(function (t) { return !s || trNormalize(t.ad).indexOf(s) !== -1; })
    .map(function (t) { return { deger: t.ad, html: ksSugSatirHTML(t.ad, null, false) }; });
}
/* DÖNGÜ-21: özel öneri listesi scroll/resize ANKRAJI — liste input'a sabitlenir; scroll/resize'da
   yeniden konumlanır; yatay kayma yok (genişlik host rect'ten hesaplanır). jsdom gerçek layout
   ölçmediğinden geometri doğrulaması tarayıcıdadır; assertion'lar listener/kod yapısı üzerinden. */
function ksSugAnkraj(inpId, tip) {
  /* DÖNGÜ-22: popup in-flow absolute (top-full, left-0, right-0) — relative host ile OTOMATİK ankrajlı;
     scroll/resize JS konumlandırması gereksiz (kayma kanıtı gerektirmez). Fonksiyon uyumluluk için korunur. */
  void inpId; void tip;
}
function ksSugCiz(inpId, tip) {
  var inp = $(inpId); if (!inp) return;
  var liste = tip === "ogretmen" ? ksSugOgretmen(inp.value) : ksSugOgrenci(inp.value);
  var host = inp.parentNode; if (!host) return;
  var el = document.getElementById("ks-sug-" + tip);
  if (!el) {
    if (!host.insertAdjacentHTML) return;
    host.insertAdjacentHTML("beforeend", ksSugListeHTML(liste, tip));
    el = document.getElementById("ks-sug-" + tip);
    if (el && !inp.dataset.ksSug) {
      inp.dataset.ksSug = "1";
      inp.addEventListener("focus", function () { ksSugCiz(inpId, tip); if (el) el.classList.remove("hidden"); ksSugAnkraj(inpId, tip); });
      inp.addEventListener("input", function () { ksSugCiz(inpId, tip); if (el) el.classList.remove("hidden"); ksSugAnkraj(inpId, tip); });
      inp.addEventListener("blur", function () { setTimeout(function () { if (el) el.classList.add("hidden"); }, 160); });
    }
    if (el) el.addEventListener("mousedown", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-ks-sug]") : null;
      if (b && inp) { inp.value = b.getAttribute("data-ks-sug"); if (tip === "ogrenci") duzenleBannerGuncelle(); if (el) el.classList.add("hidden"); e.preventDefault(); }
    });
  } else {
    el.innerHTML = ksSugListeHTML(liste, tip).replace(/^<div[^>]*>/, "").replace(/<\/div>$/, "");
  }
}
function renderFormDestek() {
  var dlO = '<option value=""></option>';
  DB.ogrenciler.forEach(function (o) { dlO += '<option value="' + esc(o.ad) + '"></option>'; });
  $("dl-ogrenci").innerHTML = dlO;

  var dlT = '<option value=""></option>';
  DB.ogretmenler.forEach(function (t) { dlT += '<option value="' + esc(t.ad) + '"></option>'; });
  $("dl-ogretmen").innerHTML = dlT;
  /* DÖNGÜ-19: custom suggestion hostları — birebir planlama (f-ogrenci/f-ogretmen) + havuz (h-ogrenci) */
  ["f-ogrenci:ogrenci", "h-ogrenci:ogrenci", "f-ogretmen:ogretmen"].forEach(function (p) {
    var par = p.split(":"); var inp = $(par[0]);
    if (!inp) return;
    var host = inp.parentNode; if (!host) return;
    var st = host.style || {};
    if (!host.className || host.className.indexOf("relative") === -1) {
      if (host.classList && host.classList.add) { host.classList.add("relative"); }
    }
    ksSugCiz(par[0], par[1]);
  });

  var dersSec = $("f-ders");
  if (!dersSec.innerHTML.trim()) {
    /* BRANS-DERS-KURALI: öğretmen seçiliyse ders listesi yalnız izin verilen derslerle doldurulur */
    var _ogrtAd = $("f-ogretmen") ? $("f-ogretmen").value.trim() : "";
    var _ogrt = _ogrtAd ? DB.ogretmenler.find(function (x) { return kucuk(x.ad) === kucuk(_ogrtAd); }) : null;
    var _izinli = _ogrt ? bransDersIzinliDersler(_ogrt.id) : DERSLER.map(function (d) { return d.id; });
    var _opts = "";
    DERSLER.forEach(function (d) { if (_izinli.indexOf(d.id) >= 0) _opts += '<option value="' + d.id + '">' + d.ad + "</option>"; });
    if (!_opts) _opts = dersOpsi(); /* filtre boşsa tüm liste (güvenlik kayıtta) */
    dersSec.innerHTML = _opts;
  }

  var saatSec = $("f-saat");
  if (saatSec && !saatSec.options.length) saatSec.innerHTML = ksSeceneklerHTML(saatSec.value || "15:30");

  /* GRUP PANEL v2 — chip yerine: arama + sınıf filtresi + checkbox listesi */
  var ekPanel = '<div id="ek-ogrenciler" class="no-print rounded-2xl border border-slate-100 bg-slate-50/60 p-3 mt-2">' +
    '<div class="flex items-center justify-between gap-2">' +
      '<span class="text-[11px] font-bold text-slate-400 normal-case tracking-normal"><i class="fa-solid fa-user-group mr-1"></i>Grup Öğrencileri</span>' +
      '<button type="button" onclick="grupPanelToggle()" class="text-[11px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-teal-50 transition-colors"><i id="grup-panel-ok" class="fa-solid fa-chevron-down text-[11px] transition-transform"></i><span id="grup-panel-ok-yazi">＋ Grup Öğrencisi Ekle</span></button>' +
    '</div>' +
    '<div id="grup-ozet" class="mt-2"></div>' +
    '<div id="grup-panel-govde" class="hidden mt-2 pt-2 border-t border-slate-200/70"></div>' +
  "</div>";
  /* Paneli yalnızca bir kez ekle (idempotent; stub DOM'larda da güvenli) */
  if (!document.getElementById("ek-ogrenciler")) {
    var fOgrEl = $("f-ogrenci");
    if (fOgrEl && fOgrEl.insertAdjacentHTML) fOgrEl.insertAdjacentHTML("afterend", ekPanel);
  }
  /* ISTEK-GRUP-YAMASI v1 — havuz giriş satırının altına da aynı paneli ekle (isteği aktarılmış formda grup seçimi görünsün) */
  if (!document.getElementById("ek-ogrenciler")) {
    var hOgrEl = $("h-ogrenci");
    if (hOgrEl && hOgrEl.insertAdjacentHTML) hOgrEl.insertAdjacentHTML("afterend", ekPanel);
  }
  grupPanelYerlestir();
  grupPanelCiz();

  duzenleBannerGuncelle();
}
/* ---- GRUP PANEL v2: arama + sınıf filtresi + checkbox listesi (sınır yok, 10+ yalnızca uyarı) ---- */
function grupPanelToggle() {
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  ui.panelSecim.acik = !ui.panelSecim.acik;
  grupPanelCiz();
}
function grupPanelSecimler() {
  if (!Array.isArray(ui.ekOgrenciIds)) ui.ekOgrenciIds = [];
  return ui.ekOgrenciIds.filter(function (oid) { return DB.ogrenciler.some(function (x) { return x.id === oid; }); });
}
function grupAnaOgrenciId() {
  /* GRUP İSTEK: havuz bağlamında ana = İLK seçilen öğrenci (ui.havuzAnaId) */
  if (grupPanelBaglami() === "havuz") return ui.havuzAnaId || null;
  var inp = $("f-ogrenci");
  var ad = inp ? inp.value : "";
  if (!ad) return null;
  var o = DB.ogrenciler.find(function (x) { return kucuk(x.ad) === kucuk(ad); });
  return o ? o.id : null;
}
function grupPanelTumSiniflar() {
  var set = [];
  DB.ogrenciler.forEach(function (o) {
    var s = String(o.sinif || "").trim();
    if (s && set.indexOf(s) === -1) set.push(s);
  });
  return set;
}
function grupPanelListe() {
  var ps = ui.panelSecim || { acik: false, arama: "", sinif: "" };
  var q = trNormalize(ps.arama);
  var secili = grupPanelSecimler();
  var anaId = grupAnaOgrenciId();
  return DB.ogrenciler.filter(function (o) {
    if (q && trNormalize(o.ad).indexOf(q) === -1) return false;
    if (ps.sinif && String(o.sinif || "").trim() !== ps.sinif) return false;
    return true;
  }).map(function (o) {
    return { o: o, secili: secili.indexOf(o.id) !== -1, ana: o.id === anaId };
  });
}
/* Ana öğrenci değiştiğinde eski ana katılımcı olarak kalır (kopya oluşmaz; kayıtta ana ogrenciIds dışında tutulur) */
function grupPanelAnaDegisti() {
  if (grupPanelBaglami() === "havuz") { if (ui.panelSecim) ui.panelSecim.anaId = ui.havuzAnaId || null; return ui.havuzAnaId || null; }
  var ana = grupAnaOgrenciId();
  var eski = ui.panelSecim ? ui.panelSecim.anaId : null;
  if ((ui.editId || ui.aktifIstekId) && eski && eski !== ana && DB.ogrenciler.some(function (x) { return x.id === eski; })) {
    if (!Array.isArray(ui.ekOgrenciIds)) ui.ekOgrenciIds = [];
    if (ui.ekOgrenciIds.indexOf(eski) === -1) ui.ekOgrenciIds.push(eski);
  }
  if (ui.panelSecim) ui.panelSecim.anaId = ana;
  return ana;
}
function grupPanelSec(oid) {
  if (!oid) return;
  ui.uyeDegisti = true; /* D34-GRUP-UYE-YAZ: üye listesi panelden AÇIKÇA değiştirildi */
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  /* GRUP İSTEK (havuz bağlamı): İLK seçilen ana olur; ana çıkarılırsa sıradaki üye ana olur; kopya yazılmaz */
  if (grupPanelBaglami() === "havuz") {
    /* ISTEK-GRUP-ISTEGI-YAMASI-v5 (A): ui.grupPanelSira GROW-ONLY İLK-SEÇİM SIRA KAYDI'dır —
       YENİDEN OLUŞTURULMAZ; yalnızca BÜYÜR. Yeni öğrenci kaydın sonuna eklenir; ÇIKARMA kaydı bozmaz
       (slot korunur); yeniden seçimde öğrenci KAYITTAKİ eski slotuna DÖNER (sona itilmez);
       her id kayıtta EN FAZLA 1 kez. Görünür üyelik kaydın sırasına göre dizilir:
       ilk üye ana (havuzAnaId/ogrenciId), kalanı ekler (ogrenciIds). */
    if (!Array.isArray(ui.grupPanelSira)) ui.grupPanelSira = [];
    var _uyeler = [ui.havuzAnaId].concat(Array.isArray(ui.ekOgrenciIds) ? ui.ekOgrenciIds : [])
      .filter(function (v) { return v != null && v !== ""; });
    var _kayit = ui.grupPanelSira.filter(function (v) { return v != null && v !== ""; });
    if (_uyeler.indexOf(oid) !== -1) {
      _uyeler = _uyeler.filter(function (v) { return v !== oid; }); /* ÇIKARMA — sıra kaydı KORUNUR */
    } else {
      _uyeler.push(oid); /* EKLEME */
      if (_kayit.indexOf(oid) === -1) _kayit.push(oid); /* yalnızca İLK seçimde kayda girer */
      _uyeler.sort(function (a, b) { return _kayit.indexOf(a) - _kayit.indexOf(b); }); /* kayıt sırasına diz */
    }
    ui.grupPanelSira = _kayit.filter(function (v, i) { return _kayit.indexOf(v) === i; });
    ui.havuzAnaId = _uyeler[0] || null;
    ui.ekOgrenciIds = _uyeler.slice(1);
    grupPanelOzetCiz();
    grupPanelListeCiz();
    return;
  }
  var ana = grupPanelAnaDegisti();
  if (!Array.isArray(ui.ekOgrenciIds)) ui.ekOgrenciIds = [];
  var i = ui.ekOgrenciIds.indexOf(oid);
  if (i === -1) {
    if (ana && oid === ana) return; /* ana öğrenci iki kez seçilemez */
    ui.ekOgrenciIds.push(oid); /* sabit sınır yok — 10+ yalnızca uyarı */
  } else {
    ui.ekOgrenciIds.splice(i, 1);
  }
  grupPanelOzetCiz();
  grupPanelListeCiz();
}
function grupPanelAra(v) {
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  ui.panelSecim.arama = v;
  grupPanelListeCiz();
}
function grupPanelSinifSec(v) {
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  ui.panelSecim.sinif = v;
  grupPanelListeCiz();
}
function grupPanelOzetCiz() {
  var ozetEl = $("grup-ozet");
  if (!ozetEl) return;
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  /* ISTEK-GRUP-ISTEGI-YAMASI-v2 (E): havuz bağlamında plan tarafı yan etkisi YOK (ek listeye kopya yazılmaz) */
  var anaId = grupPanelBaglami() === "havuz" ? (ui.havuzAnaId || null) : grupPanelAnaDegisti();
  var secili = grupPanelSecimler();
  var katilimcilar = anaId ? [anaId] : [];
  secili.forEach(function (oid) { if (katilimcilar.indexOf(oid) === -1) katilimcilar.push(oid); });
  var toplam = katilimcilar.length;
  var chipler = secili.filter(function (oid) { return oid !== anaId; }).map(function (oid) {
    var o = DB.ogrenciler.find(function (x) { return x.id === oid; });
    return '<span class="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 pl-2.5 pr-1.5 py-1 text-[11px] font-semibold text-teal-700 whitespace-normal break-words">' + (o ? birebirEtiketHTML(o.ad, o.sinif || "") : "?") +
      '<button type="button" onclick="grupPanelSec(\'' + esc(oid) + '\')" title="Çıkar" class="w-4 h-4 -mr-0.5 rounded-full hover:bg-teal-200 text-teal-600 flex items-center justify-center"><i class="fa-solid fa-xmark text-[11px]"></i></button></span>';
  }).join("");
  var ic;
  if (!toplam) {
    ic = "";
  } else {
    ic = '<span class="text-[12px] font-bold text-slate-600"><i class="fa-solid fa-circle-check text-teal-500 mr-1"></i>' + toplam + " öğrenci seçildi</span>" +
      (chipler ? '<span id="grup-ozet-chips" class="flex flex-wrap items-center gap-1.5 mt-1.5">' + chipler + "</span>" : "");
  }
  if (toplam >= 10) {
    ic += '<div id="grup-panel-uyari" class="mt-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11.5px] font-semibold text-amber-700"><i class="fa-solid fa-triangle-exclamation mr-1"></i>' + toplam + ' öğrenci seçildi — geniş grup: kaydetmeden önce kontrol edin</div>';
  }
  ozetEl.innerHTML = ic;
}
function grupPanelListeCiz() {
  var listeEl = $("grup-panel-liste");
  if (!listeEl) return;
  listeEl.innerHTML = grupPanelListeHTML(); /* YAMASI-v5 (C): tek üretici; kapalıyken grupPanelCiz çağırmaz */
}
function grupPanelCiz() {
  var govdeEl = $("grup-panel-govde");
  if (!govdeEl) return;
  if (!ui.panelSecim) ui.panelSecim = { acik: false, arama: "", sinif: "" };
  grupPanelOzetCiz();
  var okEl = $("grup-panel-ok"), okYazi = $("grup-panel-ok-yazi");
  if (okEl) okEl.className = "fa-solid fa-chevron-" + (ui.panelSecim.acik ? "up" : "down") + " text-[11px] transition-transform";
  if (okYazi) okYazi.textContent = ui.panelSecim.acik ? "Kapat" : "＋ Grup Öğrencisi Ekle";
  /* ISTEK-GRUP-ISTEGI-YAMASI-v2 (B): kapalıyken markup KORUNUR (yalnızca gizlenir) — arama kutusu id'si DOM'da kalır;
     liste her durumda güncel seçimle çizilir */
  /* ISTEK-GRUP-ISTEGI-YAMASI-v3 (B-düzeltme): kapalıyken markup BOŞALTILIR (v2 öncesi davranış;
     grupPanelListeCiz zaten kapalıyken çizmez) — açılırken filtre markup'ı grupPanelGovdeHTML'den taze çizilir */
  if (!ui.panelSecim.acik) { govdeEl.classList.add("hidden"); govdeEl.innerHTML = ""; return; }
  govdeEl.classList.remove("hidden");
  govdeEl.innerHTML = grupPanelGovdeHTML();
  grupPanelListeCiz();
}

/* GUN-SERIT: Tarih alanının altındaki hızlı seçim şeridi — bugünden başlayan 7 gün.
   İlk iki buton "Bugün (Paz 6)" / "Yarın (Pzt 7)", kalan 5 gün "Sal 8" biçiminde.
   Tıklama yalnız #f-tarih değerini yazar (gg.aa.yyyy karşılığı YYYY-MM-DD); seçili hap yeşil. */
function gunSeritEtiket(i, k) {
  var dg = fromKey(k);
  var ad = GUN_KISA[dowIdx(k)] + " " + (dg ? dg.getDate() : "—");
  if (i === 0) return "Bugün (" + ad + ")";
  if (i === 1) return "Yarın (" + ad + ")";
  return ad;
}
function gunSeritOlustur() {
  var kap = $("gunSerit");
  if (!kap) return;
  var bugun = todayKey();
  var html = "";
  for (var i = 0; i < 7; i++) {
    var k = addDaysKey(bugun, i);
    html += '<button type="button" class="gun-serit-btn" data-tarih="' + k + '" onclick="gunSeritSec(this)">' + gunSeritEtiket(i, k) + '<span class="gun-serit-nokta" aria-hidden="true"></span></button>';
  }
  kap.innerHTML = html;
  var inp = $("f-tarih");
  /* Varsayılan: tarih alanı boşsa bugüne yazılır — "Bugün" hapı seçili gelir. */
  if (inp && !/^\d{4}-\d{2}-\d{2}$/.test(inp.value || "")) inp.value = bugun;
  gunSeritTazele();
}
/* Dolu/boş gün göstergesi: aktif dönemin iptal edilmemiş dersleri tarihe göre sayılır
   (veri localStorage'daki mevcut kayıtlardan, DB üzerinden okunur). */
function gunSeritDoluGunler() {
  var harita = {};
  var liste = (typeof aktifDonemKayitlari === "function") ? aktifDonemKayitlari(DB.dersler) : DB.dersler;
  (liste || []).forEach(function (l) {
    if (!l || l.durum === "iptal" || !l.tarih) return;
    harita[l.tarih] = (harita[l.tarih] || 0) + 1;
  });
  return harita;
}
/* Şerit dışı tarih: elle girilen tarih 7 günlük pencerenin dışındaysa şeridin EN BAŞINA
   o günü gösteren özel bir "seçili" hap eklenir ve şerit o güne kaydırılır. */
function gunSeritOzelTarih() {
  var kap = $("gunSerit");
  var inp = $("f-tarih");
  if (!kap || !inp || !kap.querySelectorAll || !kap.querySelector) return;
  var v = inp.value || "";
  var gecerli = /^\d{4}-\d{2}-\d{2}$/.test(v);
  var eski = kap.querySelector(".gun-serit-ozel");
  /* Aynı gün zaten özel hapta → dokunma: tıklama/yenilemede DOM yeniden kurulup
     şerit yeniden kaydırılmaz (odak/kaydırma sıçraması yok). */
  if (eski && gecerli && eski.getAttribute("data-tarih") === v) return;
  if (eski && eski.remove) eski.remove();
  if (!gecerli) return;
  var icinde = false;
  Array.prototype.forEach.call(kap.querySelectorAll(".gun-serit-btn"), function (b) {
    if (b.getAttribute("data-tarih") === v) icinde = true;
  });
  if (icinde) return;
  var d = fromKey(v);
  if (!d) return;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "gun-serit-btn gun-serit-ozel secili";
  b.setAttribute("data-tarih", v);
  b.setAttribute("aria-pressed", "true");
  b.setAttribute("title", "Seçili tarih (7 günlük şeridin dışında)");
  b.textContent = GUN_KISA[dowIdx(v)] + " " + d.getDate() + " " + AYLAR[d.getMonth()].slice(0, 3);
  b.onclick = function () { gunSeritSec(b); };
  if (kap.insertBefore && kap.firstChild) kap.insertBefore(b, kap.firstChild); else if (kap.appendChild) kap.appendChild(b);
  /* Yalnız YENİ eklenen hap için odaklama — her tazelemede kaydırma tekrarlanmaz. */
  if (b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest" });
}
function gunSeritSec(btn) {
  if (!btn) return;
  var inp = $("f-tarih");
  if (inp) inp.value = btn.getAttribute("data-tarih") || "";
  gunSeritTazele();
}
function gunSeritTazele() {
  var kap = $("gunSerit");
  var inp = $("f-tarih");
  if (!kap || !kap.querySelectorAll || !inp) return;
  gunSeritOzelTarih();
  var secili = inp.value || "";
  var dolu = gunSeritDoluGunler();
  Array.prototype.forEach.call(kap.querySelectorAll(".gun-serit-btn"), function (b) {
    var t = b.getAttribute("data-tarih");
    var sec = !!secili && t === secili;
    var dersVar = !!dolu[t];
    b.classList.toggle("secili", sec);
    b.classList.toggle("dolu", dersVar);
    b.classList.toggle("bos", !dersVar);
    b.setAttribute("aria-pressed", sec ? "true" : "false");
  });
}
function duzenleBannerGuncelle() {
  var banner = $("duzenleBanner");
  if (ui.editId) {
    var l = DB.dersler.find(function (x) { return x.id === ui.editId; });
    if (l) {
      banner.className = "inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-[11.5px] font-bold text-amber-700";
      banner.innerHTML = '<i class="fa-solid fa-pen"></i>Ders düzenleniyor: ' + (function(){ var _o=DB.ogrenciler.find(function(x){return x.ad===l.ogrenciAd;}); return birebirEtiketHTML(l.ogrenciAd, _o ? (_o.sinif||"") : null); })() + " · " + fmtTR(l.tarih) + " " + saatEtiket(l.saat);
      banner.classList.remove("hidden");
      $("btnBaslik").textContent = "Dersi Düzenle";
      $("btnPlanYazi").textContent = "Değişiklikleri Kaydet";
      $("btnVazgec").classList.remove("hidden");
      $("btnPlan").classList.remove("from-teal-500", "to-emerald-500");
      $("btnPlan").classList.add("from-amber-500", "to-orange-500");
      return;
    }
    ui.editId = null;
  }
  banner.className = "hidden";
  $("btnBaslik").textContent = "Birebir Ders Planla";
  $("btnPlanYazi").textContent = "Birebir Dersi Planla";
  $("btnVazgec").classList.add("hidden");
  $("btnPlan").classList.add("from-teal-500", "to-emerald-500");
  $("btnPlan").classList.remove("from-amber-500", "to-orange-500");
}
function vazgec() {
  ui.editId = null; ui.aktifIstekId = null;
  temizleForm();
  duzenleBannerGuncelle();
  toast("Düzenleme iptal edildi.");
}
function temizleForm() {
  $("f-ogrenci").value = "";
  $("f-konu").value = "";
  $("f-ogretmen").value = "";
  $("f-tarih").value = "";
  gunSeritTazele(); /* tarih boşaldı → hap vurgusu da kalkar */
  $("f-saat").value = "15:30";
  $("f-yoksay").checked = false;
  $("cakismaUyari").classList.add("hidden");
  ui.uyeDegisti = false;
  /* D59-GRUP-BOS: yeni ders/iptal sonrasi grup paneli KOSULSUZ bosalir — onceki/ana ogrenci secili kalmaz */
  ui.ekOgrenciIds = [];
  ui.grupPanelSira = [];
  ui.havuzAnaId = null;
  ui.grupPanelBaglam = "plan";
  ui.panelSecim = { acik: false, arama: "", sinif: "", anaId: null };
  renderFormDestek();
}
function hataKart(liste, sert, tip) {
  $("cakismaUyari").classList.remove("hidden");
  var baslik, altMetin;
  if (tip === "gecmisTarih") {
    baslik = "Geçmiş Tarih Uyarısı";
    altMetin = "Geçmişe ders planlamak için yukarıdaki <b>'Çakışmayı Yoksay ve Ders Yazmaya Zorla'</b> kutusunu işaretleyerek tekrar deneyin.";
  } else {
    baslik = "Çakışma tespit edildi — ders kaydedilmedi";
    altMetin = sert
      ? "Bu bir ogrenci cakismasidir — <b>yoksayilamaz</b>. Ders kaydedilmedi."
      : "Gerçekten planlamak istiyorsanız <b>“Çakışmayı Yoksay / Ekstra Kontenjan”</b> kutusunu işaretleyip tekrar kaydedin.";
  }
  $("cakismaUyari").innerHTML =
    '<div class="flex items-start gap-3.5 bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3.5 belir">' +
    '<span class="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-triangle-exclamation"></i></span>' +
    '<div class="flex-1"><b class="text-[13px] text-rose-700 block">' + baslik + '</b>' +
    '<ul class="text-[12.5px] text-rose-600/90 mt-1.5 space-y-1 list-disc list-inside">' + liste.map(function (m) { return "<li>" + m + "</li>"; }).join("") + "</ul>" +
    (tip === "gecmisTarih" ? '' : '<p class="text-[11px] text-rose-400 mt-2">' + altMetin + '</p>') + '</div></div>';
  $("cakismaUyari").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
/* D59-OGRENCI-SLOT-KURALI: ayni tarih+saat kodunda bir ogrenci (ana + grup uyeleri) en fazla 1 aktif derste olur. Cakismayi Yoksay bunu GECEMEZ. */
function ogrenciSlotCakismasiBul(adet, katilimcilar) {
  var saatKod = ksKodOf(adet.saat);
  var idler = (Array.isArray(katilimcilar) ? katilimcilar : []).filter(function (v, i, a) {
    return v != null && v !== "" && a.indexOf(v) === i;
  });
  var uyari = [];
  idler.forEach(function (oid) {
    var o = DB.ogrenciler.find(function (x) { return x.id === oid; });
    if (!o) return;
    var mevcut = DB.dersler.find(function (l) {
      return l.id !== (adet.id || "") && l.tarih === adet.tarih &&
        ksKodOf(l.saat) === saatKod && l.durum !== "iptal" &&
        dersOgrenciIds(l).indexOf(oid) >= 0;
    });
    if (mevcut) {
      uyari.push("<b>" + esc(gorselAd(o.ad)) + "</b> bu saatte (" + GUN_KISA[dowIdx(adet.tarih)] + " " + saatEtiket(adet.saat) + ") zaten <b>" + esc(gorselAd(mevcut.ogretmenAd || "?")) + "</b> ogretmeniyle planli. Bir ogrenci ayni saatte yalniz bir ogretmenden ders alabilir.");
    }
  });
  return uyari;
}
function duzeltmeBul(adet, yokSay, grupOgrenciIds) {
  var saatKod = ksKodOf(adet.saat);
  var di = dowIdx(adet.tarih);
  var key = di + "-" + saatKod;
  var uyari = [];
  var ogr = DB.ogretmenler.find(function (t) { return t.id === adet.ogretmenId; });
  if (ogr) {
    var tip = (ogr.avail.sinif && key in ogr.avail.sinif) ? "sinif" : (ogr.avail.musait.indexOf(key) >= 0) ? "musait" : "";
    if (tip === "sinif") uyari.push(ogr.ad + " öğretmeninin o saatte <b>Sınıf Dersi</b> var (" + GUN_KISA[di] + " " + saatEtiket(adet.saat) + ").");
    else if (tip === "musait") uyari.push(ogr.ad + " öğretmeni o saat için <b>Kapalı</b> olarak işaretli.");
    var cakisan = DB.dersler.find(function (l) {
      return l.ogretmenId === ogr.id && l.tarih === adet.tarih && ksKodOf(l.saat) === saatKod && l.durum !== "iptal" && l.id !== (adet.id || "");
    });
    if (cakisan) uyari.push("Aynı kısa kod saatinde " + ogr.ad + " öğretmeninin <b>" + esc(gorselAd(cakisan.ogrenciAd)) + "</b> ile başka bir dersi var (" + fmtTR(cakisan.tarih) + " " + saatEtiket(cakisan.saat) + ").");
    /* EK-DERS-DONEM-YAMASI: iki yönlü çakışma — birebir planlarken öğretmenin AKTİF DÖNEMDEKİ ek dersi de uyarılır.
       Diğer dönemdeki ek dersler uyarıya DAHİL EDİLMEZ; mesajda sınıf + ders adı + tarih/saat okunur. */
    var cakisanEkDers = aktifDonemKayitlari(Array.isArray(DB.ekDersler) ? DB.ekDersler : []).find(function (l) {
      return l.ogretmenId === ogr.id && l.tarih === adet.tarih && ksKodOf(l.saat) === saatKod && l.durum !== "iptal" && l.id !== (adet.id || "");
    });
    if (cakisanEkDers) {
      var _ekD = DERS[cakisanEkDers.dersId] || DERS.tur;
      uyari.push("Aynı saatte " + ogr.ad + " öğretmeninin <b>" + esc(cakisanEkDers.sinif) + "</b> sınıfıyla bir <b>" + _ekD.ad + "</b> ek dersi var (" + fmtTR(cakisanEkDers.tarih) + " " + saatEtiket(cakisanEkDers.saat) + ").");
    }
  }
  var o = DB.ogrenciler.find(function (s) { return s.id === adet.ogrenciId; });
  if (o && o.sinif && (DB.sinifProg[o.sinif] || []).indexOf(key) >= 0) {
    uyari.push(gorselAd(o.ad) + " öğrencisinin sınıfı (<b>" + o.sinif + "</b>) o kısa kod saatinde toplu derste.");
  }
  /* Grup dersi: ekOgrenciIds'teki her öğrenci de o gün+kod'da boş olmalı (dersOgrenciIds ile) */
  var grup = Array.isArray(grupOgrenciIds) ? grupOgrenciIds : [];
  if (grup.length) {
    var cakisanlar = [];
    DB.ogrenciler.forEach(function (s) {
      if (grup.indexOf(s.id) < 0) return;
      if (s.sinif && (DB.sinifProg[s.sinif] || []).indexOf(key) >= 0) cakisanlar.push(s.ad + " (sınıf dersi)");
      var dgr = DB.dersler.find(function (l) {
        return l.id !== (adet.id || "") && l.tarih === adet.tarih && ksKodOf(l.saat) === saatKod && l.durum !== "iptal" &&
          dersOgrenciIds(l).indexOf(s.id) >= 0;
      });
      if (dgr) cakisanlar.push(s.ad + " (" + (dgr.ogrenciAd || "?") + " ile dersi var)");
    });
    if (cakisanlar.length) uyari.push("<b>Grup öğrencisi çakışması:</b> " + cakisanlar.join(", ") + " — " + GUN_KISA[di] + " " + saatEtiket(adet.saat) + " saatinde müsait değil.");
  }
  return uyari;
}
function planla() {
  var ogrenciAd = $("f-ogrenci").value.trim();
  var dersId = $("f-ders").value;
  var konu = $("f-konu").value.trim();
  var ogretmenAd = $("f-ogretmen").value.trim();
  var tarih = $("f-tarih").value;
  var saat = $("f-saat").value;
  var yoksay = $("f-yoksay").checked;
  var hatalar = [];
  if (!ogrenciAd) hatalar.push("Öğrenci adı yazın.");
  if (!dersId) hatalar.push("Ders seçin.");
  if (!ogretmenAd) hatalar.push("Öğretmen seçin.");
  if (!tarih) hatalar.push("Tarih seçin.");
  if (!saat) hatalar.push("Saat seçin.");
  else {
    var k = KISA_KOD.filter(function (x) { return x.b === saat; })[0];
    if (!k) hatalar.push("Ders saati kısa kod saatlerinden biri olmalı (örn. 8 · 15:30-16:10).");
    
  }
  /* D32-GRUP-2UYE: İKİ öğrencili grup (ana + 1 ek) form kaydı da grup olmalı — havuz ortak grup
     isteği en az 2 TOPLAM üye kabul ediyor; form eşiği >=2 EK ile asimetrik kalıp 2. üyeyi düşürüyordu.
     0 ek → eski birebir akış AYNEN. */
  var grupOgrenciIds = Array.isArray(ui.ekOgrenciIds) ? ui.ekOgrenciIds.filter(function (oid, i) {
    return oid != null && ui.ekOgrenciIds.indexOf(oid) === i;
  }) : [];
  /* GRUP İSTEK: aktif istek grup isteği ise (ogrenciIds dolu) 1 ek ile bile grup dersi olur — üyeler korunur */
  var grupIstekAktif = !!ui.aktifIstekId && (function () {
    var _gr = DB.istekler.find(function (x) { return x.id === ui.aktifIstekId; });
    return !!_gr && istekOgrenciIds(_gr).length > 1;
  })();
  var grupModu = grupOgrenciIds.length >= 1; /* D32-GRUP-2UYE: ≥1 ek = ≥2 katılımcı = grup */
  if (grupModu) {
    var eksikler = grupOgrenciIds.filter(function (oid) { return !DB.ogrenciler.some(function (x) { return x.id === oid; }); });
    if (eksikler.length) hatalar.push("Grup öğrencisi bulunamadı (öğrenci silinmiş olabilir). Listeden çıkarıp tekrar ekleyin.");
  }
  if (hatalar.length) { hataKart(hatalar); return; }
  if (tarih < todayKey() && !yoksay) {
    hataKart(["Seçilen tarih geçmişte. Geçmişe ders planlamak için yukarıdaki <b>'Çakışmayı Yoksay ve Ders Yazmaya Zorla'</b> kutusunu işaretleyerek tekrar deneyin."], undefined, "gecmisTarih");
    return;
  }

  var o = DB.ogrenciler.find(function (x) { return kucuk(x.ad) === kucuk(ogrenciAd); });
  /* OTOMATIK-KAYIT-KAPALI: öğrenci yoksa oluşturulmaz; planlama reddedilir */
  if (!o) { hataKart(["Bu isimde öğrenci bulunamadı. Lütfen önce Öğrenci panelinden ekleyin."]); return; }
  /* GRUP PANEL: ana öğrenci grup listesinde iki kez olamaz (ana değişse bile) */
  grupOgrenciIds = grupOgrenciIds.filter(function (oid) { return oid !== o.id; });
  grupModu = grupOgrenciIds.length >= 1; /* D32-GRUP-2UYE: ana çıkarıldıktan sonra ≥1 ek = grup */
  var t = DB.ogretmenler.find(function (x) { return kucuk(x.ad) === kucuk(ogretmenAd); });
  /* OTOMATIK-KAYIT-KAPALI: öğretmen yoksa oluşturulmaz; planlama reddedilir */
  if (!t) { hataKart(["Bu isimde öğretmen bulunamadı. Lütfen önce Öğretmen Tanımlama sekmesinden ekleyin."]); return; }
  /* BRANS-DERS-KURALI: kaydetmeden önce zorunlu uygunluk — uygunsuz atama KAYDEDİLMEZ */
  if (typeof bransDersUygun === "function" && !bransDersUygun(t.id, dersId, konu)) {
    hataKart([typeof bransDersRedMesaji === "function" ? bransDersRedMesaji(t, dersId) : "Branş-ders uyumsuzluğu."]);
    return;
  }

  /* avail şema sapması (L1483 kuralı): kaydetmeden önce normalize() ile aynı şekle getir */
  if (!t.avail || typeof t.avail !== "object") t.avail = { sinif: {}, musait: [] };
  if (!Array.isArray(t.avail.musait)) t.avail.musait = [];
  if (Array.isArray(t.avail.sinif)) {
    var _sObj = {}; t.avail.sinif.forEach(function (k) { _sObj[k] = "Sınıf Dersi"; });
    t.avail.sinif = _sObj;
  }
  if (!t.avail.sinif || typeof t.avail.sinif !== "object") t.avail.sinif = {};
  var sertCakisma = ogrenciSlotCakismasiBul({ tarih: tarih, saat: saat, id: ui.editId || "" }, [o.id].concat(grupOgrenciIds));
  if (sertCakisma.length) { hataKart(sertCakisma, true); return; }
  var cakisma = duzeltmeBul({ ogrenciId: o.id, ogretmenId: t.id, tarih: tarih, saat: saat, id: ui.editId || "" }, yoksay, grupModu ? grupOgrenciIds : null);
  if (cakisma.length && !yoksay) { hataKart(cakisma); return; }
  $("cakismaUyari").classList.add("hidden");

  if (grupModu) {
    /* Tek ders kaydı — kopya değil; ogrenciIds dizisi + birebir uyumluluk için ogrenciId/ogrenciAd korunur */
    var tumKimlikler = [o.id].concat(grupOgrenciIds);
    var kimlikSet = {};
    tumKimlikler.forEach(function (g) { kimlikSet[g] = 1; });
    var toplam = Object.keys(kimlikSet).length;
    if (ui.editId) {
      var mg = DB.dersler.find(function (x) { return x.id === ui.editId; });
      if (mg) {
        grupUyeYaz(mg, o.id, grupOgrenciIds); /* D34-GRUP-UYE-YAZ: ek>0 ⇒ ogrenciIds ZORUNLU (tek kapı) */
        mg.ogrenciAd = o.ad;
        mg.dersId = dersId; mg.konu = konu;
        mg.ogretmenId = t.id; mg.ogretmenAd = t.ad;
        mg.tarih = tarih; mg.saat = saat; mg.kod = ksKodOf(saat);
        toast("Grup dersi güncellendi ✓ (" + toplam + " öğrenci)");
      }
      ui.editId = null;
    } else {
      var yeniGrup = {
        id: uid(), ogrenciAd: o.ad, dersId: dersId, konu: konu,
        ogretmenId: t.id, ogretmenAd: t.ad, tarih: tarih, saat: saat, kod: ksKodOf(saat),
        durum: "planlandi", olusturma: todayKey(),
        donemId: aktifDonemId() /* DONEM-DAMGA-YAMASI: yeni grup dersi aktif döneme damgalanır */
      };
      grupUyeYaz(yeniGrup, o.id, grupOgrenciIds); /* D34-GRUP-UYE-YAZ: ek>0 ⇒ ogrenciIds ZORUNLU (tek kapı) */
      DB.dersler.push(yeniGrup);
      toast("Grup dersi planlandı 🎉 " + toplam + " öğrenci · " + fmtTR(tarih) + " " + saatEtiket(saat));
      /* D34-GRUP-UYE-YAZ ADIM-4: istekten planlandıysa ilgili istek üyeleri SENKRON güncellenir + durum planlandi */
      if (ui.aktifIstekId) {
        var _r2 = DB.istekler.find(function (x) { return x.id === ui.aktifIstekId; });
        if (_r2) { grupUyeYaz(_r2, o.id, grupOgrenciIds); _r2.durum = "planlandi"; }
        ui.aktifIstekId = null;
      }
    }
  } else if (ui.editId) {
    var mevcut = DB.dersler.find(function (x) { return x.id === ui.editId; });
    if (mevcut) {
      /* D34-GRUP-UYE-YAZ KORUMA: düzenlemede form ek listesi boşalsa bile mevcut grup üyeleri
         SİLİNMEZ; üye çıkarma yalnızca panelden AÇIKÇA yapılır (ui.uyeDegisti) — o zaman da tek kapı temizler. */
      var _korunanEkler = Array.isArray(mevcut.ogrenciIds) ? mevcut.ogrenciIds.slice() : [];
      grupUyeYaz(mevcut, o.id, ui.uyeDegisti ? grupOgrenciIds : _korunanEkler);
      mevcut.ogrenciAd = o.ad;
      mevcut.dersId = dersId; mevcut.konu = konu;
      mevcut.ogretmenId = t.id; mevcut.ogretmenAd = t.ad;
      mevcut.tarih = tarih; mevcut.saat = saat; mevcut.kod = ksKodOf(saat);
      toast("Ders güncellendi ✓");
    }
    ui.editId = null;
  } else {
    DB.dersler.push({
      id: uid(), ogrenciId: o.id, ogrenciAd: o.ad, dersId: dersId, konu: konu,
      ogretmenId: t.id, ogretmenAd: t.ad, tarih: tarih, saat: saat, kod: ksKodOf(saat),
      durum: "planlandi", olusturma: todayKey(),
      donemId: aktifDonemId() /* DONEM-DAMGA-YAMASI: yeni ders aktif döneme damgalanır */
    });
    if (ui.aktifIstekId) {
      var r = DB.istekler.find(function (x) { return x.id === ui.aktifIstekId; });
      /* D34-GRUP-UYE-YAZ ADIM-4: tekli planlamada ilgili istek üyeleri SENKRON (ek yok ⇒ ogrenciIds temizlenir) */
      if (r) { grupUyeYaz(r, o.id, grupOgrenciIds); r.durum = "planlandi"; }
      ui.aktifIstekId = null;
    }
    toast("Ders planlandı 🎉 " + o.ad + " · " + fmtTR(tarih) + " " + saatEtiket(saat));
  }
  temizleForm();
  ui.anchor = haftaBaslangiciD(tarih);
  duzenleBannerGuncelle();
  yenile();
  $("planKart").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
// ===== SECTION: TAKVİM, DERS LİSTESİ VE PAYLAŞIM =====
function haftaBaslangiciD(k) { return addDaysKey(k, -dowIdx(k)); }

/* ================================================================
   AYLIK TAKVİM GÖRÜNÜMÜ: Ders Planla/Program ekranındaki görünüm değiştirici
   (Haftalık Görünüm | Aylık Görünüm). Görünüm durumu ui.filtre ile yönetilir:
   "hafta"/"gun" = haftalık, "ay" = aylık ızgara. Tek veri kaynağı DB.dersler
   (aktif dönem, iptal hariç). Bir güne tıklanınca o günün ders listesi açılır.
   ================================================================ */
function aylikGunKey(yil, ayIdx, gun) {
  var m = String(ayIdx + 1); if (m.length < 2) m = "0" + m;
  var g = String(gun); if (g.length < 2) g = "0" + g;
  return yil + "-" + m + "-" + g;
}
function takvimGorunum(g) {
  var hedef = g === "ay" ? "ay" : "hafta";
  ui.gunSecim = null;
  ui.gunSecimler = [];
  setFiltre(hedef);
  var bolum = null;
  try { bolum = document.getElementById("derslerBolum"); } catch (e) { bolum = null; }
  if (bolum && typeof bolum.scrollIntoView === "function") { try { bolum.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e2) {} }
}
/* Izgara verisi: Pzt başlangıçlı 7 kolon · baştaki/sondaki boşluklar null ·
   her gün için o gün planlanmış (iptal olmayan) birebir ders sayısı. */
function ayGridVerisi(anchorKey, kayitlar) {
  var ham = String(anchorKey || todayKey()).slice(0, 7) + "-01";
  var a = fromKey(ham) || fromKey(todayKey());
  var yil = a.getFullYear(), ay = a.getMonth();
  var ilk = new Date(yil, ay, 1);
  var bosluk = (ilk.getDay() + 6) % 7; /* Pzt=0, Paz=6 */
  var gunSayisi = new Date(yil, ay + 1, 0).getDate();
  var bugun = todayKey();
  var kaynak = Array.isArray(kayitlar) ? kayitlar : aktifDonemKayitlari(DB.dersler);
  var sayim = {};
  kaynak.forEach(function (l) {
    if (!l || !l.tarih) return;
    var t = String(l.tarih);
    if (t.slice(0, 7) !== ham.slice(0, 7)) return;
    if (!dersDurumGorunur(l)) return;
    var s = sayim[t] || (sayim[t] = { toplam: 0, yapildi: 0, gelmedi: 0 });
    s.toplam++;
    var d = durumBirlesik(l);
    if (d === "yapildi") s.yapildi++;
    else if (d === "gelmedi") s.gelmedi++;
  });
  var hucreler = [];
  for (var b = 0; b < bosluk; b++) hucreler.push(null);
  for (var g = 1; g <= gunSayisi; g++) {
    var k = aylikGunKey(yil, ay, g);
    var s2 = sayim[k] || { toplam: 0, yapildi: 0, gelmedi: 0 };
    hucreler.push({ key: k, gun: g, dersSayisi: s2.toplam, yapildi: s2.yapildi, gelmedi: s2.gelmedi, bugun: k === bugun });
  }
  while (hucreler.length % 7 !== 0) hucreler.push(null);
  return { yil: yil, ay: ay, ayAdi: AYLAR[ay], hucreler: hucreler };
}
function ayTakvimHTML() {
  var v = ayGridVerisi(ui.anchor);
  var gunAdlari = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  var basliklar = gunAdlari.map(function (g) {
    return '<div class="text-center text-[9px] sm:text-[10.5px] font-extrabold uppercase tracking-wide text-slate-400 py-1">' + g + '</div>';
  }).join("");
  var hucreHTML = v.hucreler.map(function (h) {
    if (!h) return '<div class="rounded-lg bg-slate-50/40 min-h-[40px] sm:min-h-[62px]"></div>';
    var stil = h.bugun
      ? "border-teal-500 bg-teal-50 ring-1 sm:ring-2 ring-teal-300"
      : (h.dersSayisi ? "border-slate-200 bg-white hover:border-teal-300" : "border-slate-100 bg-white hover:border-teal-200");
    /* DEVAMSIZLIK-ROZET: yapıldı/toplam. Gelmedi varsa kırmızı, tamamı yapıldıysa yeşil,
       yalnız planlıysa teal. Rozet metni "2/3" = 2 yapıldı / 3 ders. */
    var rozetRenk = h.gelmedi > 0 ? "bg-rose-500" : (h.yapildi > 0 && h.yapildi === h.dersSayisi) ? "bg-emerald-500" : "bg-teal-500";
    var rozetBaslik = h.yapildi + " yapıldı · " + h.gelmedi + " gelmedi · " + h.dersSayisi + " ders";
    return '<button type="button" onclick="takvimGunSec(\'' + h.key + '\')" title="' + esc(fmtTR(h.key)) + ' · ' + esc(rozetBaslik) + '"' +
      ' class="relative flex flex-col items-center justify-center rounded-lg border ' + stil + ' min-h-[40px] sm:min-h-[62px] px-0.5 sm:px-1 py-1 transition-colors">' +
      '<span class="text-[11px] sm:text-[13px] font-bold leading-none ' + (h.bugun ? "text-teal-700" : "text-slate-700") + '" style="font-variant-numeric:tabular-nums">' + h.gun + '</span>' +
      (h.dersSayisi ? '<span class="mt-0.5 sm:mt-1 inline-flex items-center justify-center rounded-full ' + rozetRenk + ' text-white text-[9px] sm:text-[10px] font-extrabold min-w-[15px] sm:min-w-[18px] h-[15px] sm:h-[18px] px-1" title="' + esc(rozetBaslik) + '" style="font-variant-numeric:tabular-nums">' + h.yapildi + '/' + h.dersSayisi + '</span>' : '') +
      '</button>';
  }).join("");
  return '<div class="no-print px-3 sm:px-5 pb-3" data-ay-takvim="1">' +
    '<div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">' +
      '<span class="text-[12px] font-extrabold text-slate-700">' + esc(v.ayAdi + " " + v.yil) + '</span>' +
      '<span class="text-[10.5px] font-semibold text-slate-400"><i class="fa-regular fa-hand-pointer mr-1"></i>Bir güne dokunun: o günün ders listesi açılır</span>' +
    '</div>' +
    '<div class="grid grid-cols-7 gap-0.5 sm:gap-1.5">' + basliklar + hucreHTML + '</div>' +
    '<div class="mt-2 flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-400">' +
      '<span><span class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1"></span>Yapıldı</span>' +
      '<span><span class="inline-block w-2 h-2 rounded-full bg-rose-500 mr-1"></span>Gelmedi var</span>' +
      '<span><span class="inline-block w-2 h-2 rounded-full bg-teal-500 mr-1"></span>Planlandı</span>' +
      '<span class="text-slate-300">Rozet: yapıldı / toplam ders</span>' +
    '</div>' +
  '</div>';
}
function takvimGunSec(k) {
  if (!k) return;
  ui.filtre = "gun";
  ui.anchor = k;
  ui.gunSecim = null;
  ui.gunSecimler = [];
  ui.sayfa = 1;
  renderOzet(); renderAnaliz(); renderDersler();
  var bolum = null;
  try { bolum = document.getElementById("derslerBolum"); } catch (e) { bolum = null; }
  if (bolum && typeof bolum.scrollIntoView === "function") { try { bolum.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e2) {} }
}

/* ================================================================
   5) DERSLER TABLOSU + AKSİYON ÇUBUĞU
   ================================================================ */
function setFiltre(f) {
  ui.filtre = f;
  ui.sayfa = 1; /* DERS-LISTE-SAYFALAMA: filtre değişti → ilk sayfaya dön */
  ui.aramaMetni = ""; /* DERS-ARAMA: filtre değişiminde arama metni sıfırlanır */
  istekDropHedef = null;
  if (f === "tumu") { /* anchor kullanılmaz */ }
  else if (f === "hafta") ui.anchor = haftaBaslangiciD(ui.anchor);
  else if (f === "ay") ui.anchor = ui.anchor.slice(0, 7) + "-01";
  else ui.anchor = ui.anchor.slice(0, 4) + "-01-01";
  if (f !== "hafta" && f !== "gun") { ui.gunSecim = null; ui.gunSecimler = []; }
  renderOzet(); renderAnaliz(); renderDersler();
}
/* CIZELGE-KILIT: haftalık öğretmen çizelgesinin TEK açma/kapama kapısı. Mevcut slot bazlı `kilitli`
   değişkenlerine (istekBurak/dersBurak) DOKUNMAZ; ayrı bir global durumdur (ui.cizelgeKilitli). */
/* CIZELGE-KILIT: TEK doğruluk kaynağı — durum her zaman BOOLEAN'a normalize edilir.
   localStorage/eski sürüm/başka bir katman `"0"`, `"false"`, 0 gibi değer yazsa bile
   `if (ui.cizelgeKilitli)` truthy tuzağına düşülmez ("0" string'i truthy'dir). */
function cizelgeKilitAktifMi() {
  var v = ui.cizelgeKilitli;
  return v === true || v === 1 || v === "1" || v === "true";
}
function cizelgeKilitDegistir() {
  ui.cizelgeKilitli = !cizelgeKilitAktifMi(); /* CIZELGE-KILIT: normalize oku → tersine çevir */
  try { localStorage.setItem("yksOto_cizelgeKilitli_v1", ui.cizelgeKilitli ? "1" : "0"); } catch(e) {}
  /* CIZELGE-KILIT: önceki "kilitli" uyarı toast'ları ekranda kalıp yanıltmasın (3.2 sn yaşıyorlar). */
  try {
    var alan = document.getElementById("toastAlan");
    if (alan && typeof alan.innerHTML === "string") alan.innerHTML = "";
  } catch (eT) {}
  renderDersler();
  /* CIZELGE-KILIT: Yönetim grid'i de aynı anahtarla çizilir — buton durumu hemen yansısın */
  try { if (typeof renderYonetim === "function") renderYonetim(); } catch (e) {}
  console.log("Kilit durumu:", ui.cizelgeKilitli); /* GEÇİCİ TEŞHİS — sorun çözülünce kaldırılabilir */
  toast(ui.cizelgeKilitli ? "Çizelge kilitlendi 🔒" : "Çizelge kilidi açıldı 🔓");
}
/* CIZELGE-KILIT: inline onclick="window.cizelgeKilitDegistir()" her ortamda çalışsın diye AÇIK global atama
   (fonksiyon zaten top-level; bu atama yalnız güvence — davranış aynı). */
if (typeof window !== "undefined") window.cizelgeKilitDegistir = cizelgeKilitDegistir;
/* CIZELGE-KILIT: buton markup'ı — TÜM görsel özellikler INLINE (Tailwind sınıfı üretimine bağımlı değil),
   böylece sınıf/JIT sorunu olsa bile buton her zaman kırmızı/yeşil ve okunur kalır. */
function cizelgeKilitBtnHTML() {
  var k = cizelgeKilitAktifMi();
  var stil = "display:inline-flex;align-items:center;white-space:nowrap;border-radius:9999px;padding:6px 12px;font-size:11px;font-weight:800;line-height:1.2;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15);" +
    (k ? "background:#e11d48;color:#ffffff;border:1px solid #9f1239;" : "background:#ecfdf5;color:#047857;border:1px solid #6ee7b7;");
  /* KS-GRID-HIZALA: buton = durum anahtarı (aria-pressed) + eylem fiili (Kilitle / Kilidi aç) + FontAwesome kilit ikonu. */
  return '<button type="button" data-cizelge-kilit-btn="1" onclick="window.cizelgeKilitDegistir()" aria-pressed="' + (k ? "true" : "false") + '"' +
    ' aria-label="' + (k ? "Kilidi aç" : "Çizelgeyi kilitle") + '"' +
    ' title="' + (k ? "Çizelge kilitli — düzenlemek için kilidi açın" : "Çizelgeyi kilitle") + '"' +
    ' style="' + stil + '"><i class="fa-solid ' + (k ? "fa-lock" : "fa-lock-open") + '" aria-hidden="true" style="margin-right:5px"></i><span>' + (k ? "Kilidi aç" : "Kilitle") + "</span></button>";
}
/* KS-GRID-HIZALA: kilidin kalıcı olduğu ve neden kilitli olduğu tek cümleyle görünür. */
function cizelgeKilitNotHTML() {
  var k = cizelgeKilitAktifMi();
  return '<span class="ks-kilit-not" data-cizelge-kilit-not="1" data-izgara-yakala-disi="1" style="font-size:10.5px;font-weight:600;color:' + (k ? "#9f1239" : "#64748b") + ';">' +
    (k ? "Kilitli: ders taşıma ve boş hücrelere bırakma kapalı; bu tercih bu tarayıcıda kalıcıdır (localStorage)."
       : "Kilit açık: ders taşıyabilir ve boş hücrelere istek bırakabilirsiniz; bu tercih bu tarayıcıda kalıcıdır (localStorage).") +
    "</span>";
}
/* KS-GRID-HIZALA: renk lejantı — tek satır, noktalı; mobilde (i) butonuyla katlanır (CSS). */
function ksLejantHTML() {
  function oge(renk, metin) {
    return '<span class="ks-lejant-oge"><span class="ks-lejant-nokta ' + renk + '" aria-hidden="true"></span><span class="ks-lejant-yazi">' + metin + "</span></span>";
  }
  var ayrac = '<span class="ks-lejant-ayrac" aria-hidden="true">·</span>';
  return '<div class="ks-lejant" data-ks-lejant="1">' +
    '<button type="button" class="ks-lejant-btn" onclick="var p=this.parentElement;p.classList.toggle(\'ks-acik\');this.setAttribute(\'aria-expanded\',p.classList.contains(\'ks-acik\')?\'true\':\'false\');" aria-label="Renk lejantını göster" aria-expanded="false" title="Renk lejantı"><i class="fa-solid fa-circle-info" aria-hidden="true"></i></button>' +
    '<div class="ks-lejant-liste">' +
      oge("ks-lejant-birebir", "Birebir ders") + ayrac +
      oge("ks-lejant-sinif", "Sınıf dersi") + ayrac +
      oge("ks-lejant-ek", "Ek ders") + ayrac +
      oge("ks-lejant-mola", "Mola") +
    "</div></div>";
}
/* KS-GRID-HIZALA: ızgara kartı aksiyon çubuğu — Kopyala + İndir (mobilde yalnız ikon, aria-label). */
function izgaraAksiyonHTML() {
  var sinif = "inline-flex items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-600 px-2.5 py-1.5 transition-colors";
  return '<button type="button" data-izgara-kopyala="1" onclick="izgaraKopyala(this)" aria-label="Izgarayı görsel olarak panoya kopyala" title="Görseli panoya kopyala" class="' + sinif + '"><i class="fa-regular fa-copy" aria-hidden="true"></i><span class="hidden sm:inline">Kopyala</span></button>' +
    '<button type="button" data-izgara-indir="1" onclick="izgaraIndir(this)" aria-label="Izgarayı PNG olarak indir" title="PNG olarak indir" class="' + sinif + '"><i class="fa-solid fa-download" aria-hidden="true"></i><span class="hidden sm:inline">İndir</span></button>';
}
/* CIZELGE-KILIT: GÜVENCE — render sonrası başlıkta buton yoksa (bir katman markup'ı düşürdüyse)
   buton doğrudan DOM'a eklenir. Normal durumda hiçbir şey yapmaz (idempotent). */
function cizelgeKilitBtnOnar() {
  try {
    if (typeof document === "undefined" || !document.getElementById) return;
    var bolum = document.getElementById("derslerBolum");
    if (!bolum || typeof bolum.querySelector !== "function") return;
    var bas = bolum.querySelector('[data-cizelge-baslik="1"]');
    if (!bas || typeof bas.appendChild !== "function") return;
    if (typeof bas.querySelector === "function" && bas.querySelector("[data-cizelge-kilit-btn]")) return;
    var k = cizelgeKilitAktifMi();
    var b = document.createElement("button");
    b.setAttribute("type", "button");
    b.setAttribute("data-cizelge-kilit-btn", "1");
    b.setAttribute("data-izgara-yakala-disi", "1"); /* KS-GRID-HIZALA PNG: onarımla eklenen kilit butonu da yakalama dışında */
    b.setAttribute("onclick", "window.cizelgeKilitDegistir()");
    b.setAttribute("aria-pressed", k ? "true" : "false");
    b.setAttribute("title", k ? "Çizelge kilitli — düzenlemek için kilidi açın" : "Çizelgeyi kilitle");
    b.setAttribute("aria-label", k ? "Kilidi aç" : "Çizelgeyi kilitle");
    b.setAttribute("style", "margin-left:auto;display:inline-flex;align-items:center;white-space:nowrap;border-radius:9999px;padding:6px 12px;font-size:11px;font-weight:800;line-height:1.2;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.15);" +
      (k ? "background:#e11d48;color:#ffffff;border:1px solid #9f1239;" : "background:#ecfdf5;color:#047857;border:1px solid #6ee7b7;"));
    b.innerHTML = '<i class="fa-solid ' + (k ? "fa-lock" : "fa-lock-open") + '" aria-hidden="true" style="margin-right:5px"></i><span>' + (k ? "Kilidi aç" : "Kilitle") + "</span>";
    bas.appendChild(b);
  } catch (e) {}
}
function haftalikOgrtSec(id) { ui.haftalikOgrtId = id || null; ui.sayfa = 1; renderDersler(); }
/* DERS-LISTE-SAYFALAMA: sayfa gezinme — filtre sonucu (penceredeDersler) DEĞİŞMEZ, yalnız sayfa değişir */
function sayfaGit(yon) {
  var toplam = Math.max(1, Math.ceil(dersAramaUygula(penceredeDersler()).length / (ui.sayfaBoyut || 20)));
  ui.sayfa = Math.min(Math.max(1, (ui.sayfa || 1) + yon), toplam);
  renderDersler();
  var bolum = null;
  try { bolum = document.getElementById("derslerBolum"); } catch (e) { bolum = null; }
  if (bolum && typeof bolum.scrollIntoView === "function") { try { bolum.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e2) {} }
}
/* DERS-ARAMA: yazdıkça filtrele; render sonrası odak + imleç korunur (kutu yazarken kaybolmaz) */
function dersArama(v) {
  ui.aramaMetni = v == null ? "" : String(v);
  ui.sayfa = 1;
  renderDersler();
  var el = null;
  try { el = document.getElementById("dersAramaInput"); } catch (e) { el = null; }
  if (el) {
    try { if (typeof el.focus === "function") el.focus(); } catch (e1) {}
    try { if (typeof el.setSelectionRange === "function") { var n = String(el.value || "").length; el.setSelectionRange(n, n); } } catch (e2) {}
  }
}
/* GUN-FILTRE: gün pili = çoklu seçim (tıklama aç/kapa). Boş k ("Hafta" pili) =
   tüm günler seçili değilse hepsini seçer, hepsi seçiliyse temizler. */
function gunSec(k) {
  if (!k) {
    if (ui.filtre === "hafta") {
      var hg = haftaGunleri();
      var mev = gunSecimDizisi();
      var hepsi = hg.length > 0 && hg.every(function (g) { return mev.indexOf(g) >= 0; });
      gunSecimYaz(hepsi ? [] : hg);
    } else {
      gunSecimYaz([]);
    }
  } else {
    if (ui.filtre === "hafta" && haftaGunleri().indexOf(k) < 0) return;
    var d = gunSecimDizisi();
    var i = d.indexOf(k);
    if (i >= 0) d.splice(i, 1); else d.push(k);
    gunSecimYaz(d);
  }
  ui.sayfa = 1;
  renderDersler();
}
/* GUN-FILTRE: Dün / Bugün / Yarın kısayolu — hedef günün haftasına kayar ve
   yalnız o günü seçer (hafta oku + piller + seçim senkron). */
function gunKisayolGit(yon, bugunParam) {
  var hedef = addDaysKey(bugunParam || todayKey(), yon || 0);
  ui.filtre = "hafta";
  ui.anchor = haftaBaslangiciD(hedef);
  ui.sayfa = 1;
  ui.aramaMetni = "";
  istekDropHedef = null;
  gunSecimYaz([hedef]);
  renderOzet(); renderAnaliz(); renderDersler();
}
function navGit(yon) {
  if (ui.filtre === "tumu") return;
  istekDropHedef = null;
  var a = ui.anchor;
  if (ui.filtre === "gun") ui.anchor = addDaysKey(a, yon);
  else if (ui.filtre === "hafta") {
    ui.anchor = addDaysKey(a, yon * 7);
    var _wp = pencere();
    var _gs = gunSecimDizisi().filter(function (g) { return g >= _wp.start && g <= _wp.end; });
    gunSecimYaz(_gs);
  }
  else if (ui.filtre === "ay") {
    var d = fromKey(a.slice(0, 7) + "-01");
    if (!d) return;
    ui.anchor = toKey(new Date(d.getFullYear(), d.getMonth() + yon, 1));
  }  else {
    ui.anchor = (parseInt(a.slice(0, 4), 10) + yon) + "-01-01";
  }
  ui.sayfa = 1; /* DERS-LISTE-SAYFALAMA: tarih penceresi değişti → ilk sayfa */
  renderOzet(); renderAnaliz(); renderDersler();
}
function buguneDon() {
  ui.anchor = todayKey();
  ui.sayfa = 1; /* DERS-LISTE-SAYFALAMA: bugüne dönüş → ilk sayfa */
  istekDropHedef = null;
  if (ui.gunSecim || (Array.isArray(ui.gunSecimler) && ui.gunSecimler.length)) {
    var _w2 = pencere();
    var _gs2 = gunSecimDizisi().filter(function (g) { return g >= _w2.start && g <= _w2.end; });
    gunSecimYaz(_gs2);
  }
  renderOzet(); renderAnaliz(); renderDersler();
}
function guncelMi() {
  var t = todayKey();
  if (ui.filtre === "gun") return ui.anchor === t;
  if (ui.filtre === "hafta") return haftaBaslangiciD(ui.anchor) === haftaBaslangiciD(t);
  if (ui.filtre === "ay") return ui.anchor.slice(0, 7) === t.slice(0, 7);
  if (ui.filtre === "yil") return ui.anchor.slice(0, 4) === t.slice(0, 4);
  return true;
}
// ═══════════════════════════════════════════════════════════════
// HAFTALIK ÖĞRETMEN TABLOSU — Bir öğretmenin haftalık programı
// ═══════════════════════════════════════════════════════════════
/* SINIF-CHIP-ORTAK-YAMASI: haftalık çizelgedeki PEMBE sınıf dersi chip'i — TEK üretici.
   Veri alanı DAİMA t.avail.sinif["<günIdx>-<slotNo>"] (haftalık ve günlük aynı alan).
   Çağıran gerçek sınıf adını verir; ad boş/bulunamazsa çağıran chip BASMAZ (günlük de dahil).
   "Sınıf" yer tutucusu yalnız haftalığın MEVCUT davranışını korur (gerçek ad DAİMA önceliklidir). */
function sinifChipHTML(sinifAd) {
  return '<div class="rounded-lg bg-rose-100 border border-rose-200 px-1 py-1.5" title="Sınıf dersi — kilitli">' +
    '<div class="text-[8px] font-bold text-rose-700 leading-tight truncate whitespace-nowrap">' + esc((sinifAd || "Sınıf").substring(0, 14)) + '</div></div>';
}

/* KAPALI-OGRT-GIZLE: bir öğretmenin o gün Mola dışındaki TÜM saat slotları Kapalı
   (avail.musait'te) ve Sınıf Dersi yoksa true döner.
   Ders var/yok kontrolü çağırandadır (dersi olan öğretmen her zaman görünür). */
function ogrtTumSlotlariKapaliGun(t, di) {
  if (!t || !KISA_KOD.length) return false;
  var av = t.avail || {};
  var musait = Array.isArray(av.musait) ? av.musait : [];
  var sinif = (av.sinif && typeof av.sinif === "object") ? av.sinif : {};
  return KISA_KOD.every(function (slot) {
    var key = di + "-" + slot.no;
    if (Object.prototype.hasOwnProperty.call(sinif, key)) return false; /* Sınıf Dersi → Kapalı değil */
    return musait.indexOf(key) >= 0;
  });
}
function ogrtTumSlotlariKapaliMi(t, gunKey) {
  return ogrtTumSlotlariKapaliGun(t, dowIdx(gunKey));
}

function haftalikOgrtTablo() {
  var ogrtId = ui.haftalikOgrtId;
  if (!ogrtId) return "";
  var t = DB.ogretmenler.find(function(x){ return x.id === ogrtId; });
  if (!t) return "";
  var brans = DERS[t.brans];

  // Bu öğretmenin bu dönemin derslerini saat/gün bazında eşle
  var p = pencere();
  var dersMap = {};
  aktifDonemKayitlari(DB.dersler).forEach(function (l) { /* DONEM-SECICI-YAMASI: yalnız aktif dönem */
    if (l.ogretmenId !== t.id && (l.ogretmenAd || "") !== t.ad) return;
    if (!dersDurumGorunur(l)) return; /* D72: Yapıldı / Öğrenci Gelmedi kartları da görünür */
    if (p.start && (l.tarih < p.start || l.tarih > p.end)) return;
    var d = new Date(l.tarih + "T12:00:00");
    var gunIdx = (d.getDay() + 6) % 7;
    dersMap[gunIdx + "-" + ksKodOf(l.saat)] = l;
  });

  /* EK-DERS-GORUNUM: aktif dönemin ek dersleri ayrı haritaya — yalnız bu öğretmene ait, iptal olmayanlar */
  var ekMap = {};
  aktifDonemKayitlari(Array.isArray(DB.ekDersler) ? DB.ekDersler : []).forEach(function (l) {
    if (l.ogretmenId !== t.id && (l.ogretmenAd || "") !== t.ad) return;
    if (l.durum === "iptal") return;
    if (p.start && (l.tarih < p.start || l.tarih > p.end)) return;
    var d = new Date(l.tarih + "T12:00:00");
    var gunIdx = (d.getDay() + 6) % 7;
    ekMap[gunIdx + "-" + ksKodOf(l.saat)] = l; /* TEK kayıt: harita anahtarı duplicate yazmayı imkânsız kılar */
  });

  var cizelgeKilit = cizelgeKilitAktifMi(); /* CIZELGE-KILIT: kilitliyken sürükleme/bırakma özellikleri markup'a HİÇ basılmaz */
  var avail = t.avail || { sinif: {}, musait: [] };

  /* DÖNGÜ-17: 3 satırlı saat başlığı (no / b / e — b ve e EŞİT stil) + Mola kolonu (4 ile 5 arası,
     günlük tablodaki SAAT_SLOTLARI modeliyle AYNI konum ve emerald tonlar). Drop/ders eşlemesi bozulmaz:
     mola dalı hücre döngüsünde ders/drop dallarına HİÇ girmez. */
  var HAFTA_SLOTLARI = KISA_KOD.slice(0, 4).concat([{ no: "Mola", b: "12:00", e: "13:00", mola: true }], KISA_KOD.slice(4));
  var saatBaslik = "";
  HAFTA_SLOTLARI.forEach(function (k) {
    if (k.mola) {
      /* KS-GRID-OKUNURLUK: Mola başlığı nötr gri (yeşil yalnız durum için); yapı korunur: Mola / 12:00 / 13:00 */
      saatBaslik += "<th scope=\"col\" class='ks-mola-th px-2 py-2 text-center border-l border-slate-100 bg-slate-200' style='min-width:75px'>" +
        '<div class="text-[11px] font-extrabold text-slate-600">' + k.no + "</div>" +
        '<div class="text-[11px] font-semibold text-slate-500">' + k.b + "</div>" +
        '<div class="text-[11px] font-semibold text-slate-500">' + k.e + "</div></th>";
    } else {
      saatBaslik += "<th scope=\"col\" class='px-2 py-2 text-center border-l border-slate-100' style='min-width:75px'>" +
        '<div class="text-[11px] font-extrabold text-slate-600">' + k.no + "</div>" +
        '<div class="text-[11px] font-semibold text-slate-400">' + k.b + "</div>" +
        '<div class="text-[11px] font-semibold text-slate-400">' + k.e + "</div></th>";
    }
  });

  // Satırlar: her gün
  var gunAdlari = ["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
  var satirlar = "";
  for (var g = 0; g < 7; g++) {
    var gunAd = gunAdlari[g];
    var isPazar = g === 6;
    var bg = g % 2 === 0 ? "bg-white" : "bg-slate-50/50";

    /* KAPALI-OGRT-GIZLE: o gün Mola dışı tüm slotlar Kapalı ve ders/ek ders/sınıf dersi yoksa gün satırı çizilmez. */
    var gunAktifH = false; /* KAPALI-OGRT-GIZLE */
    for (var hi0 = 0; hi0 < HAFTA_SLOTLARI.length; hi0++) { /* KAPALI-OGRT-GIZLE */
      var slotH0 = HAFTA_SLOTLARI[hi0]; /* KAPALI-OGRT-GIZLE */
      if (slotH0.mola) continue; /* KAPALI-OGRT-GIZLE */
      var key0 = g + "-" + slotH0.no; /* KAPALI-OGRT-GIZLE */
      if (dersMap[key0] || ekMap[key0] || (avail.sinif && Object.prototype.hasOwnProperty.call(avail.sinif, key0))) { gunAktifH = true; break; } /* KAPALI-OGRT-GIZLE */
    } /* KAPALI-OGRT-GIZLE */
    if (!gunAktifH && ogrtTumSlotlariKapaliGun(t, g)) continue; /* KAPALI-OGRT-GIZLE */

    satirlar += '<tr class="border-b border-slate-100 ' + bg + '">';
    /* KS-GRID-HIZALA (A seçeneği): gün hücresi iki satır — üstte gün adı, altta kısa tarih (15 Aralık). */
    var gunTarihK = p.start ? addDaysKey(p.start, g) : ""; /* KS-GRID-HIZALA */
    satirlar += '<td class="ks-gun-hucre px-3 py-2 border-r border-slate-100 text-[11.5px] font-bold text-slate-600" style="min-width:100px">' +
      '<div class="ks-gun-adi">' + gunAd + '</div>' + /* KS-GRID-HIZALA */
      '<div class="ks-gun-tarih text-[10.5px] font-semibold text-slate-400" data-gun-tarih="1">' + esc(kisaTarihTR(gunTarihK)) + '</div></td>';

    for (var hi = 0; hi < HAFTA_SLOTLARI.length; hi++) {
      var slotH = HAFTA_SLOTLARI[hi];
      if (slotH.mola) { /* KS-GRID-OKUNURLUK: Mola gövde hücresi BOŞ nötr şerit — ders/öğrenci/sınıf/+istek/sürükleme/drop DEĞİL; metin başlıkta bir kez */
        satirlar += '<td class="ks-mola-td px-1.5 py-1.5 text-center border-l border-slate-100" aria-hidden="true" data-durum="kapali"></td>';
        continue;
      }
      var no = slotH.no;
      var key = g + "-" + no;
      var ders = dersMap[key];
      var ekDers = ekMap[key]; /* EK-DERS-GORUNUM: bu slottaki ek ders (varsa) */
      var sinifVar = avail.sinif && key in avail.sinif;
      var musaitDegil = avail.musait.indexOf(key) >= 0;

      if (musaitDegil) { /* PAZAR-BIREBIR-GORUNUM-YAMASI: Pazar artık normal gün satırı — yalnız Kapalı (musaitDegil) gri kalır */
        satirlar += '<td class="dnd-kilit px-1.5 py-1.5 text-center border-l border-slate-100 bg-slate-100" data-durum="kapali"><span class="text-[11px] text-slate-400">—</span></td>';
      } else if (sinifVar) {
        /* D36-BOS-AD-KILIT: KİLİT koşulu "anahtar VAR" (key in avail.sinif) — sınıf adı BOŞ olsa bile
           hücre dnd-kilit (drop-zone DEĞİL); chip YALNIZ ad DOLUYSA çizilir (ad boşsa uydurma "Sınıf" YOK). */
        satirlar += '<td class="dnd-kilit px-1.5 py-1.5 text-center border-l border-slate-100" data-durum="sinif">' + (avail.sinif[key] ? sinifChipHTML(avail.sinif[key]) : "") + '</td>'; /* SINIF-CHIP-ORTAK-YAMASI: pembe chip TEK üreticiden — dnd-kilit hücresi ve çıktı birebir aynı */
      } else if (ekDers) {
        /* EK-DERS-GORUNUM: ayırt edici amber hücre — birebir/grup/sinif/Bos/Kapali stillerinden farklı */
        satirlar += '<td class="dnd-kilit px-1.5 py-1.5 text-center border-l border-slate-100" data-durum="dolu" tabindex="0" onkeydown="ksHucreEnter(event, \'' + esc(ekDers.id) + '\')"><div class="relative rounded-lg bg-amber-100 border border-amber-300 px-1 pt-7 pb-1.5" title="Ek Ders — bu hücreye bırakılamaz">' +
          '<div class="text-[11px] font-bold text-amber-800 leading-tight truncate whitespace-nowrap">' + esc((ekDers.sinif || "").substring(0, 14)) + '</div>' +
          '<div class="text-[8px] font-bold mt-0.5 text-amber-600">Ek Ders</div>' +
          dersDetayBtnHTML(ekDers.id) +
          '</div></td>';
      } else if (ders) {
        var ogrenci = DB.ogrenciler.find(function(x){ return x.id === ders.ogrenciId; });
        var ogrenciAd = ders.ogrenciAd || (ogrenci ? ogrenci.ad : "");
        var sinif = ogrenci ? ogrenci.sinif : "";
        var dersBilgi = DERS[ders.dersId];
        var durumRenk = ders.durum === "tamamlandi" ? "bg-emerald-50 border-emerald-200" : "bg-blue-50 border-blue-200";
        if (durumBirlesik(ders) === "gelmedi") durumRenk = "bg-rose-50 border-rose-200"; /* D72: Öğrenci Gelmedi → kırmızı kart */
        /* DÖNGÜ-26 → D35-AD-SINIF: grup üyeleri artık birebirHucreHTML hücresi İÇİNDE (her biri kendi satırında, ad + sınıf) — ayrı virgüllü üye satırı KALDIRILDI. */
        /* PAZAR-BIREBIR-GORUNUM-YAMASI: birebir hücresi = TAM AD + KONU + SINIF (3 ayrı satır);
           null-on-miss: ogrenci bulunamazsa DB.ogrenciler ad eşlemesiyle fallback, o da yoksa boş.
           Uzun metin taşması: truncate + min-w-0 + orantılı padding/font/leading korunur. */
        /* BIREBIR-GORUNUM-ORTAK-YAMASI: ortak yardımcıyla günlük tablo ile AYNI hücre (ders adı yok) */
        /* DERS-TASI-YAMASI: dnd-kilit hücresi — yalnız AKTİF TEK ÖĞRENCİLİ birebir ders sürüklenebilir; grup ve rose Sınıf Dersi / amber Ek Ders / gri Kapalı sürüklenemez. */
        satirlar += '<td class="dnd-kilit px-1.5 py-1.5 text-center border-l border-slate-100"' + (cizelgeKilit ? ' style="cursor:not-allowed"' : "") + /* CIZELGE-KILIT */
          ' data-durum="dolu" tabindex="0" onkeydown="ksHucreEnter(event, \'' + esc(ders.id) + '\')"' +
          /* DÖNGÜ-29-YAMASI: grup birebir dersler de draggable — yalnız havuz hedefi kabul eder (dersBurak reddeder); iptal/tamamlanmış draggable değil */
          /* CIZELGE-KILIT: kilitliyken draggable/ondragstart/ondragend HİÇ basılmaz — sürükleme tamamen kapalı */
          (!cizelgeKilit && ders.durum !== "iptal" && ders.durum !== "tamamlandi" ? ' draggable="true" style="cursor:grab" ondragstart="dersDrag(event, \'' + esc(ders.id) + '\'); this.style.opacity=\'0.45\'" ondragend="dersDropHedef=null; this.style.opacity=\'\'"' : '') + '>' +
          birebirHucreHTML(ders, ogrenci, ogrenciAd, sinif, durumRenk) + '</td>'; /* D35-AD-SINIF: üyeler birebirHucreHTML hücresi İÇİNDE (ayrı virgüllü üye satırı KALDIRILDI). DERS-KARTI-TASIMA-YAMASI: haftalik hücreden kart butonu kaldırıldı — ders listesi ISLEM alanına taşındı */
      } else {
        // BOŞ HÜCRE → DROP ZONE (havuzdaki istek kartı buraya bırakılabilir)
        /* CIZELGE-KILIT: kilitliyken drop handler'ları HİÇ basılmaz — hücre yalnız "+" gösterir, bırakma kabul etmez */
        var hk = slotH.b;
        /* KS-GRID-OKUNURLUK: kilitliyken "+" HİÇ çizilmez; kilit açıkken hover'da görünür + aria-label (günlük tabloyla AYNI davranış). */
        satirlar += cizelgeKilit
          ? '<td class="dnd-bos px-1.5 py-1.5 text-center border-l border-slate-100" style="cursor:not-allowed" data-durum="kilitli"' + ' data-drop-ogrt="' + esc(t.id) + '" data-drop-gun="' + g + '" data-drop-saat="' + hk + '"' + ' title="Çizelge kilitli — düzenlemek için kilidi açın" aria-label="Boş saat — çizelge kilitli, düzenlemek için kilidi açın"><span class="sr-only">Kilitli</span></td>'
          : '<td class="dnd-bos px-1.5 py-1.5 text-center border-l border-slate-100 transition-colors" data-durum="bos"' + /* CIZELGE-KILIT */
          ' data-drop-ogrt="' + esc(t.id) + '" data-drop-gun="' + g + '" data-drop-saat="' + hk + '"' +
          ' ondragover="istekDragOver(event, this)" ondragleave="istekDragLeave(this)" ondrop="istekBurak(event, this, \'' + esc(t.id) + '\', \'' + addDaysKey(p.start, g) + '\', \'' + hk + '\')" title="Boş saat — havuzdan istek kartı sürükleyip bırakın" aria-label="Boş saat — havuzdan istek kartı sürükleyip bırakın">' +
          '<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>';
      }
    }
    satirlar += "</tr>";
  }

  /* KS-GRID-DUZEN: haftalık öğretmen çizelgesi de sabit düzen — Gün 104px, Mola 56px, 11 saat eşit. */
  var kolGrupH = '<colgroup><col class="ks-col-ogrt">'; /* KS-GRID-DUZEN */
  HAFTA_SLOTLARI.forEach(function (k) { kolGrupH += k.mola ? '<col class="ks-col-mola">' : '<col>'; }); /* KS-GRID-DUZEN */
  kolGrupH += '</colgroup>'; /* KS-GRID-DUZEN */

  return '<div class="rounded-2xl border border-slate-100 overflow-hidden mb-4" data-izgara-kart="haftalik" data-izgara-tarih="' + esc(p.start || todayKey()) + '">' +
    '<div class="flex items-center justify-between gap-3 px-5 py-3.5 bg-gradient-to-r from-teal-50 to-slate-50 border-b border-slate-100" data-cizelge-baslik="1" style="display:flex;align-items:center;justify-content:space-between;gap:12px;position:relative;flex-wrap:wrap;">' + /* CIZELGE-KILIT: başlık — justify-between + relative + işaret */
      '<div class="flex items-center gap-3" style="display:flex;align-items:center;gap:12px;min-width:0;">' + /* CIZELGE-KILIT: SOL blok */
      '<div class="w-9 h-9 rounded-xl bg-violet-500 flex items-center justify-center text-white shadow-sm shrink-0"><i class="fa-solid fa-calendar-week text-sm"></i></div>' +
      '<div><h3 class="text-[14px] font-extrabold text-slate-800">ÖĞRETMEN — ' + esc(t.ad.toUpperCase()) + '</h3>' +
      '<p class="text-[11px] text-slate-400">' + (brans ? brans.ad : 'Branş yok') + " · " + pencereAdi() + '</p></div>' +
      '</div>' + /* CIZELGE-KILIT: SOL blok kapanış */
      /* CIZELGE-KILIT: SAĞ blok — ipucu yalnız kilit AÇIKKEN; buton inline stilli (sınıf üretimine bağımlı DEĞİL) */
      /* KS-GRID-HIZALA PNG: aksiyon çubuğu + kilit butonu PNG yakalamasının dışında (data-izgara-yakala-disi). */
      '<div data-izgara-yakala-disi="1" style="display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;flex:0 0 auto;margin-left:auto;">' + (cizelgeKilit ? "" : '<span class="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-white border border-teal-200 text-teal-600 text-[11px] font-bold px-3 py-1.5"><i class="fa-solid fa-hand-pointer"></i> Boş + hücrelerine istek kartı bırakabilirsiniz</span>') + izgaraAksiyonHTML() + cizelgeKilitBtnHTML() + '</div>' + /* CIZELGE-KILIT */
    '</div>' +
    '<div class="ks-izgara-altbilgi no-print" data-izgara-altbilgi="1" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;padding:6px 14px;border-bottom:1px solid #e2e8f0;">' + ksLejantHTML() + cizelgeKilitNotHTML() + '</div>' + /* KS-GRID-HIZALA */
    '<div class="ks-yana-kaydir no-print" data-ks-yana-kaydir="1" data-izgara-yakala-disi="1"><i class="fa-solid fa-arrows-left-right" aria-hidden="true"></i><span>Saatler için yana kaydırın</span></div>' + /* KS-GRID-DUZEN */
    '<div class="ks-tablo-kaydir-sar"><div class="ks-tablo-kaydir overflow-x-auto"><table class="ks-gun-grid ks-hafta-grid w-full border-collapse" style="min-width:800px">' + kolGrupH + /* KS-GRID-DUZEN */
      '<caption class="sr-only">Haftalık öğretmen çizelgesi — ' + esc(kisaTarihTR(p.start || "")) + "–" + esc(kisaTarihTR(p.end || "")) + '</caption>' + /* KS-GRID-HIZALA: gizli tablo açıklaması */
      '<thead><tr class="bg-slate-50/80 border-b border-slate-100">' +
        '<th scope="col" class="px-3 py-2 text-left border-r border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase" style="min-width:100px">Gün</th>' +
        saatBaslik +
      '</tr></thead><tbody>' + satirlar + '</tbody></table></div><div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div></div></div>';
}


// ═══════════════════════════════════════════════════════════════
// HAVUZ KARTI → HAFTALIK TAKVİM SÜRÜKLE-BIRAK
// ═══════════════════════════════════════════════════════════════
function istekDragOver(ev, el) {
  /* CIZELGE-KILIT: dragover saniyede birkaç kez tetiklenir — burada toast BASILMAZ (fırtına olur).
     Tek uyarı kaynaklarda: ondragstart (dersDrag) ve ondrop (istekBurak/dersBurak). */
  if (cizelgeKilitAktifMi()) { return; }
  if (!istekDropHedef && !dersDropHedef) return; // havuz kartı ya da haftalık ders kartı sürüklenmiyorsa tepki verme
  ev.preventDefault();
  if (ev.dataTransfer) ev.dataTransfer.dropEffect = dersDropHedef ? "move" : "copy";
  el.classList.add("dnd-uygun");
}
function istekDragLeave(el) { el.classList.remove("dnd-uygun"); }
function istekBurak(ev, el, ogrtId, tarih, saat) {
  if (cizelgeKilitAktifMi()) { toast("Çizelge kilitli — önce kilidi açın.", "uyari"); return; }
  ev.preventDefault();
  el.classList.remove("dnd-uygun");
  /* DERS-TASI-RENDER: bırakma sürüklemeyi bitirir. dragend daha sonra geldiği için ev_dnd hâlâ
     doluydu ve renderDersler guard'ı drop içindeki render'ı engelliyordu (arayüz yenilenene kadar eski kalıyordu).
     Drop anında ev_dnd sıfırlanır; dersDropHedef'i dersBurak kendi girişinde sıfırlar. */
  ev_dnd = null;
  /* DERS-TASI-YAMASI: AYNI drop yolu — haftalıktan sürüklenen birebir ders kartı taşınır.
     Havuz isteği akışı aşağıda birebir korunur; dersDropHedef yoksa bu dal hiç çalışmaz. */
  if (dersDropHedef) { dersBurak(ogrtId, tarih, saat); return; }
  var istekId = istekDropHedef; istekDropHedef = null;
  if (!istekId) return;
  var r = DB.istekler.find(function (x) { return x.id === istekId; });
  if (!r) return;

  // Kilit kontrolü: hücre bu arada dolmuşsa veya öğretmen o saatte kilitliyse bırakmayı reddet
  var t = DB.ogretmenler.find(function (x) { return x.id === ogrtId; });
  var di = dowIdx(tarih), saatKod = ksKodOf(saat);
  var key = di + "-" + saatKod;
  if (!t) { toast("Öğretmen bulunamadı.", "hata"); return; }
  var dolu = DB.dersler.some(function (l) { return l.ogretmenId === ogrtId && l.tarih === tarih && ksKodOf(l.saat) === saatKod && l.durum !== "iptal"; });
  var pazar = di === 6; // Pazar: kurum tamamen kapalı
  var kilitli = dolu || pazar || (t.avail && ((t.avail.sinif && key in t.avail.sinif) || t.avail.musait.indexOf(key) >= 0));
  if (kilitli) { toast("Bu saat kilitli ya da dolu — istek bırakılamadı.", "hata"); renderDersler(); return; }

  // Öğrenciyi bul/oluştur
  var o = DB.ogrenciler.find(function (x) { return x.id === r.ogrenciId; });
  /* OTOMATIK-KAYIT-KAPALI: sürükle-bırak kayıtsız öğrenci oluşturmaz */
  if (!o) { toast("Bu isimde öğrenci bulunamadı.", "hata"); return; }

  // Dersi planla
  /* DÖNGÜ-26: GRUP istekte tüm üyeler ders kaydına taşınır (ogrenciIds = ana dışı ek üyeler);
     tekli istekte akış birebir eski hâl — ogrenciIds YAZILMAZ. İstek sahibi (ogrenciId) ve diğer alanlar aynen. */
  var _d26Yeni = {
    id: uid(), ogrenciAd: o.ad, dersId: r.dersId, konu: r.konu || "",
    ogretmenId: t.id, ogretmenAd: t.ad, tarih: tarih, saat: saat, kod: ksKodOf(saat),
    durum: "planlandi", olusturma: todayKey()
  };
  grupUyeYaz(_d26Yeni, o.id, Array.isArray(r.ogrenciIds) ? r.ogrenciIds : []); /* D34-GRUP-UYE-YAZ: ek>0 ⇒ ogrenciIds ZORUNLU (tek kapı) */
  DB.dersler.push(_d26Yeni);

  // İsteği havuzdan kaldır
  DB.istekler = DB.istekler.filter(function (x) { return x.id !== istekId; });
  ui.aktifIstekId = null;

  toast("İstek takvime planlandı ✓ " + o.ad + " · " + fmtTR(tarih) + " " + saatEtiket(saat));
  saveDB();
  renderHavuz();
  renderFormDestek();
  renderDersler();
  renderOzet();
  renderAnaliz();
}

/* ═══════════════════════════════════════════════════════════════
   DERS-TASI-YAMASI — HAFTALIK BİREBİR DERS KARTINI TAŞIMA
   MEVCUT istek-kartı sürükle-bırak altyapısı yeniden kullanılır: aynı dnd-bos "+" drop-zone'ları,
   aynı istekDragOver/istekDragLeave ve aynı ondrop="istekBurak(...)" yolu.
   Paralel/ayrı bir drag&drop sistemi KURULMAZ. Yalnız AKTİF TEK ÖĞRENCİLİ birebir ders taşınır.
   ═══════════════════════════════════════════════════════════════ */
/* DÖNGÜ-29-YAMASI — ÇİZELGEDEN HAVUZA GERİ BIRAKMA (onaylı)
   Kapsam: planlı birebir dersler (tekli + grup). İptal/tamamlanmış, Ek Ders, Sınıf Dersi RED.
   Akış: havuzBolum drop → onayAc (ders + üyeler + tarih/saat/öğretmen sıfırlanma bildirimi)
   → onaylıysa ders SİLİNİR + tüm üyeleri/ders/konu ile TEK "bekliyor" istek oluşur.
   ui.aktifIstekId ve ui.editId temizlenir; düzenleme formu sıfırlanır. */
function dersHavuzaGeriBurak(dersId) {
  if (cizelgeKilitAktifMi()) { dersDropHedef = null; toast("Çizelge kilitli — önce kilidi açın.", "uyari"); return; }
  dersDropHedef = null;
  var l = DB.dersler.find(function (x) { return x.id === dersId; });
  if (!l) { toast("Ders bulunamadı — geri bırakma iptal.", "hata"); return; }
  /* RED: iptal / tamamlanmış */
  if (l.durum === "iptal") { toast("İptal edilmiş ders havuza geri bırakılamaz.", "hata"); return; }
  if (l.durum === "tamamlandi") { toast("Tamamlanmış ders havuza geri bırakılamaz.", "hata"); return; }
  /* Ek Ders / Sınıf Dersi guard: birebir ders kaydı olmalı (ogrenciId'li) */
  var uyeIdler = dersOgrenciIds(l);
  if (!l.ogrenciId || !uyeIdler.length) { toast("Bu kayıt birebir ders değil — havuza geri bırakılamaz.", "hata"); return; }
  /* Ek Ders kontrolü: ders ekDersler'de İSE reddet (aynı id'li birebir kaydı olamaz ama savunma katmanı) */
  var ekMi = (Array.isArray(DB.ekDersler) ? DB.ekDersler : []).some(function (x) { return x.id === l.id; });
  if (ekMi) { toast("Ek Ders kaydı havuza geri bırakılamaz.", "hata"); return; }
  /* Sınıf Dersi guard: ogrenciId yoksa zaten yukarıda reddedilir; ayrıca ders.sinif dolu + ogrenciAd boş kombinasyonu engellenir */
  if (!l.ogrenciAd && l.sinif) { toast("Sınıf dersi havuza geri bırakılamaz.", "hata"); return; }

  var anaO = DB.ogrenciler.find(function (x) { return x.id === l.ogrenciId; });
  var ekler = (Array.isArray(l.ogrenciIds) ? l.ogrenciIds.slice() : []);
  var uyeSatir = uyeIdler.map(function (oid) {
    var o = DB.ogrenciler.find(function (x) { return x.id === oid; });
    return o ? o.ad : "Bilinmeyen";
  }).join(", ");
  var D = DERS[l.dersId] || { ad: String(l.dersId) };
  onayAc({
    baslik: "Ders havuza geri alınsın mı?",
    metin: "<b>" + esc(uyeSatir) + "</b>" +
      (uyeIdler.length > 1 ? " <span class='text-[11px] text-slate-400'>(" + uyeIdler.length + " öğrenci — grup)</span>" : "") +
      "<br>" + esc(D.ad) + (l.konu ? " — " + esc(l.konu) : "") +
      "<br><span class='text-[11px] text-amber-600 font-semibold'>Planlama detayları (tarih, saat, öğretmen) sıfırlanır; istek yeniden planlamanız için havuza bekler.</span>",
    onay: "Havuza Geri Al"
  }, function () {
    /* Onaylı: ders silinir → TEK bekleyen istek */
    DB.dersler = DB.dersler.filter(function (x) { return x.id !== l.id; });
    var yeniIstek = {
      id: uid(), ogrenciAd: (anaO ? anaO.ad : (l.ogrenciAd || "")),
      dersId: l.dersId, konu: l.konu || "", durum: "bekliyor",
      olusturma: l.olusturma || todayKey(), donemId: aktifDonemId()
    };
    grupUyeYaz(yeniIstek, l.ogrenciId, ekler); /* üyelik aynen korunur; D34-GRUP-UYE-YAZ: ek>0 ⇒ ogrenciIds ZORUNLU */
    DB.istekler.push(yeniIstek);
    /* State temizliği: düzenleme/istek bağlantıları düşürülür */
    ui.aktifIstekId = null;
    if (ui.editId === l.id) {
      ui.editId = null;
      ["f-ogrenci", "f-ders", "f-konu", "f-ogretmen", "f-tarih", "f-saat"].forEach(function (id) { try { var el2 = $(id); if (el2) el2.value = ""; } catch (e) {} });
      try { var yk2 = $("f-yoksay"); if (yk2) yk2.checked = false; } catch (e2) {}
      try { duzenleBannerGuncelle(); } catch (e3) {}
    }
    toast("Ders havuza geri alındı ✓ " + uyeSatir);
    saveDB();
    renderHavuz();
    renderFormDestek();
    renderDersler();
    renderOzet();
    renderAnaliz();
  });
}

function dersDrag(ev, id) {
  if (cizelgeKilitAktifMi()) { toast("Çizelge kilitli — önce kilidi açın.", "uyari"); return; }
  dersDropHedef = id;                       // kaynak ders ID'si drag boyunca taşınır
  istekDropHedef = null;                    // havuz kartı akışıyla karışmaz
  if (ev.dataTransfer) { ev.dataTransfer.effectAllowed = "move"; try { ev.dataTransfer.setData("text/plain", id); } catch (e) {} }
}
function dersBurak(ogrtId, tarih, saat) {
  if (cizelgeKilitAktifMi()) { dersDropHedef = null; toast("Çizelge kilitli — önce kilidi açın.", "uyari"); return; }
  var dersId = dersDropHedef; dersDropHedef = null;
  if (!dersId) return;
  var l = DB.dersler.find(function (x) { return x.id === dersId; });
  if (!l) return;

  /* Yalnız AKTİF TEK ÖĞRENCİLİ birebir: grup / Sınıf Dersi (rose) / Ek Ders (amber) RED */
  /* DÖNGÜ-29-YAMASI: grup birebir dersler draggable olduktan sonra çizelge-içi taşıma YİNE reddedilir;
     grup dersleri yalnız HAVUZ hedefine geri bırakılabilir (dersHavuzaGeriBurak). */
  if (l.durum === "iptal") { toast("İptal edilmiş ders taşınamaz.", "hata"); renderDersler(); return; }
  if (l.durum === "tamamlandi") { toast("Tamamlanmış ders taşınamaz.", "hata"); renderDersler(); return; }
  if (dersOgrenciIds(l).length !== 1) { toast("Grup dersleri çizelgede taşınamaz — havuza geri bırakın.", "hata"); renderDersler(); return; }

  var t = DB.ogretmenler.find(function (x) { return x.id === ogrtId; });
  if (!t) { toast("Öğretmen bulunamadı.", "hata"); renderDersler(); return; }
  if (l.ogretmenId !== t.id && (l.ogretmenAd || "") !== t.ad) { toast("Bu ders hedef öğretmene ait değil.", "hata"); renderDersler(); return; }

  /* Hedef gün/saat MEVCUT tarih yardımcılarıyla hesaplanır (manuel index varsayımı YOK) */
  var di = dowIdx(tarih), saatKod = ksKodOf(saat), key = di + "-" + saatKod;
  /* Geçersiz hedef saat RED: 12:00 mola (ÖĞLE ARASI) gibi kısa kodda karşılığı olmayan saatler */
  if (!saatKod) { toast("Geçersiz hedef saat — ders taşınamadı.", "hata"); renderDersler(); return; }

  /* Kaynak = hedef → no-op: ne toast ne DB/localStorage yazımı */
  if (l.tarih === tarih && ksKodOf(l.saat) === saatKod) return;
  /* Yalnız aynı gösterilen hafta içinde (kaynak haftası = hedef haftası) */
  if (addDaysKey(l.tarih, -dowIdx(l.tarih)) !== addDaysKey(tarih, -dowIdx(tarih))) { toast("Yalnız görüntülenen hafta içinde taşınabilir.", "hata"); renderDersler(); return; }

  /* STAGING: karar CANLI kayıt üzerinde değil kopyası üzerinde verilir; kontroller düşerse
     DB'ye tek alan yazılmaz ve saveDB() HİÇ çağrılmaz (localStorage byte-birebir korunur). */
  var staged = JSON.parse(JSON.stringify(l));
  staged.tarih = tarih; staged.saat = saat; staged.kod = saatKod;

  /* Kilit kontrolü — istekBurak ile AYNI kurallar: dolu slot / Ek Ders / Kapalı / Sınıf Dersi / Pazar */
  var dolu = DB.dersler.some(function (x) { return x.ogretmenId === ogrtId && x.tarih === tarih && ksKodOf(x.saat) === saatKod && x.durum !== "iptal" && x.id !== staged.id; });
  var ekDolu = (Array.isArray(DB.ekDersler) ? DB.ekDersler : []).some(function (x) { return x.ogretmenId === ogrtId && x.tarih === tarih && ksKodOf(x.saat) === saatKod && x.durum !== "iptal"; });
  var kilitli = dolu || ekDolu || di === 6 || (t.avail && ((t.avail.sinif && key in t.avail.sinif) || (Array.isArray(t.avail.musait) ? t.avail.musait.indexOf(key) >= 0 : false)));
  if (kilitli) { toast("Hedef saat kilitli ya da dolu — ders taşınamadı.", "hata"); renderDersler(); return; }

  /* Çakışma: MEVCUT duzeltmeBul — kaynak ders (staged.id) hariç tutulur. Öğretmen (Kapalı/Sınıf
     Dersi/Ek Ders), öğrenci (toplu ders + aynı saatte başka ders) ve aktif dönem kuralları
     mevcut kontrolün kendisiyle yeniden kullanılır. */
  var cakisma = duzeltmeBul({ id: staged.id, ogrenciId: staged.ogrenciId, ogretmenId: t.id, tarih: staged.tarih, saat: staged.saat }, false, [staged.ogrenciId]);
  if (cakisma.length) { toast("Çakışma tespit edildi — ders taşınamadı.", "hata"); renderDersler(); return; }

  /* BAŞARI: yalnız ilgili dersin tarih/saat/kod alanları → TEK saveDB → yenile */
  l.tarih = staged.tarih; l.saat = staged.saat; l.kod = staged.kod;
  toast("Ders taşındı ✓ " + (l.ogrenciAd || "") + " · " + fmtTR(l.tarih) + " " + saatEtiket(l.saat));
  saveDB();
  renderDersler();
  renderOzet();
  renderAnaliz();
}


/* ===== D70-BIREBIR-KATILIM: katılım / yoklama takibi =====
   Veri modeli: ders kaydında `katilimDurumu` ∈ "yapildi" | "katilmadi" | null.
   Alan YOKSA null sayılır (eski kayıtlar ve yeni planlanan dersler bozulmaz; normalize dokunmaz).
   Mevcut `durum` (planlandi/tamamlandi/iptal) planlama durumudur — katılım ondan BAĞIMSIZDIR. */
var KATILIM_GECERLI = ["yapildi", "katilmadi"];
function katilimDurumu(d) {
  if (!d || typeof d !== "object") return null;
  return KATILIM_GECERLI.indexOf(d.katilimDurumu) >= 0 ? d.katilimDurumu : null;
}
/* KATILIM-NOTU: Öğrenci Gelmedi açıklaması (opsiyonel string). Yalnız katilmadi durumunda anlamlıdır. */
function katilimNotu(d) {
  if (!d || typeof d !== "object") return "";
  return d.katilimNotu == null ? "" : String(d.katilimNotu);
}
var katilimNotDersId = null; /* açık not modalının bağlı olduğu ders kaydı */
function katilimNotModalAc(id) {
  var l = (Array.isArray(DB.dersler) ? DB.dersler : []).find(function (x) { return x && x.id === id; });
  if (!l || durumBirlesik(l) !== "gelmedi") return;
  katilimNotDersId = id;
  var inp = $("katilimNotInput");
  if (inp) inp.value = katilimNotu(l);
  var alt = $("katilimNotAlt");
  if (alt) alt.textContent = (l.ogrenciAd ? l.ogrenciAd + " · " : "") + "Öğrenci gelmedi olarak işaretlendi. İsteğe bağlı bir açıklama notu ekleyin.";
  var m = $("katilimNotModal");
  if (m) m.classList.remove("hidden");
  modalAcildi("katilimNotModal");
}
function katilimNotKapat() {
  modalKapandi("katilimNotModal");
  var m = $("katilimNotModal");
  if (m) m.classList.add("hidden");
  katilimNotDersId = null;
}
function katilimNotAtla() { katilimNotKapat(); }
function katilimNotKaydet() {
  var id = katilimNotDersId;
  var l = id ? (Array.isArray(DB.dersler) ? DB.dersler : []).find(function (x) { return x && x.id === id; }) : null;
  var inp = $("katilimNotInput");
  var val = inp && inp.value != null ? String(inp.value).trim() : "";
  if (l && durumBirlesik(l) === "gelmedi") {
    l.katilimNotu = val;
    katilimNotKapat();
    yenile();
    toast(val ? "Açıklama kaydedildi." : "Açıklama silindi.");
  } else {
    katilimNotKapat();
  }
}
/* D71-DURUM-BIRLESTIR: tek "Durum" sütunu — 3'lü arayüz, arka planda iki alan korunur.
   Planlandı → durum=planlandi, katilimDurumu=null
   Yapıldı → durum=tamamlandi, katilimDurumu=yapildi
   Öğrenci Gelmedi → durum=iptal, katilimDurumu=katilmadi */
var DURUM3_ADLARI = { planlandi: "Planlandı", yapildi: "Yapıldı", gelmedi: "Öğrenci Gelmedi" };
/* D72-TAKVIM-DURUM: haftalık çizelge ve günlük takvim de 3'lü mantığı kullanır.
   Katılım işaretli kayıtlar (Yapıldı / Öğrenci Gelmedi) görünür kalır; yalnız katılım işareti
   olmayan eski "iptal" kayıtları gizlenir. */
function dersDurumGorunur(l) {
  return !!l && (l.durum !== "iptal" || katilimDurumu(l) != null);
}
function durumBirlesik(l) {
  if (!l || typeof l !== "object") return "planlandi";
  var k = katilimDurumu(l);
  if (k === "yapildi") return "yapildi";
  if (k === "katilmadi") return "gelmedi";
  if (l.durum === "tamamlandi") return "yapildi"; /* eski kayıt: katılım alanı yok */
  if (l.durum === "iptal") return "gelmedi";      /* eski kayıt: katılım alanı yok */
  return "planlandi";
}
/* WA-DURUM-FILTRE: WhatsApp penceresi için ayrı durum çözücü (durumBirlesik değişmez).
   Eski iptal (katılım alanı yok) → null: hiçbir sekmede görünmez.
   Eski tamamlandi (katılım alanı yok) → yapildi: Yapıldı sekmesine girer. */
var WA_TASLAK_DURUM = { plan: "planlandi", yapildi: "yapildi", katilmadi: "katilmadi" };
function waDersDurumu(l) {
  if (!l || typeof l !== "object") return null;
  var k = katilimDurumu(l);
  if (k === "yapildi") return "yapildi";
  if (k === "katilmadi") return "katilmadi";
  if (l.durum === "tamamlandi") return "yapildi";
  if (l.durum === "iptal") return null;
  return "planlandi";
}
function waTaslakDersUygun(l, kod) {
  var d = waDersDurumu(l);
  return d !== null && d === (WA_TASLAK_DURUM[waTaslakKodu(kod)] || "planlandi");
}
function durumBirlesikTik(id, secim) {
  var l = DB.dersler.find(function (x) { return x.id === id; });
  if (!l) return;
  /* KATILIM-NOTU: durum katilmadi dışına çevrilince not temizlenir ("");
     Gelmedi seçiminde not korunur ve ardından not modalı açılır. */
  if (secim === "yapildi") {
    l.durum = "tamamlandi";
    l.katilimDurumu = "yapildi";
    l.katilimNotu = "";
    if (katilimNotDersId === id) katilimNotKapat();
  } else if (secim === "gelmedi") {
    l.durum = "iptal";
    l.katilimDurumu = "katilmadi";
    if (l.katilimNotu == null) l.katilimNotu = "";
  } else {
    l.durum = "planlandi";
    l.katilimDurumu = null;
    l.katilimNotu = "";
    if (katilimNotDersId === id) katilimNotKapat();
  }
  toast(secim === "yapildi" ? "Ders yapıldı olarak işaretlendi ✓" : secim === "gelmedi" ? "Öğrenci gelmedi olarak işaretlendi." : "Ders planlandı olarak işaretlendi.");
  yenile(); /* saveDB + liste/kart tazeleme tek kapıdan */
  if (secim === "gelmedi") katilimNotModalAc(id); /* durum hemen işaretlenir, ardından not modalı açılır */
}
/* ===== TOPLU-YAPILDI: kapsam menüsü · koruma kuralı · toast + Geri Al · ay seçici =====
   Kapsam türleri: "gun" (gün listesi) | "ay" (YYYY-MM listesi).
   Koruma kuralı: YALNIZ durumBirlesik(l) === "planlandi" → Yapıldı. Yapıldı, Öğrenci Gelmedi
   ve eski iptal kayıtları ASLA ezilmez. Gün kapsamı aktif dönemle sınırlıdır; ay kapsamı
   seçilen aylardaki tüm dönem kayıtlarını bulur (aktif dönem dışı ayda ders varsa işaretlenir). */
var topluGeriAlState = null; /* { kayitlar: [{ id, ref, durumVardi, durum, katilimVardi, katilimDurumu }], etiket } */
var topluSonToast = null;     /* { mesaj, geriAl } — son toplu işlem bildirimi (test/erişim) */
var topluAySecim = [];        /* ay seçici: seçili YYYY-MM anahtarları (sıralı, benzersiz) */
function ayKeyGecerli(a) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(a == null ? "" : a));
}
function ayEtiket(a) {
  var s = String(a == null ? "" : a);
  if (!ayKeyGecerli(s)) return s;
  return AYLAR[Number(s.slice(5, 7)) - 1] + " " + s.slice(0, 4);
}
function ayEkle(a, n) {
  var s = String(a == null ? "" : a);
  if (!ayKeyGecerli(s)) return "";
  var d = new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1 + (Number(n) || 0), 1, 12, 0, 0);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}
function ayAralik(ilk, son) {
  var out = [];
  if (!ayKeyGecerli(ilk) || !ayKeyGecerli(son) || ilk > son) return out;
  var a = ilk, guvenlik = 0;
  while (a <= son && guvenlik < 240) { out.push(a); a = ayEkle(a, 1); guvenlik++; }
  return out;
}
/* Tüm arşivdeki ders ayları + son 12 ay (boş aylar da seçilebilir; uyarı önizlemede çıkar). */
function topluAylarTum() {
  var set = {};
  (Array.isArray(DB.dersler) ? DB.dersler : []).forEach(function (l) {
    if (l && typeof l === "object" && tarihKeyGecerli(l.tarih)) set[String(l.tarih).slice(0, 7)] = 1;
  });
  var bugunAy = todayKey().slice(0, 7);
  for (var i = 0; i < 12; i++) set[ayEkle(bugunAy, -i)] = 1;
  return Object.keys(set).sort();
}
/* Aktif dönemde ders bulunan aylar (Tüm dönem kısayolu). */
function topluAktifDonemAylari() {
  var set = {};
  aktifDonemKayitlari(Array.isArray(DB.dersler) ? DB.dersler : []).forEach(function (l) {
    if (l && typeof l === "object" && tarihKeyGecerli(l.tarih)) set[String(l.tarih).slice(0, 7)] = 1;
  });
  return Object.keys(set).sort();
}
/* Son 3 ay: içinde bulunulan ay + önceki 2 ay. */
function topluSon3Ay() {
  var b = todayKey().slice(0, 7);
  return [ayEkle(b, -2), ayEkle(b, -1), b];
}
/* Tüm dönem: aktif dönemin ders bulunan tüm ayları. */
function topluTumDonemAylar() {
  return topluAktifDonemAylari();
}
/* Bu dönem: aktif dönemin ilk ders ayından bugünün ayına kadar (gelecek aylar hariç). */
function topluBuDonemAylar() {
  var bugunAy = todayKey().slice(0, 7);
  var aktif = topluAktifDonemAylari().filter(function (a) { return a <= bugunAy; });
  return aktif.length ? ayAralik(aktif[0], bugunAy) : [];
}
function topluBugunKapsam() {
  return { tip: "gun", gunler: [todayKey()], etiket: "Bugün" };
}
/* Seçili günler: mevcut çoklu seçim; seçim yoksa bugün. Gün filtresinde anchor günü. */
function topluSeciliKapsam() {
  var secili = ui.filtre === "gun" ? [] : gunSecimDizisi();
  var gunler;
  var etiket = "Bugün";
  if (ui.filtre === "gun") { gunler = [ui.anchor || todayKey()]; etiket = "Seçili günler"; }
  else if (secili.length) { gunler = secili.slice(); etiket = "Seçili günler"; }
  else { gunler = [todayKey()]; }
  return { tip: "gun", gunler: gunler, etiket: etiket };
}
function topluHaftaKapsam(offset) {
  var ofs = Number(offset) || 0;
  var bas = addDaysKey(haftaBaslangiciD(todayKey()), ofs * 7);
  var gunler = [];
  for (var i = 0; i < 7; i++) gunler.push(addDaysKey(bas, i));
  return { tip: "gun", gunler: gunler, etiket: ofs === 0 ? "Bu hafta" : "Geçen hafta", baslangic: bas };
}
function topluAyKapsam(aylar, etiket) {
  var temiz = [];
  (aylar || []).forEach(function (a) { if (ayKeyGecerli(a) && temiz.indexOf(a) < 0) temiz.push(a); });
  temiz.sort();
  return { tip: "ay", aylar: temiz, etiket: etiket || (temiz.length === 1 ? ayEtiket(temiz[0]) : "Seçilen aylar") };
}
function topluKapsamKayitlari(kapsam) {
  var dersler = Array.isArray(DB.dersler) ? DB.dersler : [];
  if (!kapsam) return [];
  if (kapsam.tip === "ay") {
    var aylar = kapsam.aylar || [];
    return dersler.filter(function (l) {
      return l && typeof l === "object" && tarihKeyGecerli(l.tarih) && aylar.indexOf(String(l.tarih).slice(0, 7)) >= 0;
    });
  }
  var gunler = kapsam.gunler || [];
  return aktifDonemKayitlari(dersler).filter(function (l) {
    return l && typeof l === "object" && l.tarih && gunler.indexOf(l.tarih) >= 0;
  });
}
function topluKapsamSayim(kapsam) {
  var kayitlar = topluKapsamKayitlari(kapsam);
  var say = { toplam: kayitlar.length, isaretlenecek: 0, zaten: 0, korunacak: 0 };
  kayitlar.forEach(function (l) {
    var d = durumBirlesik(l);
    if (d === "planlandi") say.isaretlenecek++;
    else if (d === "yapildi") say.zaten++;
    else say.korunacak++;
  });
  return say;
}
/* Ay bazında önizleme sayıları: X işaretlenecek · Y zaten işaretli · Z korunacak (Gelmedi/iptal). */
function topluAySayimlari(aylar) {
  var sonuc = { toplam: { toplam: 0, isaretlenecek: 0, zaten: 0, korunacak: 0 }, aylar: {} };
  (aylar || []).forEach(function (a) {
    if (!ayKeyGecerli(a)) return;
    sonuc.aylar[a] = { toplam: 0, isaretlenecek: 0, zaten: 0, korunacak: 0 };
  });
  (Array.isArray(DB.dersler) ? DB.dersler : []).forEach(function (l) {
    if (!l || typeof l !== "object" || !tarihKeyGecerli(l.tarih)) return;
    var a = String(l.tarih).slice(0, 7);
    if (!sonuc.aylar[a]) return;
    var d = durumBirlesik(l);
    var k = d === "planlandi" ? "isaretlenecek" : d === "yapildi" ? "zaten" : "korunacak";
    sonuc.aylar[a].toplam++; sonuc.aylar[a][k]++;
    sonuc.toplam.toplam++; sonuc.toplam[k]++;
  });
  return sonuc;
}
function topluToastGoster(mesaj, geriAlVar, tip) {
  topluSonToast = { mesaj: mesaj, geriAl: !!geriAlVar };
  toast(mesaj, tip || (geriAlVar ? undefined : "uyari"), geriAlVar ? { geriAl: true } : null);
}
/* Tek uygulama kapısı: yalnız Planlandı → Yapıldı; diğer durumlara dokunmaz. */
function topluKapsamUygula(kapsam) {
  var hedef = topluKapsamKayitlari(kapsam);
  var degisen = [];
  hedef.forEach(function (l) {
    if (durumBirlesik(l) !== "planlandi") return;
    degisen.push({
      id: l.id, ref: l,
      durumVardi: Object.prototype.hasOwnProperty.call(l, "durum"), durum: l.durum,
      katilimVardi: Object.prototype.hasOwnProperty.call(l, "katilimDurumu"), katilimDurumu: l.katilimDurumu
    });
    l.durum = "tamamlandi";
    l.katilimDurumu = "yapildi";
  });
  ui.topluMenuAcik = false;
  if (!degisen.length) {
    topluGeriAlState = null;
    renderDersler();
    topluToastGoster((kapsam && kapsam.etiket ? kapsam.etiket + " için " : "") + "işaretlenecek ders yok.", false, "uyari");
    return 0;
  }
  topluGeriAlState = { kayitlar: degisen, etiket: (kapsam && kapsam.etiket) || "Toplu işlem", zaman: Date.now() };
  var mesaj = topluGeriAlState.etiket + " " + degisen.length + " ders 'Yapıldı' işaretlendi";
  yenile();
  topluToastGoster(mesaj, true);
  return degisen.length;
}
function topluGeriAl() {
  var st = topluGeriAlState;
  if (!st || !Array.isArray(st.kayitlar) || !st.kayitlar.length) {
    topluToastGoster("Geri alınacak işlem yok.", false, "uyari");
    return false;
  }
  var n = 0;
  st.kayitlar.forEach(function (k) {
    var l = (k.ref && DB.dersler.indexOf(k.ref) >= 0) ? k.ref : (DB.dersler || []).find(function (x) { return x && x.id === k.id; });
    if (!l) return;
    if (k.durumVardi) l.durum = k.durum; else delete l.durum;
    if (k.katilimVardi) l.katilimDurumu = k.katilimDurumu; else delete l.katilimDurumu;
    n++;
  });
  topluGeriAlState = null;
  yenile();
  topluToastGoster(st.etiket + " işlemi geri alındı (" + n + " ders eski durumuna döndü).", false);
  return true;
}
function topluMenuAc() {
  ui.topluMenuAcik = !ui.topluMenuAcik;
  renderDersler();
}
/* Kapsam seçimi: ay dışındaki tüm kapsamlar onay modalı AÇMADAN hemen uygulanır. */
function topluKapsamSec(kapsamAdi) {
  if (kapsamAdi === "ay") { topluAyAc(); return; }
  var kapsam = null;
  if (kapsamAdi === "bugun") kapsam = topluBugunKapsam();
  else if (kapsamAdi === "secili") kapsam = topluSeciliKapsam();
  else if (kapsamAdi === "buhafta") kapsam = topluHaftaKapsam(0);
  else if (kapsamAdi === "gecenhafta") kapsam = topluHaftaKapsam(-1);
  else if (kapsamAdi === "buay") kapsam = topluAyKapsam([todayKey().slice(0, 7)], "Bu ay");
  if (!kapsam) return null;
  return topluKapsamUygula(kapsam);
}
/* Eski çağrı sözleşmesi: seçili günler varsa onlara, yoksa bugüne (gun filtresinde anchor günü). */
function gununTumunuYapildi() {
  return topluKapsamUygula(topluSeciliKapsam());
}
function topluAyAc() {
  ui.topluMenuAcik = false;
  topluAySecim = [];
  renderDersler();
  topluAyCiz();
  var m = $("topluAyModal");
  if (m) m.classList.remove("hidden");
  modalAcildi("topluAyModal");
}
function topluAyKapat() {
  modalKapandi("topluAyModal");
  var m = $("topluAyModal");
  if (m) m.classList.add("hidden");
}
function topluAySec(ay) {
  if (!ayKeyGecerli(ay)) return;
  var i = topluAySecim.indexOf(ay);
  if (i >= 0) topluAySecim.splice(i, 1); else topluAySecim.push(ay);
  topluAySecim.sort();
  topluAyCiz();
}
function topluAyKisayol(tip) {
  if (tip === "son3") topluAySecim = topluSon3Ay();
  else if (tip === "tum") topluAySecim = topluTumDonemAylar();
  else if (tip === "bu") topluAySecim = topluBuDonemAylar();
  else return;
  topluAySecim = topluAySecim.filter(function (a, i, arr) { return ayKeyGecerli(a) && arr.indexOf(a) === i; }).sort();
  topluAyCiz();
}
function topluAyCiz() {
  var tumAylar = topluAylarTum().slice().sort().reverse(); /* yeni → eski */
  var html = '<div class="flex flex-wrap items-center gap-1.5 mb-3" data-toplu-ay-kisayollar="1">' +
    '<span class="text-[11px] font-extrabold text-slate-400 uppercase tracking-wide mr-1">Hızlı seçim</span>' +
    '<button type="button" data-toplu-ay-kisayol="son3" onclick="topluAyKisayol(\'son3\')" class="rounded-full border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-700 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Son 3 ay</button>' +
    '<button type="button" data-toplu-ay-kisayol="tum" onclick="topluAyKisayol(\'tum\')" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Tüm dönem</button>' +
    '<button type="button" data-toplu-ay-kisayol="bu" onclick="topluAyKisayol(\'bu\')" class="rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Bu dönem</button>' +
  '</div>' +
  '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2" data-toplu-aylar="1">';
  tumAylar.forEach(function (a) {
    var sec = topluAySecim.indexOf(a) >= 0;
    html += '<button type="button" data-toplu-ay="' + a + '" aria-pressed="' + (sec ? "true" : "false") + '" onclick="topluAySec(\'' + a + '\')" class="rounded-xl border px-3 py-2 text-[12px] font-bold transition-colors text-center ' + (sec ? "border-teal-500 bg-teal-500 text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700") + '">' + esc(ayEtiket(a)) + '</button>';
  });
  html += '</div>';
  var icEl = $("topluAyIcerik");
  if (icEl) icEl.innerHTML = html;

  var sayim = topluAySayimlari(topluAySecim);
  var oniz = "";
  if (!topluAySecim.length) {
    oniz = '<p data-toplu-ay-bos="1" class="text-[12px] text-slate-400 font-semibold">Ay seçin — seçilen ayların özeti burada görünür.</p>';
  } else if (!sayim.toplam.toplam) {
    oniz = '<p data-toplu-ay-bos="1" class="text-[12px] font-bold text-amber-600"><i class="fa-solid fa-circle-exclamation mr-1"></i>Bu aylarda ders bulunamadı.</p>';
  } else {
    oniz = '<div class="space-y-1">';
    topluAySecim.forEach(function (a) {
      var s = sayim.aylar[a] || { toplam: 0, isaretlenecek: 0, zaten: 0, korunacak: 0 };
      oniz += '<div data-toplu-ay-onizleme="' + a + '" class="text-[12px] text-slate-600">' + esc(ayEtiket(a)) + ': ' + s.isaretlenecek + ' ders işaretlenecek · ' + s.zaten + ' zaten işaretli atlanacak · ' + s.korunacak + ' korunacak (Gelmedi/iptal)</div>';
    });
    oniz += '<div data-toplu-ay-toplam="1" class="text-[12.5px] font-extrabold text-slate-800 pt-1 border-t border-slate-100">Toplam: ' + sayim.toplam.isaretlenecek + ' ders işaretlenecek · ' + sayim.toplam.zaten + ' zaten işaretli atlanacak · ' + sayim.toplam.korunacak + ' korunacak (Gelmedi/iptal)</div>';
    oniz += '</div>';
  }
  var onEl = $("topluAyOnizleme");
  if (onEl) onEl.innerHTML = oniz;
  var btn = $("topluAyOnayBtn");
  if (btn) {
    var pasif = !topluAySecim.length || sayim.toplam.isaretlenecek < 1;
    btn.disabled = pasif;
    btn.textContent = "Onayla ve İşaretle";
    btn.className = "rounded-full px-5 py-2 text-[13px] font-bold text-white shadow-sm transition-colors " + (pasif ? "bg-slate-300 cursor-not-allowed" : "bg-teal-500 hover:bg-teal-600");
    btn.setAttribute("data-toplu-ay-onay", pasif ? "0" : "1");
  }
}
function topluAyOnayla() {
  if (!topluAySecim.length) { topluToastGoster("Ay seçin.", false, "uyari"); return false; }
  var sayim = topluAySayimlari(topluAySecim);
  if (!sayim.toplam.toplam) { topluToastGoster("Bu aylarda ders bulunamadı.", false, "uyari"); return false; }
  if (sayim.toplam.isaretlenecek < 1) { topluToastGoster("Seçilen aylarda işaretlenecek ders yok.", false, "uyari"); return false; }
  var aylar = topluAySecim.slice();
  var kapsam = topluAyKapsam(aylar, aylar.length === 1 ? ayEtiket(aylar[0]) : "Seçilen aylar");
  topluAyKapat();
  return topluKapsamUygula(kapsam) > 0;
}
function katilimOzetVerisi(gun) {
  gun = gun || todayKey();
  /* D71: "Öğrenci Gelmedi" durum=iptal + katilimDurumu=katilmadi ile saklanır; bu satırlar özete GİRER.
     Yalnız katılım işareti olmayan eski "iptal" kayıtları dışarıda kalır. */
  var liste = aktifDonemKayitlari(DB.dersler).filter(function (l) { return l && l.tarih === gun && (l.durum !== "iptal" || katilimDurumu(l) != null); });
  return {
    toplam: liste.length,
    yapildi: liste.filter(function (l) { return katilimDurumu(l) === "yapildi"; }).length,
    katilmadi: liste.filter(function (l) { return katilimDurumu(l) === "katilmadi"; }).length
  };
}
function katilimOzetMetni(gun) {
  var v = katilimOzetVerisi(gun);
  return "Bugün planlanan " + v.toplam + " dersten " + v.yapildi + " tanesi yapıldı, " + v.katilmadi + " tanesine katılım sağlanmadı";
}
/* Tek "Durum" hücresi: bitişik 3'lü segmented kontrol (ekran) / metin rozeti (PDF).
   WhatsApp kısayolu yalnız işaretli (Yapıldı / Öğrenci Gelmedi) satırlarda görünür. */
function durumHucreHTML(l, sade) {
  var sec = durumBirlesik(l);
  var not = sec === "gelmedi" ? katilimNotu(l) : "";
  if (sade) {
    var et = { planlandi: ["Planlandı", "bg-slate-100 text-slate-600"], yapildi: ["Yapıldı", "bg-emerald-100 text-emerald-700"], gelmedi: ["Öğrenci Gelmedi", "bg-rose-100 text-rose-600"] }[sec];
    return '<td class="px-4 py-3"><span class="rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ' + et[1] + '">' + et[0] + "</span>" +
      (not ? '<div class="mt-1 text-[10.5px] font-semibold text-rose-700"><i class="fa-solid fa-note-sticky mr-1 text-[9px]"></i>' + esc(not) + "</div>" : "") + "</td>";
  }
  /* D73-DURUM-SIGMA: kontrol telefonda satıra sığsın diye dolgu daraltıldı ve en uzun etiket
     "Gelmedi" olarak kısaltıldı; erişilebilir ad DAİMA tam etiket (aria-label + title = "Öğrenci Gelmedi").
     PDF/yazdırma rozeti tam metni korur (üstteki sade dal). */
  function dugme(deger, etiket, yazi, aktifRenk, pasifRenk) {
    var aktifMi = sec === deger;
    return '<button type="button" data-durum3="' + deger + '" title="' + etiket + '" aria-label="' + etiket + '" aria-pressed="' + (aktifMi ? "true" : "false") + '" onclick="durumBirlesikTik(\'' + esc(l.id) + '\',\'' + deger + '\')" class="rounded-full px-1 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ' + (aktifMi ? aktifRenk + " shadow-sm" : pasifRenk) + '">' + yazi + "</button>";
  }
  var k = katilimDurumu(l);
  return '<td class="px-4 py-3"><div class="flex items-center gap-1 flex-wrap">' +
    '<div role="group" aria-label="Ders durumu" class="inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100 p-0 shadow-inner">' +
      dugme("planlandi", "Planlandı", "Planlandı", "bg-slate-500 text-white", "text-slate-500 hover:bg-white hover:text-slate-600") +
      dugme("yapildi", "Yapıldı", "Yapıldı", "bg-emerald-500 text-white", "text-slate-500 hover:bg-white hover:text-emerald-600") +
      dugme("gelmedi", "Öğrenci Gelmedi", "Gelmedi", "bg-rose-500 text-white", "text-slate-500 hover:bg-white hover:text-rose-600") +
    '</div>' +
    (k ? '<button type="button" data-katilim-wa="' + k + '" title="' + (k === "yapildi" ? "Veliye birebir ders yapıldı mesajı" : "Veliye birebir derse katılmadı mesajı") + '" onclick="waDurumKisayol(\'' + esc(l.id) + '\',\'' + k + '\')" class="w-6 h-6 rounded-full text-green-500 hover:bg-green-50 transition-colors shrink-0"><i class="fa-brands fa-whatsapp text-[12px]"></i></button>' : "") +
    (k === "katilmadi" && not ? '<button type="button" data-katilim-not="1" title="Açıklama: ' + esc(not) + '" aria-label="Açıklama: ' + esc(not) + ' — düzenle" onclick="katilimNotModalAc(\'' + esc(l.id) + '\')" class="inline-flex items-center gap-1 min-w-0 max-w-[130px] rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[10.5px] font-bold text-amber-800 hover:bg-amber-100 transition-colors shrink-0"><i class="fa-solid fa-note-sticky text-[10px]"></i><span class="truncate">' + esc(not) + '</span></button>' : "") +
  "</div></td>";
}
/* Takip sekmesindeki özet kartı — bugünün tarihini baz alır; tıklanınca günün listesine gider. */
function renderBirebirKatilimOzet() {
  var el = null;
  try { el = document.getElementById("birebirKatilimOzet"); } catch (e) { el = null; }
  if (!el) return;
  var v = katilimOzetVerisi(todayKey());
  el.innerHTML = '<button type="button" onclick="birebirGununeGit()" title="Bugünün ders listesine git" class="w-full sm:w-auto inline-flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-0.5 rounded-full border border-slate-200 bg-slate-50 hover:border-teal-300 hover:bg-teal-50/60 transition-colors px-3 py-1.5 text-[11.5px] md:text-[12px] text-slate-600">' +
    '<span class="inline-flex items-center gap-1 whitespace-nowrap"><i class="fa-solid fa-clipboard-check text-teal-500"></i>Bugün <b class="font-extrabold text-slate-800" style="font-variant-numeric:tabular-nums">' + v.yapildi + '/' + v.toplam + '</b> yapıldı</span>' +
    '<span class="text-slate-300" aria-hidden="true">·</span>' +
    '<span class="whitespace-nowrap"><b class="font-extrabold ' + (v.katilmadi ? "text-rose-600" : "text-slate-800") + '" style="font-variant-numeric:tabular-nums">' + v.katilmadi + '</b> gelmedi</span>' +
    '<span class="ml-0.5 font-bold text-teal-600 whitespace-nowrap">' + (v.toplam ? "Listeye git" : "Planla") + ' <i class="fa-solid fa-arrow-right text-[10px]"></i></span></button>';
}
/* Özet kartından bugünün günlük listesine gidiş (ana sayfa tek sayfa akışı: filtre + kaydırma). */
function birebirGununeGit(gun) {
  ui.filtre = "gun";
  ui.anchor = gun || todayKey();
  ui.gunSecim = null;
  ui.gunSecimler = [];
  ui.sayfa = 1;
  renderOzet();
  renderAnaliz();
  renderDersler();
  try { var b = document.getElementById("derslerBolum"); if (b && typeof b.scrollIntoView === "function") b.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
}
/* Katılım işaretli satırdaki WhatsApp kısayolu: doğru taslağı seçip mevcut waSatir akışını açar. */
function waDurumKisayol(lid, kod) {
  var l = DB.dersler.find(function (x) { return x.id === lid; });
  if (!l) return;
  waTaslakSec(kod === "katilmadi" ? "katilmadi" : "yapildi");
  waSatir(lid);
}

/* BIREBIR-GORUNUM-ORTAK-YAMASI: günlük + haftalık birebir hücresi TEK kaynak.
   Satır sırası: (1) TAM AD, (2) gerçek konu (yalnız dolu + ders adı/sınıf adından farklıysa),
   (3) sınıf. Ders adı (DERS[dersId].ad) ASLA gösterilmez; konu asla ders adından türetilmez. */
/* B5/2. ADIM: dolu hücre köşesindeki küçük "Ders detayı" butonu (modal açar).
   draggable=false + mousedown/click stopPropagation → sürükle-bırakla çakışmaz. PNG yakalamasında hariç. */
function dersDetayBtnHTML(dersId) {
  return '<button type="button" class="ks-hucre-detay-btn" data-izgara-yakala-disi="1" aria-label="Ders detayı" title="Ders detayı" draggable="false" onpointerdown="event.stopPropagation()" onmousedown="event.stopPropagation()" onclick="event.stopPropagation();event.preventDefault();dersDetayAc(\'' + esc(String(dersId == null ? "" : dersId)) + '\')"><i class="fa-solid fa-circle-info" aria-hidden="true"></i></button>';
}
function birebirHucreHTML(ders, ogrenci, ogrenciAd, sinif, durumRenk) {
  var tamAd = (function () {
    if (ogrenci && ogrenci.ad) return ogrenci.ad;
    if (ders.ogrenciId) { var o2 = DB.ogrenciler.find(function(x){ return x.id === ders.ogrenciId; }); if (o2 && o2.ad) return o2.ad; }
    return ogrenciAd || "";
  })();
  var dersBilgi = DERS[ders.dersId];
  var dersAdi = dersBilgi ? dersBilgi.ad : "";
  /* D35-AD-SINIF: ana öğrenci kaydı (yoksa yalnız tam ad; sınıf UYDURULMAZ) */
  var anaO = (ogrenci && ogrenci.ad) ? ogrenci : (ders.ogrenciId ? DB.ogrenciler.find(function (x) { return x.id === ders.ogrenciId; }) : null);
  var anaSinif = (anaO && anaO.sinif) ? anaO.sinif : null; /* D35-DUZELTME: sınıf DB'de yoksa span HİÇ basılmaz — yer tutucu metin ("Sınıf belirtilmemiş") YOK */
  var konu = (typeof ders.konu === "string" ? ders.konu : "").trim();
  var konuGecerli = konu.length > 0 && konu !== dersAdi && konu !== (anaSinif || "") && konu !== tamAd;
  var hucreKonu = konuGecerli ? '<div class="ks-konu text-[11px] text-slate-500 leading-tight min-w-0" title="' + esc(konu) + '">' + esc(konu) + '</div>' : '';
  /* KS-GRID-OKUNURLUK: HER üye (ana + ekler) KENDİ satırında — ad ÜSTTE, soyad ALTTA, sınıf kodu KENDİ BLOĞUNDA.
     (Eski D35 kuralı: ad + sınıf yan yana, uzun soyad kisaAdlik ile kısalır.) Yeni kural: soyad kendi satırında
     tam görünür; kisaAdlik hücrede UYGULANMAZ; taşarsa CSS ellipsis + title (tam ad).
     overflow-wrap:anywhere YALNIZ ad metnine özel (CSS); sınıf kodu asla ortadan kırılmaz. Ek üyenin kaydı
     yoksa ad/sınıf YAZILMAZ (uydurma YOK). */
  function uyeHTML(ad, snf, baslik) {
    var sinifVar = snf !== null && snf !== undefined;
    var sinifAd = sinifVar ? String(snf || "") : "";
    var adSinif = "text-[12px] font-semibold normal-case tracking-normal text-slate-800";
    return '<div class="ks-adsoyad min-w-0" title="' + esc(baslik != null ? baslik : ad) + '">' +
      adSoyadSatirlari(ad, adSinif, adSinif) +
      (sinifVar ? '<span class="ks-sinif' + (adHarfSayisi(sinifAd) > 7 ? ' ks-sinif-uzun' : '') + ' text-[11px] font-medium text-slate-500" title="' + esc(sinifAd || "Sınıf belirtilmemiş") + '">' + esc(sinifAd || "Sınıf belirtilmemiş") + '</span>' : '') +
      '</div>';
  }
  var hucreUyeleri = [uyeHTML(tamAd, anaSinif, tamAd)];
  dersOgrenciIds(ders).forEach(function (oid) {
    if (oid === (anaO ? anaO.id : ders.ogrenciId)) return;
    var uo = DB.ogrenciler.find(function (x) { return x.id === oid; });
    if (!uo) return;
    hucreUyeleri.push(uyeHTML(uo.ad, uo.sinif ? uo.sinif : null, uo.ad));
  });
  return '<div class="relative rounded-lg border ' + (durumRenk || "bg-blue-50 border-blue-200") + ' px-1 pt-7 pb-1.5 min-w-0" title="Dolu — bu hücreye bırakılamaz">' +
    hucreUyeleri.join("") +
    hucreKonu +
    dersDetayBtnHTML(ders.id) +
    '</div>';
}

function gunlukTablo() {
  /* GUN-GORUNUM: isteğe bağlı gün anahtarı (arguments[0]) — çoklu gün Tablo görünümünde
     her gün kendi ızgarasını çizer; parametre yoksa eski davranış (gunSecim || anchor) korunur. */
  var gunKey = arguments[0] || ui.gunSecim || ui.anchor;
  var gun = new Date(gunKey + "T12:00:00");
  var gunAdlari = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
  var gunAdi = gunAdlari[gun.getDay()];

  // O güne ait aktif dersleri al
  var gunDersler = aktifDonemKayitlari(DB.dersler).filter(function (l) { /* DONEM-SECICI-YAMASI: yalnız aktif dönem */
    return l.tarih === gunKey && dersDurumGorunur(l); /* D72: Yapıldı / Öğrenci Gelmedi kartları da görünür */
  });

  // Öğretmene göre grupla: ogrtAd -> { saat -> ders }
  var ogrtMap = {};
  var ogrtIdMap = {}; /* GUNLUK-DERS-TASI-YAMASI: satır öğretmen kimliği (ad → ogretmenId); hedef satırın ogretmenId'si drop doğrulamasında kullanılır */
  gunDersler.forEach(function (l) {
    var k = l.ogretmenAd || "Bilinmiyor";
    if (!ogrtMap[k]) ogrtMap[k] = {};
    ogrtMap[k][l.saat] = l;
    if (!ogrtIdMap[k] && l.ogretmenId) ogrtIdMap[k] = l.ogretmenId;
  });

  /* EK-DERS-GORUNUM: aktif dönemin o günkü ek dersleri — TEK kayıt: harita anahtarı duplicate yazmayı imkânsız kılar */
  aktifDonemKayitlari(Array.isArray(DB.ekDersler) ? DB.ekDersler : []).forEach(function (l) {
    if (l.tarih === gunKey && l.durum !== "iptal") {
      var k = l.ogretmenAd || "Bilinmiyor";
      if (!ogrtMap[k]) ogrtMap[k] = {};
      ogrtMap[k][l.saat] = l;
      if (!ogrtIdMap[k] && l.ogretmenId) ogrtIdMap[k] = l.ogretmenId;
    }
  });

  var ogrtSirasi = Object.keys(ogrtMap).sort();
  /* GUNLUK-DERS-TASI-YAMASI: satır kimliği eksikse ad üzerinden TEK eşleme ile tamamlanır;
     çözülemezse "" kalır → o satırda drop-zone ÇİZİLMEZ (ölü hedef yok, mevcut görünüm korunur). */
  ogrtSirasi.forEach(function (ad) {
    if (!ogrtIdMap[ad]) { var ts = DB.ogretmenler.find(function (x) { return x.ad === ad; }); ogrtIdMap[ad] = ts ? ts.id : ""; }
  });
  /* DÖNGÜ-28-YAMASI (bosOgrtSatirlari): o gün HİÇ dersi olmayan ve MEVCUT istekBurak/dersBurak
     kilit kurallarına göre ≥1 uygun boş slotu olan öğretmenler ek satır olarak eklenir.
     Kural aynen: mola hariç, Pazar hariç (di!==6), ders/ek-ders dolu değil, avail.sinif'ta
     GÜN-KOD yok (Sınıf Dersi), avail.musait'te yok (Kapalı). "Boş" etiketiyle AYIRT EDİLİR;
     istekBurak/dersBurak koduna DOKUNULMAZ — kilitler zaten reddeder. */
  var dowIdx28 = dowIdx(gunKey);
  var bosOgrtSatirlari = [];
  if (dowIdx28 !== 6) {
    var gunDersleri28 = gunDersler; /* dersli öğretmen adları ogrtMap'te zaten var */
    DB.ogretmenler.forEach(function (t) {
      if (!t || !t.id) return;
      if (ogrtIdMap[t.ad] === t.id || Object.keys(ogrtIdMap).some(function (k) { return ogrtIdMap[k] === t.id; })) return; /* o gün dersi VAR — eklenmez */
      if (ogrtTumSlotlariKapaliMi(t, gunKey)) return; /* KAPALI-OGRT-GIZLE: tüm slotlar Kapalı — satır çizilmez */
      var uygunVar = false;
      KISA_KOD.forEach(function (slot) {
        if (uygunVar) return;
        var kod = slot.no, key28 = dowIdx28 + "-" + kod;
        var saatStr = (function () { var k = KISA_KOD.filter(function (x) { return x.no === kod; })[0]; return k ? k.b : ""; })();
        var dolu28 = DB.dersler.some(function (x) { return x.ogretmenId === t.id && x.tarih === gunKey && ksKodOf(x.saat) === kod && x.durum !== "iptal"; }) ||
          (Array.isArray(DB.ekDersler) ? DB.ekDersler : []).some(function (x) { return x.ogretmenId === t.id && x.tarih === gunKey && ksKodOf(x.saat) === kod && x.durum !== "iptal"; });
        var kilitli28 = dolu28 || (t.avail && ((t.avail.sinif && key28 in t.avail.sinif) || (Array.isArray(t.avail.musait) ? t.avail.musait.indexOf(key28) >= 0 : false)));
        if (!kilitli28 && saatStr) uygunVar = true;
      });
      if (uygunVar) bosOgrtSatirlari.push(t);
    });
  }
  if (!ogrtSirasi.length) {
    /* KAPALI-OGRT-GIZLE: tüm öğretmenlerin o gün Mola dışı tüm slotları Kapalıysa boş durum mesajı. */
    var aktifOgrtVar = DB.ogretmenler.some(function (t) { return t && t.ad && !ogrtTumSlotlariKapaliMi(t, gunKey); });
    if (!aktifOgrtVar) {
      return '<div class="rounded-2xl border border-slate-100 overflow-hidden mb-4 bg-white">' +
        '<div class="text-center py-3 border-b border-slate-100 bg-slate-50"><h3 class="text-[15px] font-black text-slate-800 uppercase tracking-wide">' + gunAdi + '</h3></div>' +
        '<div class="py-12 text-center"><p class="text-[13px] font-semibold text-slate-500">Bu gün için aktif öğretmen yok</p><p class="text-[11.5px] text-slate-400 mt-1">Tüm öğretmenlerin saatleri Kapalı.</p></div></div>';
    }
    return '<div class="rounded-2xl border border-slate-100 overflow-hidden mb-4 bg-white">' +
      '<div class="text-center py-3 border-b border-slate-100 bg-slate-50"><h3 class="text-[15px] font-black text-slate-800 uppercase tracking-wide">' + gunAdi + '</h3></div>' +
      '<div class="py-12 text-center"><div class="text-3xl mb-2">\u{1F5D3}\uFE0F</div><p class="text-[13px] font-semibold text-slate-500">' + gunAdi + ' günü birebir ders yok</p><p class="text-[11.5px] text-slate-400 mt-1">Bu güne ders planlanmamış.</p></div></div>';
  }

  var SAAT_SLOTLARI = KISA_KOD.slice(0, 4).concat([{ no: "Mola", b: "12:00", e: "13:00", mola: true }], KISA_KOD.slice(4));

  /* KS-GRID-DUZEN: sabit tablo düzeni — öğretmen 136px, Mola 56px, 11 saat kalan genişliği eşit paylaşır. */
  var kolGrup = '<colgroup><col class="ks-col-ogrt">';
  SAAT_SLOTLARI.forEach(function (slot) { kolGrup += slot.mola ? '<col class="ks-col-mola">' : '<col>'; });
  kolGrup += '</colgroup>';

  // Tablo başlığı
  var html = '<div class="rounded-2xl border border-slate-200 overflow-hidden mb-4 bg-white" data-izgara-kart="gunluk" data-izgara-tarih="' + esc(gunKey) + '">' +
    // Gün başlığı — CIZELGE-KILIT: günlük çizelgede de kilit butonu (haftalık başlık deseniyle AYNI)
    '<div class="flex items-center justify-between gap-3 px-5 py-3 border-b-2 border-slate-200 bg-slate-50" data-cizelge-baslik="1" style="flex-wrap:wrap;">' +
      '<div class="text-center flex-1" style="min-width:96px;"><h3 class="text-[16px] font-black text-slate-800 tracking-wide uppercase">' + gunAdi + '</h3>' +
      /* KS-GRID-HIZALA (A seçeneği): gün başlığı iki satır — gün adı + kısa tarih (15 Aralık). */
      '<div class="ks-gun-tarih text-[10.5px] font-semibold text-slate-400" data-gun-tarih="1">' + esc(kisaTarihTR(gunKey)) + '</div></div>' +
      /* KS-GRID-HIZALA PNG: aksiyon çubuğu + kilit butonu PNG yakalamasının dışında (data-izgara-yakala-disi). */
      '<div data-izgara-yakala-disi="1" style="display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;flex:0 0 auto;margin-left:auto;">' +
        (cizelgeKilitAktifMi() ? "" : '<span class="text-[11px] text-slate-400 hidden lg:inline">Ders kartlarını sürükleyebilirsiniz</span>') +
        izgaraAksiyonHTML() +
        cizelgeKilitBtnHTML() +
      '</div>' +
    '</div>' +
    '<div class="ks-izgara-altbilgi no-print" data-izgara-altbilgi="1" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;padding:6px 14px;border-bottom:1px solid #e2e8f0;">' + ksLejantHTML() + cizelgeKilitNotHTML() + '</div>' + /* KS-GRID-HIZALA */
    '<div class="ks-yana-kaydir no-print" data-ks-yana-kaydir="1" data-izgara-yakala-disi="1"><i class="fa-solid fa-arrows-left-right" aria-hidden="true"></i><span>Saatler için yana kaydırın</span></div>' + /* KS-GRID-DUZEN */
    '<div class="ks-tablo-kaydir-sar"><div class="ks-tablo-kaydir overflow-x-auto"><table class="ks-gun-grid w-full border-collapse text-center" style="min-width:800px">' + kolGrup +
    '<caption class="sr-only">Günlük ders takvimi — ' + esc(kisaTarihTR(gunKey)) + '</caption>';

  // Üst satır: numaralar ve saatler
  html += '<thead><tr class="border-b-2 border-slate-200">';
  html += '<th scope="col" class="px-3 py-2 border-r border-slate-200 bg-slate-50" style="min-width:120px"><span class="sr-only">Öğretmen</span></th>';
  SAAT_SLOTLARI.forEach(function (slot) {
    /* KS-GRID-OKUNURLUK: Mola rengi NÖTR (gri) — yeşil yalnız ders durumu (tamamlandı) için kalır.
       Başlık yapısı korunur: Mola / 12:00 / 13:00 (bilgi burada BİR kez). */
    var bg = slot.mola ? 'ks-mola-th bg-slate-200' : 'bg-slate-50';
    var textColor = slot.mola ? 'text-slate-600' : 'text-slate-600';
    html += '<th scope="col" class="px-2 py-2 border-r border-slate-200 ' + bg + '" style="min-width:72px">' +
      '<div class="text-[12px] font-black ' + textColor + '">' + slot.no + '</div>' +
      '<div class="text-[11px] font-semibold ' + (slot.mola ? 'text-slate-500' : 'text-slate-400') + '">' + slot.b + '</div>' +
      '<div class="text-[11px] font-semibold ' + (slot.mola ? 'text-slate-500' : 'text-slate-400') + '">' + slot.e + '</div>' +
      '</th>';
  });
  html += '</tr></thead>';

  // Satırlar: her öğretmen
  html += '<tbody>';
  ogrtSirasi.forEach(function (ogrtAd, oi) {
    var saatMap = ogrtMap[ogrtAd];
    var ogrtId = ogrtIdMap[ogrtAd] || ""; /* GUNLUK-DERS-TASI-YAMASI: satırın öğretmen kimliği — hedef satır kontrolü bununla yapılır */
    /* D36-ANA-SATIR-YAMASI: satır öğretmeninin avail kaydı — sınıf dersi slotu ANA satırda da GERÇEK
       sınıf adı chip'i olarak çizilir; veri alanı haftalık ve "Boş" satırıyla AYNI: avail.sinif["<günIdx>-<slotNo>"] */
    var ogrtAvail = ogrtId ? DB.ogretmenler.find(function (x) { return x.id === ogrtId; }) : null;
    var bg = oi % 2 === 0 ? 'bg-white' : 'bg-slate-50/60';

    html += '<tr class="border-b border-slate-200 ' + bg + '">';
    // Öğretmen adı
    /* OGRT-TAMGUN-KART: buton yalnız günlük tam program satırı VARSA (sınıf dersi VEYA birebir) öğretmen adı hücresinde çizilir */
    var ogrtGunlukSatirVar = ogrtGunlukSatirlar(ogrtId, gunKey).length > 0;
    html += '<td class="px-3 py-3 border-r border-slate-200 text-left">' +
      '<div class="ks-adsoyad text-left text-[12px] font-black text-slate-800 uppercase leading-tight" title="' + esc(ogrtAd) + '">' + adSoyadSatirlari(ogrtAd, "", "") + '</div>' +
      (ogrtId && ogrtGunlukSatirVar ? dersKartiOgrtGunlukBtnHTML(ogrtId, gunKey) : "") + '</td>';

    SAAT_SLOTLARI.forEach(function (slot) {
      if (slot.mola) {
        // KS-GRID-OKUNURLUK: Mola gövde hücresi BOŞ nötr şerit — metin her satırda tekrarlanmaz (bilgi başlıkta bir kez).
        html += '<td class="ks-mola-td px-1.5 py-2 border-r border-slate-200" aria-hidden="true" data-durum="kapali"></td>';
      } else {
        var ders = saatMap[slot.b];
        if (ders && ders.sinif && !ders.ogrenciAd && !ders.ogrenciId) {
          /* EK-DERS-GORUNUM: ayırt edici amber hücre + açık "Ek Ders" etiketi */
          html += '<td class="px-1.5 py-2 border-r border-slate-200 bg-amber-50" data-durum="dolu" tabindex="0" onkeydown="ksHucreEnter(event, \'' + esc(ders.id) + '\')">' +
            '<div class="relative pt-7">' +
            '<div class="text-[11.5px] font-bold text-amber-800 leading-tight">' + esc(ders.sinif || "") + '</div>' +
            '<div class="text-[8.5px] font-bold mt-0.5 text-amber-600">Ek Ders</div>' +
            dersDetayBtnHTML(ders.id) +
            '</div></td>';
        } else if (ders) {
          var ogrenci = DB.ogrenciler.find(function(x){ return x.id === ders.ogrenciId; });
          var sinif = ogrenci ? ogrenci.sinif : "";
          /* DÖNGÜ-26 → D35-AD-SINIF: grup üyeleri artık birebirHucreHTML hücresi İÇİNDE (her biri kendi satırında, ad + sınıf) — ayrı üye satırı KALDIRILDI. */
          var durumRenkG = ders.durum === "tamamlandi" ? "bg-emerald-50 border-emerald-200" : "bg-blue-50 border-blue-200";
          if (durumBirlesik(ders) === "gelmedi") durumRenkG = "bg-rose-50 border-rose-200"; /* D72: Öğrenci Gelmedi → kırmızı kart */
          /* BIREBIR-GORUNUM-ORTAK-YAMASI: haftalik tablo ile AYNI hücre (tam ad + gerçek konu + sınıf; ders adı yok) */
          /* GUNLUK-DERS-TASI-YAMASI: yalnız AKTİF TEK ÖĞRENCİLİ birebir ders draggable'dır;
             grup / iptal / Sınıf Dersi (rose) / Ek Ders (amber) / Kapalı (gri) sürüklenemez.
             Taşıma MEVCUT dersDrag/dersBurak yoluyla yapılır — paralel DnD sistemi kurulmaz. */
          html += '<td class="px-1.5 py-2 border-r border-slate-200"' +
            /* DÖNGÜ-29-YAMASI: grup birebir dersler de draggable — yalnız havuz hedefi kabul eder (dersBurak reddeder); iptal/tamamlanmış draggable değil */
            /* CIZELGE-KILIT: kilitliyken draggable/ondragstart/ondragend HİÇ basılmaz (haftalık 4807 ile AYNI desen) */
          (cizelgeKilitAktifMi() ? ' style="cursor:not-allowed"' : (ders.durum !== "iptal" && ders.durum !== "tamamlandi" ? ' draggable="true" style="cursor:grab" ondragstart="dersDrag(event, \'' + esc(ders.id) + '\'); this.style.opacity=\'0.45\'" ondragend="dersDropHedef=null; this.style.opacity=\'\'"' : '')) +
          ' data-durum="dolu" tabindex="0" onkeydown="ksHucreEnter(event, \'' + esc(ders.id) + '\')"' + '>' +
            birebirHucreHTML(ders, ogrenci, ders.ogrenciAd || "", sinif, durumRenkG); /* DERS-KARTI-TASIMA-YAMASI: gunluk hücreden kart butonu kaldırıldı. D35-AD-SINIF: üyeler hücre İÇİNDE (ayrı üye satırı KALDIRILDI) */

          html += '</td>';
        } else if (ogrtAvail && ogrtAvail.avail && ogrtAvail.avail.sinif && ((dowIdx28 + "-" + slot.no) in ogrtAvail.avail.sinif)) {
          /* D36-ANA-SATIR-YAMASI + D36-BOS-AD-KILIT: sınıf dersi slotu (avail.sinif) — bu hücre DROP-ZONE DEĞİL;
             haftalık çizelge ve günlük "Boş" satırıyla AYNI sinifChipHTML üreticisi + AYNI veri alanı.
             KİLİT koşulu "anahtar VAR" (key in avail.sinif): sınıf adı BOŞ olsa bile hücre KİLİTLİ kalır,
             drop-zone "+" AÇILMAZ. Chip YALNIZ sınıf adı DOLUYSA çizilir (ad boşsa uydurma "Sınıf" YOK).
             Kilit ayrıca MEVCUT istekBurak/dersBurak kuralında (avail.sinif → kilitli) zaten reddeder. */
          html += '<td class="dnd-kilit px-1.5 py-1.5 text-center border-r border-slate-200" data-durum="sinif">' + (ogrtAvail.avail.sinif[dowIdx28 + "-" + slot.no] ? sinifChipHTML(ogrtAvail.avail.sinif[dowIdx28 + "-" + slot.no]) : "") + '</td>';
        } else if (ogrtId) {
          /* GUNLUK-DERS-TASI-YAMASI: boş hücre = MEVCUT drop-zone yolu (aynı dnd-bos + istekDragOver/istekDragLeave +
             istekBurak → dersBurak devri). Mola hücresi bu dala HİÇ girmez (slot.mola dalı üstte).
             Hedef gün SABİTTİR (gunKey); gün değişikliği bu tabloda YOK. Saat MEVCUT SAAT_SLOTLARI yardımcısından (slot.b). */
          /* CIZELGE-KILIT: kilitliyken drop handler'ları HİÇ basılmaz (haftalık 4813 ile AYNI desen) */
          /* KS-GRID-OKUNURLUK: kilitliyken "+" HİÇ çizilmez (düz boş hücre; tıklanabilir sanılmaz).
             Kilit açıkken "+" yalnız satır/alan hover'ında görünür (CSS .ks-bos-arti; dokunmatikte soluk kalır); aria-label eklidir. */
          html += cizelgeKilitAktifMi()
            ? '<td class="dnd-bos px-1.5 py-2 border-r border-slate-200" style="cursor:not-allowed" data-durum="kilitli"' +
            ' data-drop-ogrt="' + esc(ogrtId) + '" data-drop-gun="' + dowIdx(gunKey) + '" data-drop-saat="' + slot.b + '"' +
            ' title="Çizelge kilitli — düzenlemek için kilidi açın" aria-label="Boş saat — çizelge kilitli, düzenlemek için kilidi açın"><span class="sr-only">Kilitli</span></td>'
            : '<td class="dnd-bos px-1.5 py-2 border-r border-slate-200 transition-colors" data-durum="bos"' +
            ' data-drop-ogrt="' + esc(ogrtId) + '" data-drop-gun="' + dowIdx(gunKey) + '" data-drop-saat="' + slot.b + '"' +
            ' ondragover="istekDragOver(event, this)" ondragleave="istekDragLeave(this)" ondrop="istekBurak(event, this, \'' + esc(ogrtId) + '\', \'' + gunKey + '\', \'' + slot.b + '\')" title="Boş saat — ders kartını ya da havuz isteğini bırakın" aria-label="Boş saat — ders kartını ya da havuz isteğini bırakın">' +
            '<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>';
        } else {
          html += '<td class="px-1.5 py-2 border-r border-slate-200" data-durum="bos"><span class="sr-only">Boş</span></td>';
        }
      }
    });
    html += '</tr>';
  });
  /* DÖNGÜ-28-YAMASI: "Boş" etiketli ek satırlar — dersli satırlardan hemen sonra, aynı
     slot/tesis mantığıyla; dolu/Kapalı/Sınıf-Dersi hücreleri gri-kilitli, uygunlar drop-zone. */
  bosOgrtSatirlari.forEach(function (t) {
    var ogrtId = t.id;
    html += '<tr class="border-b border-slate-200 bg-white">';
    html += '<td class="px-3 py-3 border-r border-slate-200 text-left">' +
      '<div class="ks-adsoyad text-left text-[12px] font-black text-slate-500 uppercase leading-tight" title="' + esc(t.ad) + '">' + adSoyadSatirlari(t.ad, "", "") + '</div>' +
      '<span class="inline-block mt-1 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-400 uppercase tracking-wide">Boş</span></td>';
    SAAT_SLOTLARI.forEach(function (slot) {
      if (slot.mola) {
        // KS-GRID-OKUNURLUK: Mola gövde hücresi boş nötr şerit (Boş satırları da aynı).
        html += '<td class="ks-mola-td px-1.5 py-2 border-r border-slate-200" aria-hidden="true" data-durum="kapali"></td>';
      } else {
        var kod = slot.no, key28 = dowIdx28 + "-" + kod;
        var dolu28 = DB.dersler.some(function (x) { return x.ogretmenId === ogrtId && x.tarih === gunKey && ksKodOf(x.saat) === kod && x.durum !== "iptal"; }) ||
          (Array.isArray(DB.ekDersler) ? DB.ekDersler : []).some(function (x) { return x.ogretmenId === ogrtId && x.tarih === gunKey && ksKodOf(x.saat) === kod && x.durum !== "iptal"; });
        var kilitli28 = dolu28 || (t.avail && ((t.avail.sinif && key28 in t.avail.sinif) || (Array.isArray(t.avail.musait) ? t.avail.musait.indexOf(key28) >= 0 : false)));
        if (kilitli28) {
          /* SINIF-CHIP-ORTAK-YAMASI: sınıf dersi slotu UYDURMA "Sınıf" etiketi DEĞİL — haftalık çizelgeyle
             AYNI pembe chip + AYNI veri alanı (t.avail.sinif["<gün>-<slot>"]). Sınıf adı boş/yoksa chip
             BASILMAZ (uydurma etiket yok). "Dolu"/"Kapalı" hücreleri DEĞİŞMEDİ (aynı td + aynı span).
             Hücre çerçevesi günlük tablonun kendi kenarlık kuralıdır (border-r); CHIP markup'ı birebir aynı. */
          var snf28 = (t.avail && t.avail.sinif && key28 in t.avail.sinif) ? t.avail.sinif[key28] : "";
          if (!dolu28 && snf28) {
            html += '<td class="dnd-kilit px-1.5 py-1.5 text-center border-r border-slate-200" data-durum="sinif">' + sinifChipHTML(snf28) + '</td>';
          } else {
            html += '<td class="px-1.5 py-2 border-r border-slate-200 bg-slate-100/70" data-durum="' + (dolu28 ? "dolu" : "kapali") + '" title="Kilitli — bu saatte ders veremez">' +
              '<span class="text-[11px] font-bold text-slate-400 select-none">' + (dolu28 ? "Dolu" : "Kapalı") + '</span></td>';
          }
        } else {
          /* CIZELGE-KILIT: "Boş" ek satırlarında da kilitliyken drop handler'ları basılmaz */
          html += cizelgeKilitAktifMi()
            ? '<td class="dnd-bos px-1.5 py-2 border-r border-slate-200" style="cursor:not-allowed" data-durum="kilitli"' +
            ' data-drop-ogrt="' + esc(ogrtId) + '" data-drop-gun="' + dowIdx28 + '" data-drop-saat="' + slot.b + '"' +
            ' title="Çizelge kilitli — düzenlemek için kilidi açın" aria-label="Boş saat — çizelge kilitli, düzenlemek için kilidi açın"><span class="sr-only">Kilitli</span></td>'
            : '<td class="dnd-bos px-1.5 py-2 border-r border-slate-200 transition-colors" data-durum="bos"' +
            ' data-drop-ogrt="' + esc(ogrtId) + '" data-drop-gun="' + dowIdx28 + '" data-drop-saat="' + slot.b + '"' +
            ' ondragover="istekDragOver(event, this)" ondragleave="istekDragLeave(this)" ondrop="istekBurak(event, this, \'' + esc(ogrtId) + '\', \'' + gunKey + '\', \'' + slot.b + '\')" title="Boş saat — ders kartını ya da havuz isteğini bırakın" aria-label="Boş saat — ders kartını ya da havuz isteğini bırakın">' +
            '<span class="ks-bos-arti text-[11px] text-slate-300 select-none" aria-hidden="true">+</span><span class="sr-only">Boş</span></td>';
        }
      }
    });
    html += '</tr>';
  });
  html += '</tbody></table></div><div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div></div></div>';
  return html;
}


function renderDersler() {
  /* DERS-TASI: sürükleme sürerken ızgarayı yeniden kurma — hedef hücre DOM'dan kopmasın
     (geç boot tazelemeleri 100/400/1200 ms dahil). Açık sürükleme yoksa render her zamanki gibi çalışır. */
  if (ev_dnd || dersDropHedef || istekDropHedef) return;
  /* KS-GRID-DUZEN/C3: geç boot tazelemeleri (takip-sistem.js gunleriTazele) DOM'u yeniden kurarken
     mevcut yatay kaydırma konumunu koru — otomatik/kullanıcı kaydırması sıfırlanmasın. */
  var ksKaydirYedek = {};
  try {
    if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
      Array.prototype.forEach.call(document.querySelectorAll("#derslerBolum [data-izgara-kart]"), function (k) {
        var kb = k.querySelector ? k.querySelector(".ks-tablo-kaydir") : null;
        if (kb && kb.scrollLeft > 0) {
          ksKaydirYedek[(k.getAttribute("data-izgara-kart") || "") + "|" + (k.getAttribute("data-izgara-tarih") || "")] = kb.scrollLeft;
        }
      });
    }
  } catch (e) {}
  /* DERS-ARAMA: arama metni YALNIZ bu tabloyu filtreler (üstteki özet/analiz etkilenmez) */
  var seciliGunler = ui.filtre === "hafta" ? gunSecimDizisi() : [];
  var gunFiltreAktif = seciliGunler.length > 0;
  var liste = dersAramaUygula(penceredeDersler());
  if (gunFiltreAktif) liste = liste.filter(function (l) { return seciliGunler.indexOf(l.tarih) >= 0; });
  var cumle = pencereAdi();
  var ok = GUNLER[dowIdx(todayKey())];
  var p = pencere();
  var aralikYazi = p.start ? fmtTR(p.start) + " – " + fmtTR(p.end) : "Tüm arşiv";

  /* DERS-LISTE-SAYFALAMA: sayfa hesabı — filtre sonucu (liste) KORUNUR, yalnız görünüm dilimlenir.
     sayfaBoyut 9999 = "Tümünü Göster" (dilim = liste). */
  if (!ui.sayfaBoyut || ui.sayfaBoyut < 1) ui.sayfaBoyut = 20;
  var toplamSayfa = Math.max(1, Math.ceil(liste.length / ui.sayfaBoyut));
  if (!ui.sayfa || ui.sayfa < 1 || ui.sayfa > toplamSayfa) ui.sayfa = Math.min(Math.max(1, ui.sayfa || 1), toplamSayfa);
  var baslangic = (ui.sayfa - 1) * ui.sayfaBoyut;

  var oklar = "";
  if (ui.filtre !== "tumu") {
    oklar = '<button onclick="navGit(-1)" class="w-8 h-8 rounded-full border border-slate-200 hover:border-teal-300 hover:text-teal-600 text-slate-400 transition-colors"><i class="fa-solid fa-chevron-left text-[11px]"></i></button>' +
      '<span class="px-1 font-bold text-[13px] text-slate-800 whitespace-nowrap" style="font-variant-numeric:tabular-nums">' + cumle + "</span>" +
      '<button onclick="navGit(1)" class="w-8 h-8 rounded-full border border-slate-200 hover:border-teal-300 hover:text-teal-600 text-slate-400 transition-colors"><i class="fa-solid fa-chevron-right text-[11px]"></i></button>';
  } else {
    oklar = '<span class="px-1 font-bold text-[13px] text-slate-800">Tüm arşiv</span>' +
      '<span class="text-[11px] text-slate-400 ml-2"><i class="fa-solid fa-circle-info mr-1 text-teal-500"></i>Belirli bir tarihe gitmek için yukarıdaki sekmeleri kullanın.</span>';
  }
  if (!guncelMi()) oklar += '<button onclick="buguneDon()" class="text-[11px] font-bold text-teal-600 hover:bg-teal-50 border border-teal-200 rounded-full px-3 py-1.5 transition-colors"><i class="fa-solid fa-rotate-left mr-1"></i>Bugüne dön</button>';

  var topluSecimVar = ui.filtre !== "gun" && gunSecimDizisi().length > 0;
  var topluEtiket = topluSecimVar ? "Seçili Günlerin Tüm Derslerini Yapıldı İşaretle" : "Günün Tüm Derslerini Yapıldı İşaretle";
  var topluMenuHTML = "";
  if (ui.topluMenuAcik) {
    topluMenuHTML = '<div data-toplu-menu="1" role="menu" aria-label="Toplu işaretleme kapsamı" class="no-print px-5 py-3 border-b border-slate-100 bg-emerald-50/50">' +
      '<div class="flex flex-wrap items-center gap-1.5">' +
        '<span class="text-[11px] font-extrabold text-emerald-700 uppercase tracking-wide mr-1"><i class="fa-solid fa-layer-group mr-1"></i>Kapsam</span>' +
        '<button type="button" role="menuitem" data-toplu-kapsam="bugun" onclick="topluKapsamSec(\'bugun\')" class="rounded-full border border-emerald-200 bg-white hover:bg-emerald-100 text-emerald-700 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Bugün</button>' +
        '<button type="button" role="menuitem" data-toplu-kapsam="secili" onclick="topluKapsamSec(\'secili\')" class="rounded-full border border-emerald-200 bg-white hover:bg-emerald-100 text-emerald-700 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Seçili günler' + (topluSecimVar ? ' <span class="ml-1 text-[10px] font-extrabold text-emerald-500">(' + gunSecimDizisi().length + ')</span>' : '') + '</button>' +
        '<button type="button" role="menuitem" data-toplu-kapsam="buhafta" onclick="topluKapsamSec(\'buhafta\')" class="rounded-full border border-emerald-200 bg-white hover:bg-emerald-100 text-emerald-700 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Bu hafta (Pzt–Paz)</button>' +
        '<button type="button" role="menuitem" data-toplu-kapsam="gecenhafta" onclick="topluKapsamSec(\'gecenhafta\')" class="rounded-full border border-emerald-200 bg-white hover:bg-emerald-100 text-emerald-700 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Geçen hafta</button>' +
        '<button type="button" role="menuitem" data-toplu-kapsam="buay" onclick="topluKapsamSec(\'buay\')" class="rounded-full border border-emerald-200 bg-white hover:bg-emerald-100 text-emerald-700 px-3 py-1.5 text-[11.5px] font-bold transition-colors">Bu ay</button>' +
        '<button type="button" role="menuitem" data-toplu-kapsam="ay" onclick="topluKapsamSec(\'ay\')" class="rounded-full border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-700 px-3 py-1.5 text-[11.5px] font-bold transition-colors"><i class="fa-regular fa-calendar mr-1"></i>Ay seç…</button>' +
      '</div>' +
      '<p class="text-[10.5px] text-emerald-700/70 font-semibold mt-1.5 mb-0">Yalnız Planlandı dersler Yapıldı olur; Öğrenci Gelmedi ve iptal kayıtları korunur.</p>' +
    '</div>';
  }
  var aksiyon =
    '<button type="button" onclick="topluMenuAc()" aria-haspopup="menu" aria-expanded="' + (ui.topluMenuAcik ? "true" : "false") + '" title="' + esc(fmtTR(ui.filtre === "gun" ? (ui.anchor || todayKey()) : todayKey())) + ' · Toplu işaretleme kapsamını seç" data-toplu-yapildi="1" class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[12px] font-bold text-emerald-700 px-3.5 py-2 transition-colors"><i class="fa-solid fa-check-double text-emerald-500"></i><span class="hidden md:inline">' + topluEtiket + '</span><i class="fa-solid fa-chevron-down text-[9px] opacity-70"></i></button>' +
    '<button onclick="window.print()" class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-bold text-slate-600 px-3.5 py-2 transition-colors"><i class="fa-solid fa-print text-slate-400"></i><span class="hidden md:inline">Yazdır / PDF Al</span></button>' +
    '<button onclick="pngAc()" class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-bold text-slate-600 px-3.5 py-2 transition-colors"><i class="fa-solid fa-image text-teal-400"></i><span class="hidden md:inline">Rapor Görseli (PNG)</span></button>' +
    '<button onclick="waAc()" class="inline-flex items-center gap-1.5 rounded-full bg-green-500 hover:bg-green-600 text-white text-[12px] font-bold px-3.5 py-2 shadow-sm transition-colors"><i class="fa-brands fa-whatsapp"></i><span class="hidden md:inline">WhatsApp Bilgilendirmesi</span></button>' +
    '<button onclick="kopyala()" class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[12px] font-bold text-slate-600 px-3.5 py-2 transition-colors"><i class="fa-regular fa-copy text-slate-400"></i><span class="hidden md:inline">Listeyi Kopyala</span></button>';

  /* DERS-ARAMA: tablo üstü arama çubuğu — yazarken odak korunur (dersArama) */
  var aramaKutu =
    '<div class="relative w-full max-w-xs no-print">' +
      '<i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>' +
      '<input type="text" id="dersAramaInput" value="' + esc(ui.aramaMetni || "") + '" oninput="dersArama(this.value)" placeholder="Öğrenci, öğretmen veya konu ara..." autocomplete="off" class="w-full rounded-full border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-[12px] font-semibold focus:outline-none focus:ring-2 focus:ring-teal-400/40" />' +
    '</div>';

  var satirlar = "";

  // Haftalık öğretmen seçici
  var ogrSecici = '<div class="flex items-center gap-2">' +
    '<label class="text-[11px] font-bold text-slate-500 uppercase tracking-wide"><i class="fa-solid fa-chalkboard-user text-violet-500 mr-1"></i>Haftalık:</label>' +
    '<select onchange="haftalikOgrtSec(this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold focus:outline-none focus:ring-2 focus:ring-teal-400/40">' +
    '<option value="">Öğretmen seç...</option>' +
    DB.ogretmenler.map(function(t){ return '<option value="' + t.id + '"' + (t.id === ui.haftalikOgrtId ? " selected" : "") + '>' + esc(t.ad) + '</option>'; }).join("") +
    '</select>';
  if (ui.haftalikOgrtId) ogrSecici += '<button onclick="ui.haftalikOgrtId=null; renderDersler();" class="w-6 h-6 rounded-full text-slate-300 hover:text-rose-500 hover:bg-rose-50"><i class="fa-solid fa-xmark text-[11px]"></i></button>';
  ogrSecici += '</div>';

  if (!liste.length) {
    satirlar = ui.aramaMetni
      ? '<tr><td colspan="8"><div class="py-14 text-center"><div class="text-3xl mb-2">🔍</div><p class="text-[13px] font-semibold text-slate-500">Aramanızla eşleşen ders yok</p><p class="text-[11.5px] text-slate-400 mt-1">“' + esc(ui.aramaMetni) + '” için sonuç bulunamadı — arama çubuğunu temizleyin</p></div></td></tr>'
      : '<tr><td colspan="8"><div class="py-14 text-center"><div class="text-3xl mb-2">🗓️</div><p class="text-[13px] font-semibold text-slate-500">Bu dönemde ders yok</p><p class="text-[11.5px] text-slate-400 mt-1">Yukarıdaki formdan yeni bir birebir ders planlayın</p></div></td></tr>';
  }
  /* DERS-LISTE-SAYFALAMA: satır üreticisi tek yerde — ekran dilimi ve PDF (tam liste) AYNI markup'ı kullanır */
  function satirHTML(l, sade) {
    var D = DERS[l.dersId] || DERS.tur;
    var gunAd = GUN_KISA[dowIdx(l.tarih)];
    /* MOBIL-SUTUN: ekran tablosunda (sade=false) "Ders / Eksik Konu / Öğretmen" telefonda gizlenir ve
       Tarih hücresi yatay kaydırmada sabitlenir. sade=true (PDF/yazdırma) TÜM sütunları korur. */
    var mGizle = sade ? "" : " hidden md:table-cell";
    var mTarih = sade ? "" : " sticky left-0 z-10 bg-white shadow-[2px_0_5px_rgba(0,0,0,0.05)]";
    /* D71-DURUM-BIRLESTIR: tüm satır seçilen durumun zeminini alır (Planlandı nötr kalır). */
    var sec = durumBirlesik(l);
    var katSatir = sec === "yapildi" ? " katilim-yapildi bg-emerald-50/60" : sec === "gelmedi" ? " katilim-katilmadi bg-rose-50/60" : "";
    return '<tr class="border-b border-slate-50 hover:bg-slate-50/50 transition-colors' + katSatir + '">' +
      '<td class="px-4 py-3 whitespace-nowrap' + mTarih + '"><div class="text-[13px] font-semibold text-slate-700" style="font-variant-numeric:tabular-nums">' + fmtTR(l.tarih) + '</div><div class="text-[11px] text-slate-400 font-semibold">' + gunAd + "</div></td>" +
      '<td class="px-4 py-3 text-[13px] font-bold text-slate-600 whitespace-nowrap" style="font-variant-numeric:tabular-nums">' + esc(saatEtiket(l.saat)) + "</td>" +
      '<td class="px-4 py-3"><div class="flex items-center gap-2">' + avatar(l.ogrenciAd, 0) + '<span class="text-[13px] font-semibold text-slate-700 truncate max-w-[140px]">' + esc(l.ogrenciAd) + "</span>" + grupBadgeHTML(l) + "</div></td>" +
      '<td class="px-4 py-3' + mGizle + '"><span class="inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ' + D.bg + " " + D.tx + '">' + D.ad + "</span></td>" +
      '<td class="px-4 py-3 text-[12.5px] text-slate-500 max-w-[180px] truncate' + mGizle + '">' + (l.konu ? esc(l.konu) : "") + "</td>" +
      '<td class="px-4 py-3 text-[12.5px] font-semibold text-slate-600 truncate max-w-[140px]' + mGizle + '">' + esc(l.ogretmenAd) + "</td>" +
      durumHucreHTML(l, sade) +
      (sade
        ? '<td class="px-4 py-3 text-slate-300 select-none">—</td>'
        : '<td class="px-4 py-3"><div class="flex items-center gap-1">' +
          '<button title="Öğrenciye WhatsApp bilgilendirmesi" onclick="waSatir(\'' + l.id + '\')" class="w-8 h-8 rounded-full text-emerald-500 hover:bg-emerald-50 transition-colors"><i class="fa-brands fa-whatsapp text-[14px]"></i></button>' +
          (dersKartiUygun(l) ? '<button title="Ders Kartı görseli (PNG) üret" draggable="false" onmousedown="event.stopPropagation()" onclick="event.preventDefault();dersKartiAc(\'' + l.id + '\')" class="w-8 h-8 rounded-full text-teal-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"><i class="fa-solid fa-image text-[12px]"></i></button>' : '') + /* DERS-KARTI-TASIMA-YAMASI: kart butonu ISLEM alanına taşındı (waSatir yanına) */
          '<button title="Dersi düzenle" onclick="duzenle(\'' + l.id + '\')" class="w-8 h-8 rounded-full text-slate-300 hover:text-teal-500 hover:bg-teal-50 transition-colors"><i class="fa-solid fa-pen text-[12px]"></i></button>' +
          '<button title="Dersi sil" onclick="silOnay(\'' + l.id + '\')" class="w-8 h-8 rounded-full text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"><i class="fa-solid fa-trash-can text-[12px]"></i></button>' +
          "</div></td>") +
      "</tr>";
  }

  /* DERS-LISTE-SAYFALAMA: ekranda YALNIZ geçerli sayfanın dilimi (9999 = Tümünü Göster) */
  var dilim = ui.sayfaBoyut === 9999 ? liste : liste.slice(baslangic, baslangic + ui.sayfaBoyut);
  /* Boş liste → yukarıdaki boş-durum satırı KORUNUR (aksi halde [] map ile silinirdi).
     sade=false: işlem butonları AÇIK — map'in 2. argümanı index olduğu için doğrudan map(satirHTML) YANLIŞ olurdu. */
  if (dilim.length) satirlar = dilim.map(function (l) { return satirHTML(l, false); }).join("");
  /* PDF / yazdırma: TÜM filtrelenmiş liste — sayfadan bağımsız (gizli print:block tablosu).
     sade=true: işlem/durum BUTONLARI basılmaz (gizli DOM'da çift buton yok, çıktı okunur kalır) */
  var pdfSatirlar = liste.map(function (l) { return satirHTML(l, true); }).join("");

  var say1 = liste.filter(function (l) { return l.durum === "planlandi"; }).length;
  var say2 = liste.filter(function (l) { return l.durum === "tamamlandi"; }).length;
  var say3 = liste.filter(function (l) { return l.durum === "iptal"; }).length;

  var gunModu = ui.filtre === "gun";
  var tekGun = gunModu || gunFiltreAktif;
  /* GUN-GORUNUM: haftalık görünümde Liste (tarihli tablo) ↔ Tablo (öğretmen × saat ızgarası).
     filtre === "gun" (aylık takvimden gün) bu değiştiriciden bağımsızdır: her zaman ızgardır. */
  var gunTabloModu = ui.filtre === "hafta" && ui.gunGorunum === "tablo";
  var listeGorunur = !gunModu && !gunTabloModu;
  var gunGorunumToggle = "";
  if (ui.filtre === "hafta") {
    var tabloAktif = ui.gunGorunum === "tablo";
    gunGorunumToggle = '<div class="no-print inline-flex rounded-full bg-slate-100 p-0.5" role="group" aria-label="Gün görünümü" data-gun-gorunum="1" style="display:inline-flex;align-items:center;flex-wrap:nowrap">' +
      '<button type="button" onclick="gunGorunumSec(\'liste\')" data-gun-gorunum-btn="liste" aria-pressed="' + (!tabloAktif ? "true" : "false") + '" class="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors ' + (!tabloAktif ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700") + '" style="flex-shrink:0;white-space:nowrap"><i class="fa-solid fa-list-ul mr-1"></i>Liste</button>' +
      '<button type="button" onclick="gunGorunumSec(\'tablo\')" data-gun-gorunum-btn="tablo" aria-pressed="' + (tabloAktif ? "true" : "false") + '" class="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors ' + (tabloAktif ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700") + '" style="flex-shrink:0;white-space:nowrap"><i class="fa-solid fa-table-cells mr-1"></i>Tablo</button>' +
    '</div>';
  }
  var gunTabloHTML = "";
  if (gunTabloModu) {
    var tabloGunleri = seciliGunler.length ? seciliGunler : haftaGunleri();
    gunTabloHTML = '<div data-gun-izgara="1">' + tabloGunleri.map(function (g) { return gunlukTablo(g); }).join("") + '</div>';
  }
  /* AYLIK-TAKVIM: görünüm değiştirici — haftalık (liste) ↔ aylık (ızgara). */
  var haftaAktif = ui.filtre === "hafta" || ui.filtre === "gun";
  var ayAktif = ui.filtre === "ay";
  var gorunumToggle = '<div class="inline-flex rounded-full bg-slate-100 p-0.5" role="group" aria-label="Görünüm seçimi">' +
    '<button type="button" onclick="takvimGorunum(\'hafta\')" aria-pressed="' + (haftaAktif ? "true" : "false") + '" class="px-3 py-1.5 rounded-full text-[11.5px] font-bold transition-colors ' + (haftaAktif ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700") + '"><i class="fa-solid fa-list-ul mr-1"></i>Haftalık Görünüm</button>' +
    '<button type="button" onclick="takvimGorunum(\'ay\')" aria-pressed="' + (ayAktif ? "true" : "false") + '" class="px-3 py-1.5 rounded-full text-[11.5px] font-bold transition-colors ' + (ayAktif ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700") + '"><i class="fa-regular fa-calendar mr-1"></i>Aylık Görünüm</button>' +
  '</div>';
  var gunKisayol = "";
  if (ui.filtre === "hafta") {
    gunKisayol = '<div class="no-print flex flex-nowrap items-center gap-1.5 px-5 pt-3 overflow-x-auto" style="display:flex;flex-wrap:nowrap;align-items:center;overflow-x:auto" data-gun-kisayol="1">' +
      '<button type="button" onclick="gunKisayolGit(-1)" data-gun-kisayol-gun="-1" class="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:border-teal-300 hover:text-teal-600 transition-colors" style="flex-shrink:0;white-space:nowrap"><i class="fa-solid fa-chevron-left mr-1 text-[9px]"></i>Dün</button>' +
      '<button type="button" onclick="gunKisayolGit(0)" data-gun-kisayol-gun="0" class="shrink-0 whitespace-nowrap rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-[11px] font-bold text-teal-700 hover:bg-teal-100 transition-colors" style="flex-shrink:0;white-space:nowrap">Bugün</button>' +
      '<button type="button" onclick="gunKisayolGit(1)" data-gun-kisayol-gun="1" class="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:border-teal-300 hover:text-teal-600 transition-colors" style="flex-shrink:0;white-space:nowrap">Yarın<i class="fa-solid fa-chevron-right ml-1 text-[9px]"></i></button>' +
    '</div>';
  }
  var gunChips = "";
  if (ui.filtre === "hafta" && p.start) {
    gunChips = '<div class="no-print flex flex-nowrap items-center gap-1.5 px-5 pb-3 -mt-1 overflow-x-auto" style="display:flex;flex-wrap:nowrap;align-items:center;overflow-x:auto" data-gun-pilleri="1">';
    for (var cd = 0; cd < 7; cd++) {
      var ck = addDaysKey(p.start, cd);
      var cAkt = seciliGunler.indexOf(ck) >= 0;
      var cBug = ck === todayKey();
      var cdk = fromKey(ck);
      var cLbl = GUN_KISA[cd] + " " + (cdk ? String(cdk.getDate()) : "—");
      gunChips += '<button onclick="gunSec(\'' + ck + '\')" title="' + fmtTR(ck) + '" aria-pressed="' + (cAkt ? "true" : "false") + '" data-gun-pil="' + ck + '" class="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold border transition-all ' + (cAkt ? "bg-teal-500 border-teal-500 text-white shadow-sm" : cBug ? "border-teal-300 text-teal-600 hover:bg-teal-50 bg-white" : "border-slate-200 text-slate-500 hover:bg-slate-100 bg-white") + '" style="flex-shrink:0;white-space:nowrap">' + cLbl + '</button>';
    }
    var tumuSecili = haftaGunleri().length > 0 && haftaGunleri().every(function (g) { return seciliGunler.indexOf(g) >= 0; });
    gunChips += '<button onclick="gunSec(\'\')" title="Tüm günleri seç / seçimi temizle" aria-pressed="' + (tumuSecili ? "true" : "false") + '" data-hafta-pil="1" class="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold border transition-all ' + (tumuSecili ? "bg-teal-500 border-teal-500 text-white shadow-sm" : "border-slate-100 text-slate-400 hover:text-teal-600 hover:border-teal-200 bg-white " + (seciliGunler.length ? "" : "opacity-70")) + '" style="flex-shrink:0;white-space:nowrap"><i class="fa-solid fa-list-ul mr-1"></i>Hafta</button>';
    if (seciliGunler.length) gunChips += '<span data-gun-sayac="1" class="shrink-0 whitespace-nowrap rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700" style="flex-shrink:0;white-space:nowrap;font-variant-numeric:tabular-nums">Seçili: ' + seciliGunler.length + ' gün · ' + liste.length + ' ders</span>';
    gunChips += '</div>';
  }

  /* DERS-LISTE-SAYFALAMA: ekran tablosu ve PDF tablosu AYNI başlığı kullanır (tek kaynak).
     MOBIL-SUTUN: sade=false (ekran) → "Ders / Eksik Konu / Öğretmen" başlıkları telefonda gizlenir,
     Tarih başlığı yatay kaydırmada sticky kalır. sade=true (PDF/yazdırma) → tüm sütunlar basılır. */
  function tabloBaslikHTML(sade) {
    var g = sade ? "" : " hidden md:table-cell";
    var t = sade ? "" : " sticky left-0 z-20 bg-slate-50 shadow-[2px_0_5px_rgba(0,0,0,0.05)]";
    return '<thead class="sticky top-0 z-10 bg-white shadow-sm"><tr class="bg-slate-50/80 border-b border-slate-100">' +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider" + t + "'>Tarih</th>" +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Saat</th>" +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Öğrenci</th>" +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider" + g + "'>Ders</th>" +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider" + g + "'>Eksik Konu</th>" +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider" + g + "'>Öğretmen</th>" +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Durum</th>" +
      "<th class='px-4 py-2.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>İşlem</th>" +
    "</tr></thead>";
  }

  /* DERS-LISTE-SAYFALAMA: kayıt aralığı yazısı (boş liste "0 kayıt") */
  var kayitYazi = liste.length
    ? (baslangic + 1) + "–" + Math.min(baslangic + (ui.sayfaBoyut === 9999 ? liste.length : ui.sayfaBoyut), liste.length) + " / " + liste.length + " kayıt"
    : "0 kayıt";

  $("derslerBolum").innerHTML =
    '<div class="kart overflow-hidden">' +
      (gunKisayol ? gunKisayol : "") +
      '<div class="no-print flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">' +
        '<div class="flex items-center gap-2 flex-wrap">' + oklar + gorunumToggle + "</div>" +
        (ogrSecici && !tekGun ? '<div class="flex items-center gap-2 mt-2 flex-wrap">' + ogrSecici + '</div>' : '') +
        '<div class="flex items-center gap-2 flex-wrap">' + aksiyon + "</div>" +
      "</div>" +
      topluMenuHTML +
      (gunModu ? "" : '<div class="no-print px-5 pb-4">' + aramaKutu + "</div>") +
      '<div id="yazdir" class="bg-white">' +
        ksRaporHTML() +
        '<div class="print-goster px-6 pt-6 pb-2 flex items-center justify-between">' +
          '<div><h2 class="text-lg font-extrabold text-slate-900">YKS Birebir Takip</h2>' +
          '<p class="text-[11px] text-slate-500 mt-0.5">Birebir Ders ve Öğrenci Eksik Takip Otomasyonu</p></div>' +
          '<div class="text-right"><div class="text-[12px] font-bold text-slate-500">Ders Raporu</div>' +
          '<div class="text-[11px] text-slate-400">' + aralikYazi + " · Yazdırma: " + fmtTR(todayKey()) + " " + ok + "</div></div>" +
        "</div>" +
        '<div class="print-goster px-6 py-3"><div class="border-b-2 border-slate-200"></div></div>' +
        (gunChips ? gunChips : "") +
        (gunGorunumToggle ? '<div class="no-print flex items-center gap-2 px-5 pb-3" data-gun-gorunum-bar="1">' + gunGorunumToggle + '</div>' : "") +
        (ui.filtre === "ay" ? ayTakvimHTML() : "") +
        (gunModu ? gunlukTablo() : gunTabloHTML) +
        (ui.haftalikOgrtId && !tekGun ? haftalikOgrtTablo() : "") +
        (gunModu ? "" : 
      (listeGorunur ?
      /* EKRAN TABLOSU: yalnız sayfa dilimi · sticky başlık · print'te gizli (tam liste ayrı basılır) */
      /* MOBIL-SUTUN: min-w-[980px] yalnız md+ ekranda; telefonda tablo daralıp gizlenen sütunlarla birlikte sığar/az kaydırır */
      '<div class="max-h-[70vh] overflow-auto print:hidden" data-gun-liste="1">' +
          '<table class="w-full text-left border-collapse md:min-w-[980px]">' +
            tabloBaslikHTML(false) +
            "<tbody>" + satirlar + "</tbody>" +
          "</table>" +
        "</div>"
      : "") +
        /* PDF / YAZDIRMA TABLOSU: tüm filtrelenmiş liste (sayfadan bağımsız), ekranda gizli */
        '<div class="hidden print:block">' +
          '<table class="w-full text-left border-collapse">' +
            tabloBaslikHTML(true) +
            "<tbody>" + pdfSatirlar + "</tbody>" +
          "</table>" +
        "</div>" +
        /* SAYFALAMA + SAYFA BOYUTU ÇUBUĞU (print'te gizli; Tablo modunda gizli) */
        (listeGorunur ? '<div class="no-print flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-t border-slate-100 bg-white">' +
          '<div class="flex items-center gap-3">' +
            '<span class="text-[11px] font-semibold text-slate-400">' + kayitYazi + '</span>' +
            '<select onchange="ui.sayfaBoyut=parseInt(this.value); ui.sayfa=1; renderDersler();" class="text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none">' +
              '<option value="20"' + (ui.sayfaBoyut === 20 ? ' selected' : '') + '>20 Kayıt</option>' +
              '<option value="50"' + (ui.sayfaBoyut === 50 ? ' selected' : '') + '>50 Kayıt</option>' +
              '<option value="100"' + (ui.sayfaBoyut === 100 ? ' selected' : '') + '>100 Kayıt</option>' +
              '<option value="9999"' + (ui.sayfaBoyut === 9999 ? ' selected' : '') + '>Tümünü Göster</option>' +
            '</select>' +
          '</div>' +
          '<div class="flex items-center gap-1">' +
            '<button onclick="sayfaGit(-1)" ' + (ui.sayfa === 1 ? "disabled" : "") + ' class="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 transition"><i class="fa-solid fa-chevron-left text-xs"></i></button>' +
            '<span class="text-[12px] font-bold px-3 text-slate-700">' + ui.sayfa + ' / ' + toplamSayfa + '</span>' +
            '<button onclick="sayfaGit(1)" ' + (ui.sayfa === toplamSayfa ? "disabled" : "") + ' class="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 transition"><i class="fa-solid fa-chevron-right text-xs"></i></button>' +
          '</div>' +
        '</div>'
      : "") +
        '<div class="flex flex-wrap items-center gap-2 px-5 py-3 border-t border-slate-100 text-[11px] text-slate-400 font-semibold">' +
          '<span class="no-print"><i class="fa-regular fa-calendar mr-1"></i>' + cumle + " · " + aralikYazi + "</span>" +
          '<span class="hidden print:inline">📅 ' + cumle + " · " + aralikYazi + "</span>" +
          '<span class="mx-1">•</span>' + liste.length + " ders" +
          '<span class="rounded-full bg-slate-100 text-slate-600 px-2 py-0.5">' + say1 + " planlandı</span>" +
          '<span class="rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5">' + say2 + " tamamlandı</span>" +
          (say3 ? '<span class="rounded-full bg-rose-100 text-rose-500 px-2 py-0.5">' + say3 + " iptal</span>" : "") +
        "</div>") +
      "</div>" +
    "</div>";

  /* CIZELGE-KILIT: render sonrası güvence — başlıkta buton yoksa DOM'a doğrudan eklenir (idempotent) */
  cizelgeKilitBtnOnar();
  try {
    if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
      Array.prototype.forEach.call(document.querySelectorAll("#derslerBolum [data-izgara-kart]"), function (k) {
        var anahtar = (k.getAttribute("data-izgara-kart") || "") + "|" + (k.getAttribute("data-izgara-tarih") || "");
        var kb = k.querySelector ? k.querySelector(".ks-tablo-kaydir") : null;
        if (kb && ksKaydirYedek[anahtar] > 0) kb.scrollLeft = ksKaydirYedek[anahtar];
      });
    }
  } catch (e) {}
  /* C3: bugün görünümünde açılışta mevcut/gelecek saate bir kez ortala (programatik kaydırma ipucunu gizlemez). */
  ksGunlukOtoKaydir();
}
function durumTik(id, durum) {
  var l = DB.dersler.find(function (x) { return x.id === id; });
  if (!l) return;
  if (l.durum === durum) l.durum = "planlandi";
  else l.durum = durum;
  var ad = durum === "tamamlandi" ? "Tamamlandı olarak işaretlendi ✓" : durum === "iptal" ? "Ders iptal edildi." : "";
  if (ad) toast(ad);
  yenile();
}
function silOnay(id) {
  var l = DB.dersler.find(function (x) { return x.id === id; });
  if (!l) return;
  var D = DERS[l.dersId] || DERS.tur;
  onayAc({
    baslik: "Ders silinsin mi?",
    metin: "<b>" + esc(l.ogrenciAd) + "</b> · " + D.ad + (l.konu ? " (" + esc(l.konu) + ")" : "") + " · " + fmtTR(l.tarih) + " " + saatEtiket(l.saat) + " kaydı arşivden kaldırılacak.",
    onay: "Evet, Sil", tehlikeli: true
  }, function () {
    DB.dersler = DB.dersler.filter(function (x) { return x.id !== id; });
    toast("Ders silindi.");
    yenile();
  });
}
function duzenle(id) {
  var l = DB.dersler.find(function (x) { return x.id === id; });
  if (!l) return;
  ui.editId = id; ui.aktifIstekId = null; ui.uyeDegisti = false;
  ui.ekOgrenciIds = dersOgrenciIds(l).filter(function (oid) { return oid && oid !== l.ogrenciId; });
  ui.panelSecim = { acik: true, arama: "", sinif: "", anaId: l.ogrenciId || null }; /* GRUP PANEL: düzenlemede panel seçili öğrencilerle açık açılır */
  $("f-ogrenci").value = l.ogrenciAd;
  $("f-ders").value = l.dersId;
  $("f-konu").value = l.konu || "";
  $("f-ogretmen").value = l.ogretmenAd;
  $("f-tarih").value = l.tarih;
  $("f-saat").value = l.saat;
  $("f-yoksay").checked = false;
  $("cakismaUyari").classList.add("hidden");
  renderFormDestek();
  duzenleBannerGuncelle();
  $("planKart").scrollIntoView({ behavior: "smooth", block: "start" });
  $("planKart").classList.add("ring-2", "ring-amber-300");
  setTimeout(function () { $("planKart").classList.remove("ring-2", "ring-amber-300"); }, 2000);
}

/* ---- Kopyala ---- */
function listeMetni() {
  var liste = penceredeDersler();
  var baslik = "YKS Birebir Takip — Ders Listesi (" + pencereAdi() + ")\n" + new Date().toLocaleDateString("tr-TR") + "\n\n";
  if (!liste.length) return baslik + "Bu dönemde ders yok.";
  var satir = liste.map(function (l) {
    var D = DERS[l.dersId] || DERS.tur;
    return fmtTR(l.tarih) + " " + saatEtiket(l.saat) + " | " + l.ogrenciAd + " | " + D.ad + " | " + (l.konu || "") + " | " + l.ogretmenAd + " | " + l.durum;
  }).join("\n");
  return baslik + satir;
}
function kopyala() {
  var metin = listeMetni();
  function basarili() { toast("Ders listesi kopyalandı ✓"); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(metin).then(basarili).catch(function () { geciciKopyala(metin, basarili); });
  } else geciciKopyala(metin, basarili);
}
function geciciKopyala(metin, cb) {
  var ta = document.createElement("textarea");
  ta.value = metin; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); cb(); } catch (e) { toast("Kopyalanamadı.", "hata"); }
  ta.remove();
}

/* ---- WhatsApp ---- */
function ogrenciMesajMetni(ogrenciId, taslakKod) {
  var o = DB.ogrenciler.find(function (s) { return s.id === ogrenciId; });
  if (!o) return null;
  /* DONGU-27: ek grup üyesi için grup dersi (l.ogrenciId = ana) bu filtrede görünmüyordu;
     dersOgrenciIds(l) ana + tüm ek üyeleri döner → her üyenin mesajında grup dersi VAR.
     Tekli derste [ogrenciId] döner → eski eşleşme birebir korunur. İptal filtresi aynen. */
  /* D60-WA-GUN-DATES: WA modalinda gun seciliyse mesaj da yalniz o gunun derslerini icerir. */
  var _waGunSec = (typeof waGunKaynak === "function") ? waGunKaynak() : null;
  var _waKod = waTaslakKodu(taslakKod || waAktifTaslak);
  var liste = penceredeDersler().filter(function (l) {
    if (_waGunSec && _waGunSec.indexOf(l) === -1) return false;
    return (dersOgrenciIds(l).indexOf(o.id) !== -1 || l.ogrenciAd === o.ad) && waTaslakDersUygun(l, _waKod);
  });
  if (!liste.length) return null;
  var satirlar = liste.map(function (l, i) {
    var D = DERS[l.dersId] || DERS.tur;
    /* WA-DURUM-YAMASI: yeni hedef düzen —
       1) {DERS} ({OGRETMEN}) — {KONU}   (konu boşsa bölüm gizlenir)
       👥 {Ad1, Ad2}                     (yalnız grup dersinde)
       📅 {tarih} {gün} • {saat}         (öğretmen adı YOK — tekrar etmez)
       durum cümlesi: tamamlandi → "…yapıldı." ; diğerleri → "…olacaktır."
       (planliSatir/tamamlandiSatir DB.ayarlar.whatsappSablon ile opsiyonel; boşsa varsayılan)
       Eski " ✓ Tamamlandı" işareti kaldırıldı. */
    var ogrAd = l.ogretmenAd;
    if (!ogrAd && l.ogretmenId && DB.ogretmenler) {
      var og = DB.ogretmenler.find(function (x) { return x.id === l.ogretmenId; });
      if (og) ogrAd = og.ad;
    }
    /* D25-SABLON-YAMASI: birebir öğrenci mesajı onaylı yeni şablon —
       1. {DERS} ({OGRETMEN})
       {TARİH} {GÜN}
       {SAAT-BAS} - {SAAT-BİT}
       Konu satırı, grup üye satırı ve ders-başı durum cümlesi bilinçli olarak KALDIRILDI;
       kapanış tek paragraf bloğu + imza. Emoji YOK; slot numarası YOK — saat aralığı
       KISA_KOD'dan gerçek başlangıç-bitiş olarak üretilir. saatEtiket() DEĞİŞMEDİ. */
    var ogrAd = l.ogretmenAd;
    if (!ogrAd && l.ogretmenId && DB.ogretmenler) {
      var og = DB.ogretmenler.find(function (x) { return x.id === l.ogretmenId; });
      if (og) ogrAd = og.ad;
    }
    var kk = KISA_KOD.filter(function (x) { return x.no === ksKodOf(l.saat); })[0];
    var saatAralik = kk ? kk.b + " - " + kk.e : String(l.saat || "");
    return (i + 1) + ". " + D.ad + (ogrAd ? " (" + ogrAd + ")" : "") +
      "\n" + fmtTR(l.tarih) + " " + GUNLER[dowIdx(l.tarih)] +
      "\n" + saatAralik;
  });
  /* WA-TASLAK-MERKEZ: metin seçili taslaktan üretilir (varsayılan: plan → eski D25 metni birebir). */
  var kod = waTaslakKodu(taslakKod || waAktifTaslak);
  return waTaslakMetni(kod, o, satirlar);
}
/* WA-ALICI-YAMASI: modal-genel alici secici (bellek içi state — localStorage'a YAZILMAZ).
   Tek çözücü waAliciBilgisi: ogrenci → o.tel | anne → o.anneTel | baba → o.babaTel | veli → o.veliTel || o.anneTel || o.babaTel (D61-VELI-TEL).
   Telefon kayıtlı string AYNEN kullanılır (trim/normalize YOK); yoksa varMi=false (fallback YOK). */
var waAktifOgrenciId = null;
/* D65-DINAMIK-ALICI: alıcı ARTIK SEÇİLMİYOR — seçili taslak türünden türetilir.
   plan → ÖĞRENCİNİN KENDİ numarası (o.tel) · yapildi/katilmadi → VELİ (veliTel→anneTel→babaTel). */
function waTaslakAliciTipi(kod) { return waTaslakKodu(kod) === "plan" ? "ogrenci" : "veli"; }
/* D66-ALICI-OVERRIDE: null → taslağın varsayılanı; "ogrenci"/"veli" → kullanıcının elle seçimi.
   D67-ALICI-HATIRLAMA: elle seçim TASLAK BAŞINA localStorage'da tutulur (yksOto_waAliciSecim_v1);
   pencere kapanıp açılsa da korunur. Varsayılan kural yalnız kullanıcı hiç elle değiştirmediyse geçerli. */
var WA_ALICI_SECIM_KEY = "yksOto_waAliciSecim_v1";
function waAliciSecimDepo() {
  try {
    var a = JSON.parse(localStorage.getItem(WA_ALICI_SECIM_KEY) || "{}");
    return a && typeof a === "object" && !Array.isArray(a) ? a : {};
  } catch (e) { return {}; }
}
function waAliciSecimOku(kod) {
  var v = waAliciSecimDepo()[waTaslakKodu(kod)];
  return v === "ogrenci" || v === "veli" ? v : null;
}
function waAliciSecimYaz(kod, tip) {
  var d = waAliciSecimDepo(), k = waTaslakKodu(kod);
  if (tip === "ogrenci" || tip === "veli") d[k] = tip; else delete d[k];
  try { localStorage.setItem(WA_ALICI_SECIM_KEY, JSON.stringify(d)); } catch (e) {}
}
/* Taslağın EFEKTİF başlangıç alıcısı: kayıtlı elle seçim → yoksa kural varsayılanı. */
function waAliciVarsayilanTipi(kod) { return waAliciSecimOku(kod) || waTaslakAliciTipi(kod); }
var waAliciTipiElle = null;
var waAliciTipi = waTaslakAliciTipi("plan");
function waAliciBilgisi(ogrenciId, aliciTipi) {
  var o = DB.ogrenciler.find(function (x) { return x.id === ogrenciId; });
  /* D60-ALICI-VELI + D61-VELI-TEL: veli → veliTel (canonical) · yoksa anneTel · yoksa babaTel (geriye-uyumlu).
     D61-DIS-LISTE notu: telefonlar DB'de AYNEN (normalize YOK) saklanır; normalize yalnız waUrl içinde. */
  var tip = aliciTipi === "anne" || aliciTipi === "baba" || aliciTipi === "veli" ? aliciTipi : "ogrenci";
  var etiket = tip === "anne" ? "Anne" : tip === "baba" ? "Baba" : tip === "veli" ? "Veli" : "Öğrenci";
  var telefon = o ? (tip === "veli" ? (o.veliTel || o.anneTel || o.babaTel || "") : (tip === "anne" ? o.anneTel : tip === "baba" ? o.babaTel : o.tel)) : "";
  if (aliciTipi === "ogretmen") { var t = DB.ogretmenler.find(function (x) { return x.id === ogrenciId; }); return { ogrenci: o || null, tip: "ogretmen", etiket: "Öğretmen", telefon: t && t.tel != null ? String(t.tel) : "", varMi: !!(t && t.tel) }; }
  return { ogrenci: o || null, tip: tip, etiket: etiket, telefon: telefon == null ? "" : String(telefon), varMi: !!(o && telefon) };
}
/* D65-DINAMIK-ALICI: alıcı kısmında YALNIZ "Alıcı: Öğrenci" / "Alıcı: Veli" rozeti (+ eksik numara
   uyarısı) kalır; eski bilgi kutusu, "seçilmedi" yer tutucusu ve seçici kalıntıları kaldırıldı. */
function waAliciPanelGuncelle() {
  var sec = document.getElementById("waAlici");
  var uyariKutu = document.getElementById("waAliciUyari");
  var a = waAktifOgrenciId ? waAliciBilgisi(waAktifOgrenciId, waAliciTipi) : null;
  if (sec) {
    if (sec.value !== undefined) sec.value = waAliciTipi; /* select açıkken seçimi varsayılana döndür */
    sec.title = waAliciTipiElle
      ? "Alıcı elle değiştirildi — gönderim bu seçime gider"
      : (waAliciTipi === "ogrenci"
        ? "Varsayılan: birebir ders planı öğrencinin kendi numarasına gönderilir"
        : "Varsayılan: yapıldı / katılmadı bilgilendirmeleri veli numarasına gönderilir");
  }
  if (uyariKutu) uyariKutu.textContent = a && a.ogrenci && !a.varMi ? a.etiket + " numarası eksik" : "";
  /* D68-ALICI-TEL: rozetin yanında o an çözümlenen numara; eksikse kırmızı "(Numara Yok)". */
  var telKutu = document.getElementById("waAliciTel");
  if (telKutu) {
    var telVar = !!(a && a.varMi);
    telKutu.textContent = a ? "(" + (telVar ? waTelGorunum(a.telefon) : "Numara Yok") + ")" : "";
    if (telKutu.classList) {
      telKutu.classList.remove("text-slate-500");
      telKutu.classList.remove("text-rose-500");
      telKutu.classList.add(telVar ? "text-slate-500" : "text-rose-500");
    }
  }
  /* D67: yalnız kayıtlı elle seçim varsa "Varsayılana Dön" ikonu görünür. */
  var sifirlaBtn = document.getElementById("waAliciSifirla");
  if (sifirlaBtn) {
    var elleVar = !!waAliciSecimOku(waAktifTaslak);
    if (sifirlaBtn.classList) { if (elleVar) sifirlaBtn.classList.remove("hidden"); else sifirlaBtn.classList.add("hidden"); }
    sifirlaBtn.hidden = !elleVar;
  }
}
/* D68-ALICI-TEL: okunur numara biçimi — 0XXX XXX XX XX (tanınmayan biçim aynen gösterilir). */
function waTelGorunum(tel) {
  var s = String(tel == null ? "" : tel).trim();
  var d = s.replace(/\D/g, "");
  if (d.length === 11 && d.charAt(0) === "0") return d.slice(0, 4) + " " + d.slice(4, 7) + " " + d.slice(7, 9) + " " + d.slice(9);
  if (d.length === 10) return "0" + d.slice(0, 3) + " " + d.slice(3, 6) + " " + d.slice(6, 8) + " " + d.slice(8);
  return s;
}
/* D66-ALICI-OVERRIDE: rozetteki açılır listeden elle seçim — uyarı, satır gönder butonları ve
   önizleme ANINDA yeni alıcıya göre tazelenir (varsayılan kural yalnızca başlangıç değeridir). */
function waAliciSec(tip) {
  waAliciTipiElle = (tip === "veli") ? "veli" : "ogrenci";
  waAliciTipi = waAliciTipiElle;
  waAliciSecimYaz(waAktifTaslak, waAliciTipiElle); /* D67: taslak başına kalıcı tercih */
  waAliciListeTazele();
  if (waAktifOgrenciId) waOnizle(waAktifOgrenciId); else waAliciPanelGuncelle();
}
/* D67: tek tıkla otomatik kurala dön — kayıtlı elle seçim silinir. */
function waAliciSifirla() {
  waAliciSecimYaz(waAktifTaslak, null);
  waAliciTipiElle = null;
  waAliciTipi = waTaslakAliciTipi(waAktifTaslak);
  waAliciListeTazele();
  if (waAktifOgrenciId) waOnizle(waAktifOgrenciId); else waAliciPanelGuncelle();
}
function waAliciSeciciHTML() {
  var secenek = [["ogrenci", "Öğrenci"], ["veli", "Veli"]].map(function (t) {
    var secili = t[0] === waAliciTipi ? " selected" : "";
    return '<option value="' + t[0] + '"' + secili + ">" + t[1] + "</option>";
  }).join("");
  return '<div class="flex flex-wrap items-center gap-2 px-3 pt-3" id="waAliciBar">' +
    '<label for="waAlici" class="text-[11px] font-extrabold uppercase tracking-wide text-slate-400 whitespace-nowrap">Alıcı:</label>' +
    '<span class="relative inline-flex">' +
    '<select id="waAlici" onchange="waAliciSec(this.value)" class="appearance-none cursor-pointer rounded-lg border border-green-200 bg-green-50 pl-2.5 pr-7 py-1.5 text-[12px] font-bold text-green-700 focus:outline-none focus:ring-2 focus:ring-green-200">' + secenek + "</select>" +
    '<i class="fa-solid fa-chevron-down absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-green-700 pointer-events-none"></i>' +
    "</span>" +
    '<span id="waAliciTel" class="text-[11.5px] font-semibold text-slate-500"></span>' +
    '<button id="waAliciSifirla" onclick="waAliciSifirla()" title="Varsayılana dön" class="w-7 h-7 rounded-full border border-slate-200 text-slate-400 hover:text-green-600 hover:border-green-300 transition-colors"><i class="fa-solid fa-rotate-left text-[11px]"></i></button>' +
    '<span id="waAliciUyari" class="text-[11px] font-semibold text-rose-500"></span>' +
    "</div>";
}

/* D69-GONDERIM-GUNLUGU: kalıcı gönderim kaydı — ayrı localStorage anahtarı, en fazla son 2000 kayıt.
   Kayıt: { ogrenciId, tarih (ISO), taslakTipi, aliciTipi, telefon }. */
var WA_GUNLUK_KEY = "yksOto_waGunluk_v1";
function waGunlukOku() {
  try { var a = JSON.parse(localStorage.getItem(WA_GUNLUK_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function waGunlukEkle(kayit) {
  var a = waGunlukOku();
  a.push(kayit);
  try { localStorage.setItem(WA_GUNLUK_KEY, JSON.stringify(a.slice(-2000))); } catch (e) {}
}
/* Öğrencinin EN SON gönderim zamanı (ISO) — yoksa null. */
function waSonGonderimTarihi(ogrenciId) {
  var a = waGunlukOku();
  for (var i = a.length - 1; i >= 0; i--) {
    if (a[i] && a[i].ogrenciId === ogrenciId) return a[i].tarih || null;
  }
  return null;
}
function waSonGonderimRozetHTML(ogrenciId) {
  return waSonGonderimRozetTarihHTML(waSonGonderimTarihi(ogrenciId));
}
/* RİSK-SATIR: günlük TEK kez okunur → ogrenciId → son tarih haritası.
   Eskiden rozet her satırda waGunlukOku() çağırıyordu (satır başına JSON.parse). */
function waSonGonderimHaritasi() {
  var a = waGunlukOku(), m = {};
  for (var i = a.length - 1; i >= 0; i--) {
    var k = a[i] && a[i].ogrenciId;
    if (k == null || k === "") continue;
    if (!Object.prototype.hasOwnProperty.call(m, k)) m[k] = a[i].tarih || null;
  }
  return m;
}
function waSonGonderimRozetTarihHTML(iso) {
  if (!iso) return "";
  return '<span class="ml-2 text-[11px] font-bold text-teal-600 bg-teal-50 border border-teal-100 rounded-full px-1.5 py-0.5 whitespace-nowrap" title="Son gönderim tarihi">Son: ' + fmtTR(String(iso).slice(0, 10)) + "</span>";
}
/* WA-HEDEF: telefon numarasını wa.me biçimine çevirir (uluslararası, baştaki 0 yok). */
function waRakam(tel) {
  var no = String(tel || "").replace(/\D/g, "").replace(/^0+/, "");
  if (no && no.slice(0, 2) !== "90") no = "90" + no;
  return no;
}
/* WA-HEDEF: mobilde uygulama, bilgisayarda WhatsApp Web. Karar yalnız burada verilir. */
function waMobilMi() {
  try {
    var nav = (typeof window !== "undefined" && window.navigator) || (typeof navigator !== "undefined" && navigator) || null;
    var ua = String((nav && nav.userAgent) || "");
    if (/Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Opera Mini|Mobile/i.test(ua)) return true;
    if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return true;
    return false;
  } catch (e) { return false; }
}
/* Mobil biçim — sözleşme korunur (waUrl(metin, tel) → wa.me). */
function waUrl(metin, tel) {
  var no = waRakam(tel);
  if (no) return "https://wa.me/" + no + "?text=" + encodeURIComponent(metin);
  return "https://wa.me/?text=" + encodeURIComponent(metin);
}
/* Tek üretici: mobilde wa.me, masaüstünde web.whatsapp.com. 3. argüman testlerde cihazı sabitler. */
function waLink(metin, tel, mobil) {
  var m = (mobil === true || mobil === false) ? mobil : waMobilMi();
  if (m) return waUrl(metin, tel);
  var no = waRakam(tel);
  return "https://web.whatsapp.com/send" + (no ? "?phone=" + no + "&" : "?") + "text=" + encodeURIComponent(metin);
}
/* Pano: WhatsApp Web'de metin hazır olsun diye mesaj kopyalanır. */
function panoyaKopyala(metin) {
  var s = String(metin == null ? "" : metin);
  try {
    var nav = (typeof window !== "undefined" && window.navigator) || (typeof navigator !== "undefined" && navigator) || null;
    if (nav && nav.clipboard && nav.clipboard.writeText) return nav.clipboard.writeText(s);
  } catch (e) {}
  try {
    var ta = document.createElement("textarea");
    ta.value = s; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); document.execCommand("copy");
    document.body.removeChild(ta);
  } catch (e2) {}
  return null;
}
/* WA-HEDEF: tek açma noktası. Bilgisayarda WhatsApp Web açılır ve metin panoya kopyalanır. */
function waMesajAc(metin, tel) {
  var mobil = waMobilMi();
  var w = window.open(waLink(metin, tel, mobil), "_blank");
  if (!mobil) {
    panoyaKopyala(metin);
    toast("Mesaj panoya kopyalandı. WhatsApp Web'de yapıştırıp gönder.", "bilgi");
  }
  return w;
}
/* Bağlantı (a[data-wa-metin]) tıklanınca masaüstünde metni panoya kopyalar. */
try {
  document.addEventListener("click", function (ev) {
    if (waMobilMi()) return;
    var el = ev && ev.target;
    while (el && el.getAttribute) {
      if (el.getAttribute("data-wa-metin") != null) {
        panoyaKopyala(el.getAttribute("data-wa-metin"));
        toast("Mesaj panoya kopyalandı. WhatsApp Web'de yapıştırıp gönder.", "bilgi");
        return;
      }
      el = el.parentNode;
    }
  });
} catch (eWaBag) {}
/* WA-NOT-SATIR: aktif Katılmadı sekmesinde öğrencinin dolu katilimNotu olan dersleri,
   tarih + saat sırasına göre yeniden eskiye döner. En yeni not satırda gösterilir; diğerleri +N not olur. */
function waOgrenciKatilimNotlari(ogrenciId, ad) {
  if (waTaslakKodu(waAktifTaslak) !== "katilmadi") return [];
  var kaynak = (typeof waGunKaynak === "function" ? waGunKaynak() : null) || penceredeDersler();
  return kaynak.filter(function (l) {
    if (!waTaslakDersUygun(l, "katilmadi")) return false;
    if (dersOgrenciIds(l).indexOf(ogrenciId) === -1 && l.ogrenciAd !== ad) return false;
    return katilimNotu(l).trim() !== "";
  }).sort(function (a, b) {
    var ta = String(a.tarih || "") + " " + String(a.saat || "");
    var tb = String(b.tarih || "") + " " + String(b.saat || "");
    if (ta === tb) return 0;
    return ta < tb ? 1 : -1;
  }).map(function (l) { return katilimNotu(l).trim(); });
}
function waSatirNotHTML(s) {
  var notlar = waOgrenciKatilimNotlari(s.id, s.ad);
  if (!notlar.length) return "";
  var ek = notlar.length > 1 ? " +" + (notlar.length - 1) + " not" : "";
  return '<span class="ml-2 inline-block max-w-[220px] truncate align-bottom text-[11px] font-semibold text-rose-500" data-katilim-notu="1" title="Katılım notu">Not: ' + esc(notlar[0]) + (ek ? esc(ek) : "") + "</span>";
}
/* D41-TELEFON: alıcı listesi satırı — TEK üretici (waAc bu satırı çağırır).
   telVar=false ise kişi TELEFONSUZ: satırda "Telefon kayıtlı değil" rozeti görünür ve
   Gönder butonu disabled olur (tarayıcı tıklamayı engeller) — yalnız O kişinin gönderimi
   kapanır, DİĞER satırlar etkilenmez. Buton waGonder'e bağlı kalır (markup tekilliği).
   Grup üyeleri/sayaçlar ile mesaj şablonu DEĞİŞMEZ; yalnız satır markup'ı. */
function waAliciSatirHTML(s, telVar, gonderildi) {
  /* D64-VELI: eksik numara uyarısı seçili alıcının adıyla ("Veli numarası eksik"). */
  var uyari = waAliciBilgisi(s.id, waAliciTipi).etiket + " numarası eksik";
  return '<div class="flex items-center gap-3 rounded-xl border border-slate-100 hover:border-green-200 px-3.5 py-2.5 transition-colors" data-wa-satir="' + s.id + '">' +
    avatar(s.ad, 0) +
    '<div class="flex-1 min-w-0"><b class="text-[13px] text-slate-800 block truncate">' + esc(s.ad) + "</b>" + waSatirNotHTML(s) +
    '<span class="text-[11px] text-slate-400 font-semibold">' + s.n + " ders · " + esc(waTarihEtiket()) + "</span>" + waSonGonderimRozetHTML(s.id) +
    (telVar ? "" : '<span class="ml-2 text-[11px] font-bold text-rose-500">' + uyari + "</span>") +
    "</div>" +
    (telVar
      ? (gonderildi
        ? '<button onclick="waGonder(\'' + s.id + '\')" title="Bu oturumda gönderildi" class="rounded-full bg-green-100 text-green-700 border border-green-300 text-[11.5px] font-bold px-3.5 py-2 transition-colors"><i class="fa-solid fa-check mr-1"></i>Gönderildi</button>'
        : '<button onclick="waGonder(\'' + s.id + '\')" class="rounded-full bg-green-500 hover:bg-green-600 text-white text-[11.5px] font-bold px-3.5 py-2 shadow-sm transition-colors"><i class="fa-brands fa-whatsapp mr-1"></i>Gönder</button>')
      : '<button onclick="waGonder(\'' + s.id + '\')" disabled title="' + esc(uyari) + '" class="rounded-full bg-slate-200 text-slate-400 cursor-not-allowed text-[11.5px] font-bold px-3.5 py-2"><i class="fa-brands fa-whatsapp mr-1"></i>Gönder</button>') +
    '<button onclick="waOnizle(\'' + s.id + '\')" title="Mesaj önizlemesi" class="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-300 transition-colors"><i class="fa-regular fa-eye text-[12px]"></i></button>' +
    '<button onclick="waKopyalaMesaj(\'' + s.id + '\')" title="Mesaj metnini kopyala" class="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-teal-600 hover:border-teal-300 transition-colors"><i class="fa-regular fa-copy text-[12px]"></i></button></div>';
}

/* D64-MODAL: bu oturumda gönderilen satırlar "Gönderildi ✓" görünümünde kalır (kalıcı kayıt YOK). */
var waGonderilen = {};
/* D42-WA-ALICI-TIP: son çizilen alıcı listesi (alıcı değişince satırlar bu diziden YENİDEN çizilir;
   sayaç/ders listesi YENİDEN hesaplanmaz — "N ders" ve seçim korunur). */
var waSonDizi = [];

/* D42-WA-ALICI-TIP: satır gövdesi TEK üreticiden ve SEÇİLİ ALICIYA göre.
   Tek çözücü waAliciBilgisi(s.id, waAliciTipi): öğrenci→tel · anne→anneTel · baba→babaTel. */
function waAliciListeHTML(dizi) {
  if (!dizi.length) {
    return '<div class="text-center py-10"><p class="text-3xl mb-2">💬</p><p class="text-[13px] text-slate-400 font-medium">' +
      esc("Seçili tarih (" + waTarihEtiket() + ") için " + waTaslakAdi(waAktifTaslak) + " sekmesinde bilgilendirilecek ders yok.") + '</p></div>';
  }
  var icerik = dizi.map(function (s) {
    return waAliciSatirHTML(s, waAliciBilgisi(s.id, waAliciTipi).varMi, !!waGonderilen[waAktifTaslak + ":" + s.id]);
  }).join("");
  var telVarMi = dizi.some(function (x) { return waAliciBilgisi(x.id, waAliciTipi).varMi; });
  if (!telVarMi) icerik += '<p class="text-[11px] text-slate-300 mt-3 text-center">Seçili alıcının numarası kayıtlı değil — gönderim kapalı. Numarayı Öğrenciler sekmesinden ekleyebilirsiniz.</p>';
  return icerik;
}

/* D42-WA-ALICI-TIP: yalnız LİSTE KONTEYNERİNİ yeniler (modal yeniden açılmaz; ÇİFT SATIR YOK).
   Sayaç/seçim KORUNUR: dizi (waSonDizi) yeniden hesaplanmaz; yalnız satır durumu tazelenir. */
function waAliciListeTazele() {
  var el = document.getElementById("waIcerik");
  if (!el) return;
  el.innerHTML = waAliciListeHTML(waSonDizi); /* TEK yenileme */
  if (el.insertAdjacentHTML) el.insertAdjacentHTML("afterbegin", waAliciSeciciHTML());
  waAliciPanelGuncelle(); /* D65: rozet + uyarı yeni taslağın alıcısına göre */
}

/* ===== D56-WA-GUN-FILTRE: Bugün/Yarın/Tümü alıcı filtresi =====
   waAc akışı korunur: filtre yalnız waGunKaynak() ile ders kaynağını daraltır;
   satır üretimi TEK waAliciListeHTML, mesaj ogrenciMesajMetni — D25/D41/D42 dokunulmadı. */
function haftaBasiKey(k) { return addDaysKey(k, -dowIdx(k)); } /* Pazartesi başlangıçlı hafta */
function waHaftaEtiket(b) {
  var d1 = fromKey(b), d2 = fromKey(addDaysKey(b, 6));
  if (!d1 || !d2) return "—";
  var m1 = AYLAR[d1.getMonth()].slice(0, 3), m2 = AYLAR[d2.getMonth()].slice(0, 3);
  return d1.getDate() + " " + m1 + " – " + d2.getDate() + " " + m2;
}
function waGunKaynak() {
  /* D60-WA-GUN-DATES: 'bugun'/'yarin' geriye-uyumlu; TARIH (YYYY-AA-GG) tek günü,
     'hafta:YYYY-AA-GG' ise o Pazartesi'den başlayan 7 günü filtreler (haftalık toplu gönderim).
     WA-DURUM-FILTRE: eski iptal kayıtları (katılım alanı yok) elenir; katilmadi kayıtları kalır. */
  var g = ui.waGun || "tumu";
  if (g === "bugun") g = todayKey();
  else if (g === "yarin") g = addDaysKey(todayKey(), 1);
  if (String(g).indexOf("hafta:") === 0) {
    var b = String(g).slice(6), e = addDaysKey(b, 6);
    return penceredeDersler().filter(function (l) { return waDersDurumu(l) !== null && l.tarih >= b && l.tarih <= e; });
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(g)) return penceredeDersler().filter(function (l) { return waDersDurumu(l) !== null && l.tarih === g; });
  return null;
}
function waGunListe() {
  /* D60-WA-GUN-DATES: mevcut pencerede dersi olan benzersiz tarihler (sirali).
     WA-DURUM-FILTRE: piller aktif sekmeyle aynı durum kuralına bağlıdır (AND). */
  var varsa = {};
  penceredeDersler().filter(function (l) { return waTaslakDersUygun(l, waAktifTaslak); }).forEach(function (l) { if (l.tarih) varsa[l.tarih] = 1; });
  var t = Object.keys(varsa).sort();
  if (t.length > 31) t = t.slice(0, 31);
  return t;
}
/* WA-DURUM-FILTRE: satır/boş mesaj için seçili tarih filtresinin etiketi.
   Gün → "Sal 29 Ara" · Hafta → "28 Ara – 3 Oca" · Tümü → ana pencere adı. */
function waTarihEtiket() {
  var g = ui.waGun || "tumu";
  if (g === "bugun") g = todayKey();
  else if (g === "yarin") g = addDaysKey(todayKey(), 1);
  if (String(g).indexOf("hafta:") === 0) return waHaftaEtiket(String(g).slice(6));
  if (/^\d{4}-\d{2}-\d{2}$/.test(g)) return waGunEtiket(g);
  return pencereAdi();
}
function waGunEtiket(k) {
  var d = fromKey(k);
  if (!d) return "—";
  return GUN_KISA[dowIdx(k)] + " " + d.getDate() + " " + AYLAR[d.getMonth()].slice(0, 3);
}
/* Seçili filtrenin alt başlık etiketi (Tümü → açık etiket). */
function waGunFiltreEtiket() {
  var g = ui.waGun || "tumu";
  if (g === "bugun") g = todayKey();
  else if (g === "yarin") g = addDaysKey(todayKey(), 1);
  if (String(g).indexOf("hafta:") === 0) return " · Hafta " + waHaftaEtiket(String(g).slice(6));
  if (/^\d{4}-\d{2}-\d{2}$/.test(g)) return " · " + waGunEtiket(g);
  return " · Tümü";
}
function waPillHTML(deger, etiket, aktif, ekBaslik) {
  var cls = "text-[11px] font-semibold border rounded-full px-2 py-1 mr-1 mb-1 inline-block ";
  return "<button data-gun=\"" + deger + "\" onclick='waGunSec(this.getAttribute(\"data-gun\"))'" + (ekBaslik ? ' title="' + ekBaslik + '"' : "") + ' class="' + cls + (aktif ? "bg-teal-600 text-white border-teal-600" : "text-slate-500 border-slate-200 hover:bg-slate-50") + '">' + etiket + "</button>";
}
function waGunBarHTML() {
  /* D60B-BAR-UYUM: eski 'bugun'/'yarin' değerleri tarihe çevrilir.
     D64-HAFTA: Tümü · Bu Hafta · (başka hafta seçiliyse o hafta) · tarihli gün pill'leri. */
  var g = ui.waGun || "tumu";
  if (g === "bugun") g = todayKey();
  else if (g === "yarin") g = addDaysKey(todayKey(), 1);
  var buHafta = "hafta:" + haftaBasiKey(todayKey());
  var h = waPillHTML("tumu", "Tümü", g === "tumu");
  h += waPillHTML(buHafta, "Bu Hafta", g === buHafta, "Bu haftanın tüm dersleri");
  if (String(g).indexOf("hafta:") === 0 && g !== buHafta) h += waPillHTML(g, waHaftaEtiket(String(g).slice(6)), true, "Seçili hafta");
  waGunListe().forEach(function (k) {
    h += waPillHTML(k, waGunEtiket(k), g === k, gunAdi(k));
  });
  return h;
}
/* WA-SEKME-KOLAYLIK: sekme ikonu (şekil) + renk + metin birlikte; renk körlüğü için şekil ayrıdır.
   Ayarlar kartı WA_TASLAK_LISTE'yi aynen kullanır; sayaç yalnız bu çubukta eklenir. */
var WA_SEKME_IKON = { plan: "•", yapildi: "✓", katilmadi: "×" };
var WA_SEKME_RENK = {
  plan: { aktif: "bg-green-500 text-white border-green-500", pasif: "text-slate-500 border-slate-200 hover:bg-slate-50", ikon: "text-green-600" },
  yapildi: { aktif: "bg-emerald-600 text-white border-emerald-600", pasif: "text-slate-500 border-slate-200 hover:bg-slate-50", ikon: "text-emerald-600" },
  katilmadi: { aktif: "bg-rose-500 text-white border-rose-500", pasif: "text-slate-500 border-slate-200 hover:bg-slate-50", ikon: "text-rose-500" }
};
/* D64-TASLAK: penceredeki taslak seçici — Ayarlar kartıyla AYNI depoyu kullanır.
   WA-SEKME-SAYAC: her sekmenin sayısı aynı waListeHesapla(kod) kaynağından gelir (durum + tarih pili).
   Sayı 0 ise gizlenir (boş durum mesajı zaten açıklar; "(0)" gösterilmez). */
function waTaslakBarHTML() {
  return WA_TASLAK_LISTE.map(function (t) {
    var kod = t[0], aktif = kod === waAktifTaslak;
    var sayi = waListeHesapla(kod).length;
    var renk = WA_SEKME_RENK[kod] || WA_SEKME_RENK.plan;
    var ikon = WA_SEKME_IKON[kod] || "•";
    return '<button type="button" data-taslak="' + kod + '" data-taslak-ikon="' + kod + '" aria-pressed="' + (aktif ? "true" : "false") + '" onclick=\'waTaslakSec(this.getAttribute("data-taslak"))\' class="rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors ' + (aktif ? renk.aktif : renk.pasif) + '">' +
      '<span class="wa-tab-ikon ' + (aktif ? "" : renk.ikon) + '" aria-hidden="true">' + ikon + '</span> ' + t[1] + (sayi > 0 ? " (" + sayi + ")" : "") + '</button>';
  }).join("");
}
function waTaslakSec(kod) {
  waAktifTaslak = waTaslakKodu(kod);
  /* D67: taslağın KENDİ kayıtlı tercihi varsa o; yoksa varsayılan (plan→öğrenci · yapildi/katilmadi→veli). */
  waAliciTipiElle = waAliciSecimOku(waAktifTaslak);
  waAliciTipi = waAliciVarsayilanTipi(waAktifTaslak);
  waTaslakTazele();
}
/* Modal açıksa taslak seçici + liste (aktif sekmeye göre yeniden hesaplanır) + önizleme ANINDA tazelenir.
   WA-DURUM-FILTRE: seçili öğrenci yeni listede yoksa seçim ve önizleme temizlenir; varsa önizleme korunur. */
function waTaslakTazele() {
  var m = $("waModal");
  if (!m || !m.classList || !m.classList.contains || m.classList.contains("hidden")) return;
  var bar = $("waTaslakBar");
  if (bar) bar.innerHTML = waTaslakBarHTML();
  var dizi = waListeHesapla();
  $("waAlt").textContent = pencereAdi() + waGunFiltreEtiket() + " · " + dizi.length + " öğrenci";
  waSonDizi = dizi;
  if (waAktifOgrenciId && !dizi.some(function (s) { return s.id === waAktifOgrenciId; })) {
    waAktifOgrenciId = null;
    waOnizlemeSifirla();
  }
  var __gBar = $("waGunBar"); if (__gBar) __gBar.innerHTML = waGunBarHTML();
  waAliciListeTazele();
  if (waAktifOgrenciId) waOnizle(waAktifOgrenciId); else waAliciPanelGuncelle();
}
function waGunSec(g) { ui.waGun = g; waAc(); }
/* WA-DURUM-FILTRE: aktif sekmeye uygun derslerden öğrenci sayaç dizisi (waAc ve waTaslakTazele tek kaynak).
   WA-SEKME-SAYAC: isteğe bağlı kod ile başka sekmenin listesi de aynı kaynaktan hesaplanır (yazma/side effect yok). */
function waListeHesapla(kod) {
  var seciliKod = waTaslakKodu(kod || waAktifTaslak);
  var liste = (waGunKaynak() || penceredeDersler()).filter(function (l) { return waTaslakDersUygun(l, seciliKod); });
  var sayac = {};
  liste.forEach(function (l) {
    /* DONGU-27: grup dersinde sayaç yalnız ana öğrenciye giderdi; artık dersOgrenciIds(l)
       ile TÜM katılımcılar aynı dersi kendi hesabına BİR kez sayar. Tekli derste
       dersOgrenciIds [ogrenciId] döner → eski davranış birebir korunur. Ad DB'den çözülür. */
    var uyeIds = dersOgrenciIds(l);
    if (!uyeIds.length) uyeIds = [l.ogrenciId || ""];
    uyeIds.forEach(function (oid) {
      var k = oid || l.ogrenciAd;
      if (!sayac[k]) {
        var uye = oid ? DB.ogrenciler.find(function (x) { return x.id === oid; }) : null;
        sayac[k] = { id: oid || "", ad: (uye && uye.ad) || l.ogrenciAd, n: 0 };
      }
      sayac[k].n++;
    });
  });
  /* WA-SIRALAMA: ders sayısı çoktan aza; eşitlikte Türkçe ada göre (localeCompare 'tr'). */
  return Object.keys(sayac).map(function (k) { return sayac[k]; }).sort(function (a, b) { return (b.n - a.n) || a.ad.localeCompare(b.ad, "tr"); });
}
/* ===== /D56-WA-GUN-FILTRE ===== */
function waAc() {
  var dizi = waListeHesapla();
  $("waAlt").textContent = pencereAdi() + waGunFiltreEtiket() + " · " + dizi.length + " öğrenci";
  /* D67: her açılışta taslağın KAYITLI tercihi yüklenir; kayıt yoksa varsayılan geçerli. */
  waAliciTipiElle = waAliciSecimOku(waAktifTaslak);
  waAliciTipi = waAliciVarsayilanTipi(waAktifTaslak);
  waAktifOgrenciId = null;
  waSonDizi = dizi; /* D42-WA-ALICI-TIP: alıcı değişince satırlar bu diziden YENİDEN çizilir (sayaç korunur) */
  $("waIcerik").innerHTML = waAliciListeHTML(dizi);
  var __waBar = $("waGunBar"); if (__waBar) __waBar.innerHTML = waGunBarHTML(); /* D42-WA-ALICI-TIP: satır TEK üreticiden + SEÇİLİ ALICIYA göre */
  var __tBar = $("waTaslakBar"); if (__tBar) __tBar.innerHTML = waTaslakBarHTML(); /* D64-TASLAK */
  /* seçici bar: innerHTML yazımı her açılışta eskiyi temizlediği için yalnız burada TEK kez kurulur
     (duplicate imkânsız); gerçek DOM'da yoksa afterbegin eklenir, mini-DOM stub'larda noop. */
  if (document.getElementById("waIcerik") && document.getElementById("waIcerik").insertAdjacentHTML) {
    $("waIcerik").insertAdjacentHTML("afterbegin", waAliciSeciciHTML());
  }
  waAliciPanelGuncelle();
  /* WA-ONIZLEME-YAMASI: modal her açılışta onizleme panelini placeholder'a sıfırla (duplicate yok, tek panel) */
  waOnizlemeSifirla();
  $("waModal").classList.remove("hidden");
  modalAcildi("waModal");
}
function waKapat() {
  modalKapandi("waModal");
  $("waModal").classList.add("hidden");
  /* WA-ALICI-YAMASI: state temizle — alici seçimi yalnız bellek içi, kalıcı kayıt YOK */
  waAktifOgrenciId = null;
  waAliciTipiElle = waAliciSecimOku(waAktifTaslak);
  waAliciTipi = waAliciVarsayilanTipi(waAktifTaslak);
}

/* WA-ONIZLEME-YAMASI: Ortak tekil onizleme paneli (id sabit; mesaj metni ASLA burada yeniden üretilmez,
   yalnızca ogrenciMesajMetni(ogrenciId) çağrısıyla alınır ve textContent ile basılır —
   böylece emoji, satır sonları ve literal { } karakterleri birebir, HTML enjeksiyonu imkânsız). */
function waOnizle(ogrenciId) {
  var panel = document.getElementById("waOnizlemePanel");
  var metinKutu = document.getElementById("waOnizlemeMetin");
  var baslik = document.getElementById("waOnizlemeBaslik");
  if (!panel || !metinKutu) return;
  var o = DB.ogrenciler.find(function (x) { return x.id === ogrenciId; });
  waAktifOgrenciId = ogrenciId; /* WA-ALICI-YAMASI: aktif öğrenci takibi (alıcı seçimi korunur) */
  waAliciPanelGuncelle();
  var metin = ogrenciMesajMetni(ogrenciId); /* waGonder/waKopyalaMesaj ile BİREBİR aynı kaynak */
  if (baslik) baslik.textContent = o ? o.ad : "";
  if (!metin) {
    metinKutu.textContent = "Bu öğrencinin seçili dönemde dersi yok.";
    return;
  }
  metinKutu.textContent = metin; /* innerHTML KULLANILMAZ */
}
function waOnizlemeSifirla() {
  var panel = document.getElementById("waOnizlemePanel");
  var metinKutu = document.getElementById("waOnizlemeMetin");
  var baslik = document.getElementById("waOnizlemeBaslik");
  if (!panel || !metinKutu) return;
  if (baslik) baslik.textContent = "";
  metinKutu.textContent = "Önizlemek için bir öğrenci seçin";
}
/* ORTAK SON ADIM: günlük yazımı + oturum işareti + liste tazeleme.
   waGonder ve riskMesajGonder aynı üç adımı buradan kullanır — ikinci kopya yok. */
function waGonderimKaydet(ogrenciId, telefon) {
  waGunlukEkle({ ogrenciId: ogrenciId, tarih: yerelZamanIso(), taslakTipi: waAktifTaslak, aliciTipi: waAliciTipi, telefon: telefon }); /* E1: yerel saat — "Son: dün" hatası yok */
  waGonderilen[waAktifTaslak + ":" + ogrenciId] = 1;
  waAliciListeTazele();
}
function waGonder(ogrenciId) {
  /* D66: gönderim EKRANDA seçili alıcıya gider (elle değiştirilmişse o; yoksa taslak varsayılanı). */
  waAliciTipi = waAliciTipiElle || waTaslakAliciTipi(waAktifTaslak);
  var metin = ogrenciMesajMetni(ogrenciId);
  if (!metin) { toast("Bu öğrencinin seçili dönemde dersi yok.", "uyari"); return; }
  var a = waAliciBilgisi(ogrenciId, waAliciTipi); /* WA-ALICI-YAMASI: seçili alıcı — fallback YOK */
  if (!a.varMi) { toast(a.etiket + " numarası eksik", "uyari"); return; }
  waMesajAc(metin, a.telefon);
  /* D69: kalıcı gönderim günlüğü + D64-MODAL: "Gönderildi" işareti (ortak son adım). */
  waGonderimKaydet(ogrenciId, a.telefon);
}
function waSatir(lid) {
  var l = DB.dersler.find(function (x) { return x.id === lid; });
  if (!l) return;
  /* D64-HAFTA: tablodaki WP ikonu yalnız o günü değil, dersin HAFTASINI filtreler;
     tablo de o haftaya gider (ders zaten görünürse değişiklik yok), pencerede mesaj o
     öğrencinin o haftaki TÜM derslerini düzenli biçimde içerir. */
  if (l.tarih) {
    ui.filtre = "hafta";
    ui.anchor = l.tarih;
    ui.waGun = "hafta:" + haftaBasiKey(l.tarih);
    if (typeof yenile === "function") yenile();
  }
  waAc();
  if (l.ogrenciId) { waOnizle(l.ogrenciId); return; }
  var o2 = DB.ogrenciler.find(function (x) { return kucuk(x.ad) === kucuk(l.ogrenciAd); });
  if (o2) waOnizle(o2.id);
}
function waKopyalaMesaj(ogrenciId) {
  var metin = ogrenciMesajMetni(ogrenciId);
  if (!metin) { toast("Mesaj oluşturulamadı.", "uyari"); return; }
  kopyalaMetin(metin);
}
function kopyalaMetin(metin) {
  function basarili() { toast("Mesaj metni kopyalandı ✓"); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(metin).then(basarili).catch(function () { geciciKopyala(metin, basarili); });
  else geciciKopyala(metin, basarili);
}

/* ═══════════════════════════════════════════════════════════════
   DERS-KARTI-YAMASI — BİREBİR DERS "Ders Kartı" PNG üretimi ve paylaşımı
   ÖNEMLİ DOĞRULUK SINIRLARI (aşan iddia YASAK):
    - wa.me gorsel GÖNDEREMEZ; yalnız metin hazırlar.
    - navigator.share({files}) yalnız destekleyen platformlarda denenir.
    - Panoya kopyalama (ClipboardItem) destek garantisi vermez.
    - Her durumda PNG dosyası indirilir; kullanıcı WhatsApp'ta yapıştırır/sürükler.
   Karttaki metin ogrenciMesajMetni/mevcut durum mantığından TÜRETİLİR — ikinci metin kaynağı yok.
   Kart yalnız TEK ÖĞRENCİLİ aktif birebir dersi kapsar; grup/iptal/Sınıf Dersi/Ek Ders/Kapalı'da buton yok.
   Bu özellik VERİ DEĞİŞTİRMEZ: saveDB/localStorage yazımı YOK.
   ═══════════════════════════════════════════════════════════════ */
function dersKartiUygun(d) {
  /* DÖNGÜ-15: iptal ARTIK dışlanmaz — iptal birebir derste görsel kart butonu görünür ve PNG üretilebilir.
     WhatsApp METİN akışındaki iptal filtresi (ogrenciMesajMetni) AYNEN korunur ve bu fonksiyona bağlı değildir. */
  return !!(d && dersOgrenciIds(d).length === 1);
}
/* DERS-KARTI-YAMASI-V2: buton td drag'ini TETİKLEMEZ —
   draggable="false" (drag kaynağı olamaz) + onmousedown stopPropagation (drag başlatmaz)
   + onclick stopPropagation (td üstündeki handler'ları tetiklemez).
   Birebir td draggable kalır; ikisi aynı hücrede bir arada çalışır. */
function dersKartiVeri(d) {
  var o = DB.ogrenciler.find(function (x) { return x.id === (dersOgrenciIds(d)[0] || d.ogrenciId); }) || null;
  var ogrAd = d.ogretmenAd;
  if (!ogrAd && d.ogretmenId && DB.ogretmenler) {
    var og = DB.ogretmenler.find(function (x) { return x.id === d.ogretmenId; });
    if (og) ogrAd = og.ad;
  }
  var D = DERS[d.dersId] || DERS.tur;
  var rozet = d.durum === "tamamlandi" ? "Yapıldı" : (d.durum === "iptal" ? "İptal Edildi" : "Planlandı");
  /* DÖNGÜ-16: kart-kapsamlı saat biçimleyici — slot numarası YOK ("15:30-16:10").
     Ortak saatEtiket'e dokunulmaz (WA/öğretmen "8 · " gösterimini korur); TEK çağrı noktası burası.
     KISA_KOD eşleşmezse fallback String(saat) — saatEtiket fallback'iyle aynı sözleşme. */
  var kartSaati = (function (saat) {
    var m = KISA_KOD.filter(function (x) { return x.no === ksKodOf(saat); })[0];
    return m ? m.b + "-" + m.e : String(saat || "");
  })(d.saat);
  return { o: o, ad: (o && o.ad) || d.ogrenciAd || "", ders: D.ad, konu: d.konu || "", ogr: ogrAd || "", tarih: fmtTR(d.tarih) + " " + GUNLER[dowIdx(d.tarih)], saat: saatEtiket(d.saat), saatKisa: kartSaati, sinif: (o && o.sinif) || "Sınıf belirtilmemiş", durum: rozet };
}
/* D46-KART-EMOJI: bento alan etiketlerine EMOJİ ÖNEKİ (ek emoji) — svgKart/fk-logo/renk/ölçek/kademe DEĞİŞMEZ. */
/* D47-LOGO-HIZA: "kurs merkezi" alt yazısı marka kutusunun DIŞINA alındı (logo-wrapper'ın 2. çocuğu) —
   SVG right:8px artık marka METNİ bitişine göre ölçülür; kilitli değer/ölçek/renk/path DEĞİŞMEDİ. */
/* D49-LOGO-FOOTER: alt yazı dikey boşluğu ölçeğe oturtuldu (kart margin-top 0 → 2px; master -3px → 7.56px = 2/0.2647).
   SVG/çizgi/path/viewBox/stroke/renk/font/ölçek DEĞİŞMEDİ. */
/* D52-SVG-HEIGHT: kart SVG'sinin "height:auto" bildirimi KALDIRILDI → açık "height:8.4px"
   (width 21 × 40/100). Sebep: html2canvas 1.4.1 SVGElementContainer kopyaya width/height ATTRIBUTE'u
   yazıp serileştiriyor; satır-içi "height:auto" o attribute'u ezdiği için tek başına SVG'de yükseklik
   çözülemiyor ve turuncu çizgiler PNG'de kayboluyordu (aynı markup HTML'de görünüyordu).
   width/viewBox/path/stroke/right/top ve tüm kilitli değerler DEĞİŞMEDİ. */
function dersKartiHTML(d) {
  /* DÖNGÜ-15: BENTO tasarım — zemin #f4f6fa, beyaz yuvarlak kart, salt inline style (class= YOK).
     Rozet 3 durum: Planlandı #ecfdf5/#047857 · Yapıldı #eff6ff/#1d4ed8 · İptal Edildi #fef2f2/#b91c1c.
     Kutular: öğrenci slate-50+indigo · tarih #f0f4fa · saat #fff8f2+amber · ders #eff9f7+teal ·
     konu #f9f5fc+mor · öğretmen slate-50. Harici CDN/font/ikon YASAK; nötr inline SVG takvim. */
  var v = dersKartiVeri(d);
  var rozetRenk = d.durum === "tamamlandi" ? { bg: "#eff6ff", fg: "#1d4ed8" } : (d.durum === "iptal" ? { bg: "#fef2f2", fg: "#b91c1c" } : { bg: "#ecfdf5", fg: "#047857" });
  var etiketStil = 'font-size:8.5px;font-weight:800;letter-spacing:.08em;color:#94a3b8;margin-bottom:4px';
  function kutu(arka, akant, etiket, deger) {
    return '<div style="background:' + arka + ';border-radius:12px;padding:12px 14px;flex:1;min-width:0">' +
      '<div style="' + etiketStil + '">' + etiket + "</div>" +
      '<div style="font-size:14px;font-weight:700;color:#1e293b;line-height:1.35;border-left:3px solid ' + akant + ';padding-left:8px">' + esc(deger) + "</div></div>";
  }
  var svgKart = '<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect width="40" height="40" rx="12" fill="#6366f1"/><rect x="11" y="12" width="18" height="16" rx="2" fill="none" stroke="#ffffff" stroke-width="2"/><line x1="11" y1="17" x2="29" y2="17" stroke="#ffffff" stroke-width="2"/><line x1="17" y1="10" x2="17" y2="14" stroke="#ffffff" stroke-width="2"/><line x1="23" y1="10" x2="23" y2="14" stroke="#ffffff" stroke-width="2"/></svg>';
  var durumStil = 'background:' + rozetRenk.bg + ';color:' + rozetRenk.fg + ';font-size:11px;font-weight:800;padding:4px 12px;border-radius:99px';
  return '<div id="dersKartiGovde" style="width:640px;background:#f4f6fa;font-family:Inter,system-ui,sans-serif;padding:24px;border-radius:16px">' +
    '<div style="background:#ffffff;border-radius:14px;padding:24px 26px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px">' +
        '<div style="display:flex;gap:12px;align-items:center">' + svgKart +
        '<div style="min-width:0"><div style="font-size:16px;font-weight:800;color:#0f172a">Birebir Ders Kartı</div></div>' +
        '<div style="display:inline-flex;flex-direction:column;align-items:flex-end;padding:5px;white-space:nowrap;flex-shrink:0;margin-left:12px">' +
        '<style>@font-face{font-family:MontsKart;font-style:italic;font-weight:900;src:url(data:font/woff2;base64,d09GMgABAAAAAEjAABIAAAAAwnQAAEhUAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGoE8G4GZMhyKWgZgP1NUQVRAAIVMCIEOCZ8UEQgKgYxo8HcLhQYAATYCJAOKCAQgBYVYB49lDIMuG8GwF9DTdgT59WZV8Q87531oDrZNbnerxKcASo6KksqVZf//n5NUhrgmuKQFBh9ONcRsZwiy5Og1qqt3gVMmsuYoyJJTkWleKMFtQ4eMsWLDpwZxw9pJquHhtY9CMC9s+Ajqm+rQLqorbNyh6x4yw+ZD5A7RFM/JOmTDu9GzQArRH1GJebnd3ZaEGc8L53YIH3kTNb4wiy0oshpNfmP84XEXOwZjgjDRIv/hr3rYHEfMl1sExi18VM15ef55u/5b+9x63R/QOJKVCYzoCEQ0jgBGrJ/nt/nn3scjHikgFiKCUYAYUZuusoxetqtyUUYv2q3djKjt77tG+JC9MN+7+6wtDBqEIx63jCHEj2kEwu94kNvTpXRTWW54mNv/H+0hbMAaBosExmBjgxGDVbFoxgpGZKm0UViAioGNUZjP79db3tve1ouZN8rLP/9/H7rP/d9D8QhleTiYFRw7DoIFL0qBCjrN1Ob9vU3zvb9/SbuWdYRaE4sO+EtrllFwo5XNKxkF7IR1F9YdV+lSql0FdeGiS5vOaWqUiTZN0qulNwhdQF62wn/8fv9bXwbZyPmyERvEBrGTLwlvLyQSmfwqnUgMZA8Jz4Q8FLRr02YKPA+AHoyDFzv/U5fZIXQOSAdf80vtpiZaeykEknOFtJRJ0R3WmfnXNU9X+Uo0v72tud2Hb8aUKjSWSSb87F2udGSp6ttdISkej/IEgO0Z/l43lGIJ5h2aec1N+V+lUK7goOA4B87r9mbqY7t1WDptnU3u/O1uwFcJpgEPAdhg4vu1JYTv5zanICjWGRY/75olXReUFbE4cCmnOttP8hXQQ2DdybWL4SE/fvkXgQdOGwEB2NTXV8/h///X+rR1a8+bQP2BOwCoQn6GO+7LCB2huqv7Q/f5NVShngpRp0LUaRWuHyDVE8s6KhbZzooiUF8GZYww8fuWlujeU++cLmTZGaYADYgcAzJBhmmnqtT/NDWtuZTkGGBG6umR1CPt7qWI/AyIETdhpsQIah33DiVCTJn/f39atu/qWzNfXtQSSifrM9rwwumXqxD1aZr/7nuS/ntP3yN9yRl9ySAISPaCwDPmrGUY4wJjlbDsJRoEh4Ar4CrZKkXTUrenT1FXgX9PwPby3YKtrKqiqk50Md98dX0yY5mdM8VdPiN0Ijip2v3FrxnrTvz6l5YGtvRU71dRo6IiIiJGjDEiIu//2M8+FK3uNrRsiRb598YwtmxYq/DaREVawTjE2sf3JDA1MAE4CxNmSADBNtkMoUGJDeu2gXFPigHESDgk0jjIBIshS22EBG+F6UJAhED06RQSu0SUGxrlKjmf7GoqCEIAc4BJlEra4mIZBUZqAEYbFMGMoQyE4h9fCQFjBIhF2+T2XASs7mwopMDqwcrkIRg/nVHKgBUaoB8EodgrUHNn2qEPChlw66jn2TpQPFuUlnHuzgxMoONcg0SfdgzUwh8vWHPeGDPm+5OnveNWteIQoxNAKBgaTOcxNBIBh3TOJyu3kpEj3JHpotOOOWCXVPE2W2u5hWabaqrxRhoqTACvOQpKaipAGZnvo9UtXJuv0yl/3n5/daj9/THEExvrLw9LHUxx3Ld1Jy/8Rg9qXqO9pJUs3Sdf3PH+E/UDY9H1+ZC2DFDIZYBDLQMi/GVAi+gTIGMoDnpkMmAvl8MSCyJ0ZPjGGrN9w2YCQYyHCbG9/QX1vyYBUa5ASCCY0IgdY6FOCAcmRIdrNnSorqYaXOPjUHGl7KuGS7FQJQbJYHpXAuiK0Sc71uVDNP6y7nETT2uZ5ZatpmU3b11QX521VFdlxY/t05rY+EZ/WUoji2loAwk6AQT8d76nN+3HW+DGcnB1Pucd3Zd5vHpFyckd3iozF3M6x3Igux5fNTXx2ZyGVKUkefHEEVO0kc9+YVLCDSsM+knBBZXgBPDRC5HOn36z21brrfST97/xuQ8tMCvvv+VVz5vhEfs197nDZGPdaJ0VFpmrS5sG1drCUGq6fDkypUkwTIRQxEQY/kKZtQb55Lxx46b7jvT6rvzUTnh6mn18yDocdTyl5VOdjchL4ZSXUYGYIu13zsYZioLsG9L5oNNgpG4WoYSoTCVucIukzqN8Uv4F4I+a6JtcI3XFxeEcQi4Qg2NaoqLDzuf+yHR0ShOiLnG5El9LEquIhg1qLxQ93qrWMpWCN7zjQjc7BahzO1Nx7Hxo8spEVJum0syxYmxzeZEsKuMTSTJ4J52LX6hkedlv02oUY4eN/mVi/by0oCxek+vId7TcJBrRYG2prF1oHNaejMpZfOYab5RHGkDnI/IGCPWJxE37tV6HhT4iay8wOo8AGBDGGC1ghze2li3IlN3GVQdmD/A3u/71JL88+ZZ8B3wBfAR8CLwNvAW8AjwHPAE8pFqw3cPbLVW927em+Bh3W6Bsj19TDoYwgjgSGE88kdiwCH/5IUYqhRonFjPTZtEPyY0gujtqqH+sL4fzVvTgDbTS/CRK6MV8YgWaIZvakYlIJ8U9Jx5RICDR/tQyqNbvYVYgJk91mX6QJp/HEEBb6qR7A1PMq3Kg39WpJpu1XBfwCsDzgfmWQK7qoCbuTDLHQzfWWwAM+SCOFYtxmM8a9E9kYMFimSjscY7D8pIrRhKDAKF87xnJCi6giCPdeklmwcaMkNgxySSFO8LTJl9RmMVl0k+WcWBCLYidEOH8y82DTWLk4dlCzKzSdlyv/cflXhkU0kwPO6b9d7gJDtncDrYxntS44zYQAEXbB30IFzkON0xl94e9pSXTh7uKN9ixYtPlF+3nGTeywD+cWwfp7WDEXW17jfrM8xUKGN6y62h2WLVvNAHo7XN6h8ooQj4J5rBdq+9Uuyj+1K9e2M5283lRcasn18mYq/mgU942wkXOGpIb+iqf68q3ue7fo9y8euHM6+7mVX1/n0plfDhpJwMITAu6WlpZjyGS9bp25sFD5TS2t4dUuQ8lL5EumR99FlghsXtzj1qAK79OL8UitxSiQZI2Zs+DrifywFkT40eWUrZ0SePzCB1aRgtyKa4tHq1/ygW+st4DF7Mih5mq+Xas0+PDlAXtehzNifyx3+7ZOCgUPynvt5ZRTP+TwEpTHILNMZBw10LKEZcWaHBnaEYBsCHnNaOPMikaKPaCULvu1W15UdRIW/vRcwFwlscEBydsUEx1HC1IqMKHVkEtSAXnx01zO2sZ8PHINpEK+ZuMG39FfhSxidEYuyhZKc6zcDhJg/Dnh0f2rIyvZtks14CL2vHzVa6iCJOCR3qobOEIzxP36XbYyatnS9IMSMQrVYsqPzXO6GAm7Vb7el0M77kZLM27E2rsdF53ScNwpE3mB2AqZPGCDpp7cSD/cSm1actWw6KIEloYkb0w8eATOwahFHGxlElJjXwoVC8peU87gkCoYH06sxv5S6JwSZplrTWvNpUOznzVhBylTrHDDN8lBDRQPjQPihEiVP+WroBUb8YZtJE2RqXHEww1WCIt97SfzEVqk0Ihy2J7AwtMJuFM0xPVYcmkkPwmYBAonzDMomnRyGOaPK35Y7JzG+t8QoYgH/JGdJ1ObcgPkrqZTR8wQCoOpgdnmagDOnII93QRJhdWP1VGTxgiVwEbWstw1AJK6LxZCxNNLCjBMD/jK3gZRkUZEiUPavvb49PaS7xOFIvThUQkPWIuNc6cbr8+kw+1oGuhrJX0mMcjEwJFIUHBuAVtj1lhi5Xmjyr5f/uhZyReKCX1Rgu5dv08fPNNoAE/BPntj5DSTScsoSLCYb5ixWKLE0cmXjxrCRJYSpRIKkkSk6Z4kcxOSbF4lcpPSzMtZpHZOczcXDIvz7ieLwAFCrpQzBSjEm5cELoeiT1P1cYX+oZhLEC4aFm9b+wJx+l957V+8Ds/BqMIdZaFoxg3fokG41g6pKJCT2UVQ3U1VlMjUVtrpq5Oqb4Ba2y00tRkpLmFob2dpqOD0NnJ09VF6O4W6umx1dtL6etHvn1DBn4iv3/T/fkjCoGVCq1aeDB3sV1Icd1E8T0MCb00iX0EScvxQF4kG79MsXyVKnidpl/MIrJzWLm5RF6erJ6vBwqUdKEhx3U8FLrTvPGxPE482qLYLFaqFC5SCCiMoDCSMMFVYWpBmEDDAoT1rqbwIOFDR4Sd2IkEI4GCZ/yZCIIJk6IBO7GAEYCeDZgGBGYWAoyBQkG4xBAJKURGAbHnAFFTQxHbrUcRg/4biwC54i0TdhXOzChLiEaNTwxn0L0R9j2BKgSSuaxxCuXEjRUEWl2tY0ywaJnK+Qj24kLJtmGGY+0zHZPPIinLWsBRsA3/9Ew3PV0/ZaKkD+p+n6zujz1JfbV4N5Ku+rShGhuq9pWjOoKcExCG8dS/eMtM40DaanLgWqvoaZ6ttp8fNZOEXgdgzpphJhYfsZLNn47tsljPXkPdk/HSJhEw1JS48TDbvpYOAO/F9Xpr9KLZTBoJ+hKPNztogEc/19nG/UId4dpawU4DreGG/kLT44ryvKejuX0nwM21WztZW0LrJ6tLhucRXZFtv8WGfXe9fBefkJiUklfwwiff/fDLX//8T2DTnpcvQ/Anw0IAD6YYUl9cMS+6jBdbqLMryXJtCWxtSGsdFdUMbQvmYm889iQI5GlrWXnEse/AaPlvJ+mq3V9EU2z5pmXYPt67i3qqqfuhehY9LujedOcyGMlTB4m4mr52IXQ/AaE/ITODSq8tZYmUFolbymj4peqauRGVG3MvGwjizOuFWK8l1CYw1OxS7FlrdTF+cnMrkewyt8ruJI9rJr4ZTsN+hAGDhbh6evyckfJw2UrOPIc8rVBVDNKboBLir8MaXAC7fGtS1ZhdMu/4anA3L9REi9Y3I4r1Wd0zXoQ/IOnNUpU6GsKE3wD4tD+Tco2VsRrVspBkp4yG8OzWLcQQpFmqDwpD409fjpkqmnHbaiyz9oV0PVkvRI2VFZWYkLY5+vPa8NwjIxhG6upxubBmpZCW8SaF0AiO2/0wCjhkNkMM8+mLjGmuqioN8zS8F3rR6JnjxrPTQtbLehNizuRIXa3br4dMdvt6mJldAmPhrPQEMfhirynjptQWa7WyqiH5OGHH/bza/mp2FeSdqRNGZ/jplq2xyalp2Tn5hSWCKMnQtP0AhTiOqlKVZi3adejUpVuvP/kpVASmICaGxYiB3GoE2fVR9HW039FhKDyp9G8knRt22YZZtNOtwamqHRqIPYg9FBXCFPouah0XOluyXou4y4IhWqVXkx514o8VvA4n3v6Qa/s7iH4UYvDl7LMrXhW7iCEMummUTocdS0ZsKw/hQo9eS5f5/RoUhdrfXDVoh0vUvMgGlMYSR6MNICqAjNOOmoXFoU6wfhwBJFJuFVavDph4/DTR9LWcLP6Fc3lauS0xthlTohE5bFc4DegIiiKF+OzYlI21KmHTTe0/kDK7RIFpnDWtZIZD+/JqyHDptMVDa/d6kKmwPScN0bhHdkcYVIkZB3WgYvAuKfiwRktnvtPI5/Xyn70TYNEv0kNByGWwN3BNu0W7X9ya6fECnkspdDHkQgmjN9Dm4UFPp0ZG/SpuQkBI+STNSy6DSz7tbL/2XVkDbn3mlEh66Gynw1h2SGViKxKVXzkk9W6JDHriImp3KF9oPWi65EutQq+VeBpqxIl8V8rYKaC+/IiK/bhWLyFMFAWGndAUIJdOeTgefuHJiriiODEGi9rd4ykMNESzvkW8gU5ppjoChj8A3lGJEp0kARn5DOMzDHk+4Drh0KOUdQMontFvPibGziNCDukofORV1UizDaBM8b2KH578HBN1Sk7ETlQhdu/B5DRbf3YIDctkheN02BPJloIcsr4fT0rCLXP6EEWQr1Ae1X6ZJrZeCnS4EbclEOQr/LpEtV+ZiK2XAo0hU9BwPtLP1m5Q5WT0UpposWoRVH+zZIxJKym1rO9t6Hjm4VyrN9JYJwaGt/PpndnlYxmUJDvciVrXLQR2DD1UQjnJRLzE6rUaCJeDZAULToV2gpLIsU03v3bzrsEbxsrZ8mnkNJCVeOMJzLLb/LL5JvdZOE7JG/7S7ZLdu0q2PrgrtlKuwnvrIL90lRYzD7xDxrqeIouJrvNu3/ubRWDUDZcUZjENAY24LvMwDWyi4Cp6Sn3hahMnDv8KECuso9Y1CMAi3k7VUoKKo9rtuzB0kLGWUNXhjLY9ICOLRnmoIsw1UJc3xpDS1CITtZ431LgLT1785Va5FpOcyOuXYcHzkiq4Zl1ZiRq/tKphG2tqHIK0WHi2tZqAZv0fSBOtizFvPpFL8tUYmpY4UNICFLiHydKFFyaqAOM5U7A5IPW+15tARZBlXYbGoEF1liB54VPUjnpb/m2c/ysnuSKCiIDp7ImohLMTKVqoYTaLcl+W9XLl2qhIsU2eemaLd97b5osv4lSoEK9atQS1aiWq1yBJn34pvvkmzYAf0v322w7YIggLE4WCsXHQcIlh+vTRSEhhpkyZkFHAlOzQ2HOAqajQqKlhGhoSjhxRtFwxuHHH5cEDhycvIt686fERBAkRghQqGhIjhtQwwyDDjehCyZEj6aPGkxMm8iZNJqdMo0+fh+bPpy9YQC5ciBYtoi9eLD5bQi5dyl+2ili9hrV2rf75BoOrjcLrzfwtW20fYhWPce5P4gMSEvyeJbo+T3J5kax4meL7KtXqdZpbMcu4nGNWzTWu5TnX861BgTdd6MAUs0u4A0FYFMVlSd5W1O4X+slL4wjCY8tase1Dx1lxvSnfXwiCXYQWwnAX4+4v0UYcdxuuosJGZZVMdbVATY1aba2Hujof9Q0CjY3+mpqcNLfItLcb6egw1NlpqavLUE9PUG+vub5+tm/f2AZ+sv3+berPH7ti0IQgT8WoWixh/hAmZq4VCwsDhcLFxiHGxYPxiTDo06dHwgBiyBDJiBRiyhRJRkbGjBkDcgqIki3Mjh0Ge/bMqahgampSGhomHDkypOWK5MYdhwcPQp68GPHmTSBYMJoQIQihwugLF44lUjSa4YajG2EEllHGYZlkEjOTTcbCatl7cxHm9S7NfESgFAnGEOLhEwo+lLNtFgtdUuBKCvxIhBOJMCBFliXKr0SZlWlOpcymTPOCSKLyR3RY3mR3xOqtwARZMmXY0W3r111srukmmmu4MAiPmIpjopoJ+v1ijDDaGBMs1A0bzcYYYtgEYC8gxjCHFADxCIVmBMrqjirj+CAOczf3xSq0QZWx6yvjGN2Zj8l6oDyk6OXjy5yqshjglSWCBJgpKmNwhAA7ADsCOwO7ALsBuwN7AHsD+wAHA4cD8YINBIxR2mKIP1bGZV3+M2UfInbEAiV/fEKD93R/ZHpCDy1/L+iPz1+YG69/3fFfPBIKHn04s+X7U2a2CLVExL+YAjZoX4R94U+hBQWAT+Hx5WRV00zn4HUik03D053ClgmPU/u7W/BeKmumoHKQ46D+1R3K6QKs514PhFihUsjAUunUrNOSrjAA6msjCIkEExzYcKHM8K6NkIjYNL1bRmC0SLtG21f9/hOrzruUJNm/BQd850MPuFCWBEP5rVu53/aIt9BkLjELKRl/bI9x0G3+7Mk2wUZAkBgI2AyfRxn/nt4PgCHp9oNX2y8TPbr1VijELUKI+t6nw+UBJwFs0t2FnuGSZfplT53Wa62HJ4iJb3OypyfGSgtl2ALD2CpBR09345VIEQw7YtZaHUxcPBkS2GWQqEj4jlHJMs542XK8f7AuApGIQnwkgvYjDUnitHVpxm9NWMzQTF+HGRkVXJ7nWR1XXQouSbhoU2aKGJOP6gjn778RabqxhrIj+KNz30r0wCGQAEyXEBwSaKQkBKjwAIePOLew4fYQWugLPrRxV0KGBu0zsKyQ8R4HOj+XyXDyahbhRDFEfCk9181L+kr/QGJTZQKc98pswuSbYw0zXJwRRoqXIFGSZClSpUmXYZQnbB4SYYwMI97wrsInov0hKWO/jovEUEE0iNY3PdyV4McKT2egFaTU5uoEaFe7MMJcgvBR/5HHtOyqE1BWUHCXOgW/XrtOtJrRPkhQl2T8vjLk480Jy4NTSrZzngUOBA7xvex66tcgDix+SNwYCXS7eu06QNcA1BI5D1gUtjNhTTuiJQdOfLhXQgD+u4ocQxIkmo3AaMPTwJdq32VUmnwaIv1wWuX8NaW3EEDBX6lgPA1PW2UaREFazTmfp6lMdRFBI1jECckLoggQwjICghBGiCSQCDRCAiGFICUcJJKIa4jrSKEk5H9NnwAYT86Rl9NuONnXlNklQDSC+bxrckO59DU7yT3bPrvIcJ809GjmAP+/1nl1HgD478f/L/WX6y/V3wPgs7f1++vv1J+qn12fcftj3aK6ktrPQRWAbPwmwAHaA0Bu9jQAufHkpnmtz4r5fy33y1PpgU5/1Kjy0isl+mR56r6HsuX433++K1ANobBx8YnpkzBgSsaMnDkleypqGo603Ljz4MnbG4+89cuL3PARIlS4SDGGGW6ECSaZbIqppptvoUUWW2qZ1dZYa52NSrV67Ydb8rXr1qFHm7pcqbfFZz815E2TAdfdyJ3fahXlQ6atvrjqimsK0WE0TCQGFg4RAT1CUkaMmeBRsGbBki0rX9lw5cSZCy8Olgjgy08Qf4GChYkWZYihxhlltDEiTDPbDDPNNcs3c6yy3AorrbfABnbmla6AvtK6RAMj6t3oyPLvpxWiCvYjW0GB/h8M7PlvfgjxK11dO4aEeQttjJkuLSI6NPGI0PRs7dfHIwSJwyWMbwXj8TgddjqE6s1jmzauXLG8r7enu6uzo72ttaW5qbGhvq62prqqsqK8rLSkuKiwID/Pn5vj83rcrmxnlsNus1rMRoNel6nVqFVKhZyBly6bmx1Oo7LofDicO2pJ1Erq1pzHqhSCIeZsCRYNgZ1b3b2weUNp7RRrMFDy8O1hIGau6ZQiKTDKsP4DdS+5e15aymXTodHUqwQva16Dh65JENcOJk09/FGbCnswXQO0GQpzMgGWpJaIwN2k8kxFvDw27x8GFo1jbBvWbIe6PlFK6sWVPwyL1LlSaoKYKkfS49P6t1wh6FNaaH7kWso8kBv8dLus4Bp/itbLQ+sTQYB7Z1Y6gB+rpPfC8vxdSQdrcq5qrU9e6hqvVRsZbhAINLrw8+UGw8/D8VjTAcm5P4/EviZI9M2A0eiujQTRNOYi6GHMpfkhiMGQklCTl5rsnFZVNMW8vNlEyGoSeaMjNJCIg4mrlyaBNFCNUQO0QYpUEd39ILkcVW+AIFjP/MtuQK88HrPxTGIyU0kbudTAtPga6/6IADLCNyq2oUSqWijTxGpDF7/UpGKF3qCKWa3KPhoJDCdiGh/e6ElR6QdG47FvVGjDS0d6KANf74KhVa/lkZyGh7TBSRAEgjnvFMcJJ8jmwC4tWtYr7SjqGmU4staQLA8Vu3j6meTy6MgOu6Kfl+OMfXaPW1PyRoYbDrIkZxu2DzjafS58PsugkGjvk/0bQnNbSedOygqZHBEyODsFZyMZeyJOPelOshMxC6pli+EBlDiA7rOb7LoEIrYCi8Y/xTnn9OpBTO4RgZ3ZezVyAVofjANoHKhIU0Br9yqt1yiPsGAa9Vr3PLJTc3ZnI4I+kto4dU4o9EOwXEMr1pJ/7a5GwyGbuY1aTCP8oZ47RkqwUJjgQINk33NQCBDm2S5L9K25Kq2oPw/40ka2J1vUD4r6TonR13amUa+lRJJJk5Yp6Mls7g79Ude90pKe514KDXPE7LT3jhgpahybO6zYWcOizHI+OMTQDG4Q5wuraeCGSxyWbMbYKhwXTZIUhNvFsZlwI0XaXo5Yu97iPVmEfg/KKvNsEdEzaRwopJwpni+guk2iZbzBB1YTmqQp+ClVNcPEJIVxR3fQ6U22p7QD1cVmGW0G0m2Yy2WQMeRwOq3EZjUITSlBdYm8I+ET5IpqNQKfolEYWDjlyrO20MFbWnKChMtsMMwnC7HZU8kh6w1mldMp9gqyfawOIGwBl6TWJRY+kShO9iHwgqD2gM/9cobDEJrnZWqAePRMRDSDlAoqZ+1E6lGPqLRcRdL2YfVN6QqENW/AsyInRVuX2C9Yy5ITD9S/8YY1ZVRQN0eD2qACZBtE3SbwSvphGC77OZOQNnFtmgwHiaypqA5RXJEAIYulYiW6hDfzkUP2tQw2PId3aRWvBItAc9G2LyHM1gozTyDNsei7bNezVAbrcCDdl0uHZNWOBBkq4UdTiUykaMaAcQXh6GJTQvQwQoE5OuGsvPDomsRYBHXxysewlhzC+VyIwmOvp1jgsERVrRKDBdszMCyyVhITRGZklQTYWHydWVIDQsM/LkW1xa/JUzZHifIinDdnCq/0sObSVatEazzgzwht43g0yKDJkSTZiwwwrCnr7RD12zT1zzcafe6s1qynlQCkeyCEjZjtijxqNNKxDDgiC2nBSZEMXfrB2QR0tdJDJiFgHwNZh6/9+CdJyF1rT2SpjGQQLSwTUUm2uFAzmRJ+MEuXn1nATbUloyKk7GK/ysq0VBWxk3XCDRcjihx1p9IRC8OePDLHZlGLUoIvFR+VyGoqgQIe0Zl5BuNiqEmMiKSUHykDZokugmbeIuOdk+6AniJjVEWH0UFztqU2raXi2pJxOqpWUuVPYGMdIqOETC/me2kbltgqKcOe7CvbCEvpshjzosh06vewpmsQiaAUAj6nq9agzAyRKwAd/MQfXhTCxJGJjnBBFqHweVmAoBFZ8wY6VbX4YdJExp8RCpYyIZzlLabGE9GI9omu7ESddLCJMnBs6NLUTYjbqNzO7jb3unhC2qWm2H70un4BmKwsLxdDUu8LvG/qNalJG3TaGYha9IM9bC2eeU7wXui0GYq3LrgsSbnzq1bB8/2/vUEN1Labp88H3LN8pXdu86TNIofw3CI77r2RId4r+x215PwHGQFTvHQoldqQExvfLVmzypXfe1Y+JkX7lyZ6CKBOw970kaMFUtKWTXCO1LYEGW58D2O+cnb3YmP8IJel5YzSrWRrJ2Txb4wSS6BYof+6A35VqwNnq9C1aYZlV6JRtiIbY9UTYMcnqg3CFWeNvg2CEGigr4TUUFDywkKuBS/VUr/GzDkn5lx4d3WhvxwqkoTbHxgV7PEnrYeyCtb5s5bKGBp9tGfmADSZf+ukpn1l1y+p+I09sgKCxIUrknNVt1HJlamcIuqPIBb2qnVNyprn4kdwhNdmeTX8ie/icLPxPbIf1o6qCm4CuoSg+yDfclmVOGvOyOBkn1wWliQ8rInCuPb/4wOC+kG4BMhGAHUekHWBSf8AZgODnYBuEwAF9195OGBclTAEgZxBQGgZZWAhtHE8bNd3WwZkBDeL8OkwVkw4LpCakg3DVb4TNBm/5zhCaxSFBllHabBF4+y0/us4EMQARFZwXYsNrer3gOz2bFuP/yChFXw1dNYAc5FyeYfGOug1TJfCgIsznCGDQW1GKKqA5KegjMUJBzCIi5HnvdlUOceXMKNnWdViPWKPMVoiJAbaOydb4qW7C/1TyEkv2hPcODISuwWOQuoC7nZNvoZkUs64U13SHj/zYrcom+iRfpSDMDq54HJyJ8361xhM210Gp+e+LqIfnxlcMpr00W0Ww+DFydcI8X18eXtHYOb9PbOVEOHPpJ7r+mrO04nZFpN4NXVyNOeGvMfO/RqFML5RSE30sPRCPtECpzqkVK3vI/cCTyZ3EQ/JVMj7ar2BnEIUtwg93eMAhrhSLGQpABhkLAWlRUI3K/zmoTBECzXkwBmoo9jqrr4GiS5ezr9mxiG8Amb0MfG4vkQThor+OBof9l3RFXEQQJ/XNTTG3RRe/dNSQIdABCsWSQhGIHRCQ6u5gB3tOxZIKfAOiDmw6FOPOViKJY7D/yxajEA2ZfqA62y0ytgt2UBh+zjsATGj9EsmKqSvNv2RSMlchj7gZxzQnXJsvXPwyyzQxOFNMJWX437nElQ0ItmyRVEeyxCYtHgbXY9zJZqssAWunlmMT9i1sBDlGoWjKaOMYint7zc8IAPI4l9LnOC5xM0AKfnOszcMl5TrXX1tam0vjZGmWPce+jDUQo1WnczmFke1/uoCRgIkYAodptlBOMQB3OPqzKO1hg4NlmShEIsZJ0EnTXSZ6v5KKzaBAakzEl4lIBslqS9Srd4uYb9aadFoSW1YBYGpcr6KRmD717zBXtzS9E6tr9l+LF3SzBN+NwLteP0p1QfVdDRLP0YwNjm8cjyPuUyg0WcG2Yu1fEP6ZuMuUVSDmPwmDY+I6mtqji60svssWD+67+d0WjFcEZk0NEPDtSz1SEZYWvXZCLQLSH9cEMd4mWsXqrrq/40Yi2kppBzr0BsPdiiKvqdXCq3lJV9D5jHw4hRUd6upwrl8tUGWsF4qI36E8G5WdhuxZec4ftduAup0c+ZsMAcqJ4H1myCUAwhd6CON01eluIFtN6vx1XF4hJaHOqFBmJkvCWt5/Fpjo7ampzLpgfic17TJ2PQxKDwmz5K98QzXXZKctYoeVyLrL1S0tYu08yv+c/WlqZU5U9POUSRFNevJDC3HMouqSL1dldUdR8hbg40OcJlagJeQScqcu6Ir0VqD/GOC59gFyU+0XKfx0GVogOwsPawx1b2AqNRKHrCflcVsfYPkgBYBfrL7VhPzBnag7PkkVClO6+UpECjkQyS4R8lvFOT6I7aZga7DRtFL9/0/RyMoxIvumszeMVRj/e0ka6BaVbJxE849AEMCRZ6eenbmuVY19yrqpR9CGYZVVqTiaceQw5IUGMCZilS62YSrKujt6QLSDNALS8P7TK9TflipJ9FirH8fp24O2raUNbNeH2rxXuok0xaJIO7Ile4QaDTDNbKFeJ2l/woOIL1WnkvtT7dv2PQpUdXgCryekkQU3ueJj3VWB/2Q4tzs8cA7uQX0TE+/8i51UJt9Fy3KmDUEbkEyTpn7LnxiYLHzshO9mnOSTK12glVXeGLsYnNvsk9yDz2RRkKKBB5AsD/LoBFDEcjZFJC/esXgqKd9HrhoOX4HISf5r4yqYtsC1HF6XI5a8zKCkNpR0XualQ0UAjeF5UC7b5bcYK1hYv1DXPQRWCQVuiItSL83lejXgISrzDqu4DKai2ATDK31Gv5a9ooB7Q9UPgBsnt70mBh1UANkJSsw+e7tbZX+go+SyLW5BfK4njl4XVuYWYjbMHQT4rLUVfZneri/XyYcdyHvPjMDCwPAqMct7oPmh5eH2Q3LxhIDPT1SSGchrqU3heuMOCQ2/zu2WEntsQDjLYoNG8uddkSCXQQWN0fizQjWQPqNrxnwjj6dGYV5T3MjLZJoW6xU6ERbCFpk3rC2X+Qx1qmFEoN8OVePVf4devLp4JU7Jkzc2LVRG+ybw16VjZYSzrl59MoSCpJ7m3jZLbGXi6t39tUHM4tTxlF+K3KI197/DYsD8FssZtmmMnRuz6YVyk+/NpU6XHB9+SN2u6wXK0bjJBsy4GQ9RlvbIl6Bj/D2HemKnA/Y0u3NwVU4ayCCy1yQmc3GSPPzcRs6+P/D7z6T+/LJP9QvrfSnWS+qkrK+bfGpjhuw9woBxaMWw2VTczNnPLzLd1W02WbvHAtUEKmVpWItG15ah7cvZBl5Pw1v1eTwsJn3GPJIqL9ztA+VnXYhrC0UbkhRiEpC7arkVEhbaICJtJx5Ow2ImG1t3fvu/MEWSjYVJVJ9arSTvR2EISAOUIwgOPaNKquUVSwzGJLhzfRS+FEYCVlydqqdgmAv3j3PirkLfAv7EiCr4A5Z+gXxiWv2CZabEK5ipHtsU67mgPRa7Ismp9+PU2xAQX5A68UecnMGffdGT4NwxZabTs4TMvpmh7gRIESl3lvFlt5w7/b5bECdHHi9hx0avuCjNRM0lEPJbH3wteVtSk1tbd550KAusdek3fsQM50APVmPJr+WvfdrRXnNiDSWMjLk60kjmcfoRrLSGWtUP052xv+NFq5mWjfSdq3vRn8SRQPRUqPTPY0Cr1V3JbWxXuPziqVsNJ3ETW9xPjwu8sYXkve4UiD2vkprHPdqBD8uhIRFzszj6qx52fPy3k/k/hBsTFI4syg/QR8LHd5gZgFnbxnSWCg8vFJ/yyIOtGZgQ7N/00Juk2VXxmWDqAuzj3bPPq3SuUy66Gb3tBg7DaJ+z39Hnrk+5d5bGNhMnC6v6hU1D80mk2eMUru3LSQFEaf5EAU4/vKubW+3GUTqrB6W9evSFktmpiN3Hcs5ODVG/pSApqH3RW7tD2f9BUctjKgFu2FlO3SOYbdLuLm+ckdaTv5WBVUy3WeTRcdHSyMx4ZlxUQIhMSZKR00Z7MvI3JZG/KOZVjmhsPa53MJ1dcUTSb780xUZlsQYV3LUEmFEvBNoT/OJ0/z52V7yjFy6DFCt4bp8Au72s+SUTJZr1Fg5lZZXMS6Nl+zrCdcQOCxVpPJh1TOlxHiGPmy1Y2/hmuj5DVzIJ6mxYNTssyGS3z/2WX32T9qVPwFbw2wysIHlrY9tqN73qkDOSRcJoRptzzPdIGHn1e0rvcrSZ9WAwaldE7fuTbw6LjB4BHN08PI3jvqEeNLevET4C/LMLftpeJ65qYcHvu0mLU0iwQpkEwPmp0Ozj6D69T7Y4e3gOqPOgoVplFPXNbt87kZB4Y0PBmZvKRtDXqcUrUytUTfmrvi/xdMmy/SDl3nBdlj5uN427HILx/Q71ZfopbnIFBP/RmtvXYFXYmIkH/fFCLoCRism3ZLrlNP7062uV3YKY6koIm7jehZpHf9RSRoZa65w2JaPq8rm2gsSQ+N/My38gG1g0u5EnW4vBx+KyCdXA7MjtHcMbaoYbypS4jgE/T13TtZsz2MXv9d+s5wUVuC39JvKSfe9wqMcvpShTU3lWi/JvT+XV71/u+Z9rzQLbwBLrw5xEeDOQ/k6nC6Ijh8QBwYnHJEHK8KmM1gGS/24sEK3IjLQcmBzLjaB9GP+gc69uApyzJl0ls5aNy4CxwoWfkI5tYLMT6ZVB25Y+RpT2np4rrbrmaYNqoqTJSWkCGG65bvpkW4wctulXaB26+yb9uFbKg1v7s6Cm+bZx2JdS4LuuxRdLUf3qHT2X+5d5V9NQDh4NLL/i3X/NP+cg279RVVtXNJ3f/q/9iiZ9/0CcCGNgx3+Avl8VcUGWsXzPUj9cBoHGOBWf3sNbtxMOVUckOMfPvCdlViYIq4ySmOrDZYiVqrQncBoCS4Nsos7/ZKQmciLK2m0I7SIm0//xpx7oSrKddw1qHqujASaIfL86ERFrG04u60FWZZJVGNCbmARnxKUiJLGZB5RAbvAW/9KJzYHULx1nAem+UKWDp2U1SEQlyqwPvkOZNnL7ztx/RHRyxAyWkJLImFura9/Q1OEMKmcYFOUllHEBrk3DJDr7s/xguKvEXchy49BEq2UeJtaju/NKPIKMpIKUsSVJklsjdjTeAV9NgM+EOfydFW11mkf2WrMz11lxaku2b9+GRH5fjeVPhNNxFOnvHTFWj341fxzJ1noT4ME7qxvE17Q3Lr7IGhJ26p6vzylrFSgjLdgqibk3jKbFL/d4KMMtmkmnfnmbWMOyxTWJEbjcwlYswgd6a9Oj1De/TBCDQIgzhUCTXWm0zwyZixwtApEpQpspWwaUcZ04zoDmyKi/lbKS5Xw8F+sdffXf3MAcXEIPGewtTFKHnjIuq0tPPwTnzvAoR994CVMbSdMAd0rcz+R6N281Idji0+tDpIxtpKmYaZbthOEPZfXjj5OK02SFKsFzCKDvoQpEDjj6DXBfmhWRp2bv+xoxJl2PH4FbSAjC7UHlDFFOfzoqmBLauxcYujwOIXGmeIunlt3f06a1VhRkwzIMtIvFAQJr8dirbsohiELKrNs04YjgnwFC+cKFiOLN7Yv9McUBVh/xFAEPTuoLQx9YdXy/9G8Bu/VbOytC6hYWI9Xdmzd/Tk78FDlhcn9t4oAmRgCOG9iM9z8KDmGBq8+H47/fooH/Sg828MNmIO/wa9RNQsyS1P4sToSTy7fSRLXq0EZU+rjM+THiqnIsc1Aeo8OTVnYbPRn9y2eqsz6Y0bbkciL/XTyenrEzaEvfRJoILbOdNmpo5pH1hl91rZ06e2YRlYbpSOjcmbG0CFQVcOv8iqjqzt/5URIhieB0RpcAnWIOvIk4tF82tPT6+59PdYuGzhdzKYU2F9ZdnzfXMqMP7jjS4mhN0/TGN0oVp65Px6tmBcYf41xHaq6te4eWKS4/6ZbNERhU5KOfv3znEC+lH2W8w+ohah6cNzMzf0FGBbt5rLAlocy2ItGlsLkHGJa0yoQuzI377PAyPTPAgJbv5VDf25kSU3Zg0yQCmGpAtFJe76mIjD/QELQUUQOcfqzPikG+08Ysb/W/67R+0uo29PQzzfpauMzHAKxMq+fn8vK1tfEZljTVOqSrhQAsjwngZ4XJHden3P+vyYLDS24ht10RwuFrzSJy7ZAxIPgTUg00npS9c12uIJ023i+fvH520oSSLGTbqbNlr6c/Z9gtuTF7Bc00u0kr+SkF4RozPiqfRnPPeeLDp//XaCG1x7VvJpWUnb0MrB8FOvATuVsC5xAh2MeRS1aeOEnfSxTbTXnEmHHWlN/MUwDI2y3Q0JQCAlTvwefXUJUmL8YgN6ufR3IMvZWGiLtb5zrc0soI9dpDLYSdj1blNxFjZ5nQnJkQZJYtDsIER7U1jH9NhfI7UkmOkvG5KeY/MwMfq3HSrc32ZzH5JQHj0NRmM2I0DXPEahWYHdl3b25xNDxj0mUpm761YhNsd/whKJwAjnmj09So4ETzNQsFDfb/Ul78lsHJabnfhnilt7J5/H/jzMHOchlzWHXLyoUCGspMLp+Is/kDc0CE9xqyp0/lLeD0TER+J7KbT6GfNJSoGtJkGWlxETqlIaXt3aFG0spp0ADTDNIrivZNeDBxBA/KYEjEZSce7+vTkN0bvJMANiUIgFXVRKbYk7WuBomJYDRGLGh4dBfpdcrCJHvHz6rEd0YdwpR8r1xM+gh86+KnY5D2dlfN+77nDzTMZinhubkrW5fmZtrdTVPCsFQmH1lhrbdIyB0yGpLnGu5HlEDLrlkx7GfKUTPtkdiNwsHDSyokWGZfH9sepbYqGscFDl3Er6nRhDxKJIYA3/2GVC3FHJytdUlUZ9d5ePsuNX6aOADy+7naF0CjaVwNS87ayBOZxdoTKWrk53j5MdUQg2h//vGr7NNGTtjVCa+QutfzrNZOuLklmR5Zs5ytqErDI4P+xCNJRGwP4CCjxwrBHxta7jel7bViLD0tKLYjAcw6RqGRFk78Y9pD7oEvRGXAQ/Ws25Nl5+/p7B1WGLpXRs9Rer5sA9Jarg7gcPAY78PHhW8aik0uufIM8VDs+aZV2TaCiDArabfWcr9ORidSqTuMKx3r3LL2+gybWM3VuAz1QZhvA+Vq2ICs43TjDWHfiqP5PJ0kYiFpHrw3T4N1XXImOtkFyC7gZvMPfSekoWEvwHUa8g9Fer7TL8KcGGmbURczaFHRVh2gu7hgGet++541g778/P2t/Xv6WnevVbTYQUjIlWrTUjqltdVZo9x/cqmh0FCKJM0+oxf4x9lbSaWk1ocK1pNY+MqkWeS4qCSdtKwvT1YhEAIJo9WbhvJIQULEQBz9idoXBkqR8EmnidrJSvTLlTaSjemWMdpECp+HZmK7aO7zLCV7dFKU6pU5x9KzLK0x8nsArHBM8TWdoWb8NhADEiB5o8kfDla7EfYdmqxCa9mMjY09mLq3oFk+VzWzOTawgxZ0LI3WZhSh/k0UIglt4Zgbi4ThpNawUyIPKd1LbLihWH9n5DGFMNzXCAOcV5Y/oTYtRSKR6OkX+RknPTzNJkeaRL68ctfupykR6hqcBySmI+dExS/itbDRfw3EIvQhThXFk6+RlYUhDgHCh8yNKp0NitFUUgHtpIQ94//ZP70T6hIiqy+JQmSRFXv6WM9A2sgSS54nLDsfQA3kvAKuiw7ckzz3g1ZMc+dHjOuSC9yG6QJqjY7eAzxVOSa9Orq3jQzRxvYJihSjIVHK28ocSFLXpdesPkGAV9W6PLkoU8hQ3aEYq4jIEdUwOiPEtOvNWJsex/p4GCI80cJuAtxVMhTo4s9uFRblSA1yuMmpuSiz8BDapCo64jg2kSPsZiflFoms1kKhHw61R7G08L9MGhGKDwXFiQCr/d4y2V4sz1pFnbm7ulJuwfvzBjmzM7Qbw8sgyRJxdwMkyaVLxbxot1vwHliCIPugSwYTrSh/iAIXMY4Au050oVMkmWw+HpFKl8qYFHUX4D0zT1HTzCOor9tAwQsqmqOzgqfncHrZd7b/tFwNxz+dSTpnfCwmynfby/XVkULdImMjz/hvprHHaGUeLwPeKI+ulQI5Wb9RvK925VNO5APuZzvhYkWfLE8aWAq6Awpkxur1zM5TBktSsLksgy6WCCSr5b5y0WGmiLVEmTnSlznX5tDeGWrZfoKobGmUBmF6lwe3vm4TQoCf56dIt/b/ogN++LO/sQuG7eVg5V+woLDN3lBwQH/ZYj58GVQGxDlj4m7GB9jiom/CYblcedYfIU4IW46LkkhAbKPiNNMEwBYt7Hd79gZHhViGtGN7+DDBKZc+U+5g2vTsiL2p0zY1ozeTjNkbU3eFj5pU2PWYlRg4RWBwZGaZ4dVjV6LVX0GC6u6lyPywCp2AOKK0s0jey9i2uVcOJE4TYRf4y0lqKouf6u63rIARkZdqGdPmRL7pUK/KFURJAnJ9n1DDCBOg5FXihr1eV4V9uphKcpA8YOpVS4exXsT086jUtRPyCuRld15rUC5OTNtcaauwVzXdwDiSjQ72/A5z4L7sN2TJBfC0Y76K21U5Vyfuf7xCwR030oy0FUk/g/H8FXMmIvqGFD6ef//5ZUcr6u3Xt46/KmmuXfWlbenUkZpV/jz+CK/ISfULh0NO7bnMj/CdgmN/jZuiRhrEFf1peQ5VvOLivgjVqu8vUeWzXTB3sw3zW9BWm+wLZwEjyiZXCDS22O5ZlWB3RYz6DIu3IbLZEdQuRGoJC+FigQGMG0LU2FOlelyeuWZWCHytZYHFYagHqNhvpds/vp+T+k8gowhU/uaOYqMXDJfzhUobS3pamzMJ7wwdA+Tnc/PKg1X7+fFFIxOnHGCo37b0VATg63iWvVFI/HZQwG96lP9hw39h8Gy1bb8Dw5CQ9hbX23nMjVG3zDLjtcu1cBvG9c3GIKZMYuCgtIH74xwozUuz0KUoDVs2Lj+QCaKwvw1CJo+9GqEE6XI9mswtvw/l/CC44eFsFFujFKb08MG2+drOnleH7dTreZ1en1dPI2mi+vxcjs0Gl6Xz9fJU9v5HoZMQfMlJ1O9ErmHlpzsocsUVB+fT/VJFR66Qpzh4yQ5UlKSHD5OhsSTiugUblgTElT2BIF4UhYUsmZDpxDuSeNSCJjKHllLF+VzLbNPWpm26bjFpRHKXTIL2Xc1DGGFw62IMPABZxrv6oTIfoD0G8bX0L9Ejx5R2Y/gor78KZXZjareCWb3VAdgV4I1jmNMSGBjbEvgWiJiGVqIQrBRKDYCBUIDLASUJuDDXtzkEjB8pcx9E+Ni1efK2ZGXPSyHfAkfsYEgebKkpK3NlrQ9Uoxgk25s/Vw010WXSukuLo+ePeoueq9sukxKy+ZxY8OQ7F6HUVwzCmXmsc6THFXCBcWNy64eHPkpTihMrw51ERDOA3/WIfiTtL8guoOsjKT4vIHTxZrb8ofKTQ+Ba1pRldWDe4UFwkKUxX3ovZBNSNfygkTaLhWcPNNgfGnh2F7ME4JPaRxs0yv0imzbJGx7+/jvOYXOVGQlE+KwgVMJyC3KeXwCfPwJ4vT7VuCy9FwS8GRjblUb+7WlfbUpodxfnfyOeTqGpxBxmCeYXIWUdjaeBjGDCHH2gtPvFOBpyMd+HIPnjI/hJ789Q54BGytTCioVop64PjtBvpRNhMn36wKOPSEltqFCMCB6ECJLzbFx2Ul4VU+ammvhgtHHJOYTJabarApgDgbuPpa3e4euKneuCgz3zh6vniAyQ+Wy6EXsfHeKWJ19redK4ZWi/H1oshPa6L2Yi3jpZHkJcP5+1+8TX6N9T0aslqqDVUBpTNZptVH+pDJ30yh/9eeeWhjNDTZa4sdiUhQybvwm5v2bFAR4piZu+ScA9myY+OmbCbDLs2nicuFEf0t33WQ30FhS7AymVtK7zIAndJUOwXStTkBk0t9qLWmat9aMuxoaVXuXrkc/x2Ceo1H/YjD/gkMW3I7FM1D4tLw0yGK0p0esWXwFihjjlgYaTXawqRZdP0WfVLBWmSJkCWAwQkjklyTzVQmckirhcxLFaiB8GdmKYZp2oUPR2Vjs3wgmu7pu+wowecKbCCxld/dmVwHAHR+28ptyIJDRFyhXcD3wX4y3VBDL08lE46Mkx/J1ctBgI58hRedQ/AHkaN8f4eiLEQR4hrtvafK+jwNiv0ePqu7FQfqZxS9bF651XkrJ70+zblbyFfECx0Us6Z1ZyHigv+y8fhYOnFVvLWOyKs8ZvtqR4z4yTml9AGLPzfOVQxJreQEk9BvBqptftxgUw9CL6qmC4adSpsUtT4qD8A+Mjz7QyrIWSaO4nRBn7Tldk2B4cF/HHxcSSaNRN87PBHhpEDAMCQkOJZYw4a3Tl2JAEvxadNLAm4aAxCUsRMLeNAX3wXUAe70+v0A/dxowiN3P9hmfL2EZnxMRgc/QwCccg2Fy8FRiFGPwzHno1oWVIQZPY76QgnuZkjNHgpJjQUlGUB4+CspB7G9C0LpPjZdBy5qgZV3QsiloWZt5SpgoH+0ryCDcLowauoUhgpvCrSx4DJxaRRZqOg+nIjUrpi4wmmihhVimkUgc/h8z+zlrST7H5R96jvMvxim4ZbuvA6YmKsUnp6aWF8/T9FhDKnZh1NCNCqGsMTjl1ChYVkM67sKooVsQQsu6eST3VLoILKZcxshOFH69gzMkyqHJ7Q/rD/AsIhwMh8LhcCQcDcfC8XCCk4utHbzpcjcArZeaVUAqHNn74bSUhYEpWo7DZ7R2n1+8LK7CmGUdWnq6/mxYNMxnYULvsPBdCj6FT5SFMsoXlseiIlRQVZ87d4EawEPbVixtrLG3qbGSTaM1WJrWnpyL5Ugc2BC/VbU+sker1z9dk25rSSWz2DdgKQtb1SgUzNdg2Ih3wrqPf88BPf7/ft2jRPV3YF0seqT84+5ljicrXqxZMy2lFiqTtnHJJJexMEsRHMjFcZgSGqgQ/3oVnES7UzTTR2sF/qVsZK6hqtZtUBOQaUJj0pWGShEyO3o6/8vf8xfQbSPNBhIGLKiMv1+xI8UAyvB7fQLrv+lfrylZ6I2LN/AD6H8PoPVbvQwcewSY+bt80oMlp3QAfRbQijh4/ESnxveUEbq+7Flsl6ABuHS/gLZxzoNBvV55KJqeQZqOxZDfpn7OjeSUvG2gWX+3Q+0hQnV83PLC/HrVFKZ6MDUYd71A0Na18yNeA3mQwRcqE9lEDHJAtARpTSyy/blDWyiVtNzA4B8gZ9eVsp+Q3YOFd5W58PAmt7fLysi5OMgtoO5soxzIkQy62XufW+Z4lDeSmQ2ZsRU/mBqMuXsN3ptLPqRG1hwFPmirdkarNzevcArul3lKUBFuSQGWIa6ewjgTPwB88SFCDAbQiic3ESZ4C1biKzkmheiojwkC7b8UeKHr3MZHjUrhzrSi6v1R+lEk8C7z7vsG9E7sSjcdiIM6j5/R4CnjmS7Dv/i1OdLX10jUTFq5JkjJVhPR6shyfjt3IpOqXtn8ciVKimdcBB0L7qYX7Oh27s80eAbdLzhvrGH25N70jrnFQnmrPjXzk9sTsLLGzVI2Yzm/f8pY1bs2BvPXRw5OT2w6zrvwxxwstoI7nK8/60ggb/73/x7kY0RzQrpETw5AM8mYg6TpyqjuJJG9Iw+Nb9rBIh+5T8ixjcJj20Xh6BJ7REGsy0QBJHUBhOKyCPv9Xv/+5e6q4f6Mi7JL4cRM81YGUUNPgwdeg776+ehc3Yl9XBNeA2Hz1IWfJwQvgQVQVuvmovUeSz53CBgN/n1YNjqNn/Yfk020A3z0FzIBXx6vW657pPu5/zuGgNFhgID6X+Z9F/3vL/rDuZ+7/inORtHsa62Wdacfs49WEnC1Y/tj31LALWa/cgY8IImxhu6E0i9TwVWxn6GGyspzT/MPsaDmzQNzep2GY6vv7QfMQzBy6IbHP+6968guXLbFoKAnCiVoP8yk+Wsl+UTgQBypXqkCxMhsT8Cq2p8sRoTiFYym9P/lpiJGnfbDr2frT1H1QhoKPfsOMnqRsZwTCdMPAUoYvU7nEdl7REmJfUIWcTfkc11fXr7HlqI/5zBGvT5stltoZvkK9rLdw0t7rS2/4Ff/gucSgZ0ies6vLPewaCdu41tL5u5Tnu9nFq0+BzGf5WhnDxzK9j0FyAF/IvDsK3wjPR6UEE2EAfvnjf3SYXnWDQ3wGarEzwy40EMaYzgBQWAJxsAHMWghDKyObeLJbTvNnCDGgShQFRUxAbzgaiXy4Kyw79ZcCk+POV77ie9BpqL5cK3P8di1Bdu+w2Hu7as522kOAd4Sa6VoBWbtCc12qAq33YI5ATtoFtIj7brHVi1vaNsZCQ+efm3xePq004tRwJrciBHVlnQQQSdiDwL9DQKsqsRrqPuYvzig3x5DUJOE55GXS7hqYuvgUc8jnbXrbHDlqbUVg1ep+SzCldrKCIzCBME/wUVAWIqcZC3nfj2I3zhwuTsQePQ4z1dlMuDGlBfS4HX/lcDRcNJMBwJOO+4t/t9An6Nd84Kl4Sp4G86AO+Gpo74HshjgKzjffR48Dde7n12/Z0AmAPSvAWsAk4HjyoVHoIsc2G5Lli2xuO04uC9yIuaC8O9uNOvFPGBza3DxyyjnzcqxFm39MIFANmIMuiAkTEDjGKghPwECAsY7OxzSsQA8UPJxE2KXqwnjZHgTIaKlTTQe3jWRjGU10bmIb+JxM7RJQEZ9hB5DkhdBAONQk/Ta+YsiSyhgI4vNMMsi48yxwDzzrU44cpEnzIAF/mjLLBWrav6VVppRlBtt/kUtFTmrLcfxouli2T5tjqXmCrgcp1DqqC2zGefphY8mqYqoPVJjeelVFsiq5TypOd6Mo7hZyXs1XPyB7m2MoQJ5F1UTV1YZKtimjg1Wmu/IOVmblpZ9ZeaQa4nhq3qZheaYNV4MtMZqqWXmXL6czTJJz7Mg+8RrzKQ2yzJLaERZU7KaU7waU9bMGv8bsoVB//2Tc+sETq7/qbMRYEkvwvDMTNfNcsMelqzMZq2DjTmee+kVW3bsObQASr32xttqlOm5nCpwP/U8H+110y3OerhwrVO5tp+Ume8zT168+ejiK8QCEgs9vcTpuuKwrKtThOVmtK0QWQXymb9Yba11LYQ1LYLoFte3/EZYb6QNNtlsozO2uG2UXqONMVaaccbbKlacbSaYaJLJuuWZosQDJ2XEAFGtTcuwVmWntKWIVU3Wgzh/iHmIjwSGGCpchEhRouvaDqLAd/8bqG8bhfAqo42R+fb5uTefKZlraM5ROOuRFFx0Qv6xjEPgjruCsHFMNZ2fAI89cc99WbJdcVWRYiSKEkuqZNul2yEhR9lM0y5RIUacSHIoZ3j69MshZ87MfjOcFxiXb8+8Mdc+94WvSCyRyuQKpUqt0Wbq9AajyWyx2uyOLGe2y+3x+nJy/Xn5BYVFxSWl2x0pTMNz0OEZ/KlGhUq1ZTCLOcxjQfBvF5KVpGNmyyyXkhuzo6msmVqYG5f3h6dGQkHH/uxFBwPEcmbf5fHeCDlvQBd/XntFaUfIZpIH3tJRdvFU+sqqqWfiN1ll2r1fyd1U3H+Lv7ErEX/9Vjrfndl/tspa9D7hmeT5gTxBbZ69yp6H5IVDnsFeHtnLk8gzxNM7jBPkgUAQsBfQUEAgCEdAEPA5QcDW9F2BW6HpWe3d4HfR19Bd9UWA6CH6Z+rmZ7/QqzO/xy3P85+h+yOXZtH/eJULX5A2F74lbEZ/hhIr9j3uay3Ox6O2CoXsUTkn0zd5lWXXd91UkI7YFdvdzsc7/ob8T23Vk38bVucoc2Uyee3wErGb7zyhef0X/HJpP5Vg0s3+m6cSxYb+4EXpxVpvGk1lsCftvjnfl2172ezhF6QlhQ/VRLb0vWjpMhH3em641bf63ptq53n+xg6DSice1534CnsnvFybCx3y0Oa2XQdgFGPt+ekbKmu9nV6s9VlXOvG4rsRdPznn2NdOmDf4Asd5r40kN5285vRH99vt4TX304czkRNnmEI3ANtFoKOwxlc/89psomdvRzOre2e06ZE92N6AHlYHDun6mY3rV4wGQn49OBEZrWwV/KmSy33u2w2XpwCrxFp+m3YGxt53+sdaTuFYwvlg1ALSR/52CkYgLSB1JOK8PRxNHibKHxp60qCeOKDz+nVun57Qq3N6Stg9D5yubvSoDp3RKejSaVd1qhMopeS7Ha2V87veuHLpOvv3eNLBrrbiWT8ZPVF3RE8aDqOtrkb5Oo2qBjXaqZM+oBv0Q/obPT7E9ro9qgzaouKgEMU6RO2Gy/7STmyGYGgC/nUSwWiHLLyAP9Qhj0G/g5zwwAZ8CF8BL9elKFcnUckgRjtxkgdkg3xIfmMKOY7oAI4xHpv40ooMBa0boaAlL61Y+LnVE24KbDluCX8LC9H4SqyB+Nz45NkzuHIStF6GY19zAFdOjAYh+nKsQbnnRqAIQ4Y+pJgqwdAdlQ1DRF+A02S8OTcMnSJxICgEKPI8AAAA) format(woff2)}</style>' +
        '<div style="position:relative;display:flex;align-items:flex-start;white-space:nowrap">' +
        '<div style="font-family:MontsKart,serif;font-size:2.25rem;font-weight:900;font-style:italic;letter-spacing:-1.05px;color:#d31d24;line-height:0.85;white-space:nowrap">formul</div>' +
        '<svg id="fk-logo" width="21" viewBox="0 0 100 40" xmlns="http://www.w3.org/2000/svg" style="position:absolute;right:8px;top:0.5px;height:8.4px;display:block;overflow:visible;z-index:1"><path d="M15 10 L95 10" fill="none" stroke="#f29222" stroke-width="14" stroke-linecap="round"/><path d="M14 29 L94 29" fill="none" stroke="#f29222" stroke-width="14" stroke-linecap="round"/></svg>' +
        '</div>' +
        '<div style="font-family:MontsKart,serif;font-size:0.74rem;font-weight:900;font-style:italic;letter-spacing:-0.4px;margin-top:2px;margin-right:14px;color:#1a1a1a;white-space:nowrap">kurs merkezi</div>' +
        '</div></div>' +
        '<span style="' + durumStil + '">' + esc(v.durum) + "</span>" +
      "</div>" +
      '<div style="border-bottom:1px solid #f1f5f9;margin:16px 0"></div>' +
      '<div style="background:#f8fafc;border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:14px">' +
        '<div><div style="' + etiketStil + '">Değerli Öğrencimiz</div><div style="font-size:20px;font-weight:800;color:#0f172a">' + esc(v.ad) + "</div></div>" +
        '<div style="text-align:right"><div style="' + etiketStil + '">🏫 SINIF</div><div style="font-size:13px;font-weight:800;color:#4338ca;background:#eef2ff;display:inline-block;padding:3px 10px;border-radius:99px">' + esc(v.sinif) + "</div></div>" +
      "</div>" +
      '<div style="display:flex;gap:12px;margin-top:12px">' +
        kutu("#f0f4fa", "#6366f1", "📅 TARİH", v.tarih) +
        kutu("#fff8f2", "#f59e0b", "⏰ SAAT", v.saatKisa) +
      "</div>" +
      '<div style="display:flex;gap:12px;margin-top:12px">' +
        kutu("#eff9f7", "#14b8a6", "📚 DERS", v.ders) +
        kutu("#f9f5fc", "#8b5cf6", "📝 KONU", v.konu || "") +
      "</div>" +
      '<div style="margin-top:12px">' +
        kutu("#f8fafc", "#94a3b8", "👤 ÖĞRETMEN", v.ogr) +
      "</div>" +
      /* D49-LOGO-FOOTER: D30 not şeridi cümlelere bölündü (6 ayrı display:block blok) — imza satırında
         ince ayraç (hairline) + harf aralığı. METİN BİREBİR: kelime ekleme/çıkarma YOK, yeni emoji YOK, • YOK. */
      '<div style="margin-top:14px;border-top:1px solid #e2e8f0;padding-top:10px;color:#64748b;font-size:10.5px;line-height:1.6;text-align:left">' +
        '<span style="display:block">Bu dersler, eksiklerini tamamlaman ve hedeflerine biraz daha yaklaşman için planlandı.</span>' +
        '<span style="display:block">Ders saatinden birkaç dakika önce hazır olman yeterli.</span>' +
        '<span style="display:block">Anlamadığın veya zorlandığın konuları öğretmeninle paylaşmayı unutma.</span>' +
        '<span style="display:block">Sen çalışmaya devam et, biz de bu süreçte yanında olalım.</span>' +
        '<span style="display:block">Güzel çalışmalar, başarılar dileriz.</span>' +
        '<span style="display:block;margin-top:7px;padding-top:7px;border-top:1px solid #e2e8f0;letter-spacing:0.55px;color:#94a3b8">— FORMÜL KURS REHBERLİK SERVİSİ</span>' +
      '</div>' +
      /* DÖNGÜ-16: öğrenci kartı footer KALDIRILDI (öğretmen kartlarındaki footer korunur) · DÖNGÜ-30: not şeridi eklendi */
    "</div>" +
  "</div>";
}
/* DERS-KARTI-YAMASI-V2: güvenli bağlam + tek indirme.
   - window.isSecureContext === false (file://): canShare/pano denenmez, DOĞRUDAN iner.
   - localhost/https: canShare true → share(); share() REJECT olursa zaten indirme tamamlanmıştır (tekrar inmez).
   - pano izni reddedilirse: catch → indir yolu sürer. "Her durumda PNG iner" garantisi: toBlob null olursa
     tek hata yolu dışında indirme bitmeden akış kapanmaz. */
/* D53-SVG-RASTER: html2canvas klonunda (onclone) inline SVG yerine TEMİZ standalone data-URI img.
   SEBEP (kanıtlı): D52'den sonra indirilen GERÇEK PNG'de turuncu çizgi yine yok. Statik cizgi-tani.html'de
   A–E bloklarının HEPSİ tarayıcıda görünüyor (inline SVG boyanıyor, koordinat V1 = right 8 / top 0.5 doğru)
   ⇒ kusur html2canvas'ın inline SVG'yi data:image/svg+xml'e SERİLEŞTİRME adımında. Klonda YALNIZ
   svg#fk-logo hedeflenir ve konum stili AYNEN taşınan bir img ile değiştirilir; kaynak SVG zaten TEMİZ
   standalone (açık width/height attribute + viewBox + iki path) olduğu için serileştirme adımı devre dışı kalır.
   DEĞİŞMEZ: path/viewBox/stroke #f29222/stroke-width 14/linecap round/width 21/right 8/top 0.5/0.2647,
   footer, D46 emojileri, alt yazı 2px; html2canvas option'ları ve akış (scale/callback) DEĞİŞMEDİ. */
var FK_LOGO_RASTER_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="21" height="8.4" viewBox="0 0 100 40"><path d="M15 10 L95 10" fill="none" stroke="#f29222" stroke-width="14" stroke-linecap="round"/><path d="M14 29 L94 29" fill="none" stroke="#f29222" stroke-width="14" stroke-linecap="round"/></svg>';
function fkLogoRaster(klonDoc) {
  var klon = klonDoc.getElementById("fk-logo");
  if (!klon || !klon.parentNode) { return; }
  var img = klonDoc.createElement("img");
  img.setAttribute("alt", "");
  img.setAttribute("src", "data:image/svg+xml;charset=utf-8," + encodeURIComponent(FK_LOGO_RASTER_SVG));
  /* Konum stili klondaki SVG'den AYNEN alınır (yedek: kart SVG'sinin kendi style'ı) — koordinat TEK kaynaktan. */
  img.setAttribute("style", klon.getAttribute("style") || "position:absolute;right:8px;top:0.5px;height:8.4px;display:block;overflow:visible;z-index:1");
  klon.parentNode.replaceChild(img, klon);
}


/* PNG-KART-TEK-HAT: gizli konteyner + pano/paylaş/indir teslimi TEK kaynaktan.
   Üç kart akışı (birebir ders, öğretmen ders, öğretmen günlük) bu yardımcıları kullanır;
   kart başına kopyalanan ~35 satır kaldırıldı. */
function kartPngKonteyner(html) {
  var el = document.getElementById("dersKartiRapor");
  if (!el) {
    el = document.createElement("div");
    el.id = "dersKartiRapor";
    el.style.position = "fixed"; el.style.left = "-9999px"; el.style.top = "0";
    document.body.appendChild(el);
  }
  el.innerHTML = html;
  return el;
}
function kartPngTemizle() {
  var rapor = document.getElementById("dersKartiRapor");
  if (rapor) { rapor.innerHTML = ""; }
}
/* Blobu teslim et: pano → (seçenek açıksa) paylaş → her durumda PNG indir.
   bitir() TEK kez çalışır (dersKartiIndirildi kilidi). */
function kartPngTeslim(blob, ad, sec) {
  if (!blob) { toast("Görsel oluşturulamadı.", "hata"); return; }
  var s = sec || {};
  var guvendemi = !(typeof window.isSecureContext === "boolean" && window.isSecureContext === false);
  var adim = { pano: false };
  var bitir = function () {
    if (dersKartiIndirildi) { return; }
    dersKartiIndirildi = true;
    var aEl = document.createElement("a");
    aEl.download = ad; aEl.href = URL.createObjectURL(blob);
    document.body.appendChild(aEl); aEl.click(); aEl.remove();
    setTimeout(function () { URL.revokeObjectURL(aEl.href); }, 500);
    var dosya = new File([blob], ad, { type: "image/png" });
    if (guvendemi && s.paylas && navigator.canShare && navigator.canShare({ files: [dosya] })) {
      navigator.share({ files: [dosya], title: "Ders Kartı" }).catch(function () {});
      adim.paylas = true;
    }
    toast(s.mesaj ? s.mesaj(adim, ad) : ("Kart hazır: indirildi (" + ad + ")."), "basarili");
  };
  /* DERS-KARTI-YAMASI-V2: file:// → pano denenmez; izin reddi → catch indir yoluyla biter */
  if (guvendemi && navigator.clipboard && window.ClipboardItem) {
    try {
      navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
        .then(function () { adim.pano = true; bitir(); })
        .catch(function () { bitir(); });
      return;
    } catch (e) { /* ClipboardItem desteklenmiyor — indir yolu */ }
  }
  bitir();
}

var dersKartiIndirildi = false;
function dersKartiAc(dersId) {
  var d = DB.dersler.find(function (x) { return x.id === dersId; });
  if (!d) { toast("Ders bulunamadı.", "hata"); return; }
  if (!dersKartiUygun(d)) { toast("Ders Kartı yalnız aktif tek öğrencili birebir ders için üretilir.", "uyari"); return; }
  /* DERS-KARTI-GIZLILIK: kart yalnız bu dersin öğrencisinin bilgisini taşır; başka öğrenci adı/telefonu YOK.
     ALCI: mevcut alıcı seçicisi yeniden KULLANILIR — kart görseli TELEFON İÇERMEZ; telefon yoksa paylaşılmaz. */
  var a = waAliciBilgisi(d.ogrenciId || "", waAliciTipi);
  if (!a.varMi) { toast(a.etiket + " telefonu kayitli degil", "uyari"); return; }
  if (!window.html2canvas) {
    __libYukle("html2canvas").then(function () { dersKartiAc(dersId); }).catch(function () { toast("Görsel motoru (html2canvas) yüklenemedi. İnternet bağlantısını kontrol edip sayfayı yenileyin.", "hata"); });
    return;
  }
  /* DERS-KARTI-YAMASI-V2: file:// (isSecureContext=false) → canShare/ClipboardItem güvenilir DEĞİL; yalnız indir. */
  var el = kartPngKonteyner(dersKartiHTML(d));
  function dosyaAdi() {
    /* GIZLILIK: dosya adında TELEFON YOK — yalnız öğrenci adı + tarih */
    var v = dersKartiVeri(d);
    return "ders-karti-" + trSlug(v.ad) + "-" + d.tarih + ".png";
  }
  document.fonts.ready.then(function () {
  return html2canvas(el, { scale: 2, backgroundColor: "#f4f6fa", useCORS: false, allowTaint: false, foreignObjectRendering: false, logging: false, onclone: fkLogoRaster });
  })
    .then(function (canvas) {
      canvas.toBlob(function (blob) {
        kartPngTeslim(blob, dosyaAdi(), {
          paylas: true,
          mesaj: function (adim, ad) {
            if (!adim.pano && !adim.paylas) {
              return "Kart hazır: indirildi (" + ad + "). WhatsApp'ta dosyayı sürükleyin ya da indirdikten sonra pano kopyalama denenmedi.";
            }
            return "Kart hazır: panoya kopyalandı + indirildi. WhatsApp'ta Ctrl+V ile yapıştır veya dosyayı sürükle.";
          }
        });
      }, "image/png");
    })
    .catch(function () { toast("Görsel oluşturulamadı.", "hata"); })
    .finally(kartPngTemizle);
}


/* OGRT-KART-YAMASI: öğretmen modu GÜNLÜK birebir ders görseli (öğrenci hattının aynısı, öğretmen akışı).
   - Öğrenci modu (dersKartiVeri/HTML/Ac/BtnHTML) BİREBİR korunur; çağrıları/metinleri/dosya adı değişmez.
   - Sınıf kaynağı yalnız DB.ogrenciler[].sinif (boş → "Sınıf belirtilmemiş"); sinifProg/avail/ekDers KULLANILMAZ.
   - HARIC (buton çizilmez, akış girmez): grup (>1 öğrenci), Sınıf Dersi (öğrenci boş), Ek Ders, iptal — dersKartiUygun dışlar.
   - Görselde TELEFON YOK (ne öğrenci ne öğretmen); dosya adında telefon yok.
   - WA hedefi "ogretmen" YALNIZ bu akışta okunur; öğretmen tel yoksa PNG yine iner.
   - Bu özellik VERİ DEĞİŞTİRMEZ: saveDB/localStorage yazımı YOK. */
function dersKartiOgrtVeri(d) {
  var v = dersKartiVeri(d);
  return { ogrAd: v.ogr, ad: v.ad, sinif: v.sinif || "Sınıf belirtilmemiş", ders: v.ders, konu: v.konu || "", saat: v.saat, tarih: v.tarih, durum: d.durum === "tamamlandi" ? "Yapıldı" : "Planlandı" };
}
function dersKartiOgrtHTML(d) {
  var v = dersKartiOgrtVeri(d);
  function satir(b, x) { return '<div style="display:flex;gap:10px;font-size:14px;color:#334155;padding:5px 0"><span style="width:110px;font-size:10px;font-weight:800;letter-spacing:.06em;color:#94a3b8;padding-top:3px">' + b + "</span><span style=\"font-weight:600\">" + esc(x) + "</span></div>"; }
  return '<div id="dersKartiGovde" style="width:640px;background:#fff;font-family:Inter,system-ui,sans-serif;padding:34px 40px;border-radius:0">' +
    '<div style="display:flex;justify-content:space-between;align-items:center">' +
      '<div style="display:flex;gap:12px;align-items:center"><div style="width:40px;height:40px;border-radius:13px;background:#14b8a6;color:#fff;display:flex;align-items:center;justify-content:center;font-size:19px">🎓</div><div><div style="font-size:15px;font-weight:800;color:#0f172a">YKS Birebir Takip</div><div style="font-size:10px;color:#94a3b8;margin-top:2px">Günlük Ders Programı</div></div></div>' +
      '<span style="background:' + (d.durum === "tamamlandi" ? "#d1fae5;color:#047857" : "#e0f2fe;color:#0369a1") + ';font-size:11px;font-weight:800;padding:4px 12px;border-radius:99px">' + esc(v.durum) + "</span>" +
    "</div>" +
    '<div style="border-bottom:2px solid #e2e8f0;margin:16px 0"></div>' +
    '<div style="font-size:22px;font-weight:800;color:#0f172a">' + esc(v.ogrAd) + "</div>" +
    satir("SAAT", v.saat) + satir("ÖĞRENCİ", v.ad) + satir("SINIF", v.sinif) +
    satir("DERS", v.ders) + satir("KONU", v.konu) + satir("TARİH", v.tarih) +
    '<div style="border-bottom:1px solid #f1f5f9;margin:14px 0"></div>' +
    '<div style="font-size:9.5px;color:#94a3b8">Bu kart YKS Birebir Takip tarafından oluşturuldu · ' + esc(pencereAdi()) + "</div>" +
  "</div>";
}
function dersKartiOgrtAc(dersId) {
  var d = DB.dersler.find(function (x) { return x.id === dersId; });
  if (!d) { toast("Ders bulunamadı.", "hata"); return; }
  if (!dersKartiUygun(d)) { toast("Görsel yalnız aktif tek öğrencili birebir ders için üretilir.", "uyari"); return; }
  if (!d.tarih) { toast("Ders tarihi bilinmiyor; görsel üretilmedi.", "uyari"); return; }
  if (!window.html2canvas) {
    __libYukle("html2canvas").then(function () { dersKartiOgrtAc(dersId); }).catch(function () { toast("Görsel motoru (html2canvas) yüklenemedi. İnternet bağlantısını kontrol edip sayfayı yenileyin.", "hata"); });
    return;
  }
  /* OGRT-KART: WA hedefi (ogretmen) yalnız bu akışta okunur — ogrenci/anne/baba yolları birebir korunur.
     Öğretmen tel yoksa: otomatik alıcı/WA hedefi EKLENMEZ, öğrenci telefonuna fallback YASAK; PNG yine iner. */
  var a = waAliciBilgisi(d.ogretmenId || "", "ogretmen");
  var el = kartPngKonteyner(dersKartiOgrtHTML(d));
  function dosyaAdi() {
    /* GIZLILIK: dosya adında TELEFON YOK — öğretmen adı + tarih */
    var v = dersKartiOgrtVeri(d);
    return "ders-karti-ogretmen-" + trSlug(v.ogrAd) + "-" + d.tarih + ".png";
  }
  html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false })
    .then(function (canvas) {
      canvas.toBlob(function (blob) {
        kartPngTeslim(blob, dosyaAdi(), {
          paylas: !!(a && a.varMi),
          mesaj: function (adim, ad) {
            if (!adim.pano && !adim.paylas) {
              return (a && a.varMi) ? ("Kart hazır: indirildi (" + ad + ").") : "Öğretmen telefonu kayıtlı değil; görsel indirildi.";
            }
            return "Kart hazır: panoya kopyalandı + indirildi. WhatsApp'ta Ctrl+V ile yapıştır veya dosyayı sürükle.";
          }
        });
      }, "image/png");
    })
    .catch(function () { toast("Görsel oluşturulamadı.", "hata"); })
    .finally(kartPngTemizle);
}

/* OGRT-YATAY-KART: öğretmen günlük program görseli — EKRANDAKİ ÇİZELGEyle birebir YATAY saat şeridi.
   SÖZLEŞME (bu tur): görsel = haftalikOgrtTablo'nun o günkü satırı; hücre içeriği/sırası ekranla aynı;
   hücre markup'ı yeniden yazılmaz: aynı slot modeli (KISA_KOD 1..11), aynı alan kaynakları kullanılır.
   - Ek Ders HARİÇ (ekran ölçütü: l.sinif && !l.ogrenciAd && !l.ogrenciId — gunlukTablo ile aynı).
   - Sınıf dersi: rose kart, içinde YALNIZ sınıf adı (avail.sinif değeri; ders/konu kaynağı yoksa UYDURMA YOK).
   - Birebir: ad · konu (boşsa boş) · öğrencinin sınıfı (boşsa "Sınıf belirtilmemiş"); DERS adı YOK (ekranla aynı).
   - Sıralama KISA_KOD (1..11); ÖĞLE ARASI (mola/K) kolonu ÇİZİLMEZ; boş hücre boş; Kapalı gri "—".
   - Aynı slotta çoklu kayıt ALT ALTA (ezme/birleştirme YOK); çokluysa her iki ögeye "ÇAKIŞMA".
   - Gün anahtarı dowIdx (Pzt=0) — avail.sinif yazarlarıyla (gridTablo/togOgr*) aynı kural; eski getDay() kayması düzeltildi.
   - Rozet: hepsi planlı "Planlandı" · hepsi yapıldı "Yapıldı" · karışık "Kısmen tamamlandı" (sınıf dersi planlı sayılır).
   - TELEFON YOK (görsel + dosya adı); saveDB/localStorage YAZIMI YOK; paylaşım zinciri (canShare → pano → her durumda PNG indir) aynen. */
function ogrtGunlukSatirlar(ogrtId, gunKey) {
  var t = DB.ogretmenler.find(function (x) { return x.id === ogrtId; });
  if (!t || !gunKey) return [];
  var gunNo = dowIdx(gunKey); /* avail.sinif anahtarları Pzt=0 (gridTablo/togOgr yazımıyla aynı) */
  var satirlar = [];
  /* Sınıf dersleri: avail.sinif["gunNo-slot"] = sınıf adı (yalnız string); slot anahtarı günNo ile filtrelenir */
  var avail = (t.avail && t.avail.sinif && typeof t.avail.sinif === "object") ? t.avail.sinif : {};
  Object.keys(avail).forEach(function (k) {
    var p = String(k).split("-");
    if (p.length !== 2) return;
    if (parseInt(p[0], 10) !== gunNo) return;
    var slot = KISA_KOD.filter(function (x) { return x.no === p[1]; })[0];
    if (!slot) return; /* mola (K) ve bilinmeyen slot uydurulmaz */
    var D = DERS[t.brans];
    satirlar.push({ slot: parseInt(p[1], 10), saatYazi: saatEtiket(slot.b), tur: "Sınıf dersi", ogrenci: "—", sinif: String(avail[k] || "—"), ders: (D && D.ad) ? D.ad : "—", konu: "—", durum: "Planlandı", cakisma: false, dersRef: null });
  });
  /* Birebirler: o gün o öğretmenin kayıtları — gunlukTablo ile AYNI tek-kayıt saat haritası
     (harita anahtarı duplicate ezme imkânsız kılar); Ek Ders HARİÇ (ekran ölçütü); grup hariç tutulmaz — TAM program görselidir */
  var saatMap = {};
  aktifDonemKayitlari(DB.dersler).forEach(function (l) {
    if (l.tarih !== gunKey || l.durum === "iptal") return;
    if (l.ogretmenId !== ogrtId && (l.ogretmenAd || "") !== t.ad) return;
    if (!l.saat) return;
    if (l.sinif && !l.ogrenciAd && !l.ogrenciId) return; /* ek ders görselleşmez (ekranla aynı) */
    saatMap[l.saat] = l;
  });
  Object.keys(saatMap).forEach(function (saat) {
    var l = saatMap[saat];
    var slot = KISA_KOD.filter(function (x) { return x.b === saat; })[0] || KISA_KOD.filter(function (x) { return saat >= x.b && saat < x.e; })[0]; /* ksKodOf aralık kuralı */
    if (!slot) return; /* mola/çıkmaz saat uydurulmaz (ekran da göstermez) */
    var o = DB.ogrenciler.find(function (x) { return x.id === l.ogrenciId; });
    var grupUyeler = (typeof grupOgrenciAdlari === "function") ? grupOgrenciAdlari(l) : [];
    var adYazi = grupUyeler.length > 1 ? grupUyeler.join(", ") : (o ? o.ad : (l.ogrenciAd || "—"));
    var D = DERS[l.dersId] || DERS.tur;
    var dersAdi = (D && D.ad) ? D.ad : "";
    var konu = (typeof l.konu === "string" ? l.konu : "").trim();
    /* birebirHucreHTML konu-kurallarıyla AYNI geçerlilik: boş/derse-eşit/sınıfa-eşit/ad-eşit → boş */
    var konuGecerli = konu.length > 0 && konu !== dersAdi && konu !== ((o && o.sinif) || "") && konu !== adYazi;
    satirlar.push({ slot: parseInt(slot.no, 10), saatYazi: saatEtiket(l.saat), tur: "Birebir", ogrenci: adYazi, sinif: (o && o.sinif) ? o.sinif : "Sınıf belirtilmemiş", ders: (D && D.ad) ? D.ad : "—", konu: konuGecerli ? konu : "", durum: l.durum === "tamamlandi" ? "Yapıldı" : "Planlandı", cakisma: false, dersRef: l.id });
  });
  /* Sıralama: slot artan; aynı slot içinde önce sınıf dersi */
  satirlar.sort(function (a, b) { return a.slot - b.slot || (a.tur === b.tur ? 0 : (a.tur === "Sınıf dersi" ? -1 : 1)); });
  /* Çakışma: aynı slotta sınıf dersi + birebir → her ikisine işaret */
  var slotSay = {};
  satirlar.forEach(function (r) { slotSay[r.slot] = (slotSay[r.slot] || 0) + 1; });
  satirlar.forEach(function (r) { if (slotSay[r.slot] > 1) r.cakisma = true; });
  return satirlar;
}
/* Yatay şeridin kolon modeli: KISA_KOD'un 11 slottu (ÖĞLE kolonu yok); her kolon alt-alta öge listesi taşır */
function ogrtGunlukSlotlari(ogrtId, gunKey) {
  var satirlar = ogrtGunlukSatirlar(ogrtId, gunKey);
  return KISA_KOD.map(function (k) {
    return { no: k.no, b: k.b, e: k.e, ogeler: satirlar.filter(function (r) { return r.slot === parseInt(k.no, 10); }) };
  });
}
/* PNG tablosu: ekran hücrelerinin INLINE-STYLED aynası (html2canvas offscreen kopyada runtime
   tailwind üretimine bağımlı olamaz). Renk/boyut eşlemesi — haftalikOgrtTablo ile birebir:
   rose kart = bg-rose-100 #ffe4e6 / border-rose-200 #fecdd3 / text-rose-700 #be123c;
   birebir kart = bg-blue-50 #eff6ff / border-blue-200 #bfdbfe, tamamlandi → emerald-50 #ecfdf5 / emerald-200 #a7f3d0;
   kapalı hücre = bg-slate-100 #f1f5f9 / text-slate-400 #94a3b8; boş hücre boş (+ istek kutusu PNG'ye girmez).
   İÇİNDE YOK: buton, işlem ikonu, draggable/drop, "+ istek", TELEFON. */
function dersKartiOgrtGunlukHTML(ogrtId, gunKey) {
  var t = DB.ogretmenler.find(function (x) { return x.id === ogrtId; });
  var satirlar = ogrtGunlukSatirlar(ogrtId, gunKey);
  var ogrAd = t ? String(t.ad || "") : "";
  var gunNo = dowIdx(gunKey);
  var gunAdlari = ["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
  var gunAdi = gunAdlari[gunNo] || "";
  var brans = t ? DERS[t.brans] : null;
  var tamam = satirlar.filter(function (r) { return r.durum === "Yapıldı"; }).length;
  var rozet = !satirlar.length ? "Planlandı" : (tamam === satirlar.length ? "Yapıldı" : (tamam > 0 ? "Kısmen tamamlandı" : "Planlandı"));
  var rozetBg = rozet === "Yapıldı" ? "#ecfdf5;color:#047857" : rozet === "Kısmen tamamlandı" ? "#fef3c7;color:#b45309" : "#eff6ff;color:#1d4ed8";
  /* DÖNGÜ-17: 3 satırlı başlık (no / b / e — b ve e EŞİT stil) + Mola kolonu (4 ile 5 arası).
     Ekran günlük tablosuyla AYNI GÖRSEL SLOT SIRASI: 1,2,3,4,Mola,5..11 (veri modeli 11 ders slotu kalır). */
  var PNG_SLOTLARI = KISA_KOD.slice(0, 4).concat([{ no: "Mola", b: "12:00", e: "13:00", mola: true }], KISA_KOD.slice(4));
  var saatBaslik = "";
  PNG_SLOTLARI.forEach(function (k) {
    if (k.mola) {
      saatBaslik += '<th style="padding:8px 8px;text-align:center;border-left:1px solid #f1f5f9;min-width:75px;background:#d1fae5">' +
        '<div style="font-size:11px;font-weight:800;color:#047857">' + k.no + "</div>" +
        '<div style="font-size:9px;font-weight:600;color:#059669">' + k.b + "</div>" +
        '<div style="font-size:9px;font-weight:600;color:#059669">' + k.e + "</div></th>";
    } else {
      saatBaslik += '<th style="padding:8px 8px;text-align:center;border-left:1px solid #f1f5f9;min-width:75px">' +
        '<div style="font-size:11px;font-weight:800;color:#475569">' + k.no + "</div>" +
        '<div style="font-size:9px;font-weight:600;color:#94a3b8">' + k.b + "</div>" +
        '<div style="font-size:9px;font-weight:600;color:#94a3b8">' + k.e + "</div></th>";
    }
  });
  var kapaliMi = function (no) { return (t && t.avail && Array.isArray(t.avail.musait)) ? t.avail.musait.indexOf(gunNo + "-" + no) >= 0 : false; };
  var hcreler = "";
  var pngMolaBasildi = false;
  ogrtGunlukSlotlari(ogrtId, gunKey).forEach(function (s) {
    if (!pngMolaBasildi && s.no === "5") { /* DÖNGÜ-17: Mola kolonu — 4 ile 5 arası, ekran günlüğüyle aynı görsel konum; mola hücresi ders/öğrenci/içerik TAŞIMAZ */
      hcreler += '<td style="padding:6px;text-align:center;border-left:1px solid #f1f5f9;background:#ecfdf5;vertical-align:middle">' +
        '<div style="font-size:10px;font-weight:700;color:#059669">Mola</div>' +
        '<div style="font-size:9px;color:#10b981">12:00-13:00</div></td>';
      pngMolaBasildi = true;
    }
    if (kapaliMi(s.no)) { /* haftalik izgara: Kapalı gri "—" */
      hcreler += '<td style="padding:6px;text-align:center;border-left:1px solid #f1f5f9;background:#f1f5f9"><span style="font-size:9px;color:#94a3b8">—</span></td>';
      return;
    }
    if (!s.ogeler.length) { hcreler += '<td style="padding:6px;border-left:1px solid #f1f5f9"></td>'; return; } /* boş hücre boş kalır */
    var ici = "";
    s.ogeler.forEach(function (r) {
      var cakismaRozeti = r.cakisma ? '<span style="display:inline-block;background:#ffe4e6;color:#e11d48;font-size:7.5px;font-weight:800;padding:1px 6px;border-radius:99px;margin-top:2px">ÇAKIŞMA</span>' : "";
      if (r.tur === "Sınıf dersi") {
        /* haftalikOgrtTablo rose kartı: İÇİNDE YALNIZ sınıf adı (UYDURMA YOK) */
        ici += '<div title="Sınıf dersi — kilitli" style="background:#ffe4e6;border:1px solid #fecdd3;border-radius:8px;padding:4px 4px">' +
          '<div style="font-size:8px;font-weight:700;color:#be123c;line-height:1.25">' + esc(r.sinif) + "</div>" + cakismaRozeti + "</div>";
      } else {
        var kayit = DB.dersler.find(function (x) { return x.id === r.dersRef; });
        var o = kayit ? DB.ogrenciler.find(function (x) { return x.id === kayit.ogrenciId; }) : null;
        var kartBg = kayit && kayit.durum === "tamamlandi" ? "#ecfdf5;border:1px solid #a7f3d0" : "#eff6ff;border:1px solid #bfdbfe";
        /* birebir kartı = EKRANDAKİ birebirHucreHTML ile AYNI üç satır: ad · konu · sınıf (ders adı YOK) */
        ici += '<div title="Birebir" style="background:' + kartBg + ';border-radius:8px;padding:4px 4px">' +
          '<div style="font-size:10px;font-weight:700;color:#1e293b;line-height:1.25">' + esc(r.ogrenci) + "</div>" +
          '<div style="font-size:9px;color:#64748b;line-height:1.25">' + esc(r.konu) + "</div>" +
          '<div style="font-size:8px;font-weight:700;color:#94a3b8;line-height:1.25">' + esc(r.sinif) + "</div>" + cakismaRozeti + "</div>";
      }
    });
    hcreler += '<td style="padding:6px;text-align:center;border-left:1px solid #f1f5f9;vertical-align:top">' + ici + "</td>";
  });
  return '<div id="dersKartiGovde" style="width:1060px;background:#fff;font-family:Inter,system-ui,sans-serif;padding:34px 40px;border-radius:0">' +
    '<div style="display:flex;justify-content:space-between;align-items:center">' +
      '<div style="display:flex;gap:12px;align-items:center"><div style="width:40px;height:40px;border-radius:13px;background:#14b8a6;color:#fff;display:flex;align-items:center;justify-content:center;font-size:19px">🎓</div><div><div style="font-size:15px;font-weight:800;color:#0f172a">Formül Kurs</div><div style="font-size:10px;color:#94a3b8;margin-top:2px">Günlük Ders Programı</div></div></div>' +
      '<span style="background:' + rozetBg + ';font-size:11px;font-weight:800;padding:4px 12px;border-radius:99px">' + esc(rozet) + "</span>" +
    "</div>" +
    '<div style="border-bottom:2px solid #e2e8f0;margin:16px 0"></div>' +
    '<div style="font-size:20px;font-weight:800;color:#0f172a">ÖĞRETMEN — ' + esc(ogrAd.toUpperCase()) + "</div>" +
    '<div style="font-size:14px;font-weight:700;color:#334155;margin-top:4px">' + esc((brans && brans.ad) ? brans.ad : "Branş yok") + " · " + esc(gunAdi) + " · " + esc(fmtTR(gunKey)) + "</div>" +
    '<div style="border-bottom:1px solid #f1f5f9;margin:12px 0"></div>' +
    '<table style="width:100%;border-collapse:collapse"><tr style="background:#f8fafc">' +
      '<th style="text-align:left;padding:8px 10px;font-size:10.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em;min-width:100px;border-right:1px solid #f1f5f9">GÜN</th>' + saatBaslik +
    "</tr><tr>" +
      '<td style="padding:8px 10px;border-right:1px solid #f1f5f9;font-size:11.5px;font-weight:700;color:#475569;white-space:nowrap">' + esc(gunAdi) + "</td>" + hcreler +
    "</tr></table>" +
    /* DÖNGÜ-17: öğretmen günlük PNG footer KALDIRILDI */
  "</div>";
}
function dersKartiOgrtGunlukBtnHTML(ogrtId, gunKey) {
  return '<button draggable="false" title="Günlük program görseli (PNG) üret" ' +
    'onmousedown="event.stopPropagation()" onclick="event.stopPropagation();event.preventDefault();dersKartiOgrtGunlukAc(\'' + esc(ogrtId) + '\', \'' + esc(gunKey) + '\')" ' +
    'class="ks-gunluk-kart-btn w-6 h-6 rounded-full text-slate-300 hover:text-teal-600 hover:bg-teal-50 transition-colors"><i class="fa-solid fa-calendar-day text-[11px]"></i></button>';
}
function dersKartiOgrtGunlukAc(ogrtId, gunKey) {
  if (!DB.ogretmenler.find(function (x) { return x.id === ogrtId; })) { toast("Öğretmen bulunamadı.", "hata"); return; }
  if (!gunKey) { toast("Tarih bilinmiyor; görsel üretilmedi.", "uyari"); return; }
  var satirlar = ogrtGunlukSatirlar(ogrtId, gunKey);
  if (!satirlar.length) { toast("Bu gun icin paylasilabilir ders yok.", "uyari"); return; }
  if (!window.html2canvas) {
    __libYukle("html2canvas").then(function () { dersKartiOgrtGunlukAc(ogrtId, gunKey); }).catch(function () { toast("Görsel motoru (html2canvas) yüklenemedi. İnternet bağlantısını kontrol edip sayfayı yenileyin.", "hata"); });
    return;
  }
  /* OGRT-KART: WA hedefi (ogretmen) yalnız bu akışta okunur; öğretmen tel yoksa PNG yine iner (fallback YASAK). */
  var a = waAliciBilgisi(ogrtId, "ogretmen");
  var el = kartPngKonteyner(dersKartiOgrtGunlukHTML(ogrtId, gunKey));
  function dosyaAdi() {
    /* GIZLILIK: dosya adında TELEFON YOK — öğretmen adı + tarih */
    var t = DB.ogretmenler.find(function (x) { return x.id === ogrtId; });
    return "ders-karti-ogretmen-" + trSlug(t && t.ad ? t.ad : "") + "-" + gunKey + ".png";
  }
  html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false })
    .then(function (canvas) {
      canvas.toBlob(function (blob) {
        kartPngTeslim(blob, dosyaAdi(), {
          paylas: !!(a && a.varMi),
          mesaj: function (adim, ad) {
            if (!adim.pano && !adim.paylas) {
              return (a && a.varMi) ? ("Kart hazır: indirildi (" + ad + ").") : "Öğretmen telefonu kayıtlı değil; görsel indirildi.";
            }
            return "Kart hazır: panoya kopyalandı + indirildi. WhatsApp'ta Ctrl+V ile yapıştır veya dosyayı sürükle.";
          }
        });
      }, "image/png");
    })
    .catch(function () { toast("Görsel oluşturulamadı.", "hata"); })
    .finally(kartPngTemizle);
}

/* ================================================================
   AYLIK-VELI-RAPORU: bir öğrencinin seçili aydaki takvimi (katılım
   renkleriyle) + o ayki deneme netleri tek sayfada. PNG mevcut
   pngModal akışını kullanır; PDF için ayrı yazdırma penceresi açılır.
   Veri: ogrenciBirebirKayitlari (aktif dönem + grup üyesi) · DB.denemeler.
   ================================================================ */
function ayRaporAyKey() {
  return String(ui.ayRaporAy || ui.anchor || todayKey()).slice(0, 7);
}
function ayRaporDersleri(ogrenciId, ayKey) {
  return ogrenciBirebirKayitlari(ogrenciId).filter(function (l) {
    return l && String(l.tarih || "").slice(0, 7) === ayKey && dersDurumGorunur(l);
  });
}
function ayRaporHTML(ogrenciId, ayKey) {
  var o = DB.ogrenciler.filter(function (x) { return x.id === ogrenciId; })[0] || null;
  var ad = o ? o.ad : "Öğrenci seçin";
  var dersler = ayRaporDersleri(ogrenciId, ayKey);
  var v = ayGridVerisi(ayKey + "-01", dersler);
  var yapildi = 0, gelmedi = 0, planlandi = 0;
  dersler.forEach(function (l) {
    var d = durumBirlesik(l);
    if (d === "yapildi") yapildi++;
    else if (d === "gelmedi") gelmedi++;
    else planlandi++;
  });
  var isaretli = yapildi + gelmedi;
  var oran = isaretli > 0 ? Math.round((yapildi / isaretli) * 100) : 0;
  var denemeler = (typeof window.__dsOgrenciNetler === "function") ? window.__dsOgrenciNetler(ogrenciId).filter(function (k) {
    return String(k.tarih || "").slice(0, 7) === ayKey;
  }) : [];
  var oz = (typeof window.__dsOgrenciOzet === "function") ? window.__dsOgrenciOzet(ogrenciId) : {};

  function kart(renk, baslik, sayi, alt) {
    return '<div style="background:' + renk + ';border-radius:14px;padding:11px 13px;flex:1"><div style="font-size:9px;font-weight:800;letter-spacing:.06em;color:#64748b">' + baslik.toLocaleUpperCase("tr-TR") + '</div>' +
      '<div style="font-size:23px;font-weight:800;color:#0f172a;line-height:1.15">' + sayi + '</div>' +
      '<div style="font-size:9px;color:#94a3b8;font-weight:600">' + alt + '</div></div>';
  }
  var gunAdlari = ["PZT", "SAL", "ÇAR", "PER", "CUM", "CMT", "PAZ"];
  var takvim = '<table style="width:100%;border-collapse:separate;border-spacing:4px"><tr>' +
    gunAdlari.map(function (g) { return '<td style="text-align:center;font-size:8.5px;font-weight:800;color:#94a3b8;letter-spacing:.05em">' + g + '</td>'; }).join("") + '</tr>';
  for (var i = 0; i < v.hucreler.length; i += 7) {
    takvim += '<tr>';
    for (var j = 0; j < 7; j++) {
      var h = v.hucreler[i + j];
      if (!h) { takvim += '<td style="background:#f8fafc;border-radius:8px;height:44px"></td>'; continue; }
      var bg = "#ffffff", kenar = h.bugun ? "#14b8a6" : "#e2e8f0", metin = "#334155";
      var rozet = "";
      if (h.gelmedi > 0) { bg = "#fff1f2"; kenar = "#fecdd3"; rozet = "#e11d48"; }
      else if (h.dersSayisi > 0 && h.yapildi === h.dersSayisi) { bg = "#ecfdf5"; kenar = "#a7f3d0"; rozet = "#059669"; }
      else if (h.dersSayisi > 0) { bg = "#f0fdfa"; kenar = "#99f6e4"; rozet = "#0f766e"; }
      takvim += '<td style="vertical-align:top;background:' + bg + ';border:1px solid ' + kenar + ';border-radius:8px;height:44px;padding:3px 4px">' +
        '<div style="font-size:9.5px;font-weight:800;color:' + (h.bugun ? "#0f766e" : metin) + '">' + h.gun + '</div>' +
        (h.dersSayisi ? '<div style="font-size:8.5px;font-weight:800;color:' + rozet + '">' + h.yapildi + '/' + h.dersSayisi + '</div>' : '') +
      '</td>';
    }
    takvim += '</tr>';
  }
  takvim += '</table>';

  var denemeSatir = denemeler.length
    ? denemeler.map(function (k) {
        return '<tr style="border-bottom:1px solid #f1f5f9">' +
          '<td style="padding:6px 8px;font-size:10.5px;font-weight:600;color:#334155;white-space:nowrap">' + fmtTR(k.tarih) + '</td>' +
          '<td style="padding:6px 8px;font-size:10.5px;color:#475569">' + esc(k.ad || "—") + '</td>' +
          '<td style="padding:6px 8px"><span style="background:#e2e8f0;color:#334155;font-size:9px;font-weight:800;padding:1px 7px;border-radius:99px">' + esc(String(k.tur || "").toUpperCase()) + '</span></td>' +
          '<td style="padding:6px 8px;text-align:right;font-size:11px;font-weight:800;color:#0f766e">' + k.net + '</td></tr>';
      }).join("")
    : '<tr><td colspan="4" style="padding:14px;text-align:center;color:#94a3b8;font-size:10.5px">Bu ay deneme kaydı yok.</td></tr>';
  function ozSatir(etiket, d) {
    if (!d) return "";
    var deg = d.degisim == null ? "—" : (d.degisim > 0 ? "+" : "") + d.degisim;
    var renk = d.degisim == null ? "#64748b" : d.degisim > 0 ? "#059669" : d.degisim < 0 ? "#e11d48" : "#64748b";
    return '<span style="font-size:10px;font-weight:700;color:#475569;margin-right:14px">' + etiket + ' son 3 ortalama: <b style="color:#0f172a">' + d.ortalama + '</b> · son denemeye göre <b style="color:' + renk + '">' + deg + ' net</b></span>';
  }
  var ozetSatir = (oz && (oz.tyt || oz.ayt))
    ? '<div style="margin-top:6px">' + ozSatir("TYT", oz.tyt) + ozSatir("AYT", oz.ayt) + '</div>'
    : '';
  /* KATILIM-NOTU: ayın devamsız (Gelmedi) derslerinin açıklama notları. */
  var gelmediNotlar = dersler.filter(function (l) { return durumBirlesik(l) === "gelmedi" && katilimNotu(l); });
  var notBolum = gelmediNotlar.length
    ? '<div style="border-bottom:2px solid #e2e8f0;margin:16px 0"></div>' +
      '<div style="font-size:11px;font-weight:800;color:#334155;margin-bottom:4px">Gelmedi Açıklamaları <span style="font-weight:600;color:#94a3b8;font-size:9.5px">(' + gelmediNotlar.length + ' kayıt)</span></div>' +
      gelmediNotlar.map(function (l) {
        return '<div style="font-size:10.5px;color:#334155;padding:3px 0"><b style="color:#be123c">' + esc(fmtTR(l.tarih)) + '</b> · ' + esc(ogrenciDetayDersAd(l.dersId)) + ' — ' + esc(katilimNotu(l)) + '</div>';
      }).join("")
    : "";

  return '<div style="width:900px;background:#fff;font-family:Inter,system-ui,sans-serif;padding:34px 40px">' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-start">' +
      '<div style="display:flex;gap:12px;align-items:center">' +
        '<div style="width:42px;height:42px;border-radius:14px;background:#14b8a6;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px">🎓</div>' +
        '<div><div style="font-size:16px;font-weight:800;color:#0f172a">YKS Birebir Takip</div>' +
        '<div style="font-size:10.5px;color:#94a3b8;margin-top:2px">Aylık Veli Raporu · ders katılımı ve deneme netleri</div></div></div>' +
      '<div style="text-align:right"><div style="font-size:13px;font-weight:800;color:#0f172a">' + esc(ad) + '</div>' +
        '<div style="font-size:10.5px;color:#64748b;margin-top:2px">' + esc((o && o.sinif) ? o.sinif : "Sınıf yok") + '</div>' +
        '<div style="font-size:10.5px;color:#94a3b8;margin-top:1px">' + esc(v.ayAdi + " " + v.yil) + ' · Oluşturulma: ' + fmtTR(todayKey()) + '</div></div></div>' +
    '<div style="border-bottom:2px solid #e2e8f0;margin:18px 0"></div>' +
    '<div style="display:flex;gap:10px">' +
      kart("#e6fffa", "Aylık Ders", dersler.length, "birebir ders kaydı") +
      kart("#ecfdf5", "Yapıldı", yapildi, "katıldı") +
      kart("#fff1f2", "Öğrenci Gelmedi", gelmedi, "katılmadı") +
      kart("#fefcbf", "Katılım Oranı", "%" + oran, isaretli + " işaretli ders") +
    '</div>' +
    '<div style="margin-top:18px;font-size:11px;font-weight:800;color:#334155">' + esc(v.ayAdi + " " + v.yil) + ' Takvimi <span style="font-weight:600;color:#94a3b8;font-size:9.5px">(rozet: yapıldı / toplam · yeşil yapıldı · kırmızı gelmedi)</span></div>' +
    '<div style="margin-top:6px">' + takvim + '</div>' + notBolum +
    '<div style="border-bottom:2px solid #e2e8f0;margin:16px 0"></div>' +
    '<div style="font-size:11px;font-weight:800;color:#334155;margin-bottom:4px">Deneme Sınavları <span style="font-weight:600;color:#94a3b8;font-size:9.5px">(' + denemeler.length + ' kayıt)</span></div>' +
    '<table style="width:100%;border-collapse:collapse"><tr style="background:#f8fafc">' +
      "<th style='text-align:left;padding:6px 8px;font-size:9px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>TARİH</th>" +
      "<th style='text-align:left;padding:6px 8px;font-size:9px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>SINAV ADI</th>" +
      "<th style='text-align:left;padding:6px 8px;font-size:9px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>TÜR</th>" +
      "<th style='text-align:right;padding:6px 8px;font-size:9px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>TOPLAM NET</th>" +
    '</tr>' + denemeSatir + '</table>' + ozetSatir +
    '<div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center">' +
      '<div style="font-size:10px;color:#94a3b8">Bu rapor YKS Birebir Takip programı tarafından oluşturuldu.</div>' +
      '<div style="font-size:10px;color:#94a3b8">Planlandı: ' + planlandi + ' ders · YKS Birebir Takip</div></div>' +
  '</div>';
}
function ayRaporCiz() {
  var bar = $("ayRaporBar");
  if (!bar) return;
  var ayKey = ayRaporAyKey();
  var d = fromKey(ayKey + "-01");
  var ayEtiket = d ? AYLAR[d.getMonth()] + " " + d.getFullYear() : ayKey;
  var siniflar = {};
  DB.ogrenciler.forEach(function (o) { var s = String((o && o.sinif) || "").trim(); if (s) siniflar[s] = 1; });
  var sinifOpt = '<option value="">Tüm sınıflar</option>' + Object.keys(siniflar).sort(function (a, b) { return a.localeCompare(b, "tr"); }).map(function (s) {
    return '<option value="' + esc(s) + '"' + (s === ui.ayRaporSinif ? " selected" : "") + ">" + esc(s) + "</option>";
  }).join("");
  var sinifliOgr = DB.ogrenciler.filter(function (o) {
    return !ui.ayRaporSinif || String((o && o.sinif) || "").trim() === ui.ayRaporSinif;
  });
  if (sinifliOgr.length && !sinifliOgr.some(function (o) { return o.id === ui.ayRaporOgr; })) ui.ayRaporOgr = sinifliOgr[0].id;
  var ogrOpt = sinifliOgr.map(function (o) {
    return '<option value="' + esc(o.id) + '"' + (o.id === ui.ayRaporOgr ? " selected" : "") + '>' + esc(o.ad) + '</option>';
  }).join("");
  bar.innerHTML = '<div class="flex flex-wrap items-center gap-1.5">' +
    '<span class="text-[10.5px] font-extrabold uppercase tracking-wide text-slate-500">Aylık Veli Raporu</span>' +
    '<select onchange="ayRaporSec(\'sinif\', this.value)" aria-label="Sınıf filtresi" class="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-semibold">' + sinifOpt + '</select>' +
    '<select onchange="ayRaporSec(\'ogr\', this.value)" class="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-semibold">' + (ogrOpt || '<option value="">Öğrenci yok</option>') + '</select>' +
    '<button type="button" onclick="ayRaporSec(\'ay\', -1)" title="Önceki ay" class="w-6 h-6 rounded-full border border-slate-200 text-slate-500 hover:text-teal-600">‹</button>' +
    '<span class="text-[11.5px] font-bold text-slate-700 min-w-[92px] text-center">' + esc(ayEtiket) + '</span>' +
    '<button type="button" onclick="ayRaporSec(\'ay\', 1)" title="Sonraki ay" class="w-6 h-6 rounded-full border border-slate-200 text-slate-500 hover:text-teal-600">›</button>' +
    '<button type="button" onclick="ayRaporYazdir()" class="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><i class="fa-solid fa-print mr-1"></i>Yazdır / PDF</button>' +
  '</div>';
  $("pngRapor").innerHTML = ayRaporHTML(ui.ayRaporOgr, ayKey);
}
function ayRaporSec(alan, deger) {
  if (alan === "ogr") ui.ayRaporOgr = deger;
  else if (alan === "sinif") {
    ui.ayRaporSinif = String(deger == null ? "" : deger);
    var ilk = DB.ogrenciler.filter(function (o) {
      return !ui.ayRaporSinif || String((o && o.sinif) || "").trim() === ui.ayRaporSinif;
    })[0];
    if (ilk) ui.ayRaporOgr = ilk.id;
  }
  else if (alan === "ay") {
    var d = fromKey(ayRaporAyKey() + "-01");
    if (!d) return;
    var y = new Date(d.getFullYear(), d.getMonth() + (Number(deger) || 0), 1);
    ui.ayRaporAy = y.getFullYear() + "-" + ("0" + (y.getMonth() + 1)).slice(-2);
  }
  ayRaporCiz();
}
function ayRaporAc() {
  if (!window.html2canvas) {
    __libYukle("html2canvas").then(function () { ayRaporAc(); }).catch(function () { toast("Görsel motoru yüklenemedi. Sayfayı yenileyin.", "hata"); });
    return;
  }
  if (!ui.ayRaporOgr || !DB.ogrenciler.some(function (o) { return o.id === ui.ayRaporOgr; })) {
    ui.ayRaporOgr = DB.ogrenciler.length ? DB.ogrenciler[0].id : "";
  }
  if (!ui.ayRaporAy) ui.ayRaporAy = String(ui.anchor || todayKey()).slice(0, 7);
  if (!ui.ayRaporOgr) { toast("Önce öğrenci ekleyin.", "uyari"); return; }
  ayRaporCiz();
  pngDosyaAdi = "yks-aylik-veli-raporu-" + ayRaporAyKey() + ".png";
  if ($("ayRaporBar")) $("ayRaporBar").classList.remove("hidden");
  $("pngModal").classList.remove("hidden");
  modalAcildi("pngModal");
  setTimeout(function () { pngYakala(); }, 500);
}
function ayRaporYazdir() {
  var icerik = ayRaporHTML(ui.ayRaporOgr, ayRaporAyKey());
  var w = window.open("", "_blank");
  if (!w) { toast("Yazdırma penceresi engellendi. Açılır pencerelere izin verin.", "uyari"); return; }
  try {
    w.document.open();
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Aylık Veli Raporu</title><style>body{margin:0;background:#fff}@page{size:A4 landscape;margin:8mm}</style></head><body>' + icerik + "</body></html>");
    w.document.close();
    w.focus();
    w.print();
  } catch (e) { toast("Yazdırma penceresi açılamadı.", "hata"); }
}

/* ================================================================
   HAFTALIK-VELI-OZETI: Pazartesi–Pazar haftası. Her öğrenci için
   birebir ders katılımı + ödev durumu + deneme netleri tek WhatsApp
   mesaj taslağında toplanır. Gönderim YOK (API/fetch yok): Kopyala
   (pano) veya wa.me bağlantısı. Kaynaklar: ogrenciBirebirKayitlari
   (aktif dönem), arsivOdevListesi (durumlar) ve __dsOgrenciNetler.
   ================================================================ */
function veliHaftaBas(k) {
  var t = String(k == null ? "" : k).slice(0, 10);
  if (!tarihKeyGecerli(t)) t = todayKey();
  return haftaBaslangiciD(t);
}
function veliHaftaAraligi(k) {
  var bas = veliHaftaBas(k);
  var son = addDaysKey(bas, 6);
  return { bas: bas, son: son, etiket: fmtTR(bas) + " – " + fmtTR(son) };
}
/* Veli telefonu: DB'de aynen saklanır; yalnız wa.me için rakama çevrilir. */
function veliTelRakam(tel) {
  var t = String(tel == null ? "" : tel).replace(/\D/g, "");
  if (t.length === 10 && t.charAt(0) === "5") t = "90" + t;
  else if (t.length === 11 && t.slice(0, 2) === "05") t = "9" + t;
  return t.length >= 10 ? t : "";
}
function veliOgrenciTel(o) {
  if (!o) return "";
  return String(o.veliTel || o.veliTelefon || o.anneTel || o.babaTel || o.tel || "").trim();
}
function veliOzetHesap(ogrenciId, bas, sonKey) {
  var dersler = ogrenciBirebirKayitlari(ogrenciId).filter(function (l) {
    var t = String((l && l.tarih) || "");
    return t >= bas && t <= sonKey && dersDurumGorunur(l);
  });
  var yapildi = 0, gelmedi = 0, planlandi = 0;
  dersler.forEach(function (l) {
    var d = durumBirlesik(l);
    if (d === "yapildi") yapildi++;
    else if (d === "gelmedi") gelmedi++;
    else planlandi++;
  });
  var odevToplam = 0, odevYapildi = 0, odevBekleyen = 0, odevYapmadi = 0;
  arsivOdevListesi().forEach(function (od) {
    if (!od || !od.durumlar || !Object.prototype.hasOwnProperty.call(od.durumlar, ogrenciId)) return;
    var g = String(od.olusturmaTarihi || "").slice(0, 10);
    var t = String(od.teslimTarihi || "").slice(0, 10);
    if (!((g >= bas && g <= sonKey) || (t >= bas && t <= sonKey))) return;
    var d = od.durumlar[ogrenciId];
    odevToplam++;
    if (d === "yapildi") odevYapildi++;
    else if (d === "bekliyor" || d == null) odevBekleyen++;
    else odevYapmadi++;
  });
  var netler = (typeof window.__dsOgrenciNetler === "function") ? window.__dsOgrenciNetler(ogrenciId) : [];
  var deneme = null;
  if (netler.length) {
    var sonDeneme = netler[0];
    var ayniTur = netler.filter(function (k) { return k.tur === sonDeneme.tur; });
    var son3 = ayniTur.slice(0, 3);
    var toplam = 0;
    son3.forEach(function (k) { toplam += Number(k.net) || 0; });
    deneme = {
      tur: String(sonDeneme.tur || "").toUpperCase(), ad: sonDeneme.ad || "", tarih: sonDeneme.tarih,
      net: sonDeneme.net, ortalama: Math.round((toplam / son3.length) * 100) / 100, adet: son3.length
    };
  }
  return {
    dersler: { toplam: dersler.length, yapildi: yapildi, gelmedi: gelmedi, planlandi: planlandi },
    odevler: { toplam: odevToplam, yapildi: odevYapildi, bekleyen: odevBekleyen, yapmadi: odevYapmadi },
    deneme: deneme,
    haftadaKayit: dersler.length > 0 || odevToplam > 0
  };
}
/* Öğretmen notu: öğrenci + hafta anahtarıyla tutulur; sayfa yenilenince kaybolmaz.
   Kopyalanan ve wa.me ile giden metin aynı olur. */
var VELI_NOT_KEY = "yksOto_veliNotlari_v1";
var veliNotlari = (function () {
  try {
    var ham = localStorage.getItem(VELI_NOT_KEY);
    var d = ham ? JSON.parse(ham) : {};
    return d && typeof d === "object" ? d : {};
  } catch (e) { return {}; }
})();
var veliDigerleriAcik = false;
function veliNotAnahtar(ogrenciId, haftaBas) {
  return String(ogrenciId) + "|" + String(haftaBas || veliHaftaBas(ui.veliHafta));
}
function veliNotMetni(ogrenciId, haftaBas) {
  var k = veliNotAnahtar(ogrenciId, haftaBas);
  return String(veliNotlari[k] == null ? "" : veliNotlari[k]).trim();
}
function veliNotKaydet(ogrenciId, metin, haftaBas) {
  var k = veliNotAnahtar(ogrenciId, haftaBas);
  var s = String(metin == null ? "" : metin);
  if (s.trim()) veliNotlari[k] = s; else delete veliNotlari[k];
  lsYaz(VELI_NOT_KEY, JSON.stringify(veliNotlari));
}
function veliOzetMesaji(ogrenciId, aralik, notMetni) {
  var r = aralik || veliHaftaAraligi(ui.veliHafta);
  var o = DB.ogrenciler.filter(function (x) { return x.id === ogrenciId; })[0] || null;
  var h = veliOzetHesap(ogrenciId, r.bas, r.son);
  var s = [];
  s.push("Merhaba" + (o ? " " + o.ad + " velisi" : "") + ",");
  s.push("📅 " + r.etiket + " haftalık özet");
  s.push("");
  s.push("🎓 Birebir ders");
  if (!h.dersler.toplam) s.push("• Bu hafta birebir ders yok.");
  else {
    /* Sıfır olan kalem yazılmaz: "0 ders yapıldı, 3 ders planlı" gürültüsü olmaz. */
    var p = [];
    if (h.dersler.yapildi) p.push(h.dersler.yapildi + " ders yapıldı");
    if (h.dersler.gelmedi) p.push(h.dersler.gelmedi + " derse gelmedi");
    if (h.dersler.planlandi) p.push(h.dersler.planlandi + " ders planlı");
    s.push("• " + p.join(", ") + " (" + h.dersler.toplam + " ders)");
  }
  s.push("");
  s.push("📚 Ödevler");
  if (!h.odevler.toplam) s.push("• Bu hafta ödev yok.");
  else {
    var q = [h.odevler.toplam + " ödev verildi: " + h.odevler.yapildi + " tamamlandı"];
    if (h.odevler.bekleyen) q.push(h.odevler.bekleyen + " bekliyor");
    if (h.odevler.yapmadi) q.push(h.odevler.yapmadi + " yapılmadı");
    s.push("• " + q.join(", "));
  }
  s.push("");
  s.push("📈 Deneme");
  if (!h.deneme) s.push("• Deneme kaydı yok.");
  else {
    s.push("• Son deneme: " + h.deneme.tur + " · " + h.deneme.net + " net" + (h.deneme.tarih ? " (" + fmtTR(h.deneme.tarih) + ")" : ""));
    s.push("• Son " + h.deneme.adet + " " + h.deneme.tur + " ortalaması: " + h.deneme.ortalama + " net");
  }
  s.push("");
  s.push("formul kurs merkezi");
  var not = String(notMetni == null ? veliNotMetni(ogrenciId, r.bas) : notMetni).trim();
  if (not) { s.push(""); s.push("📝 Öğretmen notu: " + not); }
  return s.join("\n");
}
function veliOzetSatirlari(aralik) {
  var r = aralik || veliHaftaAraligi(ui.veliHafta);
  var dizi = DB.ogrenciler.map(function (o) {
    var h = veliOzetHesap(o.id, r.bas, r.son);
    return { ogrenci: o, hesap: h, aralik: r, mesaj: veliOzetMesaji(o.id, r) };
  });
  /* Sıra: bu hafta dersi/ödevi olanlar önce, sonra alfabetik. */
  dizi.sort(function (a, b) {
    if (a.hesap.haftadaKayit !== b.hesap.haftadaKayit) return a.hesap.haftadaKayit ? -1 : 1;
    return String(a.ogrenci.ad || "").localeCompare(String(b.ogrenci.ad || ""), "tr");
  });
  return dizi;
}
function veliOzetKartHTML(s) {
  var o = s.ogrenci, h = s.hesap;
  var tel = veliOgrenciTel(o);
  var rakam = veliTelRakam(tel);
  var not = veliNotMetni(o.id, s.aralik && s.aralik.bas);
  var mesaj = veliOzetMesaji(o.id, s.aralik || null, not);
  var url = waLink(mesaj, tel);
  var ozet = h.dersler.toplam + " ders · " + h.odevler.toplam + " ödev";
  return '<div class="rounded-xl border border-slate-200 bg-white p-3" data-veli-ogr="' + esc(o.id) + '">' +
    '<div class="flex items-start justify-between gap-2">' +
      '<div class="min-w-0">' +
        '<div class="text-[13px] font-bold text-slate-800 truncate">' + esc(o.ad) + '</div>' +
        '<div class="text-[10.5px] font-semibold text-slate-400">' + esc(o.sinif || "Sınıf yok") + " · " + esc(ozet) + '</div>' +
        '<div class="text-[10.5px] font-semibold ' + (tel ? "text-slate-500" : "text-rose-500") + '">' + (tel ? esc(tel) : "Veli numarası yok") + '</div>' +
      '</div>' +
      '<div class="flex items-center gap-1.5 shrink-0">' +
        '<button type="button" onclick="__veliOzetKopyala(\'' + esc(o.id) + '\')" title="Mesaj taslağını kopyala" class="rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:border-teal-300 hover:text-teal-700 whitespace-nowrap"><i class="fa-regular fa-copy mr-1"></i>Kopyala</button>' +
        (rakam
          ? '<a href="' + esc(url) + '" data-wa-metin="' + esc(mesaj) + '" data-veli-wa="' + esc(o.id) + '" target="_blank" rel="noopener" class="rounded-full border border-green-200 bg-green-50 px-2.5 py-1.5 text-[11px] font-bold text-green-700 hover:bg-green-100 whitespace-nowrap"><i class="fa-brands fa-whatsapp mr-1"></i>WhatsApp</a>'
          : '<span class="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-400 whitespace-nowrap">Numara yok</span>') +
      '</div>' +
    '</div>' +
    '<pre class="mt-2 max-h-[150px] overflow-auto rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-2 text-[11px] leading-relaxed text-slate-700 whitespace-pre-wrap font-sans">' + esc(mesaj) + '</pre>' +
    '<textarea data-veli-not="' + esc(o.id) + '" oninput="__veliNot(this)" rows="2" placeholder="Öğretmen notu — mesajın en sonuna eklenir" class="mt-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-400/40 resize-y">' + esc(not) + '</textarea>' +
  '</div>';
}
function veliSinifListesi() {
  var gorulen = {}, liste = [];
  DB.ogrenciler.forEach(function (o) {
    var s = String((o && o.sinif) || "").trim();
    if (s && !gorulen[s]) { gorulen[s] = 1; liste.push(s); }
  });
  return liste.sort(function (a, b) { return a.localeCompare(b, "tr"); });
}
function veliSinifSecHTML() {
  if (!veliSinifListesi().length) return "";
  var opt = '<option value="">Tüm sınıflar</option>' + veliSinifListesi().map(function (s) {
    return '<option value="' + esc(s) + '"' + (s === ui.veliSinif ? " selected" : "") + ">" + esc(s) + "</option>";
  }).join("");
  return '<select onchange="__veliSinif(this.value)" aria-label="Sınıf filtresi" class="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600">' + opt + "</select>";
}
function veliOzetHTML(aralik) {
  var r = aralik || veliHaftaAraligi(ui.veliHafta);
  var satirlar = veliOzetSatirlari(r).filter(function (s) {
    return !ui.veliSinif || String((s.ogrenci && s.ogrenci.sinif) || "").trim() === ui.veliSinif;
  });
  var haftada = satirlar.filter(function (s) { return s.hesap.haftadaKayit; });
  var digerleri = satirlar.filter(function (s) { return !s.hesap.haftadaKayit; });
  var ust = '<div class="pb-1 text-[11px] font-semibold text-slate-400">' + satirlar.length + " öğrenci · " + haftada.length + " öğrencinin bu hafta dersi veya ödevi var</div>";
  if (!satirlar.length) return ust + '<p class="text-center text-[12px] text-slate-500 py-6">Henüz öğrenci yok. Önce öğrenci ekleyin.</p>';
  var ana = haftada.map(veliOzetKartHTML).join("");
  if (!haftada.length) ana = '<p class="text-center text-[12px] text-slate-500 py-4">Bu hafta dersi veya ödevi olan öğrenci yok.</p>';
  var diger = "";
  if (digerleri.length) {
    diger = '<details' + (veliDigerleriAcik ? " open" : "") + ' ontoggle="__veliDigerleriToggle(this.open)" class="rounded-xl border border-slate-200 bg-slate-50/60">' +
      '<summary class="cursor-pointer px-3 py-2 text-[12px] font-bold text-slate-600">Diğerleri (' + digerleri.length + ') · bu hafta kaydı yok</summary>' +
      '<div class="p-2 pt-0 space-y-2">' + digerleri.map(veliOzetKartHTML).join("") + '</div></details>';
  }
  return ust + '<div class="space-y-2">' + ana + '</div>' + diger;
}
function veliHaftaCiz() {
  var r = veliHaftaAraligi(ui.veliHafta);
  var bar = $("veliHaftaBar");
  if (bar) {
    bar.innerHTML = '<div class="flex flex-wrap items-center gap-1.5">' +
      veliSinifSecHTML() +
      '<button type="button" onclick="veliHaftaSec(-1)" title="Önceki hafta" class="w-7 h-7 rounded-full border border-slate-200 text-slate-500 hover:text-teal-600">‹</button>' +
      '<span class="text-[11.5px] font-bold text-slate-700">' + esc(r.etiket) + '</span>' +
      '<button type="button" onclick="veliHaftaSec(1)" title="Sonraki hafta" class="w-7 h-7 rounded-full border border-slate-200 text-slate-500 hover:text-teal-600">›</button>' +
      '<button type="button" onclick="veliHaftaSec(0)" class="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"><i class="fa-solid fa-rotate-left mr-1"></i>Bu hafta</button>' +
      '<span class="text-[10.5px] font-semibold text-slate-400 ml-auto">Pazartesi – Pazar</span>' +
    '</div>';
  }
  var icerik = $("veliHaftaIcerik");
  if (icerik) icerik.innerHTML = veliOzetHTML(r);
}
function veliHaftaSec(deger) {
  var d = Number(deger) || 0;
  ui.veliHafta = d === 0 ? todayKey() : addDaysKey(veliHaftaBas(ui.veliHafta), d * 7);
  veliHaftaCiz();
}
function veliHaftaAc() {
  if (!DB.ogrenciler.length) { toast("Önce öğrenci ekleyin.", "uyari"); return; }
  ui.veliHafta = ui.veliHafta || todayKey();
  veliHaftaCiz();
  var m = $("veliHaftaModal");
  if (!m) return;
  m.classList.remove("hidden");
  modalAcildi("veliHaftaModal");
}
function veliHaftaKapat() {
  var m = $("veliHaftaModal");
  if (!m) return;
  m.classList.add("hidden");
  modalKapandi("veliHaftaModal");
}
window.__veliNot = function (el) {
  if (!el || !el.getAttribute) return;
  var id = el.getAttribute("data-veli-not");
  if (!id) return;
  veliNotKaydet(id, el.value);
  var a = null;
  try { a = document.querySelector('[data-veli-wa="' + id + '"]'); } catch (e) { a = null; }
  if (a && a.setAttribute) {
    var o = DB.ogrenciler.filter(function (x) { return x.id === id; })[0];
    var rakam = veliTelRakam(veliOgrenciTel(o));
    if (rakam) {
      var yeniMesaj = veliOzetMesaji(id);
      a.setAttribute("href", waLink(yeniMesaj, veliOgrenciTel(o)));
      a.setAttribute("data-wa-metin", yeniMesaj);
    }
  }
};
window.__veliDigerleriToggle = function (acik) { veliDigerleriAcik = !!acik; };
window.__veliSinif = function (sinif) {
  ui.veliSinif = String(sinif == null ? "" : sinif);
  veliHaftaCiz();
};
window.__veliOzetKopyala = function (ogrenciId) {
  var mesaj = veliOzetMesaji(ogrenciId, veliHaftaAraligi(ui.veliHafta));
  function tamam() { toast("Veli özeti kopyalandı ✓"); }
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(mesaj).then(tamam).catch(function () { geciciKopyala(mesaj, tamam); });
  } else geciciKopyala(mesaj, tamam);
};

/* ================================================================
   KOMUT-PALETI: Ctrl/Cmd+K her ekranda arama penceresini açar.
   Öğrenci, öğretmen, ders ve ödev aranır; boş aramada son 3 işlem
   gösterilir. Veri yerelden okunur (API/fetch yok).
   ================================================================ */
var komutPaletiAcikMi = false;
var komutPaletiDuz = [];
var komutPaletiSecim = 0;
var KOMUT_IPUCU_KEY = "yksOto_komutIpucu_v1";
var KOMUT_KULLANILDI_KEY = "yksOto_komutKullanildi_v1";
function komutIpucuGoster() {
  try {
    if (localStorage.getItem(KOMUT_IPUCU_KEY) === "1") return;
    if (localStorage.getItem(KOMUT_KULLANILDI_KEY) === "1") return;
  } catch (e) {}
  var alan = $("toastAlan");
  if (!alan || !document || typeof document.createElement !== "function") return;
  var k = document.createElement("div");
  k.className = "toast flex items-center gap-2.5 text-white text-[13px] font-semibold rounded-2xl pl-3.5 pr-3 py-2.5 shadow-lg max-w-xs bg-slate-900";
  k.innerHTML = '<i class="fa-solid fa-magnifying-glass text-teal-300"></i><span>Aramak için <kbd class="text-[11px] font-bold bg-white/15 rounded px-1.5 py-0.5">Ctrl K</kbd> kullanın</span>' +
    '<button type="button" aria-label="Kapat" class="ml-1 text-slate-400 hover:text-white"><i class="fa-solid fa-xmark"></i></button>';
  var kapat = k.querySelector ? k.querySelector("button") : null;
  if (kapat && kapat.addEventListener) kapat.addEventListener("click", function () { if (k.remove) k.remove(); });
  alan.appendChild(k);
  lsYaz(KOMUT_IPUCU_KEY, "1");
  setTimeout(function () {
    if (!k.style) return;
    k.style.transition = "opacity .4s";
    k.style.opacity = "0";
    setTimeout(function () { if (k.remove) k.remove(); }, 400);
  }, 8000);
}
function komutPaletiSecimUygula() {
  if (!komutPaletiDuz.length) return;
  if (komutPaletiSecim < 0) komutPaletiSecim = 0;
  if (komutPaletiSecim > komutPaletiDuz.length - 1) komutPaletiSecim = komutPaletiDuz.length - 1;
  komutPaletiCiz(true);
}
function komutPaletiOk(yon) {
  if (!komutPaletiDuz.length) return;
  var n = Number(yon) || 0;
  komutPaletiSecim += n;
  komutPaletiSecimUygula();
}
function komutNorm(s) { return trNormalize(String(s == null ? "" : s)); }
function komutIkon(tur) {
  return tur === "ogrenci" ? "fa-user-graduate" : tur === "ogretmen" ? "fa-chalkboard-user" : tur === "ders" ? "fa-calendar-day" : "fa-book-open";
}
function komutOgrenciSonuclari(q) {
  return DB.ogrenciler.filter(function (o) {
    return !q || komutNorm(o.ad).indexOf(q) >= 0 || komutNorm(o.sinif).indexOf(q) >= 0 || (o.numara && komutNorm(o.numara).indexOf(q) >= 0);
  }).slice(0, 5).map(function (o) {
    var dersSay = (DB.dersler || []).filter(function (l) {
      return l && l.durum !== "iptal" && (dersOgrenciyeAitMi(l, o.id) || (!!o.ad && l.ogrenciAd === o.ad));
    }).length;
    return { tur: "ogrenci", id: o.id, baslik: o.ad, alt: (o.numara ? "No: " + o.numara + " · " : "") + (o.sinif || "Sınıf yok") + " · Öğrenci · " + dersSay + " ders" };
  });
}
function komutOgretmenSonuclari(q) {
  return (DB.ogretmenler || []).filter(function (t) {
    var d = DERS[t.brans];
    return !q || komutNorm(t.ad).indexOf(q) >= 0 || (d && komutNorm(d.ad).indexOf(q) >= 0);
  }).slice(0, 5).map(function (t) {
    var d = DERS[t.brans];
    return { tur: "ogretmen", id: t.id, baslik: t.ad, alt: (d ? d.ad : "Branş yok") + " · Öğretmen" };
  });
}
function komutDersSonuclari(q) {
  if (!q) return [];
  var kayitlar = (typeof aktifDonemKayitlari === "function") ? aktifDonemKayitlari(DB.dersler || []) : (DB.dersler || []);
  return kayitlar.slice().sort(function (a, b) { return String(b.tarih || "").localeCompare(String(a.tarih || "")); }).filter(function (l) {
    var D = DERS[l.dersId] || DERS.tur || {};
    var uyeAdlari = dersOgrenciIds(l).map(function (oid) {
      var o = (DB.ogrenciler || []).find(function (x) { return x && x.id === oid; });
      return o ? o.ad : "";
    }).join(" ");
    return komutNorm(String(l.ogrenciAd || "") + " " + uyeAdlari + " " + String(l.ogretmenAd || "") + " " + String(l.konu || "") + " " + String(D.ad || "") + " " + String(l.tarih || "")).indexOf(q) >= 0;
  }).slice(0, 5).map(function (l) {
    var D = DERS[l.dersId] || DERS.tur || {};
    return { tur: "ders", id: l.id, baslik: (D.ad || "Ders") + " · " + (l.ogrenciAd || "Grup"), alt: fmtTR(l.tarih) + " · " + (l.ogretmenAd || "Öğretmen yok") };
  });
}
function komutOdevSonuclari(q) {
  if (!q) return [];
  var liste = (typeof arsivOdevListesi === "function") ? arsivOdevListesi() : [];
  return liste.slice().reverse().filter(function (od) {
    return komutNorm(String(od.ders || "") + " " + String(od.konu || "") + " " + String(od.teslimTarihi || "")).indexOf(q) >= 0;
  }).slice(0, 5).map(function (od) {
    return { tur: "odev", id: od.id, baslik: (od.ders || "Ödev") + " · " + (od.konu || "Konu yok"), alt: "Ödev · " + (od.teslimTarihi ? "Teslim " + fmtTR(od.teslimTarihi) : "Teslim tarihi yok") };
  });
}
function komutSonIslemler() {
  var liste = [];
  var ogr = DB.ogrenciler[DB.ogrenciler.length - 1];
  if (ogr) liste.push({ tur: "ogrenci", id: ogr.id, baslik: ogr.ad, alt: "Son eklenen öğrenci" });
  var kayitlar = (typeof aktifDonemKayitlari === "function") ? aktifDonemKayitlari(DB.dersler || []) : (DB.dersler || []);
  var planli = kayitlar.filter(function (l) { return (l.durum || "planlandi") === "planlandi"; });
  planli.sort(function (a, b) { return String(b.tarih || "").localeCompare(String(a.tarih || "")); });
  var sonDers = planli[0];
  if (sonDers) {
    var D = DERS[sonDers.dersId] || DERS.tur || {};
    liste.push({ tur: "ders", id: sonDers.id, baslik: (D.ad || "Ders") + " · " + (sonDers.ogrenciAd || "Grup"), alt: "Son planlanan ders · " + fmtTR(sonDers.tarih) });
  }
  var odevler = (typeof arsivOdevListesi === "function") ? arsivOdevListesi() : [];
  var sonOdev = odevler[odevler.length - 1];
  if (sonOdev) liste.push({ tur: "odev", id: sonOdev.id, baslik: (sonOdev.ders || "Ödev") + " · " + (sonOdev.konu || "Konu yok"), alt: "Son verilen ödev" });
  return liste.slice(0, 3);
}
function komutPaletiGruplari(sorgu) {
  var q = komutNorm(sorgu);
  if (!q) return [{ baslik: "Son İşlemler", items: komutSonIslemler() }];
  return [
    { baslik: "Öğrenciler", items: komutOgrenciSonuclari(q) },
    { baslik: "Öğretmenler", items: komutOgretmenSonuclari(q) },
    { baslik: "Dersler", items: komutDersSonuclari(q) },
    { baslik: "Ödevler", items: komutOdevSonuclari(q) }
  ].filter(function (g) { return g.items.length; });
}
function komutPaletiCiz(koruma) {
  var inp = $("komutPaletiInput");
  var hedef = $("komutPaletiSonuc");
  if (!hedef) return;
  var gruplar = komutPaletiGruplari(inp ? inp.value : "");
  komutPaletiDuz = [];
  if (!koruma) komutPaletiSecim = 0;
  if (!gruplar.length) {
    hedef.innerHTML = '<p class="px-3 py-8 text-center text-[12px] text-slate-500">Sonuç yok. Öğrenci, öğretmen, ders veya ödev adı yazın.</p>';
    return;
  }
  hedef.innerHTML = gruplar.map(function (g) {
    return '<div class="px-2 pt-2 pb-1 text-[10.5px] font-extrabold uppercase tracking-wide text-slate-400">' + esc(g.baslik) + '</div>' +
      g.items.map(function (it) {
        var i = komutPaletiDuz.length;
        komutPaletiDuz.push(it);
        var sec = i === komutPaletiSecim;
        return '<button type="button" data-komut-idx="' + i + '"' + (sec ? ' data-komut-secili="1"' : '') + ' onclick="komutPaletiSec(\'' + esc(it.tur) + '\',\'' + esc(it.id) + '\')" class="w-full text-left flex items-center gap-3 rounded-xl px-3 py-2 ' + (sec ? "bg-teal-50 ring-1 ring-teal-200" : "hover:bg-slate-100") + '">' +
          '<span class="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"><i class="fa-solid ' + komutIkon(it.tur) + ' text-[11px]"></i></span>' +
          '<span class="min-w-0 flex-1"><span class="block text-[12.5px] font-bold text-slate-800 truncate">' + esc(it.baslik) + '</span>' +
          '<span class="block text-[10.5px] font-semibold text-slate-400 truncate">' + esc(it.alt) + '</span></span>' +
          '<i class="fa-solid fa-arrow-turn-down text-slate-300 text-[10px]"></i></button>';
      }).join("");
  }).join("");
  if (komutPaletiSecim > komutPaletiDuz.length - 1) komutPaletiSecim = Math.max(0, komutPaletiDuz.length - 1);
}
function komutPaletiSec(tur, id) {
  komutPaletiKapat();
  if (tur === "ogrenci") { if (typeof ogrenciDetayAc === "function") ogrenciDetayAc(id); return; }
  if (tur === "ogretmen") {
    ui.ogrArama = "";
    ui.ogrId = id;
    /* YONETIM-ACCORDION: derin bağlantı → Öğretmen Tanımlama paneli açılır + listeye kaydırılır */
    yonetimPanelAc("ogretmen");
    return;
  }
  if (tur === "ders") {
    var d = (DB.dersler || []).filter(function (x) { return x.id === id; })[0];
    if (d && typeof takvimGunSec === "function") takvimGunSec(String(d.tarih || "").slice(0, 10));
    return;
  }
  if (tur === "odev") { if (typeof window.__odWaOnizle === "function") window.__odWaOnizle(id); }
}
function komutPaletiAc() {
  var m = $("komutPaletiModal");
  if (!m) return;
  lsYaz(KOMUT_KULLANILDI_KEY, "1");
  var inp = $("komutPaletiInput");
  if (inp) { inp.value = ""; try { inp.focus(); } catch (e) {} }
  komutPaletiCiz();
  m.classList.remove("hidden");
  komutPaletiAcikMi = true;
  modalAcildi("komutPaletiModal");
}
function komutPaletiKapat() {
  var m = $("komutPaletiModal");
  if (!m) return;
  m.classList.add("hidden");
  komutPaletiAcikMi = false;
  modalKapandi("komutPaletiModal");
  var inp = $("komutPaletiInput");
  if (inp) inp.value = "";
}
window.__komutPaletiAc = komutPaletiAc;
window.__komutPaletiKapat = komutPaletiKapat;
window.__komutPaletiCiz = komutPaletiCiz;
window.__komutPaletiSec = komutPaletiSec;
window.__komutPaletiGruplari = komutPaletiGruplari;
window.__komutPaletiOk = komutPaletiOk;
window.__komutPaletiSecim = function () { return komutPaletiSecim; };
window.__komutPaletiIpucu = komutIpucuGoster;
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("keydown", function (e) {
    var k = String(e.key || "");
    if ((e.ctrlKey || e.metaKey) && (k === "k" || k === "K")) {
      e.preventDefault();
      if (komutPaletiAcikMi) komutPaletiKapat(); else komutPaletiAc();
      return;
    }
    if (!komutPaletiAcikMi) return;
    if (k === "ArrowDown" || k === "ArrowUp") {
      if (!komutPaletiDuz.length) return;
      e.preventDefault();
      komutPaletiOk(k === "ArrowDown" ? 1 : -1);
      return;
    }
    if (k === "Enter" && komutPaletiDuz.length) {
      e.preventDefault();
      var sec = komutPaletiDuz[komutPaletiSecim] || komutPaletiDuz[0];
      komutPaletiSec(sec.tur, sec.id);
    }
  });
}

/* İlk açılışta bir kez kısayol ipucu; Ctrl+K kullanıldıysa gösterilmez. */
if (typeof setTimeout === "function") setTimeout(komutIpucuGoster, 1500);

/* ---- B5/2: Hücreden Ders Detayı modalı (mevcut modal altyapısı: Escape, dış tıklama, odak tuzağı) ---- */
function dersDetayKapat() {
  modalKapandi("dersDetayModal");
  var m = (typeof document !== "undefined" && document.getElementById) ? document.getElementById("dersDetayModal") : null;
  if (m && m.classList) m.classList.add("hidden");
}
/* Dolu hücre klavye erişimi: Enter/Space → detay modalı (olay iç içe butondan geldiyse çalışmaz). */
function ksHucreEnter(ev, dersId) {
  if (!ev || ev.target !== ev.currentTarget) return;
  var k = ev.key || "";
  if (k === "Enter" || k === " " || k === "Spacebar") {
    if (typeof ev.preventDefault === "function") ev.preventDefault();
    if (typeof ev.stopPropagation === "function") ev.stopPropagation();
    dersDetayAc(dersId);
  }
}
function dersDetayAc(dersId) {
  var d = (Array.isArray(DB.dersler) ? DB.dersler : []).filter(function (x) { return x && x.id === dersId; })[0] || null;
  var ekMi = false;
  if (!d) {
    d = (Array.isArray(DB.ekDersler) ? DB.ekDersler : []).filter(function (x) { return x && x.id === dersId; })[0] || null;
    ekMi = !!d;
  }
  if (!d) return;
  var satirlar = [];
  function satir(etiket, deger) {
    if (deger === undefined || deger === null || String(deger).trim() === "") return "";
    return '<div class="flex items-start justify-between gap-3 py-2 border-b border-slate-100"><span class="text-[11px] font-bold uppercase tracking-wide text-slate-400 shrink-0">' + esc(etiket) + '</span><span class="text-[12.5px] font-semibold text-slate-700 text-right min-w-0">' + esc(String(deger)) + '</span></div>';
  }
  if (ekMi) {
    satirlar.push(satir("Sınıf", d.sinif || ""));
    satirlar.push(satir("Öğretmen", d.ogretmenAd || ""));
  } else {
    var adlar = (typeof grupOgrenciAdlari === "function") ? grupOgrenciAdlari(d) : [];
    var ogrAd = adlar.length > 1 ? adlar.join(", ") : (d.ogrenciAd || (adlar[0] || ""));
    satirlar.push(satir("Öğrenci", ogrAd));
    var anaO = (Array.isArray(DB.ogrenciler) ? DB.ogrenciler : []).filter(function (x) { return x && x.id === (d.ogrenciId || (typeof dersOgrenciIds === "function" ? (dersOgrenciIds(d)[0] || "") : "")); })[0] || null;
    if (anaO && anaO.sinif) satirlar.push(satir("Sınıf", anaO.sinif));
    var DD = DERS[d.dersId];
    if (DD && DD.ad) satirlar.push(satir("Ders", DD.ad));
    if (d.konu) satirlar.push(satir("Konu", d.konu));
    satirlar.push(satir("Öğretmen", d.ogretmenAd || ""));
  }
  var durumAd = d.durum === "tamamlandi" ? "Yapıldı" : (d.durum === "iptal" ? "İptal" : "Planlandı");
  satirlar.push(satir("Tarih", d.tarih ? (fmtTR(d.tarih) + " " + (GUNLER[dowIdx(d.tarih)] || "")) : ""));
  satirlar.push(satir("Saat", saatEtiket(d.saat)));
  satirlar.push(satir("Durum", durumAd));
  var bas = $("dersDetayBaslik"), alt = $("dersDetayAlt"), icerik = $("dersDetayIcerik"), modal = $("dersDetayModal");
  if (bas) bas.textContent = ekMi ? "Ek Ders" : "Ders Detayı";
  if (alt) alt.textContent = (d.tarih ? fmtTR(d.tarih) : "") + " · " + saatEtiket(d.saat);
  if (icerik) icerik.innerHTML = satirlar.join("");
  if (modal && modal.classList) { modal.classList.remove("hidden"); modalAcildi("dersDetayModal"); }
}

/* ---- PNG raporu ---- */
var pngDosyaAdi = ""; /* AYLIK-VELI-RAPORU: dolu ise indirilen dosya adı budur (yoksa genel ad) */
function pngAc() {
  /* P1-LAZY: PNG akışı hem html2canvas hem Chart ister; ikisi de YALNIZ bu tetikle yüklenir. */
  if (!window.html2canvas || typeof Chart === "undefined") {
    Promise.all([__libYukle("html2canvas"), __libYukle("chart")]).then(function () { pngAc(); }).catch(function () { toast("Görsel motoru (html2canvas) yüklenemedi. İnternet bağlantısını kontrol edip sayfayı yenileyin.", "hata"); });
    return;
  }
  var liste = penceredeDersler();
  var ak = aktif(liste);
  var win = pencere();
  var aralikYazi = win.start ? fmtTR(win.start) + " – " + fmtTR(win.end) : "Tüm arşiv";
  var dag = {}, sirali = [];
  ak.forEach(function (l) { dag[l.dersId || "?"] = (dag[l.dersId || "?"] || 0) + 1; });
  Object.keys(dag).forEach(function (k) { sirali.push({ id: k, n: dag[k] }); });
  sirali.sort(function (a, b) { return b.n - a.n; });
  function miniKart(renk, baslik, sayi) {
    return '<div style="background:' + renk + ';border-radius:14px;padding:12px 14px;flex:1"><div style="font-size:9px;font-weight:800;letter-spacing:.06em;color:#64748b">' + baslik.toLocaleUpperCase("tr-TR") + '</div><div style="font-size:24px;font-weight:800;color:#0f172a">' + sayi + "</div></div>";
  }
  var ogrSet = {};
  ak.forEach(function (l) {
    var kimlikler = dersOgrenciIds(l);
    if (!kimlikler.length) kimlikler = [l.ogrenciId || l.ogrenciAd];
    kimlikler.forEach(function (k) { if (k) ogrSet[k] = 1; });
  });
  var satirlar = "";
  if (!liste.length) satirlar = '<tr><td colspan="6" style="padding:26px;text-align:center;color:#94a3b8;font-size:12px">Bu dönemde ders kaydı yok.</td></tr>';
  liste.forEach(function (l) {
    var D = DERS[l.dersId] || DERS.tur;
    var etk = { planlandi: ["Planlandı", "#e0f2fe", "#0369a1"], tamamlandi: ["Tamamlandı", "#d1fae5", "#047857"], iptal: ["İptal", "#ffe4e6", "#e11d48"] }[l.durum || "planlandi"];
    satirlar += '<tr style="border-bottom:1px solid #f1f5f9">' +
      '<td style="padding:7px 10px;font-size:11px;font-weight:600;color:#334155;white-space:nowrap">' + fmtTR(l.tarih) + "</td>" +
      '<td style="padding:7px 10px;font-size:11px;color:#475569;white-space:nowrap">' + saatEtiket(l.saat) + "</td>" +
      '<td style="padding:7px 10px;font-size:11px;font-weight:600;color:#334155">' + (grupOgrenciAdlari(l).length > 1 ? esc(grupOgrenciAdlari(l).join(", ")) : esc(l.ogrenciAd)) + "</td>" +
      '<td style="padding:7px 10px"><span style="background:' + D.seg + "22;color:#0f172a;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:99px;display:inline-block\">" + D.ad + "</span></td>" +
      '<td style="padding:7px 10px;font-size:11px;color:#64748b">' + (l.konu ? esc(l.konu) : "—") + "</td>" +
      '<td style="padding:7px 10px;font-size:11px;color:#475569">' + esc(l.ogretmenAd) + "</td>" +
      '<td style="padding:7px 10px"><span style="background:" + etk[1] + ";color:" + etk[2] + ";font-size:10px;font-weight:700;padding:2px 8px;border-radius:99px;display:inline-block\">' + etk[0] + "</span></td></tr>";
  });
  var lej = "";
  sirali.forEach(function (d) {
    var D = DERS[d.id];
    lej += '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0;font-size:11px;border-bottom:1px solid #f8fafc"><span style="font-weight:600;color:#334155;display:flex;align-items:center;gap:7px"><span style="width:9px;height:9px;border-radius:99px;background:' + (D ? D.seg : "#cbd5e1") + ';display:inline-block\"></span>' + (D ? D.ad : d.id) + '</span><span style="color:#94a3b8;font-weight:600">' + d.n + " saat</span></div>";
  });
  if (!sirali.length) lej = '<div style="color:#94a3b8;font-size:11px;padding:8px 0">Veri yok</div>';

  /* D55-RAPOR-EMOJI: PNG raporu tablo BAŞLIKLARINA yalnız EMOJİ ÖNEKİ eklendi
     (📅 TARİH · ⏰ SAAT · 🎒 ÖĞRENCİ · 📚 DERS · 📝 EKSİK KONU · 👤 ÖĞRETMEN · 🚦 DURUM).
     Metin kelimeleri, <th> sayısı (7) ve SIRASI, sütun stil şablonu, tablo markup'ı, PNG akışı
     (pngAc → cizPngDonut → setTimeout(pngYakala)) ve html2canvas option'ları DEĞİŞMEDİ.
     EMOJİ EŞLEMESİ öğrenci kartı sözlüğünden: 📅/⏰/📚/📝 aynı kavramlar; 👤 = ÖĞRETMEN (karttaki
     '👤 ÖĞRETMEN' ile AYNI); ÖĞRENCİ için kartta karşılık yok → 🎒 (marka bloğundaki 🎓 ile
     ÇAKIŞMASIN); DURUM için kartta karşılık yok → 🚦 (Planlandı/Tamamlandı/İptal durum rozeti).
     Öğrenci kartı · öğretmen tek-ders kartı · öğretmen günlük kartı · logo bloğu · D49 footer ·
     günlük çizelge bu yamada DOKUNULMADI. */
  /* Aylık Veli Raporu çubuğu normal PNG raporunda gizlenir (paylaşılan pencere). */
  pngDosyaAdi = "";
  if ($("ayRaporBar")) { $("ayRaporBar").innerHTML = ""; $("ayRaporBar").classList.add("hidden"); }
  $("pngRapor").innerHTML =
    '<div style="width:900px;background:#fff;font-family:Inter,system-ui,sans-serif;padding:34px 40px">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start">' +
        '<div style="display:flex;gap:12px;align-items:center">' +
          '<div style="width:42px;height:42px;border-radius:14px;background:#14b8a6;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px">🎓</div>' +
          '<div><div style="font-size:16px;font-weight:800;color:#0f172a">YKS Birebir Takip</div>' +
          '<div style="font-size:10.5px;color:#94a3b8;margin-top:2px">Birebir Ders ve Öğrenci Eksik Takip Otomasyonu</div></div></div>' +
        '<div style="text-align:right"><div style="font-size:12px;font-weight:800;color:#475569">Ders Raporu</div>' +
        '<div style="font-size:10.5px;color:#94a3b8;margin-top:3px">' + esc(pencereAdi()) + " · " + aralikYazi + "</div>" +
        '<div style="font-size:10.5px;color:#94a3b8;margin-top:1px">Oluşturulma: ' + fmtTR(todayKey()) + "</div></div></div>" +
      '<div style="border-bottom:2px solid #e2e8f0;margin:18px 0"></div>' +
      '<div style="display:flex;gap:10px">' +
        miniKart("#e6fffa", "Toplam Ders", ak.length) +
        miniKart("#ebf8ff", "Aktif Öğrenci", Object.keys(ogrSet).length) +
        miniKart("#fefcbf", "Planlanan", ak.filter(function (l) { return l.durum === "planlandi"; }).length) +
        miniKart("#faf5ff", "Tamamlanan", ak.filter(function (l) { return l.durum === "tamamlandi"; }).length) +
      "</div>" +
      '<div style="display:flex;gap:26px;margin-top:20px">' +
        '<div style="width:210px;height:170px;position:relative;flex-shrink:0"><canvas id="pngDonut" width="420" height="340" style="position:absolute;inset:0;width:210px;height:170px"></canvas>' +
        (sirali.length ? '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none"><div style="font-size:26px;font-weight:800;color:#0f172a">' + ak.length + '</div><div style="font-size:9.5px;color:#94a3b8;font-weight:700">TOPLAM DERS</div></div>' : "") + "</div>" +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:11px;font-weight:800;color:#334155;letter-spacing:.02em;margin-bottom:4px">En Çok Birebir Ders Yazılan Dersler (' + donemAdi() + ")</div>" + lej +
        "</div></div>" +
      '<div style="border-bottom:2px solid #e2e8f0;margin:18px 0"></div>' +
      '<table style="width:100%;border-collapse:collapse">' +
        "<tr style='background:#f8fafc;border-radius:10px'>" +
          "<th style='text-align:left;padding:8px 10px;font-size:9.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>📅 TARİH</th>" +
          "<th style='text-align:left;padding:8px 10px;font-size:9.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>⏰ SAAT</th>" +
          "<th style='text-align:left;padding:8px 10px;font-size:9.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>🎒 ÖĞRENCİ</th>" +
          "<th style='text-align:left;padding:8px 10px;font-size:9.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>📚 DERS</th>" +
          "<th style='text-align:left;padding:8px 10px;font-size:9.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>📝 EKSİK KONU</th>" +
          "<th style='text-align:left;padding:8px 10px;font-size:9.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>👤 ÖĞRETMEN</th>" +
          "<th style='text-align:left;padding:8px 10px;font-size:9.5px;font-weight:800;color:#94a3b8;letter-spacing:.06em'>🚦 DURUM</th>" +
        "</tr>" + satirlar + "</table>" +
      '<div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center">' +
        '<div style="font-size:10px;color:#94a3b8">Bu rapor YKS Birebir Takip programı tarafından oluşturuldu.</div>' +
        '<div style="font-size:10px;color:#94a3b8">YKS Birebir Takip · ' + esc(pencereAdi()) + "</div></div>" +
    "</div>";
  $("pngModal").classList.remove("hidden");
  modalAcildi("pngModal");
  cizPngDonut(sirali);
  setTimeout(function () { pngYakala(); }, 500);
}
function cizPngDonut(sirali) {
  if (pngChart) { pngChart.destroy(); pngChart = null; }
  var cv = $("pngDonut");
  if (!cv || !sirali.length) return;
  pngChart = new Chart(cv, {
    type: "doughnut",
    data: {
      labels: sirali.map(function (d) { var D = DERS[d.id]; return D ? D.ad : d.id; }),
      datasets: [{
        data: sirali.map(function (d) { return d.n; }),
        backgroundColor: sirali.map(function (d) { var D = DERS[d.id]; return D ? D.seg : "#cbd5e1"; }),
        borderColor: "#ffffff", borderWidth: 3
      }]
    },
    options: { responsive: false, cutout: "70%", plugins: { legend: { display: false }, tooltip: { enabled: false } } }
  });
}
function pngYakala() {
  var el = $("pngRapor");
  if (!el || !window.html2canvas) return;
  el.style.pointerEvents = "none";
  /* MOBIL-PNG-GENISLIK: rapor kökü sabit 900px'dir. Dar ekranda #pngRapor kapsayıcısı kırpardı;
     bu yüzden yakalama, kapsayıcının İÇİNDEKİ rapor kökünde yapılır (tam genişlik). */
  var hedef = el.firstElementChild || el;
  toast("Rapor görseli hazırlanıyor…");
  html2canvas(hedef, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false })
    .then(function (canvas) {
      var a = document.createElement("a");
      a.download = pngDosyaAdi || ("yks-birebir-raporu-" + todayKey() + ".png");
      a.href = canvas.toDataURL("image/png");
      document.body.appendChild(a); a.click(); a.remove();
      toast("PNG rapor indirildi ✓ — veliye WhatsApp’tan gönderebilirsiniz.");
    })
    .catch(function () { toast("Görsel oluşturulamadı.", "hata"); })
    .finally(function () { el.style.pointerEvents = ""; });
}
function pngKapat() {
  if (pngChart) { pngChart.destroy(); pngChart = null; }
  if ($("ayRaporBar")) { $("ayRaporBar").innerHTML = ""; $("ayRaporBar").classList.add("hidden"); }
  modalKapandi("pngModal");
  $("pngModal").classList.add("hidden");
}

/* ---- KS-GRID-HIZALA: ızgara kartı Kopyala / İndir (PNG) ----
   Kartın TAMAMI alınır (kaydırma alanı .ks-tablo-kaydir max-height/overflow geçici açılır, scroll sıfırlanır).
   Mevcut PNG kuralı korunur: backgroundColor #ffffff, mevcut tema renkleri html2canvas ile yakalanır. */
function izgaraKartBul(el) {
  var n = el;
  while (n && n.nodeType === 1) {
    if (n.getAttribute && n.getAttribute("data-izgara-kart")) return n;
    n = n.parentElement || n.parentNode;
  }
  return null;
}
function izgaraDosyaAdi(kart) {
  var tarih = (kart && kart.getAttribute && kart.getAttribute("data-izgara-tarih")) || todayKey();
  return "yks-izgara-" + tarih + ".png";
}
/* html2canvas 1.4.1 oklch()/oklab() çözemez (Tailwind v4 renkleri). Yakalama öncesi kart
   içindeki renkleri 1×1 canvas ile sRGB'ye çevirip geçici inline stil olarak yazar, sonra geri alır. */
function izgaraRenkCevir(deger) {
  if (!deger || !/oklch\(|oklab\(|lab\(|lch\(|color\(/.test(deger)) return deger;
  var ctx = null;
  try { var cv = document.createElement("canvas"); cv.width = 1; cv.height = 1; ctx = cv.getContext("2d"); } catch (e) { ctx = null; }
  var cevir = function (renk) {
    if (!ctx) return renk;
    try {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000000";
      ctx.fillStyle = renk;
      ctx.fillRect(0, 0, 1, 1);
      var p = ctx.getImageData(0, 0, 1, 1).data;
      var a = Math.round((p[3] / 255) * 1000) / 1000;
      return a < 1 ? "rgba(" + p[0] + "," + p[1] + "," + p[2] + "," + a + ")" : "rgb(" + p[0] + "," + p[1] + "," + p[2] + ")";
    } catch (e) { return renk; }
  };
  return String(deger).replace(/(oklch|oklab|lab|lch|color)\([^()]*\)/g, function (m) { return cevir(m); });
}
/* KS-GRID-HIZALA PNG: yakalama hedefi — aksiyon çubuğu, kilit açıklaması ve yana kaydırma ipucu
   (data-izgara-yakala-disi="1") PNG'ye GİRMEZ; başlık (ad + tarih), renk lejantı ve tablo GİRER.
   Ekrandaki yerleşim değişmez; yalnız html2canvas klonu hedeflenir. */
function izgaraPngYakalaDisiMi(el) {
  return !!(el && typeof el.getAttribute === "function" && el.getAttribute("data-izgara-yakala-disi") === "1");
}
/* Klon: dışlanan düğümler çıkarılır; kart yakalama genişliğine açılır (yatay kaydırılan tablonun
   tamamı PNG'ye girer). Ekrandaki karta dokunulmaz. */
function izgaraPngKlonTemizle(klonDoc, klonKart, w) {
  if (!klonKart) return;
  if (klonKart.style) { klonKart.style.overflow = "visible"; if (w > 0) klonKart.style.width = w + "px"; }
  var disi = (klonKart.querySelectorAll ? Array.prototype.slice.call(klonKart.querySelectorAll('[data-izgara-yakala-disi="1"]')) : []);
  disi.forEach(function (el) { if (el && el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el); });
}
function izgaraPngUret(btn) {
  var kart = izgaraKartBul(btn);
  if (!kart) return Promise.reject(new Error("izgara kartı yok"));
  var yukle = (typeof window !== "undefined" && window.html2canvas) ? Promise.resolve() : __libYukle("html2canvas");
  return yukle.then(function () {
    if (typeof window === "undefined" || !window.html2canvas) throw new Error("html2canvas yok");
    var kaydir = kart.querySelector ? kart.querySelector(".ks-tablo-kaydir") : null;
    var eskiMax = kaydir ? kaydir.style.maxHeight : "";
    var eskiOvf = kaydir ? kaydir.style.overflow : "";
    var eskiSL = kaydir ? kaydir.scrollLeft : 0, eskiST = kaydir ? kaydir.scrollTop : 0;
    if (kaydir) { kaydir.style.maxHeight = "none"; kaydir.style.overflow = "visible"; kaydir.scrollLeft = 0; kaydir.scrollTop = 0; }
    /* KS-GRID-HIZALA (PNG-UYUMLULUK): oklch/oklab renkleri geçici sRGB'ye çevir. */
    var eskiRenk = [];
    try {
      if (window.getComputedStyle && kart.querySelectorAll) {
        var RENK_OZ = ["color", "backgroundColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor", "textDecorationColor", "caretColor", "backgroundImage", "boxShadow"];
        var dugumler = [kart].concat(Array.prototype.slice.call(kart.querySelectorAll("*")));
        dugumler.forEach(function (el) {
          var cs = window.getComputedStyle(el);
          if (!cs) return;
          RENK_OZ.forEach(function (pr) {
            var v = cs[pr];
            if (v && /oklch\(|oklab\(|lab\(|lch\(|color\(/.test(v)) {
              eskiRenk.push({ el: el, pr: pr, eski: el.style[pr] });
              el.style[pr] = izgaraRenkCevir(v);
            }
          });
        });
      }
    } catch (eRenk) { /* renk çevirisi başarısızsa html2canvas hatası normal akışta bildirilir */ }
    /* html2canvas metin kırpma/kerning düzeltmesi: yakalama sırasında geçici PNG sınıfı. */
    if (kart.classList && kart.classList.add) kart.classList.add("ks-png-hazir");
    var geri = function () {
      if (kart.classList && kart.classList.remove) kart.classList.remove("ks-png-hazir");
      if (kaydir) { kaydir.style.maxHeight = eskiMax; kaydir.style.overflow = eskiOvf; kaydir.scrollLeft = eskiSL; kaydir.scrollTop = eskiST; }
      eskiRenk.forEach(function (x) { try { x.el.style[x.pr] = x.eski; } catch (e) {} });
    };
    /* Genişlik: yatay kaydırılan tablonun tamamı (min-width:800px) sığsın diye kart scrollWidth'i.
       Yükseklik: html2canvas klonu dışlanan öğeler çıktıktan sonra kendi yüksekliğini ölçer. */
    var w = kart.scrollWidth || 0;
    var secenek = {
      scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false, letterRendering: true,
      ignoreElements: izgaraPngYakalaDisiMi,
      onclone: function (klonDoc, klonKart) { izgaraPngKlonTemizle(klonDoc, klonKart, w); }
    };
    if (w > 0) secenek.width = w;
    return window.html2canvas(kart, secenek).then(function (canvas) { geri(); return { canvas: canvas, dosya: izgaraDosyaAdi(kart) }; }, function (e) { geri(); throw e; });
  });
}
function izgaraCanvasBlob(canvas) {
  return new Promise(function (coz, red) {
    if (canvas && typeof canvas.toBlob === "function") canvas.toBlob(function (b) { b ? coz(b) : red(new Error("blob yok")); }, "image/png");
    else red(new Error("toBlob yok"));
  });
}
function izgaraPanoyaYedek(canvas) {
  /* Eski tarayıcı yedeği: data URL'li görseli geçici düzenlenebilir kaba koyup seç/kopyala dener. */
  return new Promise(function (coz) {
    try {
      var kap = document.createElement("div");
      kap.contentEditable = "true";
      kap.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
      var img = document.createElement("img");
      img.src = canvas.toDataURL("image/png");
      kap.appendChild(img);
      document.body.appendChild(kap);
      var sec = window.getSelection ? window.getSelection() : null;
      if (sec && document.createRange) { var ar = document.createRange(); ar.selectNodeContents(kap); sec.removeAllRanges(); sec.addRange(ar); }
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      try { document.body.removeChild(kap); } catch (e2) {}
      coz(ok);
    } catch (e) { coz(false); }
  });
}
function izgaraKopyala(btn) {
  izgaraPngUret(btn).then(function (r) {
    return izgaraCanvasBlob(r.canvas).then(function (blob) {
      if (typeof ClipboardItem !== "undefined" && typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.write) {
        return navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]).then(function () { return "panoya"; }, function () {
          /* Clipboard API reddetti (izin/odak) → eski tarayıcı yedeğini dene. */
          return izgaraPanoyaYedek(r.canvas).then(function (ok) { if (!ok) throw new Error("panoya yazılamadı"); return "yedek"; });
        });
      }
      return izgaraPanoyaYedek(r.canvas).then(function (ok) { if (!ok) throw new Error("panoya yazılamadı"); return "yedek"; });
    });
  }).then(function () { toast("Görsel panoya kopyalandı ✓", "basarili"); })
    .catch(function () { toast("Görsel panoya kopyalanamadı — İndir ile kaydedin.", "hata"); });
}
function izgaraIndir(btn) {
  izgaraPngUret(btn).then(function (r) {
    var a = document.createElement("a");
    a.download = r.dosya;
    a.href = r.canvas.toDataURL("image/png");
    document.body.appendChild(a); a.click(); if (a.remove) a.remove();
    toast("Görsel indirildi ✓ " + r.dosya, "basarili");
  }).catch(function () { toast("Görsel oluşturulamadı.", "hata"); });
}
/* KS-GRID-DUZEN: yana kaydırma ipucu ilk GERÇEK kullanıcı yatay kaydırmasında gizlenir.
   Programatik scrollLeft değişimi ipucunu gizlemez: bayrak YALNIZ kullanıcı etkileşimiyle (pointer/wheel) açılır. */
var ksKaydirKullaniciBayragi = false;
var ksKaydirBayrakZaman = null;
function ksKaydirKullaniciEtkilesimi() {
  ksKaydirKullaniciBayragi = true;
  try {
    if (ksKaydirBayrakZaman) clearTimeout(ksKaydirBayrakZaman);
    ksKaydirBayrakZaman = setTimeout(function () { ksKaydirKullaniciBayragi = false; }, 5000);
  } catch (e) {}
}
function ksYanaKaydirIpucuGizle(kaydirEl) {
  if (!kaydirEl) return false;
  var sar = kaydirEl.parentElement || null;
  var kart = sar ? (sar.parentElement || null) : null;
  var ipucu = kart && kart.querySelector ? kart.querySelector(".ks-yana-kaydir") : null;
  if (!ipucu || !ipucu.classList) return false;
  ipucu.classList.add("ks-ipucu-gizli");
  return true;
}
function ksKaydirKaydirilinca(kaydirEl, scrollLeft) {
  if (!ksKaydirKullaniciBayragi) return false;
  if (!(scrollLeft > 0)) return false;
  ksKaydirKullaniciBayragi = false;
  return ksYanaKaydirIpucuGizle(kaydirEl);
}
/* C3: bugün görünümünde mevcut/gelecek en yakın saate bir kez ortala (Mola hariç).
   Yalnız günlük ızgarada, konteyner yatay taşıyorsa (mobil) çalışır; 1280px'te kaydırma yapmaz.
   Programatik scrollLeft kullanıcı bayrağı açmadığı için "yana kaydır" ipucu gizlenmez. */
var ksGunlukOtoKaydirTarih = "";
function ksGunlukOtoKaydir() {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return;
  var bugun = (typeof todayKey === "function") ? todayKey() : "";
  if (!bugun || ksGunlukOtoKaydirTarih === bugun) return;
  var kartlar = document.querySelectorAll('#derslerBolum [data-izgara-kart="gunluk"][data-izgara-tarih="' + bugun + '"]');
  if (!kartlar || !kartlar.length) return;
  var simdi = new Date();
  var dk = simdi.getHours() * 60 + simdi.getMinutes();
  function dkCevir(t) { var p = String(t || "").split(":"); return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0); }
  var secSira = KISA_KOD.length - 1;
  for (var i = 0; i < KISA_KOD.length; i++) {
    if (dk <= dkCevir(KISA_KOD[i].e)) { secSira = i; break; }
  }
  var thPos = secSira < 4 ? secSira : secSira + 1; /* Mola kolonu (4. sıra) atlanır */
  var yapildi = false;
  Array.prototype.forEach.call(kartlar, function (kart) {
    var kaydir = kart && kart.querySelector ? kart.querySelector(".ks-tablo-kaydir") : null;
    if (!kaydir || !(kaydir.scrollWidth > kaydir.clientWidth + 1)) return;
    var th = kart.querySelectorAll("thead th")[thPos + 1];
    if (!th) return;
    var br = kaydir.getBoundingClientRect(), tr = th.getBoundingClientRect();
    var max = kaydir.scrollWidth - kaydir.clientWidth;
    var hedef = kaydir.scrollLeft + (tr.left - br.left) - (kaydir.clientWidth - tr.width) / 2;
    kaydir.scrollLeft = Math.max(0, Math.min(max, Math.round(hedef)));
    yapildi = true;
  });
  if (yapildi) ksGunlukOtoKaydirTarih = bugun;
}
var ksSonPointerHedef = null; /* B5/2 + DERS-TASI: detay butonu sürükleme guard'ı için son pointerdown hedefi */
if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("pointerdown", function (ev) {
    var h = ev && ev.target;
    /* B5/2 + DERS-TASI: son pointerdown hedefi tutulur — detay butonundan başlayan sürükleme kartı taşımaz. */
    ksSonPointerHedef = h || null;
    if (h && typeof h.closest === "function" && h.closest(".ks-tablo-kaydir")) ksKaydirKullaniciEtkilesimi();
  }, true);
  /* B5/2 + DERS-TASI: detay butonu sürükleme kaynağı DEĞİL (draggable="false"); buton üzerinde başlayan
     dragstart capture'da engellenir. Kart (td) sürüklenebilir kalır — günlük ve haftalık ızgarada AYNI kural. */
  document.addEventListener("dragstart", function (ev) {
    var h = ksSonPointerHedef;
    if (!h || typeof h.closest !== "function") return;
    if (h.closest(".ks-hucre-detay-btn")) {
      if (typeof ev.preventDefault === "function") ev.preventDefault();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      dersDropHedef = null;
    }
  }, true);
  document.addEventListener("wheel", function (ev) {
    var h = ev && ev.target;
    if (h && typeof h.closest === "function" && h.closest(".ks-tablo-kaydir")) ksKaydirKullaniciEtkilesimi();
  }, { passive: true, capture: true });
  document.addEventListener("scroll", function (ev) {
    var el = ev && ev.target;
    if (el && el.classList && typeof el.classList.contains === "function" && el.classList.contains("ks-tablo-kaydir")) {
      ksKaydirKaydirilinca(el, el.scrollLeft);
    }
  }, true);
}
if (typeof window !== "undefined") {
  window.ksYanaKaydirIpucuGizle = ksYanaKaydirIpucuGizle;
  window.ksKaydirKaydirilinca = ksKaydirKaydirilinca;
  window.ksGunlukOtoKaydir = ksGunlukOtoKaydir;
  window.dersDetayAc = dersDetayAc;
  window.dersDetayKapat = dersDetayKapat;
  window.ksHucreEnter = ksHucreEnter;
  window.izgaraKopyala = izgaraKopyala;
  window.izgaraIndir = izgaraIndir;
  window.izgaraPngUret = izgaraPngUret;
  window.izgaraPngYakalaDisiMi = izgaraPngYakalaDisiMi;
  window.izgaraPngKlonTemizle = izgaraPngKlonTemizle;
  window.izgaraAksiyonHTML = izgaraAksiyonHTML;
  window.ksLejantHTML = ksLejantHTML;
  window.kisaTarihTR = kisaTarihTR;
}

/* ---- Program dosyasını (index.html) bilgisayara indir ---- */
function indirApp() {
  var ad = "YKS-Birebir-Takip.html";
  var kaydet = function (icerik) {
    var blob = new Blob([icerik], { type: "text/html;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = ad;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast("İndirme başladı. Dosya İndirilenler klasörüne kaydedildi — masaüstüne taşıyıp çift tıklayın.", "basarili");
  };
  var sayfaKaynagi = function () {
    try {
      fetch(window.location.href.split("#")[0], { cache: "no-store" })
        .then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (t) { kaydet(t); })
        .catch(function () { indirYerelKopya(); });
    } catch (e) { indirYerelKopya(); }
  };
  function indirYerelKopya() {
    try {
      kaydet("<!DOCTYPE html>\n" + document.documentElement.outerHTML);
    } catch (e) {
      toast("Buradan indirme engellendi. Sol taraftaki dosya listesinden index.html dosyasını indirmeyi deneyin.", "hata");
    }
  }
  sayfaKaynagi();
}


/* KART-KOLON-YAMASI: iki-kolon wrapper onarımı (idempotent, silici yazım yok)
   planKart ve havuzBolum statik markup'ta tek #ks-kart-kolon wrapper'ının iki kolonunda
   durur; render'lar kartların İÇİNİ yazar (havuzBolum.innerHTML / form alanları),
   wrapper'a dokunmaz. Wrapper DOM'dan kaldırıldıysa (dış müdahale) orijinal yerinde
   yeniden kurulur; VARSA hiçbir şey yapmaz (duplicate imkânsız). */
function kartKolonOnar() {
  if (document.getElementById("ks-kart-kolon")) return; /* zaten var — dokunma */
  var plan = document.getElementById("planKart");
  var havuz = document.getElementById("havuzBolum");
  if (!plan || !havuz) return;
  var w = document.createElement("div"); w.id = "ks-kart-kolon";
  var sol = document.createElement("div"); sol.id = "ks-kart-kolon-sol";
  var sag = document.createElement("div"); sag.id = "ks-kart-kolon-sag";
  var parent = plan.parentNode;
  var sonraki = havuz.parentNode === parent ? havuz.nextSibling : null;
  sol.appendChild(plan); sag.appendChild(havuz);
  w.appendChild(sol); w.appendChild(sag);
  if (parent && parent.insertBefore) parent.insertBefore(w, sonraki);
  else if (parent && parent.appendChild) parent.appendChild(w);
}

/* ---- Başlangıç ---- */
renderFormDestek();
yenile();
/* RİSK-RADARI-BİLDİRİMİ: açılışta bir kez, veri yerleştikten sonra sağ altta uyarı. */
setTimeout(riskRadarToast, 900);
donemOnarimPlanla(); /* DONEM-DOM-DÜZELTMESİ: boot'un en son noktası — observer mutlaka kurulur */
/* DONEM-DOM-SELF-CHECK: yalnızca BİR KEZ, onarım zinciri bittikten sonra (setTimeout 0) raporlar — render döngüsünde DEĞİL. */
setTimeout(donemOzDenetim, 0);
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") { onayKapat(); if (typeof katilimNotKapat === "function") katilimNotKapat(); pngKapat(); } /* D64-MODAL: Escape WhatsApp penceresini kapatmaz */
});

/* EXCEL-UI-YAMASI: csvYonetimKartHTML içindeki çift artı (unary + → NaN) giderildi ve EK-DERS satırına eksik artı eklendi. Etiket/buton/CSV davranışı değişmedi. */

/* ═══════════════════════════════════════════════════════════════
   D64-KARNE-PNG — ÖĞRENCİ GELİŞİM KARNESİ (PNG)
   - karneVerisi(ogrId): TEK veri toplayıcı. Kaynak: localStorage arşivi (LS_KEY).
     Takip modülü (takip-sistem.js) yoklamalar/ödevler/kütüphane/görüşmeleri YALNIZ
     arşive yazar; app.js DB'si bu alanları taşımaz. DB yalnız YEDEK kaynaktır.
   - Ölçüm penceresi: son 30 gün — analiz ekranındaki karnelerle AYNI kural:
       Katılım = (geldi + geç) / (iptal hariç yoklamalar)
       Ödev    = yapıldı / (bekliyor hariç değerlendirilmiş ödevler)
       Kütüphane = son 30 günde geldi/geç gün sayısı (hedef 20 gün)
       Genel puan = katılım %50 + ödev %30 + kütüphane %20
   - karneHTML(v): SALT HTML üretir (yan etki YOK); html2canvas için tüm stiller inline,
     class= KULLANILMAZ. Logo/renk kilitlerine dokunulmaz; kartta marka SVG'si yoktur.
   - window.__karneAc(ogrId): kartı ekran dışında üretir → html2canvas → PNG indirir.
     VERİ YAZMAZ (saveDB / localStorage.setItem çağrısı YOK). Telefon kartta YER ALMAZ.
   ═══════════════════════════════════════════════════════════════ */
var KARNE_PENCERE_GUN = 30;

function karneArsiv() {
  try {
    var d = JSON.parse(localStorage.getItem(LS_KEY) || "{}");
    if (d && typeof d === "object") return d;
  } catch (e) { /* bozuk kayıt: DB'ye düş */ }
  return (typeof DB !== "undefined" && DB) ? DB : {};
}

/* Takip modülündeki ktDurum ile aynı sözleşme (eski {giris,cikis} kayıtları "geldi" sayılır). */
function karneKtDurum(v) {
  if (v === "geldi" || v === "gelmedi" || v === "gec") return v;
  if (v && typeof v === "object" && v.giris) return "geldi";
  return "";
}

function karneDersEtiket(durum) {
  return ({ geldi: "Geldi", gelmedi: "Gelmedi", gec: "Geç", iptal: "İptal" })[durum] || String(durum || "—");
}

function karneDersRenk(durum) {
  if (durum === "geldi") return { renk: "#15803d", bg: "#dcfce7" };
  if (durum === "gelmedi") return { renk: "#b91c1c", bg: "#fee2e2" };
  if (durum === "gec") return { renk: "#b45309", bg: "#fef3c7" };
  return { renk: "#475569", bg: "#f1f5f9" };
}

/* Dosya adı: Türkçe transliterasyon + yol/istek zararlıları temizlenir (ders kartıyla aynı kural). */
function karneSlug(s) { return trSlug(s); }

function karneVerisi(ogrId) {
  var id = String(ogrId == null ? "" : ogrId);
  var arsiv = karneArsiv();
  var ogrenciler = (Array.isArray(arsiv.ogrenciler) && arsiv.ogrenciler.length)
    ? arsiv.ogrenciler
    : ((typeof DB !== "undefined" && DB && Array.isArray(DB.ogrenciler)) ? DB.ogrenciler : []);
  var ogr = ogrenciler.filter(function (o) { return o && String(o.id) === id; })[0];
  if (!ogr && typeof DB !== "undefined" && DB && Array.isArray(DB.ogrenciler)) {
    ogr = DB.ogrenciler.filter(function (o) { return o && String(o.id) === id; })[0];
  }
  if (!ogr) return null;

  var ad = ogr.adSoyad || ogr.ad || "Öğrenci";
  var sinif = String(ogr.sinif || "—");
  var limit = addDaysKey(todayKey(), -KARNE_PENCERE_GUN);

  /* Ders yoklaması: son 30 gün sayılır; iptal katılıma girmez. Son dersler TÜM geçmişten (en yeni 5). */
  var yoklamalar = (arsiv.yoklamalar && typeof arsiv.yoklamalar === "object") ? arsiv.yoklamalar : {};
  var dersToplam = 0, dersGelen = 0, sonDersler = [];
  Object.keys(yoklamalar).sort().reverse().forEach(function (t) {
    var gun = yoklamalar[t] || {};
    var kayit = gun[sinif] && gun[sinif][id];
    if (!kayit) return;
    var durum = (typeof kayit === "string") ? kayit : (kayit.durum || "");
    if (!durum) return;
    sonDersler.push({ tarih: t, durum: durum });
    if (t < limit || durum === "iptal") return;
    dersToplam++;
    if (durum === "geldi" || durum === "gec") dersGelen++;
  });

  /* Ödevler: bekleyen değerlendirilmemiş sayılır; son 30 gün. */
  var odevler = Array.isArray(arsiv.odevler) ? arsiv.odevler : [];
  var odevToplam = 0, odevYapilan = 0, odevBekleyen = 0;
  odevler.forEach(function (o) {
    if (!o || !o.durumlar) return;
    var d = o.durumlar[id];
    if (!d) return;
    if (String(o.olusturmaTarihi || "") < limit) return;
    if (d === "bekliyor") { odevBekleyen++; return; }
    odevToplam++;
    if (d === "yapildi") odevYapilan++;
  });

  /* Kütüphane: son 30 günde geldi/geç gün sayısı. */
  var kutuphane = (arsiv.kutuphane && typeof arsiv.kutuphane === "object") ? arsiv.kutuphane : {};
  var ktGun = 0;
  Object.keys(kutuphane).forEach(function (t) {
    if (t < limit) return;
    var k = karneKtDurum((kutuphane[t] || {})[id]);
    if (k === "geldi" || k === "gec") ktGun++;
  });

  /* Birebir dersler: tamamlanan kayıtlar (analiz ekranıyla aynı kural). */
  var dersler = (Array.isArray(arsiv.dersler) && arsiv.dersler.length)
    ? arsiv.dersler
    : ((typeof DB !== "undefined" && DB && Array.isArray(DB.dersler)) ? DB.dersler : []);
  var birebir = dersler.filter(function (d) {
    return d && dersOgrenciyeAitMi(d, id) && d.durum === "tamamlandi";
  }).length;

  /* Görüşmeler: tür + öncelik sayıları (öncelik yoksa "genel" — takip modülüyle aynı varsayılan). */
  var gorusme = { toplam: 0, ogrenci: 0, veli: 0, sikayet: 0, acil: 0, onemli: 0, genel: 0 };
  (Array.isArray(arsiv.gorusmeler) ? arsiv.gorusmeler : []).forEach(function (g) {
    if (!g || String(g.ogrId || "") !== id) return;
    gorusme.toplam++;
    if (g.tur === "ogrenci" || g.tur === "veli" || g.tur === "sikayet") gorusme[g.tur]++;
    var onc = (g.oncelik === "acil" || g.oncelik === "onemli") ? g.oncelik : "genel";
    gorusme[onc]++;
  });

  var katilim = dersToplam > 0 ? Math.round((dersGelen / dersToplam) * 100) : 0;
  var odev = odevToplam > 0 ? Math.round((odevYapilan / odevToplam) * 100) : 0;
  var ktPuan = Math.min(ktGun, 20) / 20 * 100;
  var puan = Math.round((katilim * 0.5) + (odev * 0.3) + (ktPuan * 0.2));

  return {
    id: id, ad: ad, sinif: sinif,
    tarih: todayKey(), tarihTR: fmtTR(todayKey()), pencere: KARNE_PENCERE_GUN,
    katilim: katilim, dersGelen: dersGelen, dersToplam: dersToplam,
    devamsiz: Math.max(0, dersToplam - dersGelen),
    odev: odev, odevYapilan: odevYapilan, odevToplam: odevToplam, odevBekleyen: odevBekleyen,
    ktGun: ktGun, birebir: birebir, gorusme: gorusme, puan: puan,
    sonDersler: sonDersler.slice(0, 5)
  };
}

/* KARNE-YAZI-DUZENI: html2canvas `normal`/`Inter` line-height ve web font metriklerini
   güvenilir çözemiyor → metinler dikey sıkışıyor/üst üste biniyor. Her METİN elementine
   sistem fontu (Arial) + 1.5 satır yüksekliği eklenir. Yalnız YAPRAK metin elementleri
   hedeflenir (içinde başka etiket yok); elementte zaten line-height varsa (ikon kutusu 44px,
   alt bilgi 1.6) o değer korunur — eklenen stil başa yazıldığı için yerel değer kazanır. */
function karneMetinStili(html) {
  var yazi = "font-family:Arial,Helvetica,sans-serif;line-height:1.5;";
  return String(html || "").replace(/<(div|span)([^>]*)>/gi, function (tam, etiket, ozellik, konum, kaynak) {
    var icerik = kaynak.slice(konum + tam.length).split("<")[0];
    if (!/[^\s]/.test(icerik)) return tam;          /* yaprak değil: sarmalayıcı */
    if (/font-family:/i.test(ozellik) || /line-height:/i.test(ozellik)) return tam;
    if (/style="/i.test(ozellik)) return tam.replace(/style="/i, 'style="' + yazi);
    return "<" + etiket + ozellik + ' style="' + yazi + '">';
  });
}

/* KARNE-HTML2CANVAS-UYUM: html2canvas 1.4.1 sınırları —
   - Tailwind/`class=` YOK, `oklch()` YOK: tüm renkler HEX (background-color/border-color longhand).
   - box-shadow / filter / backdrop-filter / gradient / transform YOK.
   - flex/grid/tablo/inline-block YOK: blok akışı + `position:absolute` + sabit piksel geometri
     (vendor html2canvas 1.4.1 tablo/flex yerleşim motoru içermez; kutular left:0/222/444 px).
   - overflow:hidden YALNIZ metin kırpmada (bar kapsayıcılarında yükseklik + genişlik yeterli). */
function karneHTML(v) {
  v = v || {};
  var puan = Math.max(0, Math.min(100, Number(v.puan) || 0));
  var renk = puan >= 80 ? "#16a34a" : (puan >= 60 ? "#d97706" : "#dc2626");
  var seviye = puan >= 80 ? "Çok iyi" : (puan >= 60 ? "Gelişiyor" : "Destek gerekli");
  var seviyeBg = puan >= 80 ? "#ecfdf5" : (puan >= 60 ? "#fffbeb" : "#fef2f2");
  var yaziTemel = 'font-family:Arial,Helvetica,sans-serif;line-height:1.5;';
  var etiketStil = yaziTemel + 'font-size:8.5px;font-weight:800;letter-spacing:.08em;color:#94a3b8;margin-bottom:4px;white-space:nowrap;overflow:hidden';
  var kirpStil = yaziTemel + 'white-space:nowrap;overflow:hidden';
  var pencere = esc(String(v.pencere || KARNE_PENCERE_GUN));

  /* İlerleme çubuğu: iç içe iki div — flex/grid/table YOK, yüzde genişlik dinamik. */
  function bar(yuzde, barRenk) {
    var y = Math.max(0, Math.min(100, Number(yuzde) || 0));
    return '<div style="width:100%;height:10px;background-color:#e2e8f0;margin-top:8px;font-size:0;line-height:0">' +
      '<div style="width:' + y + '%;height:10px;background-color:' + barRenk + ';font-size:0;line-height:0"></div></div>';
  }
  /* Ölçü kutuları: MUTLAK konum (left px) — html2canvas tablo/flex yerleşimi YAPMIYOR,
     bu yüzden 3 sütun sabit piksel geometriyle yerleştirilir (kart içerik genişliği 660px). */
  function olcu(sol, arka, akant, etiket, deger, alt, yuzde) {
    return '<div style="position:absolute;left:' + sol + 'px;top:0;width:210px;height:120px;background-color:' + arka + ';border-radius:12px">' +
      '<div style="padding:12px 14px">' +
        '<div style="' + etiketStil + '">' + etiket + "</div>" +
        '<div style="font-size:22px;font-weight:800;color:' + akant + ';line-height:1.1;' + kirpStil + '">' + esc(deger) + "</div>" +
        '<div style="font-size:10px;font-weight:600;color:#64748b;margin-top:3px;' + kirpStil + '">' + esc(alt) + "</div>" +
        bar(yuzde, akant) +
      "</div></div>";
  }
  function mini(sol, etiket, deger, alt) {
    return '<div style="position:absolute;left:' + sol + 'px;top:0;width:210px;height:80px;background-color:#f8fafc;border-radius:10px">' +
      '<div style="padding:10px 12px">' +
        '<div style="' + etiketStil + '">' + etiket + "</div>" +
        '<div style="font-size:14px;font-weight:800;color:#1e293b;' + kirpStil + '">' + esc(deger) + "</div>" +
        (alt ? '<div style="font-size:10px;font-weight:600;color:#94a3b8;margin-top:1px;' + kirpStil + '">' + esc(alt) + "</div>" : "") +
      "</div></div>";
  }

  var sonSatir = "";
  (Array.isArray(v.sonDersler) ? v.sonDersler : []).forEach(function (d) {
    var r = karneDersRenk(d && d.durum);
    sonSatir += '<div style="position:relative;height:30px;border-bottom:1px solid #f1f5f9">' +
      '<div align="left" style="position:absolute;left:0;top:8px;width:300px;font-size:12px;color:#475569;font-weight:600;' + kirpStil + '">' + esc(fmtTR(d && d.tarih)) + '</div>' +
      '<div align="right" style="position:absolute;right:0;top:5px;background-color:' + r.bg + ';color:' + r.renk + ';font-weight:800;font-size:10.5px;padding:2px 8px;border-radius:8px">' + esc(karneDersEtiket(d && d.durum)) + '</div>' +
    '</div>';
  });

  var g = v.gorusme || {};
  /* TÜM YERLEŞİM: blok + mutlak konum. display:flex / grid / table / inline-block YOK.
     Kart toplam genişliği 712 + 2×24 padding = 760px → gizli kapsayıcı (760px) ile birebir.
     İç kart içerik genişliği 660px → 210px kutu + 12px boşluk × 3 = 654px. */
  var html = '<div id="karneGovde" style="width:712px;background-color:#f4f6fa;color:#0f172a;font-family:Arial,Helvetica,sans-serif;line-height:1.5;padding:24px;border-radius:16px">' +
    '<div style="background-color:#ffffff;border-radius:14px;padding:24px 26px;color:#0f172a">' +
      '<div align="left" style="width:44px;height:44px;background-color:#14b8a6;border-radius:12px;color:#ffffff;text-align:center;font-size:20px;line-height:44px;margin-bottom:10px">📊</div>' +
      '<div align="left" style="font-size:16px;font-weight:800;color:#0f172a;' + kirpStil + '">Öğrenci Gelişim Karnesi</div>' +
      '<div align="left" style="font-size:10px;color:#94a3b8;margin-top:2px;' + kirpStil + '">FORMÜL KURS · Son ' + pencere + ' gün · ' + esc(v.tarihTR || fmtTR(v.tarih)) + '</div>' +
      '<div style="border-top:1px solid #f1f5f9;margin:14px 0"></div>' +
      /* PUAN: halka YOK — düz metin + renkli blok (istenen). */
      '<div align="left" style="background-color:' + seviyeBg + ';border-left:6px solid ' + renk + ';padding:12px 14px;border-radius:10px">' +
        '<div style="' + yaziTemel + 'font-size:22px;font-weight:800;color:' + renk + ';white-space:nowrap;overflow:hidden">PUAN: ' + puan + '</div>' +
        '<div style="font-size:11px;font-weight:700;color:#475569;margin-top:2px;' + kirpStil + '">100 üzerinden · Genel Gelişim: ' + seviye + '</div>' +
        '<div style="font-size:10px;font-weight:700;color:#64748b;margin-top:2px;' + kirpStil + '">Katılım %50 · Ödev %30 · Kütüphane %20</div>' +
      '</div>' +
      '<div align="left" style="background-color:#f8fafc;border-radius:12px;padding:14px 16px;margin-top:12px">' +
        '<div style="' + etiketStil + '">DEĞERLİ ÖĞRENCİMİZ</div>' +
        '<div style="font-size:20px;font-weight:800;color:#0f172a;' + kirpStil + '">' + esc(v.ad) + '</div>' +
        '<div style="font-size:12px;font-weight:700;color:#4338ca;margin-top:4px;' + kirpStil + '">🏫 ' + esc(v.sinif) + '</div>' +
      '</div>' +
      '<div align="left" style="font-size:11px;font-weight:800;color:#0f172a;margin-top:14px">📈 Gelişim Ölçüleri</div>' +
      '<div style="position:relative;height:122px;margin-top:6px">' +
        olcu(0, "#eff9f7", "#14b8a6", "🏫 DERS KATILIMI", "%" + (Number(v.katilim) || 0), (Number(v.dersGelen) || 0) + " / " + (Number(v.dersToplam) || 0) + " ders", v.katilim) +
        olcu(222, "#f0f4fa", "#6366f1", "📝 ÖDEV TAMAMLAMA", "%" + (Number(v.odev) || 0), (Number(v.odevYapilan) || 0) + " / " + (Number(v.odevToplam) || 0) + " ödev", v.odev) +
        olcu(444, "#fff8f2", "#f59e0b", "📚 KÜTÜPHANE", (Number(v.ktGun) || 0) + " gün", "hedef 20 gün", Math.min(100, ((Number(v.ktGun) || 0) / 20) * 100)) +
      '</div>' +
      '<div style="position:relative;height:82px;margin-top:6px">' +
        mini(0, "🎓 BİREBİR DERS", (Number(v.birebir) || 0) + " ders", "tamamlanan") +
        mini(222, "📞 GÖRÜŞME", (Number(g.toplam) || 0) + " kayıt", (Number(g.acil) || 0) + " acil öncelikli") +
        mini(444, "⚠️ DEVAMSIZLIK", (Number(v.devamsiz) || 0) + " ders", "son " + pencere + " gün") +
      '</div>' +
      '<div align="left" style="margin-top:14px;font-size:11px;font-weight:800;color:#0f172a">🗓️ Son Dersler</div>' +
      (sonSatir || '<div align="left" style="padding:8px 0;color:#94a3b8;font-size:12px">Ders kaydı yok.</div>') +
      '<div align="left" style="margin-top:14px;border-top:1px solid #e2e8f0;padding-top:10px;color:#64748b;font-size:10.5px;line-height:1.6">' +
        '<div>Bu karne son ' + pencere + ' günün ders katılımı, ödev ve kütüphane kayıtlarından otomatik oluşturuldu.</div>' +
        '<div>Devam eden çalışmaların için teşekkürler — hedeflerine birlikte ilerliyoruz.</div>' +
        '<div style="margin-top:7px;padding-top:7px;border-top:1px solid #e2e8f0;letter-spacing:0.55px;color:#94a3b8">— FORMÜL KURS REHBERLİK SERVİSİ</div>' +
      '</div>' +
    '</div>' +
  '</div>';
  return karneMetinStili(html);
}

/* KARNE-OKLCH-TEMIZLIK: html2canvas 1.4.1 `oklch()` parse edemez (Tailwind v4 renkleri).
   html2canvas hedef elementi klonlarken stil sayfalarını da klonlar; klonun HESAPLANMIŞ
   renklerinde oklch/color-mix kalırsa render 'Attempting to parse an unsupported color
   function "oklch"' ile düşer. İki katmanlı temizlik (yalnız KLON üzerinde — canlı DOM'a
   ve dolayısıyla sayfaya DOKUNMAZ):
   (1) klondaki tüm hesaplanmış renkleri HEX'e sabitle,
   (2) klondan stil sayfalarını kaldır: karne şablonu %100 inline + HEX olduğu için görünüm
       değişmez, oklch kaynağı (Tailwind v4) ise hiç yüklenmez. */
function karneRenkDesteklenmiyor(deger) {
  var d = String(deger || "");
  return d.indexOf("oklch") >= 0 || d.indexOf("color-mix") >= 0 || d.indexOf("lab(") >= 0 || d.indexOf("lch(") >= 0;
}
function karneKlonTemizle(klonDoc) {
  if (!klonDoc) return;
  var pencere = klonDoc.defaultView || window;
  var renkOzellikleri = ["borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor",
    "outlineColor", "textDecorationColor", "caretColor", "columnRuleColor", "fill", "stroke"];
  try {
    Array.prototype.forEach.call(klonDoc.querySelectorAll("*"), function (el) {
      var stil = pencere.getComputedStyle(el);
      if (!stil) return;
      if (karneRenkDesteklenmiyor(stil.color)) el.style.color = "#000000";
      if (karneRenkDesteklenmiyor(stil.backgroundColor)) el.style.backgroundColor = "#ffffff";
      if (karneRenkDesteklenmiyor(stil.borderColor)) el.style.borderColor = "#cccccc";
      renkOzellikleri.forEach(function (oz) {
        if (karneRenkDesteklenmiyor(stil[oz])) {
          el.style[oz] = (oz === "fill" || oz === "stroke") ? "none" : "#cccccc";
        }
      });
      if (karneRenkDesteklenmiyor(stil.backgroundImage)) el.style.backgroundImage = "none";
      if (karneRenkDesteklenmiyor(stil.boxShadow)) el.style.boxShadow = "none";
    });
  } catch (e) { /* klon taraması başarısız olsa da stil sayfası temizliği devam eder */ }
  try {
    Array.prototype.forEach.call(klonDoc.querySelectorAll('link[rel="stylesheet"], style'), function (n) {
      if (n && n.parentNode) n.parentNode.removeChild(n);
    });
  } catch (e) { /* stil sayfası yoksa/erişilemezse zararsız */ }
}

/* PNG blob: önce toBlob; null/atarsa toDataURL yedeği (html2canvas canvas'ı boş kaldıysa
   burada da null döner ve çağıran kullanıcıya hata gösterir). */
function karnePngBlob(canvas, cb) {
  if (!canvas || !canvas.width || !canvas.height) { cb(null); return; }
  function dataUrlYedek() {
    try {
      var du = canvas.toDataURL("image/png");
      if (!du || du.indexOf("data:image/png") !== 0) { cb(null); return; }
      var ikili = atob(du.split(",")[1] || "");
      var dizi = new Uint8Array(ikili.length);
      for (var i = 0; i < ikili.length; i++) dizi[i] = ikili.charCodeAt(i);
      cb(new Blob([dizi], { type: "image/png" }));
    } catch (e) { cb(null); }
  }
  if (typeof canvas.toBlob !== "function") { dataUrlYedek(); return; }
  try {
    canvas.toBlob(function (blob) { if (blob) cb(blob); else dataUrlYedek(); }, "image/png");
  } catch (e) { dataUrlYedek(); }
}

/* Karne PNG: veri YAZMAZ; kart her çağrıda yeniden üretilir ve indirme sonrası temizlenir.
   KARNE-HTML2CANVAS-UYUM: gizli kapsayıcı display:block + açık genişlik; hata konsola yazılır. */
window.__karneAc = function (ogrId) {
  /* ÇİFT ÇALIŞTIRMA KORUMASI: ikinci tıklama, ilk render'ın kartını (.finally) boşaltıp
     html2canvas'ı reddettiriyordu → dosya inmesine rağmen kırmızı "Görsel oluşturulamadı."
     uyarısı çıkıyordu. Render sürerken yeni istek yok sayılır. */
  if (window.__karneCalisiyor) return;
  var v = karneVerisi(ogrId);
  if (!v) { toast("Öğrenci bulunamadı.", "hata"); return; }
  if (!window.html2canvas) {
    __libYukle("html2canvas").then(function () { window.__karneAc(ogrId); }).catch(function () { toast("Görsel motoru (html2canvas) yüklenemedi. Sayfayı yenileyin.", "hata"); });
    return;
  }
  var el = document.getElementById("karneRapor");
  if (!el) {
    el = document.createElement("div");
    el.id = "karneRapor";
    document.body.appendChild(el);
  }
  /* KARNE-OKLCH-TEMIZLIK: hedef elementin KENDİ rengi/zemini de explicit HEX olmalı —
     aksi hâlde body'den miras alman değer html2canvas'ın ilk parse ettiği renk olur. */
  el.style.cssText = "position:absolute; left:-9999px; top:0; display:block; width:760px; background-color:#f4f6fa; color:#0f172a; font-family:Arial,Helvetica,sans-serif; line-height:1.5;";
  el.innerHTML = karneHTML(v);
  function dosyaAdi() {
    return "karne-" + (karneSlug(v.ad) || "ogrenci") + "-" + v.tarih + ".png";
  }
  var bitti = false;
  var indirildi = false;
  function indir(blob) {
    if (bitti || !blob) return;
    bitti = true;
    var ad = dosyaAdi();
    try {
      var a = document.createElement("a");
      a.download = ad; a.href = URL.createObjectURL(blob);
      document.body.appendChild(a); a.click(); a.remove();
      indirildi = true;
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      toast("Karne hazır: indirildi (" + ad + ").", "basarili");
    } catch (e) {
      console.error("KARNE İNDİRME HATASI:", e);
      toast("Görsel oluşturulamadı.", "hata");
    }
  }
  window.__karneCalisiyor = true;
  html2canvas(el, { scale: 2, backgroundColor: "#f4f6fa", useCORS: false, allowTaint: false, foreignObjectRendering: false, logging: false, onclone: karneKlonTemizle })
    .then(function (canvas) {
      /* toBlob null/başarısız → karnePngBlob içinde toDataURL yedeği devreye girer.
         İkisi de boşsa sessiz kalınır (konsol); başarılı indirmede uyarı GÖSTERİLMEZ. */
      karnePngBlob(canvas, function (blob) {
        if (blob) { indir(blob); return; }
        console.error("KARNE PNG BOŞ: toBlob ve toDataURL sonuç vermedi.", canvas && canvas.width, canvas && canvas.height);
      });
    })
    .catch(function (err) {
      console.error("KARNE HTML2CANVAS HATASI:", err);
      /* Dosya indiyse hata uyarısı GÖSTERİLMEZ — kullanıcı zaten karneyi aldı. */
      if (!indirildi) toast("Görsel oluşturulamadı.", "hata");
    })
    .finally(function () {
      window.__karneCalisiyor = false;
      var r = document.getElementById("karneRapor"); if (r) r.innerHTML = "";
    });
};/* ===== D74-RAPOR-MERKEZI: Takip › Rapor Merkezi =====
   Takip sekmesine eklenen üç modülün veri + görünüm katmanı:
     1) Tüm Birebir Dersler (filtrelenebilir master liste) + iki özet istatistik kartı
     2) Devamsızlık Raporu (dönem filtreli öğrenci tablosu)
     3) Eksik Veli Numarası (Yönetim › düzenleme kısayolu)
   SALT OKUNUR: DB'yi okur, hiçbir kaydı değiştirmez. Filtre durumu yalnız bellekte tutulur. */
(function () {
  "use strict";
  var RP = (window.__rpDurum = window.__rpDurum || {
    bolum: "liste",       /* liste | devamsizlik | numara */
    ogrenci: "",
    ogrArama: "",         /* RP-OGR-COMBO: öğrenci arama metni */
    ogrAcik: false,       /* RP-OGR-COMBO: açılır liste açık mı */
    ogrtArama: "",        /* RP-OGRT-COMBO: öğretmen arama metni */
    ogrtAcik: false,      /* RP-OGRT-COMBO: açılır liste açık mı */
    ogretmen: "",
    durum: "yapilan",     /* yapilan (varsayılan) | yapildi | gelmedi | planlandi | tumu */
    bas: "",
    bit: "",
    donem: "buDonem",     /* son30 | buDonem | tum */
    /* ÖZEL-RAPOR: kullanıcı hangi veri türlerinin çıktıya gireceğini seçer. */
    sinif: "",           /* SINIF-FILTRESİ: "" = tüm sınıflar; liste + devamsızlık raporunu süzer */
    ders: "",            /* RP-DERS-FILTRE: "" = tüm dersler; seçili ders/branş kanonik kodu (ör. mat) */
    ozel: { birebir: true, odev: true, sinav: false, gorusme: false, sadeceYapilan: false, bas: "", bit: "" }
  });

  var DURUM_ETIKET = {
    planlandi: ["Planlandı", "bg-slate-100 text-slate-600 border-slate-200"],
    yapildi: ["Yapıldı", "bg-emerald-100 text-emerald-700 border-emerald-200"],
    gelmedi: ["Öğrenci Gelmedi", "bg-rose-100 text-rose-600 border-rose-200"]
  };
  var SECIM_SINIF = "w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-400/40";
  var BASLIK_SINIF = "block text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1";

  function rpKisiAd(o) { return (o && (o.ad || o.adSoyad)) || "—"; }

  function rpAdHaritasi() {
    var ogr = {}, ogrt = {};
    (DB.ogrenciler || []).forEach(function (o) { if (o && o.id) ogr[o.id] = rpKisiAd(o); });
    (DB.ogretmenler || []).forEach(function (t) { if (t && t.id) ogrt[t.id] = rpKisiAd(t); });
    return { ogr: ogr, ogrt: ogrt };
  }
  function rpOgrenciIdAd() {
    var m = {};
    (DB.ogrenciler || []).forEach(function (o) { if (o && o.ad) m[o.ad] = o.id; });
    return m;
  }
  function rpSiniflar() {
    var gorulen = {}, liste = [];
    (DB.ogrenciler || []).forEach(function (o) {
      var s = String((o && o.sinif) || "").trim();
      if (s && !gorulen[s]) { gorulen[s] = 1; liste.push(s); }
    });
    return liste.sort(function (a, b) { return a.localeCompare(b, "tr"); });
  }
  function rpSinifOgr(o) { return String((o && o.sinif) || "").trim(); }
  function rpSinifSecHTML() {
    if (!rpSiniflar().length) return "";
    var opt = '<option value="">Tüm sınıflar</option>' + rpSiniflar().map(function (s) {
      return '<option value="' + esc(s) + '"' + (s === RP.sinif ? " selected" : "") + ">" + esc(s) + "</option>";
    }).join("");
    return '<div><label class="' + BASLIK_SINIF + '" for="rpSinif">Sınıf</label><select id="rpSinif" onchange="window.__rpFiltre(\'sinif\',this.value)" class="' + SECIM_SINIF + '">' + opt + "</select></div>";
  }
  /* RP-DERS-FILTRE: Ders/Branş filtresi — seçenekler DB'deki ders kayıtları (dersId/dersAd) ve
     öğretmen branşlarından tekrarsız + alfabetik üretilir. Eşleşme trNormalize/bransDersNorm ile
     kanonik ders koduna çözülür (ör. "turkce" → tur, "MAT" → mat). */
  function rpDersKodu(ham) {
    var b = bransDersNorm(ham);
    if (!b) return "";
    if (BRANS_AD_ES[b]) b = BRANS_AD_ES[b];
    var d = DERSLER.filter(function (x) { return bransDersNorm(x.id) === b; })[0];
    return d ? d.id : b;
  }
  function rpDersEtiket(kod) {
    var d = DERS[kod] || DERSLER.filter(function (x) { return bransDersNorm(x.id) === bransDersNorm(kod); })[0];
    var ham = d ? d.ad : String(kod || "");
    if (!ham) return "";
    return ham.charAt(0).toLocaleUpperCase("tr") + ham.slice(1).toLocaleLowerCase("tr");
  }
  function rpDersler() {
    var gorulen = {}, liste = [];
    function ekle(ham) {
      var k = rpDersKodu(ham);
      if (k && !gorulen[k]) { gorulen[k] = 1; liste.push(k); }
    }
    (DB.dersler || []).forEach(function (l) { if (l) { ekle(l.dersId); ekle(l.dersAd); } });
    (DB.ogretmenler || []).forEach(function (t) { if (t) ekle(t.brans); });
    return liste.sort(function (a, b) { return rpDersEtiket(a).localeCompare(rpDersEtiket(b), "tr"); });
  }
  function rpDersSecHTML() {
    var liste = rpDersler();
    if (!liste.length) return "";
    var opt = '<option value="">Tüm dersler</option>' + liste.map(function (k) {
      return '<option value="' + esc(k) + '"' + (k === RP.ders ? " selected" : "") + ">" + esc(rpDersEtiket(k)) + "</option>";
    }).join("");
    return '<div><label class="' + BASLIK_SINIF + '" for="rpDers">Ders / Branş</label><select id="rpDers" onchange="window.__rpFiltre(\'ders\',this.value)" class="' + SECIM_SINIF + '">' + opt + "</select></div>";
  }
  /* RP-TARIH-HIZLI: hızlı tarih aralığı çipleri — hafta başı Pazartesi (dowIdx 0 = Pzt),
     "bugün" todayKey() yerel tarih. Vurgu, seçili aralığın çip aralığına eşitliğinden hesaplanır;
     elle tarih değişince vurgu kendiliğinden kalkar. */
  var RP_HIZLI = [["bu-hafta", "Bu hafta"], ["bu-ay", "Bu ay"], ["son-30", "Son 30 gün"], ["gecen-hafta", "Geçen hafta"], ["gecen-ay", "Geçen ay"]];
  function rpHaftaBasi(k) {
    if (!fromKey(k)) return "";
    return addDaysKey(k, -dowIdx(k));
  }
  function rpAyBasi(k) {
    var d = fromKey(k);
    if (!d) return "";
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01";
  }
  function rpAySonu(k) {
    var d = fromKey(k);
    if (!d) return "";
    return toKey(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12, 0, 0));
  }
  function rpHizliAralik(k, bugun) {
    bugun = bugun || todayKey();
    var hb = rpHaftaBasi(bugun);
    if (k === "bu-hafta") return { bas: hb, bit: addDaysKey(hb, 6) };
    if (k === "gecen-hafta") { var gh = addDaysKey(hb, -7); return { bas: gh, bit: addDaysKey(gh, 6) }; }
    if (k === "bu-ay") return { bas: rpAyBasi(bugun), bit: rpAySonu(bugun) };
    if (k === "gecen-ay") { var gb = addDaysKey(rpAyBasi(bugun), -1); return { bas: rpAyBasi(gb), bit: gb }; }
    if (k === "son-30") return { bas: addDaysKey(bugun, -30), bit: bugun };
    return null;
  }
  function rpHizliCipHTML() {
    var bugun = todayKey();
    return '<div id="rpHizliTarih" class="flex flex-wrap gap-1.5 mb-2" role="group" aria-label="Hızlı tarih aralığı">' + RP_HIZLI.map(function (c) {
      var a = rpHizliAralik(c[0], bugun);
      var aktif = !!(a && a.bas && a.bit && RP.bas === a.bas && RP.bit === a.bit);
      return '<button type="button" data-rp-hizli="' + c[0] + '" aria-pressed="' + (aktif ? "true" : "false") + '" onclick="window.__rpHizli(\'' + c[0] + '\')" class="rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ' +
        (aktif ? "bg-teal-500 border-teal-500 text-white shadow-sm" : "bg-white border-slate-200 text-slate-500 hover:border-teal-300 hover:text-teal-700") + '">' + c[1] + "</button>";
    }).join("") + "</div>";
  }
  function rpOgrenciAd(l, m) {
    /* GRUP-UYESI: grup dersinde tüm üyeler tek hücrede görünür (kayıt tek satır). */
    var adlar = [];
    dersOgrenciIds(l).forEach(function (oid) {
      var ad = (m.ogr && m.ogr[oid]) || (oid === l.ogrenciId ? l.ogrenciAd : "");
      if (ad && adlar.indexOf(ad) < 0) adlar.push(ad);
    });
    if (!adlar.length && l.ogrenciAd) adlar.push(l.ogrenciAd);
    return adlar.length ? adlar.join(", ") : "—";
  }
  function rpOgretmenAd(l, m) {
    return (l.ogretmenId && m.ogrt[l.ogretmenId]) || l.ogretmenAd || "—";
  }
  function rpDersAd(l) {
    return (l.dersId && DERS[l.dersId] && DERS[l.dersId].ad) || l.dersAd || "—";
  }
  function rpTumKayitlar() {
    return (DB.dersler || []).filter(function (l) { return dersDurumGorunur(l); });
  }
  function rpBasHarf(ad) {
    var s = String(ad || "?").trim();
    return s ? s.charAt(0).toLocaleUpperCase("tr") : "?";
  }

  function rpListeVerisi() {
    var m = rpAdHaritasi();
    var idByAd = rpOgrenciIdAd();
    var secilenOgrAd = RP.ogrenci ? (m.ogr[RP.ogrenci] || "") : "";
    var secilenOgrtAd = RP.ogretmen ? (m.ogrt[RP.ogretmen] || "") : "";
    var liste = rpTumKayitlar().filter(function (l) {
      var sec = durumBirlesik(l);
      if (RP.durum === "yapilan") {
        if (sec !== "yapildi" && sec !== "gelmedi") return false;
      } else if (RP.durum !== "tumu" && sec !== RP.durum) return false;
      if (RP.ogrenci) {
        var oid = l.ogrenciId || idByAd[l.ogrenciAd] || "";
        /* GRUP-UYESI: grup üyesi filtresinde ders görünür (ana + ek üyeler). */
        if (!dersOgrenciyeAitMi(l, RP.ogrenci) && oid !== RP.ogrenci && (l.ogrenciAd || "") !== secilenOgrAd) return false;
      }
      if (RP.ogretmen) {
        if (l.ogretmenId !== RP.ogretmen && (l.ogretmenAd || "") !== secilenOgrtAd) return false;
      }
      if (RP.sinif) {
        /* GRUP-UYESI: gruptaki herhangi bir üye seçili sınıftaysa ders görünür. */
        var sinifUyar = dersOgrenciIds(l).some(function (oid) {
          var uo = (DB.ogrenciler || []).filter(function (x) { return x && x.id === oid; })[0];
          return rpSinifOgr(uo) === RP.sinif;
        });
        if (!sinifUyar) {
          var sid = l.ogrenciId || idByAd[l.ogrenciAd] || "";
          var so = (DB.ogrenciler || []).filter(function (o) { return o && (o.id === sid || o.ad === l.ogrenciAd); })[0];
          if (rpSinifOgr(so) !== RP.sinif) return false;
        }
      }
      if (RP.ders) {
        var dersKod = rpDersKodu(l.dersId);
        var dersAdKod = rpDersKodu(l.dersAd);
        if (dersKod !== RP.ders && dersAdKod !== RP.ders && trNormalize(l.dersId) !== trNormalize(RP.ders) && trNormalize(l.dersAd) !== trNormalize(RP.ders)) return false;
      }
      if (RP.bas && (!l.tarih || l.tarih < RP.bas)) return false;
      if (RP.bit && (!l.tarih || l.tarih > RP.bit)) return false;
      return true;
    });
    liste.sort(function (a, b) {
      return String(b.tarih || "").localeCompare(String(a.tarih || "")) ||
        String(b.saat || "").localeCompare(String(a.saat || ""));
    });
    return { liste: liste, m: m };
  }

  /* Filtreye giren kayıtlardan kişi bazlı sayım (öğretmen istatistiği). */
  function rpToplam(liste, anahtar, adFn, m) {
    var sayac = {}, adlar = {};
    liste.forEach(function (l) {
      var k = anahtar(l);
      if (!k) return;
      sayac[k] = (sayac[k] || 0) + 1;
      if (!adlar[k]) adlar[k] = adFn(l, m);
    });
    return Object.keys(sayac).map(function (k) {
      return { ad: adlar[k], sayi: sayac[k] };
    }).sort(function (a, b) {
      return b.sayi - a.sayi || a.ad.localeCompare(b.ad, "tr");
    });
  }
  /* GRUP-UYESI: grup dersi öğrenci istatistiğinde her üyeye bir kez sayılır. */
  function rpOgrenciStat(liste, m) {
    var sayac = {}, adlar = {};
    liste.forEach(function (l) {
      var ids = dersOgrenciIds(l);
      if (!ids.length) ids = [l.ogrenciId || (l.ogrenciAd ? "ad:" + l.ogrenciAd : "")];
      ids.forEach(function (oid) {
        if (!oid) return;
        var adli = oid.indexOf("ad:") === 0;
        var k = adli ? oid : "id:" + oid;
        var ad = adli ? l.ogrenciAd : ((m.ogr && m.ogr[oid]) || (oid === l.ogrenciId ? l.ogrenciAd : "") || oid);
        sayac[k] = (sayac[k] || 0) + 1;
        if (!adlar[k]) adlar[k] = ad || "—";
      });
    });
    return Object.keys(sayac).map(function (k) {
      return { ad: adlar[k], sayi: sayac[k] };
    }).sort(function (a, b) {
      return b.sayi - a.sayi || a.ad.localeCompare(b.ad, "tr");
    });
  }

  function rpDurumPill(sec) {
    var x = DURUM_ETIKET[sec] || DURUM_ETIKET.planlandi;
    return '<span class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ' + x[1] + '">' + x[0] + "</span>";
  }
  /* KATILIM-NOTU: Rapor Merkezi Ders Listesi — not yalnız Gelmedi satırlarında, rozetin yanında/altında. */
  function rpKatilimNotHTML(l, sec) {
    if (sec !== "gelmedi") return "";
    var n = katilimNotu(l);
    if (!n) return "";
    return '<div data-rp-not="1" class="mt-1 flex items-start gap-1 text-[11px] font-semibold text-rose-700 max-w-[200px]"><i class="fa-solid fa-note-sticky text-[10px] mt-0.5 shrink-0"></i><span class="break-words">' + esc(n) + '</span></div>';
  }

  function rpOzetKart(baslik, ikon, satirlar, bosMetin, anahtar) {
    var ic = satirlar.length
      ? satirlar.slice(0, 5).map(function (s, i) {
          return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-50 last:border-0">' +
            '<span class="w-4 text-[11px] font-extrabold text-slate-300" style="font-variant-numeric:tabular-nums">' + (i + 1) + "</span>" +
            '<span class="flex-1 min-w-0 text-[12px] font-semibold text-slate-700 truncate">' + esc(s.ad) + "</span>" +
            '<span class="text-[11px] font-extrabold text-teal-700 bg-teal-50 border border-teal-100 rounded-full px-2 py-0.5 whitespace-nowrap">' + s.sayi + " ders</span>" +
            "</div>";
        }).join("")
      : '<p class="text-[11.5px] text-slate-400 py-2">' + bosMetin + "</p>";
    return '<div' + (anahtar ? ' data-rp-stat="' + esc(anahtar) + '"' : '') + ' class="rounded-2xl border border-slate-200 bg-white p-3.5">' +
      '<div class="flex items-center gap-2 mb-2">' +
        '<span class="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center"><i class="' + ikon + ' text-[12px]"></i></span>' +
        '<div class="text-[11px] font-extrabold text-slate-700 uppercase tracking-wide">' + baslik + "</div>" +
      "</div>" + ic + "</div>";
  }

  function rpSekmeler() {
    var sekmeler = [
      { k: "liste", ad: "Ders Listesi", ikon: "fa-solid fa-table-list" },
      { k: "devamsizlik", ad: "Devamsızlık Raporu", ikon: "fa-solid fa-user-clock" },
      { k: "numara", ad: "Eksik Veli Numarası", ikon: "fa-solid fa-phone-slash" },
      { k: "ozel", ad: "Özel Rapor Oluştur", ikon: "fa-solid fa-sliders" }
    ];
    return '<div class="flex flex-wrap gap-2 mb-4 no-print">' + sekmeler.map(function (s) {
      var aktif = RP.bolum === s.k;
      return '<button type="button" aria-pressed="' + (aktif ? "true" : "false") + '" onclick="window.__rpSekme(\'' + s.k + '\')" class="rounded-full border px-3.5 py-2 text-[12px] font-bold transition-colors ' +
        (aktif ? "bg-teal-500 border-teal-500 text-white shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:border-teal-300 hover:text-teal-700") + '">' +
        '<i class="' + s.ikon + ' mr-1.5 text-[11px]"></i>' + s.ad + "</button>";
    }).join("") + "</div>";
  }

  /* RP-COMBO: Rapor Merkezi › Ders Listesi aramalı seçicileri (öğrenci + öğretmen) — TEK ortak fabrika.
     Ortak davranış: aç/kapat, arama, seçim, temizleme, klavye (↑/↓/Enter/Esc/Tab), dış tıklama,
     sonuç listesi çizimi, Tüm ... seçeneği. Farklar parametre: kaynak koleksiyon, etiket,
     eşleşme kuralı, seçim/arama/açık durum anahtarı, sonuç metinleri.
     Dış API'ler (__rpOgrAc, __rpOgrtAc vb.) ve HTML id'leri birebir korunur. */
  function rpComboOlustur(cfg) {
    var aktif = -1;
    function kayitlar() { return (DB[cfg.koleksiyon] || []).filter(function (x) { return x; }); }
    function bul(id) { return kayitlar().filter(function (x) { return x.id === id; })[0]; }
    function sonuclar(arama) {
      return kayitlar().filter(function (x) { return cfg.eslesir(x, arama); })
        .sort(function (a, b) { return rpKisiAd(a).localeCompare(rpKisiAd(b), "tr"); });
    }
    function sonucHTML(arama, aktifIdx) {
      function satir(id, etiket, idx) {
        var secili = !!id && id === RP[cfg.secimKey];
        var aktifMi = idx === aktifIdx;
        return '<button type="button" role="option" id="' + optId(idx) + '" aria-selected="' + (aktifMi ? "true" : "false") + '" ' + cfg.veriOnEk + '-secim="1" ' + cfg.veriOnEk + '-idx="' + idx + '" ' + cfg.veriOnEk + '-id="' + esc(id) + '" onclick="window.' + cfg.apiOnEk + 'Sec(this.dataset.' + cfg.datasetOnEk + 'Id || \'\')" class="rp-ogr-secim w-full min-w-0 text-left px-2.5 py-2 text-[12px] font-semibold rounded-lg hover:bg-teal-50/70 focus:outline-none focus:bg-teal-50/70 flex items-start gap-2 whitespace-normal break-words' + (aktifMi ? " bg-teal-50" : "") + '">' +
          '<span class="flex-1 min-w-0 whitespace-normal break-words leading-snug text-slate-700">' + esc(etiket) + "</span>" +
          (secili ? '<i class="fa-solid fa-check text-[10px] text-teal-600 mt-1 shrink-0"></i>' : "") + "</button>";
      }
      var sonuc = sonuclar(arama);
      var html = satir("", cfg.tumEtiket, 0);
      if (sonuc.length) {
        html += '<div class="my-1 border-t border-slate-100"></div>';
        sonuc.forEach(function (x, i) { html += satir(x.id, cfg.etiket(x), i + 1); });
      } else {
        html += '<div role="status" aria-live="polite" class="px-3 py-2 text-[12px] font-medium text-slate-400">' + cfg.bosMesaj + "</div>";
      }
      return html;
    }
    function optId(idx) { return cfg.listeId + "-opt-" + idx; }
    function canliId() { return cfg.listeId + "Canli"; }
    /* Sonuç sayısı duyurusu: ekran okuyucu için küçük aria-live bölgesi (ör. "3 sonuç"). */
    function canliGuncelle(adet) {
      var c = document.getElementById(canliId());
      if (c) c.textContent = adet ? (adet + " sonuç") : "Sonuç yok";
    }
    function aktifDescendantGuncelle() {
      var inp = document.getElementById(cfg.aramaId);
      if (inp && inp.setAttribute) inp.setAttribute("aria-activedescendant", aktif >= 0 ? optId(aktif) : "");
    }
    function aktifGuncelle() {
      var liste = document.getElementById(cfg.listeId);
      if (!liste || typeof liste.querySelectorAll !== "function") return;
      var opts = liste.querySelectorAll("[" + cfg.veriOnEk + "-secim]");
      for (var i = 0; i < opts.length; i++) {
        var sec = i === aktif;
        if (opts[i].classList) opts[i].classList.toggle("bg-teal-50", sec);
        if (opts[i].setAttribute) opts[i].setAttribute("aria-selected", sec ? "true" : "false");
        if (sec && typeof opts[i].scrollIntoView === "function") { try { opts[i].scrollIntoView({ block: "nearest" }); } catch (e) {} }
      }
      aktifDescendantGuncelle();
    }
    function ac() {
      var inp = document.getElementById(cfg.aramaId);
      var liste = document.getElementById(cfg.listeId);
      if (!inp || !liste) return;
      if (!liste.classList.contains("hidden")) return;
      var q = String(inp.value || "");
      var sec = RP[cfg.secimKey] ? bul(RP[cfg.secimKey]) : null;
      if (sec && trNormalize(q) === trNormalize(rpKisiAd(sec))) {
        q = "";
        if (typeof inp.select === "function") { try { inp.select(); } catch (e) {} }
      }
      aktif = -1;
      liste.innerHTML = sonucHTML(q, aktif);
      liste.classList.remove("hidden");
      RP[cfg.acikKey] = true;
      if (inp.setAttribute) inp.setAttribute("aria-expanded", "true");
      aktifDescendantGuncelle();
      canliGuncelle(sonuclar(q).length);
    }
    function kapat() {
      RP[cfg.acikKey] = false;
      var liste = document.getElementById(cfg.listeId);
      if (liste) liste.classList.add("hidden");
      var inp = document.getElementById(cfg.aramaId);
      if (inp && inp.setAttribute) {
        inp.setAttribute("aria-expanded", "false");
        inp.setAttribute("aria-activedescendant", "");
      }
    }
    function ara(v) {
      var deger = v == null ? "" : String(v);
      RP[cfg.aramaKey] = deger;
      RP[cfg.acikKey] = true;
      if (RP[cfg.secimKey]) {
        var sec = bul(RP[cfg.secimKey]);
        if (!sec || trNormalize(deger) !== trNormalize(rpKisiAd(sec))) {
          RP[cfg.secimKey] = "";
          aktif = sonuclar(deger).length ? 1 : 0;
          rpCiz();
          var yeniInp = document.getElementById(cfg.aramaId);
          if (yeniInp) {
            if (typeof yeniInp.focus === "function") { try { yeniInp.focus(); } catch (e) {} }
            if (typeof yeniInp.setSelectionRange === "function") { try { var n = String(yeniInp.value || "").length; yeniInp.setSelectionRange(n, n); } catch (e2) {} }
          }
          aktifDescendantGuncelle();
          canliGuncelle(sonuclar(deger).length);
          return;
        }
      }
      var inp = document.getElementById(cfg.aramaId);
      var liste = document.getElementById(cfg.listeId);
      var btn = document.getElementById(cfg.temizleBtnId);
      if (btn && btn.classList) btn.classList.toggle("hidden", !deger);
      if (liste) {
        aktif = sonuclar(deger).length ? 1 : 0;
        liste.innerHTML = sonucHTML(deger, aktif);
        liste.classList.remove("hidden");
      }
      if (inp && inp.setAttribute) inp.setAttribute("aria-expanded", "true");
      aktifDescendantGuncelle();
      canliGuncelle(sonuclar(deger).length);
    }
    function sec(id) {
      var yeni = String(id == null ? "" : id);
      if (yeni && !kayitlar().some(function (x) { return x && x.id === yeni; })) return;
      window.__rpFiltre(cfg.secimKey, yeni);
    }
    function temizle() {
      RP[cfg.secimKey] = ""; RP[cfg.aramaKey] = ""; RP[cfg.acikKey] = false; aktif = -1;
      rpCiz();
    }
    function tus(ev) {
      var k = ev && ev.key;
      var liste = document.getElementById(cfg.listeId);
      if (!liste) return;
      var acik = !liste.classList.contains("hidden");
      if (k === "ArrowDown" || k === "ArrowUp") {
        if (!acik) { ac(); acik = true; }
        if (ev && ev.preventDefault) ev.preventDefault();
        var opts = typeof liste.querySelectorAll === "function" ? liste.querySelectorAll("[" + cfg.veriOnEk + "-secim]") : [];
        if (!opts.length) return;
        if (aktif < 0) aktif = k === "ArrowDown" ? (opts.length > 1 ? 1 : 0) : 0;
        else aktif = k === "ArrowDown" ? Math.min(opts.length - 1, aktif + 1) : Math.max(0, aktif - 1);
        aktifGuncelle();
      } else if (k === "Home" || k === "End") {
        if (!acik) return;
        if (ev && ev.preventDefault) ev.preventDefault();
        var optsUc = typeof liste.querySelectorAll === "function" ? liste.querySelectorAll("[" + cfg.veriOnEk + "-secim]") : [];
        if (!optsUc.length) return;
        aktif = k === "Home" ? 0 : optsUc.length - 1;
        aktifGuncelle();
      } else if (k === "Enter") {
        if (!acik) return;
        if (ev && ev.preventDefault) ev.preventDefault();
        var opts2 = typeof liste.querySelectorAll === "function" ? liste.querySelectorAll("[" + cfg.veriOnEk + "-secim]") : [];
        if (aktif < 0 || aktif >= opts2.length) return;
        sec(opts2[aktif].getAttribute(cfg.veriOnEk + "-id") || "");
      } else if (k === "Escape") {
        if (acik) { if (ev && ev.preventDefault) ev.preventDefault(); kapat(); }
      } else if (k === "Tab") {
        if (acik) kapat();
      }
    }
    function html() {
      var tum = kayitlar().slice().sort(function (a, b) { return rpKisiAd(a).localeCompare(rpKisiAd(b), "tr"); });
      var secili = RP[cfg.secimKey] ? tum.filter(function (x) { return x.id === RP[cfg.secimKey]; })[0] : null;
      var inputDeger = secili ? rpKisiAd(secili) : (RP[cfg.aramaKey] || "");
      var acik = !!RP[cfg.acikKey];
      var listeArama = secili && !RP[cfg.aramaKey] ? "" : (RP[cfg.aramaKey] || "");
      var canliAdet = sonuclar(listeArama).length;
      var aktifDesc = acik && aktif >= 0 ? optId(aktif) : "";
      return '<div id="' + cfg.kutuId + '" class="relative">' +
        '<input id="' + cfg.aramaId + '" type="text" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="' + (acik ? "true" : "false") + '" aria-controls="' + cfg.listeId + '" aria-activedescendant="' + aktifDesc + '" aria-label="' + cfg.aramaEtiket + '" autocomplete="off" value="' + esc(inputDeger) + '" title="' + esc(inputDeger || cfg.aramaIpucu) + '" placeholder="' + cfg.aramaYer + '" oninput="window.' + cfg.apiOnEk + 'Ara(this.value)" onfocus="window.' + cfg.apiOnEk + 'Ac()" onclick="window.' + cfg.apiOnEk + 'Ac()" onkeydown="window.' + cfg.apiOnEk + 'Tus(event)" class="' + SECIM_SINIF + ' pr-8" />' +
        '<button type="button" id="' + cfg.temizleBtnId + '" aria-label="' + cfg.temizleEtiket + '" title="Temizle" onclick="window.' + cfg.apiOnEk + 'Temizle()" class="' + ((inputDeger || RP[cfg.secimKey]) ? "" : "hidden ") + 'absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"><i class="fa-solid fa-xmark text-[11px]"></i></button>' +
        '<div id="' + cfg.listeId + '" role="listbox" aria-label="' + cfg.listeEtiket + '" class="' + (acik ? "" : "hidden ") + 'absolute z-50 left-0 right-0 top-full mt-1 max-h-64 overflow-y-auto overflow-x-hidden rounded-xl border border-slate-200 bg-white shadow-xl p-1">' + sonucHTML(listeArama, aktif) + "</div>" +
        '<span id="' + canliId() + '" class="sr-only" role="status" aria-live="polite" aria-atomic="true">' + (canliAdet ? (canliAdet + " sonuç") : "Sonuç yok") + "</span>" +
        "</div>";
    }
    return {
      ac: ac, kapat: kapat, ara: ara, sec: sec, temizle: temizle, tus: tus, html: html,
      aktifSifirla: function () { aktif = -1; }, kutuId: cfg.kutuId, listeId: cfg.listeId
    };
  }
  function rpOgrEtiket(o) {
    if (!o) return "";
    var p = [];
    if (o.numara) p.push(String(o.numara));
    p.push(rpKisiAd(o));
    if (o.sinif) p.push(String(o.sinif));
    return p.join(" · ");
  }
  function rpOgrEslesir(o, arama) {
    var ham = String(arama == null ? "" : arama).trim();
    var q = trNormalize(ham);
    if (!q) return true;
    var ad = trNormalize([o && o.ad, o && o.soyad, o && o.adSoyad].filter(Boolean).join(" "));
    if (ad.indexOf(q) >= 0) return true;
    if (trNormalize(o && o.sinif).indexOf(q) >= 0) return true;
    if (!/^[\d\s()+\-./]+$/.test(ham)) return false;
    var qNum = numaraNorm(ham);
    var oNum = numaraNorm(o && o.numara);
    if (qNum && oNum && (/^\d+$/.test(qNum) ? oNum === qNum : oNum.indexOf(qNum) >= 0)) return true;
    var qRakam = ham.replace(/\D/g, "");
    if (qRakam) {
      var hamTel = [o && o.tel, o && o.veliTel, o && o.anneTel, o && o.babaTel].map(function (x) { return String(x == null ? "" : x).replace(/\D/g, ""); });
      if (hamTel.some(function (x) { return x.indexOf(qRakam) >= 0; })) return true;
    }
    var qTel = telNorm(ham);
    return !!(qTel && ogrTelefonlari(o).some(function (t) { return t.indexOf(qTel) >= 0; }));
  }
  /* RP-OGR-COMBO: öğrenci filtresi — ortak rpComboOlustur örneği. */
  var rpOgrCombo = rpComboOlustur({
    apiOnEk: "__rpOgr", veriOnEk: "data-rp-ogr", datasetOnEk: "rpOgr",
    kutuId: "rpOgrCombo", aramaId: "rpOgrArama", listeId: "rpOgrListe", temizleBtnId: "rpOgrTemizleBtn",
    aramaKey: "ogrArama", acikKey: "ogrAcik", secimKey: "ogrenci", koleksiyon: "ogrenciler",
    etiket: rpOgrEtiket, eslesir: rpOgrEslesir,
    tumEtiket: "Tüm öğrenciler", bosMesaj: "Eşleşen öğrenci yok",
    aramaEtiket: "Öğrenci ara", aramaIpucu: "Ad, numara, sınıf veya telefon ile ara", aramaYer: "Öğrenci ara...",
    temizleEtiket: "Öğrenci seçimini temizle", listeEtiket: "Öğrenci sonuçları"
  });
  /* RP-OGRT-COMBO: öğretmen filtresi — ortak rpComboOlustur örneği. */
  function rpOgretmenEtiket(t) {
    if (!t) return "";
    var b = "";
    if (t.brans) {
      var d = DERS[t.brans] || DERSLER.filter(function (x) { return bransDersNorm(x.id) === bransDersNorm(t.brans); })[0];
      var ham = d ? d.ad : String(t.brans);
      b = ham.charAt(0).toLocaleUpperCase("tr") + ham.slice(1).toLocaleLowerCase("tr");
    }
    var ad = rpKisiAd(t);
    return b ? ad + " · " + b : ad;
  }
  function rpOgrtEslesir(t, arama) {
    var ham = String(arama == null ? "" : arama).trim();
    var q = trNormalize(ham);
    if (!q) return true;
    var ad = trNormalize([t && t.ad, t && t.soyad, t && t.adSoyad].filter(Boolean).join(" "));
    if (ad.indexOf(q) >= 0) return true;
    if (trNormalize(t && t.brans).indexOf(q) >= 0) return true;
    if (trNormalize(rpOgretmenEtiket(t)).indexOf(q) >= 0) return true;
    var qRakam = ham.replace(/\D/g, "");
    if (!qRakam) return false;
    var hamTel = String((t && t.tel) || "").replace(/\D/g, "");
    if (hamTel && hamTel.indexOf(qRakam) >= 0) return true;
    var qTel = telNorm(ham);
    var tTel = telNorm(t && t.tel);
    return !!(qTel && tTel && tTel.indexOf(qTel) >= 0);
  }
  var rpOgrtCombo = rpComboOlustur({
    apiOnEk: "__rpOgrt", veriOnEk: "data-rp-ogrt", datasetOnEk: "rpOgrt",
    kutuId: "rpOgrtCombo", aramaId: "rpOgrtArama", listeId: "rpOgrtListe", temizleBtnId: "rpOgrtTemizleBtn",
    aramaKey: "ogrtArama", acikKey: "ogrtAcik", secimKey: "ogretmen", koleksiyon: "ogretmenler",
    etiket: rpOgretmenEtiket, eslesir: rpOgrtEslesir,
    tumEtiket: "Tüm öğretmenler", bosMesaj: "Eşleşen öğretmen yok",
    aramaEtiket: "Öğretmen ara", aramaIpucu: "Ad, branş veya telefon ile ara", aramaYer: "Öğretmen ara...",
    temizleEtiket: "Öğretmen seçimini temizle", listeEtiket: "Öğretmen sonuçları"
  });

  function rpListeHTML() {
    var v = rpListeVerisi();
    var liste = v.liste, m = v.m;
    var ogrCombo = rpOgrCombo.html();
    var ogrtCombo = rpOgrtCombo.html();
    var durumOpt = [
      ["yapilan", "Yapıldı + Gelmedi"],
      ["yapildi", "Yapıldı"],
      ["gelmedi", "Öğrenci Gelmedi"],
      ["planlandi", "Planlandı"],
      ["tumu", "Tümü"]
    ].map(function (d) {
      return '<option value="' + d[0] + '"' + (d[0] === RP.durum ? " selected" : "") + ">" + d[1] + "</option>";
    }).join("");

    var filtreler = rpHizliCipHTML() + '<div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 mb-3">' +
      '<div><label class="' + BASLIK_SINIF + '" for="rpOgrArama">Öğrenci</label>' + ogrCombo + "</div>" +
      rpSinifSecHTML() +
      '<div><label class="' + BASLIK_SINIF + '" for="rpOgrtArama">Öğretmen</label>' + ogrtCombo + "</div>" +
      rpDersSecHTML() +
      '<div><label class="' + BASLIK_SINIF + '" for="rpDurum">Durum</label><select id="rpDurum" onchange="window.__rpFiltre(\'durum\',this.value)" class="' + SECIM_SINIF + '">' + durumOpt + "</select></div>" +
      '<div><label class="' + BASLIK_SINIF + '" for="rpBas">Başlangıç</label><input id="rpBas" type="date" value="' + esc(RP.bas) + '" onchange="window.__rpFiltre(\'bas\',this.value)" class="' + SECIM_SINIF + '" /></div>' +
      '<div><label class="' + BASLIK_SINIF + '" for="rpBit">Bitiş</label><input id="rpBit" type="date" value="' + esc(RP.bit) + '" onchange="window.__rpFiltre(\'bit\',this.value)" class="' + SECIM_SINIF + '" /></div>' +
      "</div>";

    var ogretmenStat = rpToplam(liste, function (l) { return l.ogretmenId || (l.ogretmenAd ? "ad:" + l.ogretmenAd : ""); }, rpOgretmenAd, m);
    var ogrenciStat = rpOgrenciStat(liste, m);
    var kartlar = '<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-3">' +
      rpOzetKart("Öğretmen İstatistiği", "fa-solid fa-chalkboard-user", ogretmenStat, "Bu filtrede ders kaydı yok.", "ogretmen") +
      rpOzetKart("Öğrenci İstatistiği", "fa-solid fa-user-graduate", ogrenciStat, "Bu filtrede ders kaydı yok.", "ogrenci") +
      "</div>";

    var satirlar = liste.map(function (l) {
      var sec = durumBirlesik(l);
      var tarih = l.tarih ? fmtTR(l.tarih) : "—";
      return '<tr class="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">' +
        '<td class="sticky left-0 z-10 bg-white shadow-[2px_0_5px_rgba(0,0,0,0.05)] px-3 py-2.5 whitespace-nowrap"><div class="text-[12px] font-semibold text-slate-700" style="font-variant-numeric:tabular-nums">' + tarih + '</div><div class="text-[11px] font-semibold text-slate-400">' + (l.tarih ? GUN_KISA[dowIdx(l.tarih)] + " · " + esc(saatEtiket(l.saat)) : "—") + "</div></td>" +
        '<td class="px-3 py-2.5"><div class="flex items-center gap-2 min-w-0"><span class="w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-[11px] font-extrabold flex items-center justify-center shrink-0">' + esc(rpBasHarf(rpOgrenciAd(l, m))) + '</span><span class="text-[12px] font-semibold text-slate-700 truncate">' + esc(rpOgrenciAd(l, m)) + "</span></div></td>" +
        '<td class="px-3 py-2.5 text-[12px] font-medium text-slate-600 whitespace-nowrap">' + esc(rpOgretmenAd(l, m)) + "</td>" +
        '<td class="px-3 py-2.5"><span class="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 whitespace-nowrap">' + esc(rpDersAd(l)) + "</span></td>" +
        '<td class="px-3 py-2.5">' + rpDurumPill(sec) + rpKatilimNotHTML(l, sec) + "</td>" +
        "</tr>";
    }).join("");

    var tablo = liste.length
      ? '<div class="overflow-auto max-h-[540px] rounded-xl border border-slate-100"><table class="w-full min-w-[620px] text-left border-collapse"><thead class="sticky top-0 z-10 bg-slate-50/95 backdrop-blur"><tr class="border-b border-slate-200">' +
        "<th class='sticky left-0 z-30 bg-slate-50/95 shadow-[2px_0_5px_rgba(0,0,0,0.05)] px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Tarih</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Öğrenci Adı</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Öğretmen Adı</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Ders / Branş</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Durum</th>" +
        "</tr></thead><tbody>" + satirlar + "</tbody></table></div>"
      : '<div class="rounded-xl border border-slate-200 bg-white py-12 text-center"><div class="text-3xl mb-2">🔍</div><p class="text-[13px] font-semibold text-slate-500">Bu filtrelerle eşleşen ders yok</p><p class="text-[11px] text-slate-400 mt-1">Varsayılan olarak Yapıldı ve Öğrenci Gelmedi durumundaki dersler listelenir.</p></div>';

    return '<div class="rounded-2xl border border-slate-200 bg-white p-3.5 md:p-4">' +
      '<div class="flex flex-wrap items-center justify-between gap-2 mb-3">' +
        '<div class="flex items-center gap-2"><span class="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center"><i class="fa-solid fa-list-check text-[13px]"></i></span>' +
        '<div><h4 class="text-[13.5px] font-extrabold text-slate-800 leading-tight">Tüm Birebir Dersler</h4><p class="text-[11px] text-slate-400">' + liste.length + " kayıt · varsayılan: Yapıldı + Öğrenci Gelmedi</p></div></div>" +
        '<div class="flex flex-wrap gap-1.5">' +
          '<button type="button" onclick="window.__rpCsvIndir()" class="rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-[11px] font-bold text-teal-700 hover:bg-teal-100 transition-colors"><i class="fa-solid fa-file-csv mr-1"></i>CSV İndir</button>' +
          '<button type="button" onclick="window.__rpTemizle()" class="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:border-teal-300 hover:text-teal-700 transition-colors"><i class="fa-solid fa-filter-circle-xmark mr-1"></i>Filtreleri Temizle</button>' +
        "</div>" +
      "</div>" + filtreler + kartlar + tablo + "</div>";
  }

  function rpDonemKayitlari() {
    var tum = rpTumKayitlar();
    if (RP.donem === "son30") {
      var sinir = addDaysKey(todayKey(), -29);
      return tum.filter(function (l) { return l.tarih && l.tarih >= sinir; });
    }
    if (RP.donem === "buDonem") return aktifDonemKayitlari(tum);
    return tum;
  }

  function rpOranRenk(o) {
    if (o == null) return "text-slate-300";
    if (o >= 80) return "text-emerald-600";
    if (o >= 50) return "text-amber-600";
    return "text-rose-600";
  }
  function rpOranCubuk(o) {
    if (o == null) return '<div class="h-1.5 w-16 rounded-full bg-slate-100"></div>';
    var renk = o >= 80 ? "bg-emerald-500" : o >= 50 ? "bg-amber-400" : "bg-rose-500";
    return '<div class="h-1.5 w-16 rounded-full bg-slate-100 overflow-hidden"><div class="h-full ' + renk + '" style="width:' + o + '%"></div></div>';
  }

  function rpDevamsizlikHTML() {
    var kayitlar = rpDonemKayitlari();
    var idByAd = rpOgrenciIdAd();
    function kayitOgrId(l) { return l.ogrenciId || idByAd[l.ogrenciAd] || ""; }
    var satirlar = (DB.ogrenciler || []).filter(function (o) {
      return !RP.sinif || rpSinifOgr(o) === RP.sinif;
    }).map(function (o) {
      var ls = kayitlar.filter(function (l) {
        /* GRUP-UYESI: grup üyesi dersleri öğrencinin devamsızlık hesabına girer. */
        return dersOgrenciyeAitMi(l, o.id) || kayitOgrId(l) === o.id || (!!o.ad && l.ogrenciAd === o.ad);
      });
      var katildi = ls.filter(function (l) { return durumBirlesik(l) === "yapildi"; }).length;
      var katilmadi = ls.filter(function (l) { return durumBirlesik(l) === "gelmedi"; }).length;
      var isaretli = katildi + katilmadi;
      var oran = isaretli ? Math.round((katildi / isaretli) * 100) : null;
      return { ad: rpKisiAd(o), sinif: o.sinif || "", toplam: ls.length, katildi: katildi, katilmadi: katilmadi, oran: oran };
    });
    satirlar.sort(function (a, b) { return b.toplam - a.toplam || a.ad.localeCompare(b.ad, "tr"); });

    var donemBtn = [["son30", "Son 30 Gün"], ["buDonem", "Bu Dönem"], ["tum", "Tüm Zamanlar"]].map(function (d) {
      var aktif = RP.donem === d[0];
      return '<button type="button" aria-pressed="' + (aktif ? "true" : "false") + '" onclick="window.__rpDonem(\'' + d[0] + '\')" class="rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ' +
        (aktif ? "bg-teal-500 border-teal-500 text-white shadow-sm" : "bg-white border-slate-200 text-slate-500 hover:border-teal-300 hover:text-teal-700") + '">' + d[1] + "</button>";
    }).join("");

    var govde = satirlar.map(function (s) {
      return '<tr class="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">' +
        '<td class="sticky left-0 z-10 bg-white shadow-[2px_0_5px_rgba(0,0,0,0.05)] px-3 py-2.5"><div class="flex items-center gap-2 min-w-0"><span class="w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-[11px] font-extrabold flex items-center justify-center shrink-0">' + esc(rpBasHarf(s.ad)) + '</span><div class="min-w-0"><div class="text-[12px] font-semibold text-slate-700 truncate">' + esc(s.ad) + '</div>' + (s.sinif ? '<div class="text-[11px] text-slate-400 font-semibold">' + esc(s.sinif) + "</div>" : "") + "</div></div></td>" +
        '<td class="px-3 py-2.5 text-[12px] font-bold text-slate-700 text-center" style="font-variant-numeric:tabular-nums">' + s.toplam + "</td>" +
        '<td class="px-3 py-2.5 text-center"><span class="inline-flex min-w-[26px] justify-center rounded-full bg-emerald-50 border border-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700" style="font-variant-numeric:tabular-nums">' + s.katildi + "</span></td>" +
        '<td class="px-3 py-2.5 text-center"><span class="inline-flex min-w-[26px] justify-center rounded-full bg-rose-50 border border-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-600" style="font-variant-numeric:tabular-nums">' + s.katilmadi + "</span></td>" +
        '<td class="px-3 py-2.5"><div class="flex items-center gap-2 justify-end"><span class="text-[12px] font-extrabold ' + rpOranRenk(s.oran) + '" style="font-variant-numeric:tabular-nums">' + (s.oran == null ? "—" : "%" + s.oran) + "</span>" + rpOranCubuk(s.oran) + "</div></td>" +
        "</tr>";
    }).join("");

    var tablo = satirlar.length
      ? '<div class="overflow-auto max-h-[540px] rounded-xl border border-slate-100"><table class="w-full min-w-[560px] text-left border-collapse"><thead class="sticky top-0 z-10 bg-slate-50/95 backdrop-blur"><tr class="border-b border-slate-200">' +
        "<th class='sticky left-0 z-30 bg-slate-50/95 shadow-[2px_0_5px_rgba(0,0,0,0.05)] px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider'>Öğrenci</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider text-center'>Toplam Ders</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider text-center'>Katıldığı</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider text-center'>Katılmadığı</th>" +
        "<th class='px-3 py-2 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider text-right'>Katılım Oranı</th>" +
        "</tr></thead><tbody>" + govde + "</tbody></table></div>"
      : '<div class="rounded-xl border border-slate-200 bg-white py-12 text-center"><p class="text-[13px] font-semibold text-slate-500">Henüz öğrenci kaydı yok</p></div>';

    return '<div class="rounded-2xl border border-slate-200 bg-white p-3.5 md:p-4">' +
      '<div class="flex flex-wrap items-center justify-between gap-2 mb-3">' +
        '<div class="flex items-center gap-2"><span class="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center"><i class="fa-solid fa-user-clock text-[13px]"></i></span>' +
        '<div><h4 class="text-[13.5px] font-extrabold text-slate-800 leading-tight">Devamsızlık Raporu</h4><p class="text-[11px] text-slate-400">' + satirlar.length + " öğrenci · oran işaretlenmiş dersler üzerinden</p></div></div>" +
        '<div class="flex flex-wrap items-end gap-1.5 no-print"><div class="w-40">' + rpSinifSecHTML() + '</div>' + donemBtn + "</div>" +
      "</div>" + tablo +
      '<p class="text-[11px] text-slate-400 mt-2"><i class="fa-solid fa-circle-info mr-1 text-teal-400"></i>Katılım oranı = Katıldığı / (Katıldığı + Katılmadığı). Planlandı durumundaki dersler toplamda görünür, orana girmez.</p>' +
      "</div>";
  }

  function rpVeliTel(o) { return veliTelDegeri(o); }
  function rpEksikVeli() {
    return eksikVeliOgrencileri().slice()
      .sort(function (a, b) { return rpKisiAd(a).localeCompare(rpKisiAd(b), "tr"); });
  }

  function rpNumaraHTML() {
    var eksik = rpEksikVeli();
    if (!eksik.length) {
      return '<div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex items-start gap-3">' +
        '<span class="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-check text-[13px]"></i></span>' +
        '<div><div class="text-[13px] font-extrabold text-emerald-800">Tüm veli numaraları tam</div>' +
        '<p class="text-[11.5px] text-emerald-700/80 mt-0.5">Kayıtlı ' + (DB.ogrenciler || []).length + " öğrencinin veli telefonu dolu. Eksik yok.</p></div></div>";
    }
    var liste = eksik.map(function (o) {
      return '<div class="flex items-center gap-2.5 px-3 py-2.5 border-b border-amber-100 last:border-0">' +
        '<span class="w-7 h-7 rounded-full bg-amber-100 text-amber-700 text-[11px] font-extrabold flex items-center justify-center shrink-0">' + esc(rpBasHarf(rpKisiAd(o))) + "</span>" +
        '<div class="min-w-0 flex-1"><div class="text-[12.5px] font-bold text-slate-800 truncate">' + esc(rpKisiAd(o)) + "</div>" +
        '<div class="text-[11px] text-slate-400 font-semibold">' + (o.sinif ? esc(o.sinif) + " · " : "") + "Veli telefonu yok</div></div>" +
        '<button type="button" onclick="window.__rpOgrenciDuzenle(\'' + esc(o.id) + '\')" class="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100 transition-colors whitespace-nowrap"><i class="fa-solid fa-pen mr-1"></i>Düzenle</button>' +
        "</div>";
    }).join("");
    return '<div class="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 md:p-4">' +
      '<div class="flex items-start gap-2.5 mb-2.5">' +
        '<span class="w-8 h-8 rounded-xl bg-amber-400 text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-triangle-exclamation text-[13px]"></i></span>' +
        '<div><div class="text-[13px] font-extrabold text-amber-900">Eksik Veli Numarası · ' + eksik.length + " öğrenci</div>" +
        '<p class="text-[11px] text-amber-800/80 mt-0.5">Aşağıdaki öğrencilere veli telefonu ekleyin. “Düzenle” doğrudan Yönetim sekmesindeki o öğrencinin formunu açar.</p></div>' +
      "</div>" +
      '<div class="rounded-xl border border-amber-200 bg-white overflow-hidden">' + liste + "</div>" +
      "</div>";
  }

  /* ===== ÖZEL RAPOR: seçilen veri türleri + tarih aralığı → tek CSV =====
     SALT OKUNUR: arşivi okur, hiçbir kaydı değiştirmez. Sütunlar tüm türler için ortaktır. */
  function rpArsiv() {
    try {
      var d = JSON.parse(localStorage.getItem(LS_KEY) || "{}");
      if (d && typeof d === "object" && Array.isArray(d.dersler)) return d;
    } catch (e) { /* bozuk kayıt: DB'ye düş */ }
    return DB || {};
  }
  function rpOzelTarihte(tarih) {
    var bas = RP.ozel.bas, bit = RP.ozel.bit;
    if (!tarih) return !(bas || bit);
    if (bas && tarih < bas) return false;
    if (bit && tarih > bit) return false;
    return true;
  }
  function rpSinavEtiket(d) {
    var x = (d && typeof d === "object") ? d.durum : d;
    return ({ geldi: "Geldi", gelmedi: "Gelmedi", gec: "Geç", iptal: "İptal" })[x] || String(x || "—");
  }
  function rpOzelVeri() {
    var arsiv = rpArsiv();
    var ml = rpAdHaritasi();
    var oListe = (Array.isArray(arsiv.ogrenciler) && arsiv.ogrenciler.length) ? arsiv.ogrenciler : (DB.ogrenciler || []);
    var oAd = {};
    oListe.forEach(function (o) { if (o && o.id) oAd[o.id] = rpKisiAd(o); });
    function sinifOf(id) {
      var o = oListe.filter(function (x) { return x.id === id; })[0];
      return (o && o.sinif) || "";
    }
    var satirlar = [];

    if (RP.ozel.birebir) {
      (Array.isArray(arsiv.dersler) ? arsiv.dersler : []).forEach(function (l) {
        if (!l || !l.tarih || !rpOzelTarihte(l.tarih)) return;
        if (RP.ozel.sadeceYapilan && durumBirlesik(l) !== "yapildi") return; /* YALNIZ-YAPILAN: Planlandı/Gelmedi çıktıya girmez */
        /* GRUP-UYESI: grup dersi üye başına bir satır olarak çıktıya girer. */
        var ozelUyeler = dersOgrenciIds(l);
        if (!ozelUyeler.length) ozelUyeler = [l.ogrenciId || ""];
        ozelUyeler.forEach(function (oid) {
          satirlar.push(["Birebir Ders", l.tarih, l.saat || "", oAd[oid] || (oid === l.ogrenciId ? l.ogrenciAd : "") || "—", sinifOf(oid),
            rpOgretmenAd(l, ml), rpDersAd(l), l.konu || "", (DURUM_ETIKET[durumBirlesik(l)] || DURUM_ETIKET.planlandi)[0],
            durumBirlesik(l) === "gelmedi" ? katilimNotu(l) : ""]); /* KATILIM-NOTU: yalnız Gelmedi satırında dolu */
        });
      });
    }
    if (RP.ozel.odev) {
      (Array.isArray(arsiv.odevler) ? arsiv.odevler : []).forEach(function (o) {
        if (!o || !o.durumlar) return;
        var tarih = o.olusturmaTarihi || "";
        if (!rpOzelTarihte(tarih)) return;
        Object.keys(o.durumlar).forEach(function (ogrId) {
          var d = o.durumlar[ogrId];
          var konu = o.konu || "";
          if (o.tur === "kitap") konu += (konu ? " · " : "") + "Kitap: " + (o.kitapAdi || "-") + (o.kitapSayfa ? " · " + o.kitapSayfa : "");
          satirlar.push([o.tur === "kitap" ? "Kitap Kontrolü" : "Ödev", tarih, "", oAd[ogrId] || "—", sinifOf(ogrId),
            o.ogretmen || "", o.ders || "", konu, ({ bekliyor: "Verildi", yapildi: "Kontrol Edildi", yapmadi: "Yapılmadı", eksik: "Eksik", gec: "Geç" })[d] || "Verildi", ""]);
        });
      });
    }
    if (RP.ozel.sinav) {
      var sy = arsiv.sinavYoklamalari || {};
      Object.keys(sy).forEach(function (t) {
        if (!rpOzelTarihte(t)) return;
        var sinifHarita = sy[t] || {};
        Object.keys(sinifHarita).forEach(function (sinif) {
          var kayitlar = sinifHarita[sinif] || {};
          Object.keys(kayitlar).forEach(function (ogrId) {
            satirlar.push(["Sınav Yoklaması", t, "", oAd[ogrId] || "—", sinif, "", "Sınav", "", rpSinavEtiket(kayitlar[ogrId]), ""]);
          });
        });
      });
    }
    if (RP.ozel.gorusme) {
      (Array.isArray(arsiv.gorusmeler) ? arsiv.gorusmeler : []).forEach(function (g) {
        if (!g) return;
        var tarih = g.tarih || "";
        if (!rpOzelTarihte(tarih)) return;
        var tur = ({ ogrenci: "Öğrenci Görüşmesi", veli: "Veli Görüşmesi", sikayet: "Şikayet" })[g.tur] || "Görüşme";
        satirlar.push([tur, tarih, "", oAd[g.ogrId] || "—", sinifOf(g.ogrId), g.veliAd || "", "", g.not || "", g.oncelik === "acil" ? "Acil" : g.oncelik === "onemli" ? "Önemli" : "Normal", ""]);
      });
    }
    satirlar.sort(function (a, b) {
      return String(b[1] || "").localeCompare(String(a[1] || "")) || String(b[2] || "").localeCompare(String(a[2] || ""));
    });
    return satirlar;
  }

  function rpOzelHTML() {
    var secenekler = [
      { k: "birebir", ad: "Birebir Dersler", ikon: "fa-solid fa-chalkboard-user" },
      { k: "odev", ad: "Ödevler / Kitap Kontrolü", ikon: "fa-solid fa-book-open" },
      { k: "sinav", ad: "Sınav Yoklaması", ikon: "fa-solid fa-clipboard-check" },
      { k: "gorusme", ad: "Görüşmeler", ikon: "fa-solid fa-comments" }
    ];
    var secimler = secenekler.map(function (s) {
      var acik = !!RP.ozel[s.k];
      return '<label class="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ' +
        (acik ? "border-teal-300 bg-teal-50/70" : "border-slate-200 bg-white hover:border-teal-200") + '">' +
        '<input type="checkbox" ' + (acik ? "checked" : "") + ' onchange="window.__rpOzelSec(\'' + s.k + '\',this.checked)" class="w-4 h-4 accent-teal-600" />' +
        '<i class="' + s.ikon + ' text-[12px] ' + (acik ? "text-teal-600" : "text-slate-400") + '"></i>' +
        '<span class="text-[12.5px] font-bold ' + (acik ? "text-teal-800" : "text-slate-600") + '">' + s.ad + '</span></label>';
    }).join("");
    var toplam = rpOzelVeri().length;
    return '<div class="rounded-2xl border border-slate-200 bg-white p-3.5 md:p-4">' +
      '<div class="flex items-center gap-2 mb-3">' +
        '<span class="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><i class="fa-solid fa-sliders text-[13px]"></i></span>' +
        '<div><h4 class="text-[13.5px] font-extrabold text-slate-800 leading-tight">Özel Rapor Oluştur</h4><p class="text-[11px] text-slate-400">Hangi verilerin çıktıya gireceğini siz seçin; tarih aralığı isteğe bağlı.</p></div></div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">' + secimler + '</div>' +
      '<label class="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 cursor-pointer mb-3 hover:border-teal-200">' +
        '<input type="checkbox" ' + (RP.ozel.sadeceYapilan ? "checked" : "") + ' onchange="window.__rpOzelYalniz(this.checked)" class="w-4 h-4 accent-teal-600" />' +
        '<span class="text-[12.5px] font-bold text-slate-600">Sadece Yapılan Birebir Dersler</span>' +
      '</label>' +
      '<div class="grid grid-cols-2 gap-2 mb-3">' +
        '<div><label class="' + BASLIK_SINIF + '" for="rpOzelBas">Başlangıç</label><input id="rpOzelBas" type="date" value="' + esc(RP.ozel.bas) + '" onchange="window.__rpOzelTarih(\'bas\',this.value)" class="' + SECIM_SINIF + '" /></div>' +
        '<div><label class="' + BASLIK_SINIF + '" for="rpOzelBit">Bitiş</label><input id="rpOzelBit" type="date" value="' + esc(RP.ozel.bit) + '" onchange="window.__rpOzelTarih(\'bit\',this.value)" class="' + SECIM_SINIF + '" /></div>' +
      '</div>' +
      '<p class="text-[11px] text-slate-400 mb-3"><i class="fa-solid fa-circle-info mr-1 text-indigo-400"></i>Seçilen ' + secenekler.filter(function (s) { return RP.ozel[s.k]; }).length + ' veri türünde <b>' + toplam + '</b> satır hazır. Tarih boşsa tüm kayıtlar girer.</p>' +
      '<div class="flex flex-wrap gap-1.5">' +
        '<button type="button" onclick="window.__rpOzelCsv()" class="rounded-full border border-teal-200 bg-teal-50 px-3.5 py-2 text-[12px] font-bold text-teal-700 hover:bg-teal-100 transition-colors"><i class="fa-solid fa-file-csv mr-1"></i>Rapor İndir (CSV)</button>' +
        '<button type="button" onclick="window.__rpOzelTum()" class="rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-500 hover:border-teal-300 hover:text-teal-700 transition-colors">Tümünü Seç</button>' +
      '</div></div>';
  }

  window.__rpOzelSec = function (k, v) {
    if (["birebir", "odev", "sinav", "gorusme"].indexOf(k) < 0) return;
    RP.ozel[k] = !!v;
    rpCiz();
  };
  window.__rpOzelYalniz = function (v) {
    RP.ozel.sadeceYapilan = !!v;
    rpCiz();
  };
  window.__rpOzelTarih = function (k, v) {
    if (k !== "bas" && k !== "bit") return;
    var bas = k === "bas" ? v : RP.ozel.bas;
    var bit = k === "bit" ? v : RP.ozel.bit;
    if (bas && bit && bas > bit) { if (typeof toast === "function") toast("Başlangıç tarihi bitiş tarihinden sonra olamaz.", "uyari"); rpCiz(); return; }
    RP.ozel[k] = v;
    rpCiz();
  };
  window.__rpOzelTum = function () {
    RP.ozel.birebir = true; RP.ozel.odev = true; RP.ozel.sinav = true; RP.ozel.gorusme = true;
    rpCiz();
  };
  window.__rpOzelCsv = function () {
    var satirlar = rpOzelVeri();
    if (!satirlar.length) { if (typeof toast === "function") toast("Seçilen verilerde kayıt yok — tür veya tarih aralığını değiştirin.", "uyari"); return; }
    csvIndir("yks-ozel-rapor-" + todayKey() + ".csv",
      ["Kayıt Türü", "Tarih", "Saat", "Öğrenci", "Sınıf", "Öğretmen / Veli", "Ders", "Konu / Açıklama", "Durum", "Açıklama"], satirlar);
    if (typeof toast === "function") toast("Özel rapor indirildi ✓ (" + satirlar.length + " satır)");
  };

  window.__rpSinifFiltre = function (v) {
    RP.sinif = String(v == null ? "" : v);
    rpCiz();
  };
  window.__rpEkran = function () {
    var icerik;
    if (RP.bolum === "devamsizlik") icerik = rpDevamsizlikHTML();
    else if (RP.bolum === "numara") icerik = rpNumaraHTML();
    else if (RP.bolum === "ozel") icerik = rpOzelHTML();
    else icerik = rpListeHTML();
    return '<div id="rpKok">' +
      '<div class="rounded-2xl border border-slate-200 bg-white p-4 md:p-5 mb-3">' +
        '<div class="flex items-start gap-3">' +
          '<span class="w-10 h-10 rounded-2xl bg-teal-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i class="fa-solid fa-chart-line text-[16px]"></i></span>' +
          '<div><h3 class="text-[15px] font-extrabold text-slate-900 leading-tight">Raporlama ve Kayıt Merkezi</h3>' +
          '<p class="text-[11.5px] text-slate-500 mt-0.5">Birebir derslerin tamamı, öğretmen/öğrenci dağılımı, devamsızlık ve eksik veli numaraları tek yerde.</p></div>' +
        "</div></div>" +
      rpSekmeler() +
      '<div id="rpBolum">' + icerik + "</div>" +
      "</div>";
  };

  /* VELI-OZETLERI: Takip › Veli Özetleri alt sekmesi — Haftalık Veli Özeti ve Aylık Veli Raporu
     kartları burada durur; butonlar mevcut modal fonksiyonlarını aynen çağırır. */
  window.__veliOzetleriEkran = function () {
    return '<div id="veliOzetleriKok">' +
      '<div class="rounded-2xl border border-slate-200 bg-white p-4 md:p-5 mb-3">' +
        '<div class="flex items-start justify-between gap-3 flex-wrap">' +
          '<div class="flex items-start gap-3">' +
            '<span class="w-10 h-10 rounded-2xl bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i class="fa-solid fa-envelope-open-text text-[16px]"></i></span>' +
            '<div><h3 class="text-[15px] font-extrabold text-slate-900 leading-tight">Veli Özetleri</h3>' +
            '<p class="text-[11.5px] text-slate-500 mt-0.5">Haftalık ve aylık özetleri veliye hazır mesaj veya rapor olarak üretin.</p></div>' +
          '</div>' +
          '<button type="button" data-veli-taslak="1" onclick="window.__waTaslakModal && window.__waTaslakModal()" title="Mesaj Taslakları" aria-label="Mesaj Taslakları" class="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white hover:border-teal-300 hover:text-teal-700 px-3 py-1.5 text-[11.5px] font-bold text-slate-500 transition-colors whitespace-nowrap"><i class="fa-solid fa-gear"></i>Mesaj Taslakları</button>' +
        '</div></div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-3">' +
        '<button type="button" data-veli-ozet="haftalik" onclick="veliHaftaAc()" class="text-left rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 p-5 transition-colors">' +
          '<span class="inline-flex items-center gap-2 text-[14px] font-extrabold text-indigo-700"><i class="fa-regular fa-calendar-check"></i>Haftalık Veli Özeti</span>' +
          '<p class="mt-2 text-[12px] text-slate-600 leading-relaxed">Bu haftanın ders, ödev ve deneme özetini veliye hazır mesaj olarak üretir.</p>' +
        '</button>' +
        '<button type="button" data-veli-ozet="aylik" onclick="ayRaporAc()" class="text-left rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 p-5 transition-colors">' +
          '<span class="inline-flex items-center gap-2 text-[14px] font-extrabold text-slate-800"><i class="fa-regular fa-calendar-days text-indigo-400"></i>Aylık Veli Raporu</span>' +
          '<p class="mt-2 text-[12px] text-slate-600 leading-relaxed">Bu ayın ders katılımı ve deneme netlerini görsel rapor (PNG / PDF) olarak hazırlar.</p>' +
        '</button>' +
      '</div>' +
      "</div>";
  };

  function rpCiz() {
    var el = document.getElementById("takipIcerik");
    if (!el) return;
    if (!document.getElementById("rpKok")) return;
    el.innerHTML = window.__rpEkran();
  }

  window.__rpSekme = function (b) {
    if (["liste", "devamsizlik", "numara", "ozel"].indexOf(b) < 0) return;
    RP.bolum = b;
    rpCiz();
  };
  window.__rpHizli = function (k) {
    var a = rpHizliAralik(k);
    if (!a || !a.bas || !a.bit) return;
    RP.bas = a.bas; RP.bit = a.bit;
    rpCiz();
  };
  window.__rpFiltre = function (k, v) {
    if (["ogrenci", "ogretmen", "durum", "bas", "bit", "sinif", "ders"].indexOf(k) < 0) return;
    if (k === "ogrenci") { RP.ogrArama = ""; RP.ogrAcik = false; rpOgrCombo.aktifSifirla(); }
    if (k === "ogretmen") { RP.ogrtArama = ""; RP.ogrtAcik = false; rpOgrtCombo.aktifSifirla(); }
    /* U7c: tarih aralığı doğrulaması — başlangıç bitişten sonra olamaz.
       Geçersiz aralıkta değer UYGULANMAZ; kullanıcı toast ile uyarılır ve
       alanlar eski (geçerli) değerine döndürülür. */
    if (k === "bas" || k === "bit") {
      var bas = k === "bas" ? v : RP.bas;
      var bit = k === "bit" ? v : RP.bit;
      if (bas && bit && bas > bit) {
        if (typeof toast === "function") toast("Başlangıç tarihi bitiş tarihinden sonra olamaz.", "uyari");
        rpCiz();
        return;
      }
    }
    RP[k] = v;
    rpCiz();
  };
  window.__rpDonem = function (d) {
    if (["son30", "buDonem", "tum"].indexOf(d) < 0) return;
    RP.donem = d;
    rpCiz();
  };
  window.__rpTemizle = function () {
    RP.ogrenci = ""; RP.ogretmen = ""; RP.durum = "yapilan"; RP.bas = ""; RP.bit = ""; RP.sinif = ""; RP.ders = "";
    RP.ogrArama = ""; RP.ogrAcik = false; rpOgrCombo.aktifSifirla();
    RP.ogrtArama = ""; RP.ogrtAcik = false; rpOgrtCombo.aktifSifirla();
    rpCiz();
  };
  /* RP-COMBO: dış API — testlerin çağırdığı isimler aynen kalır; iki örnek aynı fabrikadan gelir. */
  window.__rpOgrAc = rpOgrCombo.ac;
  window.__rpOgrKapat = rpOgrCombo.kapat;
  window.__rpOgrAra = rpOgrCombo.ara;
  window.__rpOgrSec = rpOgrCombo.sec;
  window.__rpOgrTemizle = rpOgrCombo.temizle;
  window.__rpOgrTus = rpOgrCombo.tus;
  window.__rpOgrtAc = rpOgrtCombo.ac;
  window.__rpOgrtKapat = rpOgrtCombo.kapat;
  window.__rpOgrtAra = rpOgrtCombo.ara;
  window.__rpOgrtSec = rpOgrtCombo.sec;
  window.__rpOgrtTemizle = rpOgrtCombo.temizle;
  window.__rpOgrtTus = rpOgrtCombo.tus;
  /* Dışarı tıklayınca açılır listeyi kapat — iki combobox için tek dinleyici. */
  var rpComboOrnekleri = [rpOgrCombo, rpOgrtCombo];
  document.addEventListener("click", function (e) {
    rpComboOrnekleri.forEach(function (c) {
      var kutu = document.getElementById(c.kutuId);
      var liste = document.getElementById(c.listeId);
      if (kutu && liste && !liste.classList.contains("hidden")) {
        if (!(e && e.target && typeof kutu.contains === "function" && kutu.contains(e.target))) c.kapat();
      }
    });
  });
  /* O anki filtrelere uyan satırları CSV olarak indirir (ekrandaki liste ile aynı kaynak:
     rpListeVerisi). Mevcut CSV altyapısı kullanılır: UTF-8 BOM + CSV_SEP (Excel TR). */
  window.__rpCsvIndir = function () {
    var liste = rpListeVerisi().liste;
    if (!liste.length) { toast("İndirilecek ders yok — filtreleri değiştirin.", "uyari"); return; }
    var m = rpAdHaritasi();
    var satirlar = liste.map(function (l) {
      var lSec = durumBirlesik(l);
      return [
        l.tarih || "",
        rpOgrenciAd(l, m),
        rpOgretmenAd(l, m),
        rpDersAd(l),
        (DURUM_ETIKET[lSec] || DURUM_ETIKET.planlandi)[0],
        lSec === "gelmedi" ? katilimNotu(l) : "" /* KATILIM-NOTU: yalnız Gelmedi satırlarında dolu */
      ];
    });
    var dosyaAd = "yks-rapor-birebir-dersler-" + todayKey() + ".csv";
    csvIndir(dosyaAd, ["Tarih", "Öğrenci Adı", "Öğretmen Adı", "Ders / Branş", "Durum", "Açıklama"], satirlar);
    toast("Filtreli ders listesi CSV indirildi ✓ (" + satirlar.length + " kayıt)");
  };
  window.__rpOgrenciDuzenle = function (id) {
    var varMi = (DB.ogrenciler || []).some(function (o) { return o.id === id; });
    if (!varMi) { toast("Öğrenci bulunamadı.", "hata"); return; }
    /* YONETIM-ACCORDION: Öğrenci paneli kapalıysa düzenleme formu basılmaz:
       önce form id'sini işaretle, sonra yonetimPanelAc paneli açar ve forma kaydırır. */
    ui.ogrenciDuzenleId = id;
    yonetimPanelAc("ogrenci", "d-ad");
    toast("Öğrenci düzenleme formu açıldı.");
  };
})();
