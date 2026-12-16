let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 48) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-birebir-katilim.mjs kosan=" + __kosan + " beklenen=48"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-birebir-katilim.mjs:" + __kosan + ":48"); } });
/* ks-birebir-katilim.mjs — D71-DURUM-BIRLESTIR süiti
   Kapsam: tek "Durum" sütunu + 3'lü segmented kontrol (Planlandı / Yapıldı / Öğrenci Gelmedi),
   arka plan eşlemesi (durum + katilimDurumu), günün toplu işaretlemesi, Takip özet kartı,
   liste görünümü/satır zemini, WhatsApp taslak kısayolu ve kalıcılık (localStorage).
   Desen: tek boot + gerçek app.js; t( çağrılarının TAMAMI koşulsuzdur. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const testKaynak = readFileSync("test.mjs", "utf8");
const scripts = [appKaynak,
  ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, open() {}, location: { hostname: "x" } };

const reg = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    insertAdjacentHTML(_p, h) { e.innerHTML = e.innerHTML + h; },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {}, addEventListener() {}, removeEventListener() {},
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
global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };
if (!globalThis.navigator) globalThis.navigator = {};

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra) console.log("     ↳ " + extra); } };

let P;
try {
  P = new Function(scripts + `
    yenile();
    return { DB, ui, yenile, renderDersler, renderBirebirKatilimOzet, renderAnaliz, analizToggle, katilimDurumu, durumBirlesik, durumBirlesikTik,
      katilimOzetVerisi, katilimOzetMetni, gununTumunuYapildi, birebirGununeGit, waDurumKisayol, waTaslakAliciTipi,
      waTaslakKoduOf: () => waAktifTaslak, waAliciTipiOf: () => waAliciTipi, ogrenciMesajMetni,
      todayKey, addDaysKey, aktifDonemId, fmtTR, esc, DBLS: () => LS_KEY };
  `)();
  t("boot hatasız", true);
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}
const { DB, ui, yenile, katilimDurumu, durumBirlesik, durumBirlesikTik, katilimOzetVerisi, katilimOzetMetni,
  gununTumunuYapildi, birebirGununeGit, waDurumKisayol, waTaslakAliciTipi, waTaslakKoduOf, waAliciTipiOf,
  ogrenciMesajMetni, todayKey, addDaysKey, aktifDonemId, DBLS } = P;
const { renderDersler, renderBirebirKatilimOzet, renderAnaliz, analizToggle } = P;

const BUGUN = todayKey(), DUN = addDaysKey(BUGUN, -1);
const ogr = DB.ogrenciler[0];
const ogrt = DB.ogretmenler[0];
ogr.tel = "05321112233"; ogr.veliTel = "05332223344"; ogr.anneTel = ""; ogr.babaTel = "";
const OKUL = { ogrenciId: ogr.id, ogrenciAd: ogr.ad, dersId: "mat", ogretmenId: ogrt.id, ogretmenAd: ogrt.ad, donemId: aktifDonemId() };

/* Fixture: bugün 4 aktif ders (yapildi · katilmadi · işaretsiz · null) + 1 eski iptal + 1 dün */
function kur() {
  DB.dersler = DB.dersler.filter(l => l.tarih !== BUGUN || l.id.indexOf("k-") === 0);
  DB.dersler = DB.dersler.filter(l => l.id.indexOf("k-") !== 0);
  DB.dersler.push(
    { id: "k-yap", ...OKUL, tarih: BUGUN, saat: "15:30", kod: "8", durum: "planlandi", katilimDurumu: "yapildi" },
    { id: "k-kat", ...OKUL, tarih: BUGUN, saat: "16:20", kod: "9", durum: "planlandi", katilimDurumu: "katilmadi" },
    { id: "k-bos", ...OKUL, tarih: BUGUN, saat: "17:10", kod: "10", durum: "planlandi" },
    { id: "k-null", ...OKUL, tarih: BUGUN, saat: "18:00", kod: "11", durum: "planlandi", katilimDurumu: null },
    { id: "k-iptal", ...OKUL, tarih: BUGUN, saat: "13:00", kod: "5", durum: "iptal" },
    { id: "k-dun", ...OKUL, tarih: DUN, saat: "15:30", kod: "8", durum: "planlandi" }
  );
}
const bul = (id) => DB.dersler.find(l => l.id === id);
kur();

