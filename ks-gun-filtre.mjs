let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 56) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-gun-filtre.mjs kosan=" + __kosan + " beklenen=56"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-gun-filtre.mjs:" + __kosan + ":56"); } });
/* ks-gun-filtre.mjs — HAFTALIK GÖRÜNÜM GÜN FİLTRESİ regresyon süiti.
   Kapsam: çoklu gün seçimi (piller aç/kapa) · sayaç · Hafta pili (tümü / temizle) ·
   Dün/Bugün/Yarın kısayolları ve hafta sınırı geçişi · toplu işaretleme (seçili günler /
   bugün / gun filtresinde anchor) · tek gün seçiminde tarihli standart tablo ·
   öğretmen çizelgesinin gizlenmesi · aylık görünümden güne geçiş · filtre temizliği ·
   mobil yatay şerit sınıfları · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
const reg = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(x) { this._s.add(x); }, remove(x) { this._s.delete(x); }, toggle() {}, contains(x) { return this._s.has(x); } },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], getContext: () => null,
    getAttribute: () => null, setAttribute() {}, innerHTML: ""
  };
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
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };
if (!globalThis.navigator) globalThis.navigator = {};

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-gun-filtre — Haftalık Görünüm gün filtresi ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, todayKey, addDaysKey, haftaBaslangiciD, gunSec, gunKisayolGit, gunSecimDizisi, gunGorunumSec, gununTumunuYapildi, renderDersler, setFiltre, takvimGunSec, takvimGorunum, navGit, fmtTR, aktifDonemId, gunlukTablo, haftalikOgrtTablo }; \n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const { DB, ui, todayKey, addDaysKey, haftaBaslangiciD, gunSec, gunKisayolGit, gunSecimDizisi, gunGorunumSec, gununTumunuYapildi, renderDersler, setFiltre, takvimGunSec, takvimGorunum, navGit, fmtTR, aktifDonemId, gunlukTablo, haftalikOgrtTablo } = api;
const D = aktifDonemId();
const BUGUN = todayKey();
const P0 = haftaBaslangiciD("2030-01-07"); /* uzak gelecekte sabit bir hafta (Pzt) */
const P1 = addDaysKey(P0, 1), P2 = addDaysKey(P0, 2), P6 = addDaysKey(P0, 6);
const ONCEKI_PAZAR = addDaysKey(P0, -1), SONRAKI_PZT = addDaysKey(P0, 7);

const OGR = { ogrenciId: DB.ogrenciler[0].id, ogrenciAd: DB.ogrenciler[0].ad, dersId: "mat", ogretmenId: DB.ogretmenler[0].id, ogretmenAd: DB.ogretmenler[0].ad, donemId: D };
function dersYap(id, tarih, saat, ek) {
  return { id, ...OGR, tarih, saat, durum: "planlandi", ...(ek || {}) };
}
function kur() {
  DB.dersler = [
    dersYap("g-today", BUGUN, "09:40"),
    dersYap("g1", P0, "15:30"),
    dersYap("g2", P0, "16:20"),
    dersYap("g3", P1, "15:30", { durum: "tamamlandi", katilimDurumu: "yapildi" }),
    dersYap("g4", P1, "16:20"),
    dersYap("g5", P2, "15:30"),
    dersYap("g6", ONCEKI_PAZAR, "10:30"),
    dersYap("g7", SONRAKI_PZT, "10:30")
  ];
}
const bul = (id) => DB.dersler.find(l => l.id === id);
function temizleHafta(anchor) {
  ui.filtre = "hafta"; ui.anchor = anchor || P0;
  ui.gunSecim = null; ui.gunSecimler = [];
  ui.haftalikOgrtId = null; ui.aramaMetni = ""; ui.sayfa = 1; ui.sayfaBoyut = 9999;
}
const bolumHTML = () => reg["derslerBolum"].innerHTML;
const sayacVar = () => bolumHTML().includes('data-gun-sayac="1"');
const sayacMetni = () => { const m = bolumHTML().match(/data-gun-sayac="1"[^>]*>([^<]*)</); return m ? m[1] : ""; };
const pilEtkin = (k) => { const m = bolumHTML().match(new RegExp('<button[^>]*data-gun-pil="' + k + '"[^>]*>')); return !!m && m[0].includes('aria-pressed="true"') && m[0].includes("bg-teal-500"); };

kur();
temizleHafta();
renderDersler();