/* ---- 1) Veri alanı → 3'lü durum eşlemesi ---- */
console.log("1) durumBirlesik eşlemesi:");
t("alan yok → planlandi (eski kayıt bozulmaz)", durumBirlesik({ id: "x" }) === "planlandi" && durumBirlesik(null) === "planlandi");
t("katilimDurumu 'yapildi' → Yapıldı", durumBirlesik({ katilimDurumu: "yapildi" }) === "yapildi");
t("katilimDurumu 'katilmadi' → Öğrenci Gelmedi", durumBirlesik({ katilimDurumu: "katilmadi" }) === "gelmedi");
t("eski durum 'tamamlandi' → Yapıldı", durumBirlesik({ durum: "tamamlandi" }) === "yapildi");
t("eski durum 'iptal' → Öğrenci Gelmedi", durumBirlesik({ durum: "iptal" }) === "gelmedi");
t("geçersiz katilimDurumu → planlandi", durumBirlesik({ durum: "planlandi", katilimDurumu: "geldi" }) === "planlandi");

/* ---- 2) Buton seçimi → arka plan alanları ---- */
console.log("2) durumBirlesikTik eşlemesi:");
kur();
durumBirlesikTik("k-bos", "yapildi");
t("Yapıldı → durum=tamamlandi + katilimDurumu=yapildi", bul("k-bos").durum === "tamamlandi" && bul("k-bos").katilimDurumu === "yapildi");
t("seçim localStorage arşivine kaydedildi", !!JSON.parse(store[DBLS()]).dersler.find(l => l.id === "k-bos" && l.durum === "tamamlandi" && l.katilimDurumu === "yapildi"));
durumBirlesikTik("k-bos", "gelmedi");
t("Öğrenci Gelmedi → durum=iptal + katilimDurumu=katilmadi", bul("k-bos").durum === "iptal" && bul("k-bos").katilimDurumu === "katilmadi");
durumBirlesikTik("k-bos", "planlandi");
t("Planlandı → durum=planlandi + katilimDurumu=null", bul("k-bos").durum === "planlandi" && bul("k-bos").katilimDurumu === null);
durumBirlesikTik("k-bos", "gelmedi");
durumBirlesikTik("k-bos", "gelmedi");
t("aynı seçime tekrar tık kalıcı (toggle YOK)", bul("k-bos").durum === "iptal" && bul("k-bos").katilimDurumu === "katilmadi");
t("başka dersin durumu değişmedi", durumBirlesik(bul("k-yap")) === "yapildi" && durumBirlesik(bul("k-kat")) === "gelmedi");
t("başka günün dersi değişmedi", bul("k-dun").durum === "planlandi" && katilimDurumu(bul("k-dun")) === null);

/* ---- 3) Günün toplu işaretlemesi ---- */
console.log("3) gununTumunuYapildi:");
kur();
gununTumunuYapildi();
t("günün işaretsiz dersi Yapıldı oldu (#1)", bul("k-bos").durum === "tamamlandi" && bul("k-bos").katilimDurumu === "yapildi");
t("günün null dersi Yapıldı oldu (#2)", bul("k-null").durum === "tamamlandi" && bul("k-null").katilimDurumu === "yapildi");
t("Öğrenci Gelmedi KORUNUR (ezilmez)", bul("k-kat").durum === "planlandi" && bul("k-kat").katilimDurumu === "katilmadi");
t("eski iptal ders işaretlenmez", bul("k-iptal").durum === "iptal" && katilimDurumu(bul("k-iptal")) === null);
t("başka gün dokunulmaz", bul("k-dun").katilimDurumu == null && bul("k-dun").durum === "planlandi");

/* ---- 4) Takip özet kartı ---- */
console.log("4) Takip özeti:");
kur();
const v = katilimOzetVerisi();
t("bugün toplam 4 ders (eski iptal sayılmaz)", v.toplam === 4);
t("yapıldı 1 · katılmadı 1", v.yapildi === 1 && v.katilmadi === 1);
t("özet metni BİREBİR", katilimOzetMetni() === "Bugün planlanan 4 dersten 1 tanesi yapıldı, 1 tanesine katılım sağlanmadı");
durumBirlesikTik("k-bos", "gelmedi");
const v2 = katilimOzetVerisi();
t("işaretlenen Öğrenci Gelmedi özete katılmadı olarak girer", v2.toplam === 4 && v2.katilmadi === 2);
kur();
renderBirebirKatilimOzet();
const ozetHTML = reg["birebirKatilimOzet"].innerHTML;
t("kompakt satır: 'Bugün 1/4 yapıldı · 1 gelmedi' özeti", ozetHTML.includes("Bugün") && ozetHTML.includes(">1/4</b> yapıldı") && ozetHTML.includes(">1</b> gelmedi"));
t("özet bağlantısı birebirGununeGit() çağırır + eski büyük kart yok", ozetHTML.includes('onclick="birebirGununeGit()"') && ozetHTML.includes("Listeye git") && !ozetHTML.includes("Birebir Ders Katılımı"));