/* ---- 1) Boot ---- */
t("boot hatasız (gün seçim fonksiyonları mevcut)",
  typeof gunSec === "function" && typeof gunKisayolGit === "function" && typeof gunSecimDizisi === "function" && typeof gununTumunuYapildi === "function");

/* ---- 2) Varsayılan: seçim yok, sayaç yok ---- */
t("seçim yokken sayaç gizli", ui.gunSecim === null && ui.gunSecimler.length === 0 && !sayacVar());

/* ---- 3) Çoklu gün seçimi ---- */
gunSec(P0);
t("ilk gün pili seçildi: gunSecimler [p0] + gunSecim p0", gunSecimDizisi().join(",") === P0 && ui.gunSecim === P0);
gunSec(P1);
t("ikinci gün seçimi eklenir: gunSecimler [p0,p1] + gunSecim null", gunSecimDizisi().join(",") === [P0, P1].join(",") && ui.gunSecim === null);
t("seçili gün pilleri aktif stil + aria-pressed (p0, p1)", pilEtkin(P0) && pilEtkin(P1));
t("seçili olmayan gün pili pasif (p2)", !pilEtkin(P2));
t("sayaç metni: Seçili: 2 gün · 4 ders", sayacVar() && sayacMetni() === "Seçili: 2 gün · 4 ders", sayacMetni());
gunSec(P1); gunSec(P0);
t("tekrar tıklama seçimden çıkarır (seçim boş)", gunSecimDizisi().length === 0 && ui.gunSecim === null && !sayacVar());

/* ---- 4) Hafta pili ---- */
gunSec("");
t("Hafta pili tüm 7 günü seçer", gunSecimDizisi().length === 7 && ui.gunSecim === null &&
  [0, 1, 2, 3, 4, 5, 6].map(i => addDaysKey(P0, i)).every(k => gunSecimDizisi().indexOf(k) >= 0));