/* ---- 5) Özetten güne gidiş ---- */
console.log("5) birebirGununeGit:");
birebirGununeGit();
t("filtre gün + tarih bugüne sabitlendi", ui.filtre === "gun" && ui.anchor === BUGUN && ui.gunSecim === null);
t("günlük liste bugünü gösteriyor", reg["derslerBolum"].innerHTML.includes(ogr.ad) && reg["derslerBolum"].innerHTML.includes("15:30"));

/* ---- 6) Liste görünümü: tek Durum sütunu ---- */
console.log("6) Ders listesi Durum sütunu:");
kur();
DB.dersler = DB.dersler.filter(l => l.id.indexOf("k-") === 0 && l.tarih === BUGUN); /* yalnız fixture: arşivdeki gerçek kayıtlar sayımı bozmasın */
ui.filtre = "tumu"; ui.gunSecim = null; ui.sayfaBoyut = 9999; ui.sayfa = 1;
renderDersler();
const listeHTML = reg["derslerBolum"].innerHTML;
t("'Katılım' sütunu tamamen kaldırıldı (ekran + PDF)", !listeHTML.includes(">Katılım</th>"));
t("'Durum' başlığı iki tabloda", (listeHTML.match(/>Durum<\/th>/g) || []).length === 2);
t("tablolarda 8 sütun var (16 <th>)", (listeHTML.match(/<th /g) || []).length === 16);
t("3'lü segmented grup: Planlandı + Yapıldı + Öğrenci Gelmedi", (listeHTML.match(/role="group" aria-label="Ders durumu"/g) || []).length === 5 && ["planlandi", "yapildi", "gelmedi"].every(d => listeHTML.includes('data-durum3="' + d + '"')));
t("aktif buton renkleri: slate / yeşil / kırmızı", listeHTML.includes("bg-slate-500 text-white") && listeHTML.includes("bg-emerald-500 text-white") && listeHTML.includes("bg-rose-500 text-white"));
t("yapildi satırı yeşil zemin sınıfı", listeHTML.includes("katilim-yapildi bg-emerald-50/60"));
t("gelmedi satırı kırmızı zemin sınıfı", listeHTML.includes("katilim-katilmadi bg-rose-50/60"));
t("işaretsiz satırlar nötr (ekran + yazdırma: 2 yeşil + 4 kırmızı)", (listeHTML.match(/katilim-yapildi/g) || []).length === 2 && (listeHTML.match(/katilim-katilmadi/g) || []).length === 4);
t("işaretli satırlarda WhatsApp kısayolu (2 adet)", (listeHTML.match(/data-katilim-wa=/g) || []).length === 2);
t("PDF'te üç metin rozeti", listeHTML.includes(">Planlandı</span>") && listeHTML.includes(">Yapıldı</span>") && listeHTML.includes(">Öğrenci Gelmedi</span>"));
t("eski ikili Durum/Katılım butonları yok", !listeHTML.includes("data-katilim=") && !listeHTML.includes("Tamamlandı işaretle"));

/* ---- 7) WhatsApp taslak kısayolu ---- */
console.log("7) WhatsApp kısayolu:");
kur();
waDurumKisayol("k-yap", "yapildi");
t("Yapıldı → 'yapildi' taslağı + veli alıcı", waTaslakKoduOf() === "yapildi" && waTaslakAliciTipi("yapildi") === "veli" && waAliciTipiOf() === "veli");
t("mesaj metni 'yapıldı' içerir", ogrenciMesajMetni(ogr.id).toLowerCase().includes("yapıldı"));
waDurumKisayol("k-kat", "katilmadi");
t("Öğrenci Gelmedi → 'katilmadi' taslağı + veli alıcı", waTaslakKoduOf() === "katilmadi" && waTaslakAliciTipi("katilmadi") === "veli" && waAliciTipiOf() === "veli");
t("mesaj metni 'katılmadı' içerir", ogrenciMesajMetni(ogr.id).toLowerCase().includes("katılmadı"));