const tumuPil = (bolumHTML().match(/<button[^>]*data-gun-pil="[^"]+"[^>]*>/g) || []).filter(s => s.includes('aria-pressed="true"') && s.includes("bg-teal-500")).length;
t("tüm günler seçiliyken 7 pil aktif ve hafta pili işaretli", tumuPil === 7 && /<button[^>]*data-hafta-pil="1"[^>]*>/.test(bolumHTML()) &&
  (bolumHTML().match(/<button[^>]*data-hafta-pil="1"[^>]*>/) || [""])[0].includes('aria-pressed="true"'));
gunSec("");
t("Hafta pili tekrar tıklanınca seçim temizlenir", gunSecimDizisi().length === 0 && ui.gunSecim === null);

/* ---- 5) Seçili günler tek tabloda, tarih sırasıyla ---- */
gunSec(P0); gunSec(P1);
const seciliHTML = bolumHTML();
t("seçili günlerin dersleri tarih sırasıyla tek tabloda (p0 önce, p1 sonra)",
  seciliHTML.indexOf(fmtTR(P0)) >= 0 && seciliHTML.indexOf(fmtTR(P1)) > seciliHTML.indexOf(fmtTR(P0)));
t("seçili günlerin dışındaki dersler tabloda yok (p2 g5 yok)", !seciliHTML.includes("waSatir('g5')") && seciliHTML.includes("waSatir('g1')"));
t("standart tablo yapısı korunur: Tarih sütunu (ekran + PDF = 2 başlık)",
  (seciliHTML.match(/>Tarih<\/th>/g) || []).length === 2);
gunSec(P1);
t("tek gün seçiminde de tarihli standart tablo gösterilir (grid değil)",
  (bolumHTML().match(/>Tarih<\/th>/g) || []).length === 2 && bolumHTML().includes("waSatir('g1')") && !bolumHTML().includes("waSatir('g4')"));
gunSec(P0); /* temizle */

/* ---- 5b) Liste | Tablo görünüm değiştirici ---- */
gunSec(P0); gunSec(P1);
var listeBtn = (bolumHTML().match(/<button[^>]*data-gun-gorunum-btn="liste"[^>]*>/) || [""])[0];
var tabloBtn = (bolumHTML().match(/<button[^>]*data-gun-gorunum-btn="tablo"[^>]*>/) || [""])[0];
t("haftalık görünümde Liste | Tablo değiştirici var, varsayılan Liste seçili",
  bolumHTML().includes('data-gun-gorunum="1"') && ui.gunGorunum === "liste" &&
  listeBtn.includes('aria-pressed="true"') && tabloBtn.includes('aria-pressed="false"'));
gunGorunumSec("tablo");
t("Tablo seçimi: günlük ızgara görünür, ekran listesi gizli",
  ui.gunGorunum === "tablo" && bolumHTML().includes('data-gun-izgara="1"') &&
  !bolumHTML().includes('data-gun-liste="1"') && bolumHTML().includes('data-cizelge-baslik="1"'));
t("Tablo seçimi localStorage'a kaydedilir (yksOto_gunGorunum_v1=tablo)",
  store["yksOto_gunGorunum_v1"] === "tablo");
t("çoklu seçimde Tablo: her gün için ayrı ızgara (2 ızgara)",
  (bolumHTML().match(/data-cizelge-baslik="1"/g) || []).length === 2 &&
  bolumHTML().includes(">Pazartesi</h3>") && bolumHTML().includes(">Salı</h3>"));
gunGorunumSec("liste");
t("Liste seçimi: tarihli liste tablosu geri gelir, ızgara gizlenir",
  ui.gunGorunum === "liste" && bolumHTML().includes('data-gun-liste="1"') &&
  !bolumHTML().includes('data-gun-izgara="1"') && (bolumHTML().match(/>Tarih<\/th>/g) || []).length === 2);
t("Liste seçimi localStorage'a kaydedilir (yksOto_gunGorunum_v1=liste)",
  store["yksOto_gunGorunum_v1"] === "liste");
gunGorunumSec("tablo");
takvimGunSec(P1);
t("filtre gun: Tablo tercihi açıkken bile günlük ızgara görünür, değiştirici yok",
  ui.filtre === "gun" && bolumHTML().includes('data-cizelge-baslik="1"') && !bolumHTML().includes('data-gun-gorunum="1"'));
takvimGorunum("ay");
t("aylık görünümde gün görünüm değiştirici yok",
  ui.filtre === "ay" && !bolumHTML().includes('data-gun-gorunum="1"'));
temizleHafta(); gunGorunumSec("liste");

/* ---- 6) Öğretmen çizelgesi seçim varken gizli ---- */
ui.haftalikOgrtId = DB.ogretmenler[0].id;
renderDersler();
t("seçim yokken öğretmen seçici/çizelge görünür", bolumHTML().includes("Haftalık:"));
gunSec(P0); gunSec(P1);
t("seçim varken haftalık öğretmen çizelgesi gizlenir", !bolumHTML().includes("Haftalık:"));
ui.haftalikOgrtId = null; gunSec(P0); gunSec(P1);

/* ---- 7) Kısayollar yalnız haftalık görünümde ---- */
temizleHafta(); renderDersler();
const haftaH = bolumHTML();
t("Dün/Bugün/Yarın kısayolları haftalık görünümde var", haftaH.includes('data-gun-kisayol="1"') && haftaH.includes("Dün") && haftaH.includes("Bugün") && haftaH.includes("Yarın"));
t("kısayollar hafta oku ve pillerin üstünde",
  haftaH.indexOf('data-gun-kisayol="1"') < haftaH.indexOf("navGit(-1)") && haftaH.indexOf("navGit(-1)") < haftaH.indexOf('data-gun-pilleri="1"'));
takvimGorunum("ay");
t("aylık görünümde kısayollar ve gün pilleri yok", !bolumHTML().includes('data-gun-kisayol="1"') && !bolumHTML().includes('data-gun-pilleri="1"'));
takvimGorunum("hafta");

/* ---- 8) Dün / Bugün / Yarın ---- */
gunKisayolGit(0);
t("Bugün: bu hafta + bugün seçili",
  ui.filtre === "hafta" && ui.anchor === haftaBaslangiciD(BUGUN) && gunSecimDizisi().join(",") === BUGUN && ui.gunSecim === BUGUN);
t("Bugün sonrası hafta oku, pil ve seçim senkron (aktif pil + sayaç)",
  pilEtkin(BUGUN) && sayacVar() && sayacMetni().indexOf("Seçili: 1 gün") === 0, sayacMetni());
gunKisayolGit(-1, P1);
t("aynı hafta içi Dün: hedef gün seçilir, hafta değişmez",
  ui.filtre === "hafta" && ui.anchor === P0 && gunSecimDizisi().join(",") === P0 && ui.gunSecim === P0);
gunKisayolGit(-1, P0);
t("hafta sınırı Dün: Pazar seçilir ve hafta oku önceki haftaya kayar",
  ui.anchor === addDaysKey(P0, -7) && gunSecimDizisi().join(",") === ONCEKI_PAZAR && ui.gunSecim === ONCEKI_PAZAR);
t("sınır geçişinde piller yeni haftayı gösterir ve Pazar seçili",
  pilEtkin(ONCEKI_PAZAR) && bolumHTML().includes('data-gun-pil="' + ONCEKI_PAZAR + '"') && !bolumHTML().includes('data-gun-pil="' + P0 + '"'));
gunKisayolGit(1, P6);
t("hafta sınırı Yarın: Pazartesi seçilir ve hafta oku sonraki haftaya kayar",
  ui.anchor === SONRAKI_PZT && gunSecimDizisi().join(",") === SONRAKI_PZT && ui.gunSecim === SONRAKI_PZT);
t("sınır geçişinde yeni haftanın Pazartesi pili seçili", pilEtkin(SONRAKI_PZT) && bolumHTML().includes(fmtTR(SONRAKI_PZT)));

/* ---- 9) Toplu işaretleme ---- */
kur(); temizleHafta(); gunSec(P0); gunSec(P1);
t("seçim varken toplu işaretleme etiketi", bolumHTML().includes("Seçili Günlerin Tüm Derslerini Yapıldı İşaretle"));
gununTumunuYapildi();
t("toplu işaretleme: seçili günlerin işaretsiz dersleri yapıldı oldu (g1, g2, g4)",
  bul("g1").durum === "tamamlandi" && bul("g1").katilimDurumu === "yapildi" &&
  bul("g2").katilimDurumu === "yapildi" && bul("g4").katilimDurumu === "yapildi");
t("toplu işaretleme: önceden yapıldı korunur, seçili olmayan günlere dokunulmaz (g3, g5, g6, g7, g-today)",
  bul("g3").durum === "tamamlandi" && bul("g3").katilimDurumu === "yapildi" &&
  bul("g5").durum === "planlandi" && bul("g5").katilimDurumu == null &&
  bul("g6").durum === "planlandi" && bul("g7").durum === "planlandi" && bul("g-today").durum === "planlandi");
kur(); temizleHafta(); renderDersler();
t("seçim yokken toplu işaretleme etiketi Günün Tüm Derslerini Yapıldı İşaretle",
  bolumHTML().includes(">Günün Tüm Derslerini Yapıldı İşaretle</span>") && !bolumHTML().includes("Seçili Günlerin Tüm Derslerini Yapıldı İşaretle"));
gununTumunuYapildi();
t("seçim yokken toplu işaretleme bugüne çalışır (g-today işaretlendi, g1 dokunulmadı)",
  bul("g-today").durum === "tamamlandi" && bul("g-today").katilimDurumu === "yapildi" && bul("g1").durum === "planlandi");
kur(); temizleHafta();
takvimGunSec(P1);
t("filtre gun: takvim gün seçimi anchor gününü kurar (gunSecimler boş)", ui.filtre === "gun" && ui.anchor === P1 && ui.gunSecim === null && ui.gunSecimler.length === 0);
t("filtre gun: günlük ızgara görünür, standart tarihli tablo yok",
  (bolumHTML().match(/>Tarih<\/th>/g) || []).length === 0 && !bolumHTML().includes('data-gun-kisayol="1"'));
gununTumunuYapildi();
t("filtre gun: toplu işaretleme anchor gününü işaretler (g4 oldu, g1 ve g-today dokunulmadı)",
  bul("g4").durum === "tamamlandi" && bul("g4").katilimDurumu === "yapildi" &&
  bul("g1").durum === "planlandi" && bul("g-today").durum === "planlandi");

/* ---- 10) Aylık görünümden güne geçiş ---- */
kur(); temizleHafta();
takvimGorunum("ay");
t("aylık görünüm: filtre ay, seçim boş", ui.filtre === "ay" && gunSecimDizisi().length === 0);
takvimGunSec(P0);
t("aylık görünümden güne tıklama: haftalık gün görünümü + günün dersleri korunur",
  ui.filtre === "gun" && ui.anchor === P0 && bolumHTML().includes(fmtTR(P0)) && bolumHTML().includes("16:20") && !bolumHTML().includes('data-gun-pilleri="1"'));
takvimGorunum("hafta");
t("gün görünümünden haftalığa dönüş: filtre hafta, seçim boş, hafta pilleri geri geldi",
  ui.filtre === "hafta" && bolumHTML().includes('data-gun-pilleri="1"') && gunSecimDizisi().length === 0);
gunSec(P0); gunSec(P1);
setFiltre("tumu");
t("Tümü filtresi seçimi temizler", ui.filtre === "tumu" && ui.gunSecim === null && ui.gunSecimler.length === 0);
temizleHafta(); gunSec(P0); navGit(1);
t("hafta ilerleyince pencere dışı seçim temizlenir", ui.anchor === SONRAKI_PZT && gunSecimDizisi().length === 0 && ui.gunSecim === null);

/* ---- 11) Mobil yatay şerit sınıfları ---- */
temizleHafta(); renderDersler();
const pilKon = (bolumHTML().match(/<div[^>]*data-gun-pilleri="1"[^>]*>/) || [""])[0];
const kisKon = (bolumHTML().match(/<div[^>]*data-gun-kisayol="1"[^>]*>/) || [""])[0];
t("mobil: gün pilleri flex-nowrap + overflow-x-auto kapsayıcıda", pilKon.includes("flex-nowrap") && pilKon.includes("overflow-x-auto"));
t("mobil: gün pilleri shrink-0 + whitespace-nowrap", /<button[^>]*data-gun-pil="[^"]+"[^>]*>/.test(bolumHTML()) &&
  (bolumHTML().match(/<button[^>]*data-gun-pil="[^"]+"[^>]*>/g) || []).every(s => s.includes("shrink-0") && s.includes("whitespace-nowrap")));
t("mobil: kısayol satırı flex-nowrap + overflow-x-auto ve butonlar shrink-0", kisKon.includes("flex-nowrap") && kisKon.includes("overflow-x-auto") &&
  (bolumHTML().match(/<button[^>]*data-gun-kisayol-gun="[^"]+"[^>]*>/g) || []).length === 3 &&
  (bolumHTML().match(/<button[^>]*data-gun-kisayol-gun="[^"]+"[^>]*>/g) || []).every(s => s.includes("shrink-0") && s.includes("whitespace-nowrap")));

/* ---- 12) Kapalı öğretmen satırlarının gizlenmesi ---- */
var TUM_KODLAR = ["1","2","3","4","5","6","7","8","9","10","11"];
var kapaliOgr = DB.ogretmenler.find(function (t) { return t.ad === "FATMA KURT"; });
var bosOgr = DB.ogretmenler.find(function (t) { return t.ad === "BELGİN ÇOLAK"; });
var dersliOgr = DB.ogretmenler[0];
DB.ekDersler = [];
DB.ogretmenler.forEach(function (t) {
  t.avail = { sinif: {}, musait: TUM_KODLAR.map(function (no) { return "2-" + no; }) }; /* Çarşamba tüm slotlar Kapalı */
});
bosOgr.avail = { sinif: {}, musait: TUM_KODLAR.filter(function (no) { return no !== "1"; }).map(function (no) { return "2-" + no; }) }; /* slot 1 açık → Boş */
DB.dersler = [dersYap("k-2", P2, "09:40", { ogretmenId: dersliOgr.id, ogretmenAd: dersliOgr.ad })];
var gunKapaliHTML = gunlukTablo(P2);
t("tüm slotları kapalı öğretmen satırı günlük ızgarada çizilmez", !gunKapaliHTML.includes("FATMA KURT") && gunKapaliHTML.includes(dersliOgr.ad));
t("'Boş' etiketli müsait öğretmen satırı çizilir", gunKapaliHTML.includes("BELGİN ÇOLAK") && gunKapaliHTML.includes(">Boş</span>"));
DB.dersler = [];
DB.ogretmenler.forEach(function (t) { t.avail = { sinif: {}, musait: TUM_KODLAR.map(function (no) { return "2-" + no; }) }; });
var gunBosHTML = gunlukTablo(P2);
t("tüm öğretmenler kapalıysa günlük ızgarada boş durum mesajı çıkar", gunBosHTML.includes("Bu gün için aktif öğretmen yok") && !gunBosHTML.includes("<table"));
ui.filtre = "hafta"; ui.anchor = P0; ui.haftalikOgrtId = kapaliOgr.id;
var haftaKapaliHTML = haftalikOgrtTablo();
t("haftalık öğretmen çizelgesinde tüm slotları kapalı gün satırı çizilmez", !haftaKapaliHTML.includes(">Çarşamba<") && haftaKapaliHTML.includes(">Pazartesi<"));
ui.haftalikOgrtId = null;

/* ---- 13) Süit kaydı ---- */
const tm = readFileSync("test.mjs", "utf8");
t("ks-gun-filtre.mjs test.mjs'te tam 1 kez", (tm.match(/ks-gun-filtre\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