/* ---- 8) Kalıcılık / statik sözleşme ---- */
console.log("8) Kalıcılık ve statik sözleşme:");
durumBirlesikTik("k-bos", "gelmedi");
const anahtarlar = Object.keys(store).sort();
const arsiv = JSON.parse(store[DBLS()]).dersler;
t("yeni localStorage anahtarı YOK, arşiv iki alanı taşır", anahtarlar.length === 1 && anahtarlar[0] === DBLS() && arsiv.some(l => l.durum === "iptal" && l.katilimDurumu === "katilmadi"));
t("tek tanım + Katılım sütunu kodu YOK + index/test sözleşmesi", (appKaynak.match(/function durumHucreHTML\(/g) || []).length === 1 && (appKaynak.match(/function durumBirlesikTik\(/g) || []).length === 1 && !/function katilimHucreHTML\(/.test(appKaynak) && !/function katilimTik\(/.test(appKaynak) && (html.match(/id="birebirKatilimOzet"/g) || []).length === 1 && (testKaynak.match(/ks-birebir-katilim\.mjs/g) || []).length === 1);
const takipKaynak = readFileSync("takip-sistem.js", "utf8");
t("statik başlık satırı: Öğrenci Takip Merkezi + özet + Mesaj Taslakları aynı satırda; 150 ms enjeksiyon yok",
  (html.match(/id="takipBaslikSatiri"/g) || []).length === 1 && html.includes("Öğrenci Takip Merkezi") &&
  html.indexOf('id="takipBaslikSatiri"') < html.indexOf('id="birebirKatilimOzet"') && html.indexOf('id="birebirKatilimOzet"') < html.indexOf('id="takipSecimleri"') &&
  html.indexOf('id="__waTaslakBtn"') > html.indexOf('id="takipBaslikSatiri"') && html.indexOf('id="__waTaslakBtn"') < html.indexOf('id="takipSecimleri"') &&
  !takipKaynak.includes("__takipBaslikEklendi") && !takipKaynak.includes("Yoklama, ödev ve kütüphane") && !takipKaynak.includes("insertAdjacentHTML('afterbegin'"));
t("Ders Yoklaması ilk sekme; sekme etiketlerinde emoji yok; sıra taşıma kodu kaldırıldı",
  html.indexOf('data-alt="yoklama"') > 0 && html.indexOf('data-alt="yoklama"') < html.indexOf('data-alt="odevler"') &&
  /Ders Yoklaması<\/button>/.test(html) &&
  !/📈|📊|✉️|📞/.test(html.slice(html.indexOf('id="takipSecimleri"'), html.indexOf('id="takipIcerik"'))) &&
  !takipKaynak.includes("insertBefore(btnOdevler") && !/textContent = "[^"\n]*[📈📊✉️📞]/.test(takipKaynak) && takipKaynak.includes('btnGorusme.textContent = "Görüşmeler"') && takipKaynak.includes('btnAnaliz.textContent = "Analiz"'));
t("Veli Özetleri ekranında ikinci Mesaj Taslakları bağlantısı aynı modalı açar",
  (typeof window.__veliOzetleriEkran === "function") && window.__veliOzetleriEkran().includes('data-veli-taslak="1"') && window.__veliOzetleriEkran().includes("__waTaslakModal") && window.__veliOzetleriEkran().includes("Mesaj Taslakları"));
t("Detaylı Analiz varsayılan kapalı: tek satır bar 'Detaylı Analiz · Bu Hafta'; tıklayınca içerik açılır",
  (function () {
    ui.filtre = "hafta";
    renderAnaliz();
    const h = reg["analizBolum"].innerHTML;
    const kapali = ui.analizAcik === false && ui.katla.analiz === false && h.includes('id="analizIcerik" hidden') && h.includes("Detaylı Analiz") && h.includes("Bu Hafta") && h.includes('aria-expanded="false"') && h.includes('aria-controls="analizIcerik"') && h.includes('<button type="button"');
    analizToggle();
    const h2 = reg["analizBolum"].innerHTML;
    const acik = ui.analizAcik === true && ui.katla.analiz === true && !h2.includes('id="analizIcerik" hidden') && h2.includes('aria-expanded="true"') && h2.includes("En çok ders alan öğrenciler") && h2.includes("En çok ders veren öğretmenler");
    return kapali && acik;
  })());

if (fail) process.exitCode = 1;
