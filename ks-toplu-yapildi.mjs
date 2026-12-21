let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 47) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-toplu-yapildi.mjs kosan=" + __kosan + " beklenen=47"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-toplu-yapildi.mjs:" + __kosan + ":47"); } });
/* ks-toplu-yapildi.mjs — TOPLU 'YAPILDI' İŞARETLEME süiti.
   Kapsam: kapsam menüsü seçenekleri · mevcut davranış (seçili gün varsa onlar, yoksa bugün) ·
   koruma kuralı (yalnız Planlandı → Yapıldı; Gelmedi/eski iptal/Yapıldı ezilmez) · yalnız seçilen
   gün/ay dokunulur · toast + Geri Al (birebir eski durum) · ay seçici çoklu seçim + kısayollar
   (Son 3 ay / Tüm dönem / Bu dönem) · ay bazında önizleme sayıları · boş ay uyarısı ·
   aktif dönem dışı ayda ders bulma · Escape · üç index kopyası · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
const reg = {};
const cocuklar = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, disabled: false, style: {}, dataset: {}, options: [], files: null, _attr: {},
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(x) { return this._s.has(x); } },
    appendChild(c) { (cocuklar[id] = cocuklar[id] || []).push(c); }, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], getContext: () => null,
    getAttribute(k) { return this._attr[k] ?? null; }, setAttribute(k, v) { this._attr[k] = String(v); }, hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attr, k); },
    innerHTML: ""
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

console.log("=== ks-toplu-yapildi — Toplu 'Yapıldı' işaretleme kapsam menüsü, koruma, toast+Geri Al, ay seçici ===");

let api;
try {
  api = new Function(scripts + `
    return { DB, ui, todayKey, addDaysKey, haftaBaslangiciD, gunSec, gunSecimDizisi, topluMenuAc, topluKapsamSec,
      topluKapsamUygula, topluKapsamKayitlari, topluKapsamSayim, gununTumunuYapildi, topluGeriAl,
      topluAyAc, topluAyKapat, topluAySec, topluAyKisayol, topluAyOnayla, topluAySayimlari,
      topluAylarTum, topluAktifDonemAylari, topluTumDonemAylar, topluBuDonemAylar, topluSon3Ay,
      ayEkle, ayEtiket, ayKeyGecerli, topluBugunKapsam, topluSeciliKapsam, topluHaftaKapsam,
      durumBirlesik, aktifDonemId, renderDersler, modalEscapeKapat, MODAL_IDLERI,
      topluSonToastDeger: () => topluSonToast, topluGeriAlVarMi: () => !!topluGeriAlState,
      topluAySecimDeger: () => topluAySecim.slice(), topluMenuAcikDeger: () => ui.topluMenuAcik };
  `)();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const { DB, ui, todayKey, addDaysKey, haftaBaslangiciD, gunSec, gunSecimDizisi, topluMenuAc, topluKapsamSec,
  topluKapsamUygula, topluKapsamSayim, gununTumunuYapildi, topluGeriAl, topluAyAc, topluAyKapat, topluAySec,
  topluAyKisayol, topluAyOnayla, topluAySayimlari, topluAylarTum, topluAktifDonemAylari, topluTumDonemAylar,
  topluBuDonemAylar, topluSon3Ay, ayEkle, ayEtiket, ayKeyGecerli, durumBirlesik, aktifDonemId, renderDersler,
  modalEscapeKapat, MODAL_IDLERI, topluSonToastDeger, topluGeriAlVarMi, topluAySecimDeger, topluMenuAcikDeger } = api;

const D = aktifDonemId();
const BUGUN = todayKey();
const BUGUN_AY = BUGUN.slice(0, 7);
const HAFTA_BAS = haftaBaslangiciD(BUGUN);
const GECEN_BAS = addDaysKey(HAFTA_BAS, -7);
const GELECEK_BAS = addDaysKey(HAFTA_BAS, 7);
const DIGER_GUN = BUGUN === HAFTA_BAS ? addDaysKey(HAFTA_BAS, 6) : HAFTA_BAS;

function dersYap(id, tarih, ek) {
  return {
    id, ogrenciId: DB.ogrenciler[0].id, ogrenciAd: DB.ogrenciler[0].ad, dersId: "mat",
    ogretmenId: DB.ogretmenler[0].id, ogretmenAd: DB.ogretmenler[0].ad, donemId: D,
    tarih, saat: "15:30", durum: "planlandi", ...(ek || {})
  };
}
const bul = (id) => DB.dersler.find(l => l.id === id);
const sonToastChild = () => { const c = cocuklar["toastAlan"] || []; return c[c.length - 1] || null; };
const bolumHTML = () => reg["derslerBolum"].innerHTML;
const topluSon = () => ({ text: reg["topluAyOnizleme"].innerHTML, icerik: reg["topluAyIcerik"].innerHTML, btn: reg["topluAyOnayBtn"] });
function menuKur() {
  ui.filtre = "hafta"; ui.anchor = HAFTA_BAS; ui.gunSecim = null; ui.gunSecimler = [];
  ui.topluMenuAcik = false; ui.sayfa = 1; ui.sayfaBoyut = 9999; ui.aramaMetni = "";
}

/* ---- 1) Kapsam menüsü seçenekleri ---- */
console.log("1) Kapsam menüsü:");
DB.dersler = [dersYap("m1", BUGUN)];
menuKur(); renderDersler();
const menuKapali = bolumHTML();
t("boot: kapsam menüsü ve toplu işlem fonksiyonları mevcut",
  typeof topluMenuAc === "function" && typeof topluKapsamSec === "function" && typeof topluGeriAl === "function" &&
  typeof topluAyAc === "function" && typeof topluAyOnayla === "function" && typeof topluKapsamUygula === "function");
t("menü kapalıyken kapsam paneli yok; buton data-toplu-yapildi + chevron taşır",
  !menuKapali.includes('data-toplu-menu="1"') && menuKapali.includes('data-toplu-yapildi="1"') && menuKapali.includes('aria-haspopup="menu"') && topluMenuAcikDeger() === false);
topluMenuAc();
const menuAcik = bolumHTML();
t("topluMenuAc paneli açar (aria-expanded=true)", topluMenuAcikDeger() === true && menuAcik.includes('data-toplu-menu="1"') && menuAcik.includes('aria-expanded="true"'));
t("kapsam menüsü altı seçenek: Bugün · Seçili günler · Bu hafta (Pzt–Paz) · Geçen hafta · Bu ay · Ay seç…",
  ["bugun", "secili", "buhafta", "gecenhafta", "buay", "ay"].every(k => menuAcik.includes('data-toplu-kapsam="' + k + '"')) &&
  menuAcik.includes(">Bugün</button>") && menuAcik.includes(">Seçili günler</button>") &&
  menuAcik.includes(">Bu hafta (Pzt–Paz)</button>") && menuAcik.includes(">Geçen hafta</button>") &&
  menuAcik.includes(">Bu ay</button>") && menuAcik.includes(">Ay seç…</button>"));
t("menüde koruma kuralı bilgisi yazar (yalnız Planlandı; Gelmedi/iptal korunur)",
  menuAcik.includes("Yalnız Planlandı dersler Yapıldı olur") && menuAcik.includes("Öğrenci Gelmedi ve iptal kayıtları korunur"));
t("seçim yokken buton etiketi Günün Tüm Derslerini Yapıldı İşaretle",
  menuAcik.includes(">Günün Tüm Derslerini Yapıldı İşaretle</span>") && !menuAcik.includes("Seçili Günlerin Tüm Derslerini Yapıldı İşaretle"));
gunSec(DIGER_GUN);
const menuSecili = bolumHTML();
t("seçim varken buton etiketi Seçili Günlerin Tüm Derslerini Yapıldı İşaretle + Seçili günler sayısı",
  menuSecili.includes("Seçili Günlerin Tüm Derslerini Yapıldı İşaretle") && menuSecili.includes('data-toplu-kapsam="secili"'));
t("menü seçeneklerinden Ay seç… ay seçici modalını açar, menüyü kapatır",
  (() => { topluKapsamSec("ay"); return ui.topluMenuAcik === false && !reg["topluAyModal"].classList.contains("hidden"); })());
topluAyKapat();

/* ---- 2) Hafta kapsamı + koruma kuralı + toast + Geri Al ---- */
console.log("2) Bu hafta + koruma + toast + Geri Al:");
function haftaKur() {
  DB.dersler = [
    dersYap("h-plan1", HAFTA_BAS),
    dersYap("h-plan2", HAFTA_BAS),
    dersYap("h-pazar", addDaysKey(HAFTA_BAS, 6)),
    dersYap("h-yap", HAFTA_BAS, { durum: "tamamlandi", katilimDurumu: "yapildi" }),
    dersYap("h-gel", HAFTA_BAS, { durum: "iptal", katilimDurumu: "katilmadi" }),
    dersYap("h-eski-iptal", HAFTA_BAS, { durum: "iptal" }),
    dersYap("h-eski-tam", HAFTA_BAS, { durum: "tamamlandi" }),
    dersYap("g-plan", addDaysKey(GECEN_BAS, 2)),
    dersYap("g-gel", addDaysKey(GECEN_BAS, 3), { durum: "iptal", katilimDurumu: "katilmadi" }),
    dersYap("s-plan", addDaysKey(GELECEK_BAS, 1)),
    dersYap("d-plan", HAFTA_BAS, { donemId: "donem-baska" })
  ];
  menuKur();
}
haftaKur();
const haftaSay = topluKapsamSayim(api.topluHaftaKapsam(0));
t("Bu hafta sayımı: 3 işaretlenecek · 2 zaten işaretli · 2 korunacak (Gelmedi/eski iptal)",
  haftaSay.isaretlenecek === 3 && haftaSay.zaten === 2 && haftaSay.korunacak === 2, JSON.stringify(haftaSay));
topluKapsamSec("buhafta");
t("Bu hafta: yalnız Planlandı dersler Yapıldı oldu (Pzt–Paz; h-plan1, h-plan2, h-pazar)",
  bul("h-plan1").durum === "tamamlandi" && bul("h-plan1").katilimDurumu === "yapildi" &&
  bul("h-plan2").katilimDurumu === "yapildi" && bul("h-pazar").durum === "tamamlandi" && bul("h-pazar").katilimDurumu === "yapildi");
t("KORUMA: Öğrenci Gelmedi (durum=iptal + katilim=katilmadi) ezilmedi",
  bul("h-gel").durum === "iptal" && bul("h-gel").katilimDurumu === "katilmadi");
t("KORUMA: eski iptal (katılım alanı yok) ezilmedi, alan eklenmedi",
  bul("h-eski-iptal").durum === "iptal" && !Object.prototype.hasOwnProperty.call(bul("h-eski-iptal"), "katilimDurumu"));
t("KORUMA: zaten Yapıldı ve eski tamamlandı kayıtları değişmedi",
  bul("h-yap").durum === "tamamlandi" && bul("h-yap").katilimDurumu === "yapildi" &&
  bul("h-eski-tam").durum === "tamamlandi" && !Object.prototype.hasOwnProperty.call(bul("h-eski-tam"), "katilimDurumu"));
t("kapsam dışına dokunulmadı: geçen hafta, gelecek hafta, başka dönem",
  bul("g-plan").durum === "planlandi" && bul("g-gel").durum === "iptal" && bul("g-gel").katilimDurumu === "katilmadi" &&
  bul("s-plan").durum === "planlandi" && bul("d-plan").durum === "planlandi");
t("toast metni: \"Bu hafta 3 ders 'Yapıldı' işaretlendi\" + Geri Al",
  topluSonToastDeger() && topluSonToastDeger().mesaj === "Bu hafta 3 ders 'Yapıldı' işaretlendi" && topluSonToastDeger().geriAl === true);
const toastNode = sonToastChild();
t("toast DOM'unda Geri Al düğmesi ve topluGeriAl bağlantısı var",
  !!toastNode && toastNode.innerHTML.includes("data-toast-geri-al=\"1\"") && toastNode.innerHTML.includes("onclick=\"topluGeriAl()\"") &&
  toastNode.innerHTML.includes(">Geri Al</button>") && toastNode.innerHTML.includes("Bu hafta 3 ders") && toastNode.innerHTML.includes("işaretlendi"));
t("toplu işlemden sonra menü kapandı, Geri Al durumu hazır", topluMenuAcikDeger() === false && topluGeriAlVarMi() === true);
t("Geri Al tüm dersleri işlem öncesi duruma döndürür (durum + katılım + alan yokluğu)",
  topluGeriAl() === true && bul("h-plan1").durum === "planlandi" && !Object.prototype.hasOwnProperty.call(bul("h-plan1"), "katilimDurumu") &&
  bul("h-pazar").durum === "planlandi" && !Object.prototype.hasOwnProperty.call(bul("h-pazar"), "katilimDurumu") &&
  bul("h-gel").durum === "iptal" && bul("h-gel").katilimDurumu === "katilmadi" && bul("g-plan").durum === "planlandi");
t("Geri Al sonrası toast + durum temizliği; ikinci Geri Al işlem yapmaz",
  topluSonToastDeger() && topluSonToastDeger().mesaj === "Bu hafta işlemi geri alındı (3 ders eski durumuna döndü)." && topluSonToastDeger().geriAl === false &&
  topluGeriAlVarMi() === false && topluGeriAl() === false && topluSonToastDeger().mesaj === "Geri alınacak işlem yok.");

/* ---- 3) Bugün / Seçili günler / Geçen hafta / Bu ay ---- */
console.log("3) Diğer kapsamlar ve sınırlar:");
haftaKur();
/* Pazartesi günü HAFTA_BAS === BUGUN olur; hafta fixture'ının bugüne düşen kayıtları çıkarılır ki
   "yalnız bugün" ölçümü yalnız bugun-plan'ı ölçsün (h-plan1 seçili güne taşınır, planlandi kalır). */
if (BUGUN === HAFTA_BAS || BUGUN === addDaysKey(HAFTA_BAS, 6)) {
  DB.dersler = DB.dersler.filter((l) => l.tarih !== BUGUN);
  DB.dersler.push(dersYap("h-plan1", DIGER_GUN));
}
DB.dersler.push(dersYap("bugun-plan", BUGUN), dersYap("diger-plan", DIGER_GUN, { donemId: D }));
gunSec(DIGER_GUN);
topluKapsamSec("bugun");
t("Bugün: seçili gün olsa bile yalnız bugün işaretlenir",
  bul("bugun-plan").durum === "tamamlandi" && bul("bugun-plan").katilimDurumu === "yapildi" && bul("diger-plan").durum === "planlandi" && bul("h-plan1").durum === "planlandi");
haftaKur();
/* Hafta fixture'ının bugüne düşen kayıtları (Pazar: h-pazar, Pazartesi: h-plan1/h-plan2) çıkarılır;
   "bugüne çalışır" senaryosu yalnız bugun-plan'ı ölçsün. */
DB.dersler = DB.dersler.filter((l) => l.tarih !== BUGUN);
DB.dersler.push(dersYap("bugun-plan", BUGUN), dersYap("diger-plan", DIGER_GUN));
topluKapsamSec("secili");
t("Seçili günler: seçim yoksa bugüne çalışır (mevcut davranış)",
  bul("bugun-plan").durum === "tamamlandi" && bul("diger-plan").durum === "planlandi" && topluSonToastDeger().mesaj === "Bugün 1 ders 'Yapıldı' işaretlendi");
DB.dersler = [dersYap("bugun-plan", BUGUN), dersYap("diger-plan", DIGER_GUN)];
menuKur();
gunSec(DIGER_GUN);
topluKapsamSec("secili");
t("Seçili günler: seçim varsa yalnız seçili günlere çalışır",
  bul("diger-plan").durum === "tamamlandi" && bul("bugun-plan").durum === "planlandi" && topluSonToastDeger().mesaj === "Seçili günler 1 ders 'Yapıldı' işaretlendi");
haftaKur();
topluKapsamSec("gecenhafta");
t("Geçen hafta: yalnız geçen haftanın Planlandı dersi işaretlendi; Gelmedi ve bu hafta korundu",
  bul("g-plan").durum === "tamamlandi" && bul("g-plan").katilimDurumu === "yapildi" &&
  bul("g-gel").durum === "iptal" && bul("g-gel").katilimDurumu === "katilmadi" && bul("h-plan1").durum === "planlandi" &&
  topluSonToastDeger().mesaj === "Geçen hafta 1 ders 'Yapıldı' işaretlendi");
function ayKur() {
  DB.dersler = [
    dersYap("ay-bas-plan1", BUGUN_AY + "-01"),
    dersYap("ay-bas-plan2", BUGUN_AY + "-02"),
    dersYap("ay-son-plan", BUGUN_AY + "-28"),
    dersYap("ay-gel", BUGUN_AY + "-10", { durum: "iptal", katilimDurumu: "katilmadi" }),
    dersYap("onceki-ay", ayEkle(BUGUN_AY, -1) + "-15"),
    dersYap("sonraki-ay", ayEkle(BUGUN_AY, 1) + "-15")
  ];
  menuKur();
}
ayKur();
topluKapsamSec("buay");
t("Bu ay: yalnız bu ayın Planlandı dersleri (3) işaretlendi; Gelmedi, önceki ve sonraki ay korundu",
  bul("ay-bas-plan1").durum === "tamamlandi" && bul("ay-son-plan").katilimDurumu === "yapildi" &&
  bul("ay-gel").durum === "iptal" && bul("ay-gel").katilimDurumu === "katilmadi" &&
  bul("onceki-ay").durum === "planlandi" && bul("sonraki-ay").durum === "planlandi" &&
  topluSonToastDeger().mesaj === "Bu ay 3 ders 'Yapıldı' işaretlendi");
t("eski çağrı gununTumunuYapildi seçili gün yokken bugüne, varsa seçili güne çalışır",
  (() => {
    haftaKur(); DB.dersler.push(dersYap("bugun-plan", BUGUN), dersYap("diger-plan", DIGER_GUN));
    gununTumunuYapildi();
    const a = bul("bugun-plan").durum === "tamamlandi" && bul("diger-plan").durum === "planlandi";
    haftaKur(); DB.dersler.push(dersYap("bugun-plan", BUGUN), dersYap("diger-plan", DIGER_GUN));
    gunSec(DIGER_GUN); gununTumunuYapildi();
    return a && bul("diger-plan").durum === "tamamlandi" && bul("bugun-plan").durum === "planlandi";
  })());
haftaKur(); DB.dersler = []; menuKur();
topluKapsamSec("buhafta");
t("işaretlenecek ders yok: Geri Al yok, uyarı toast'ı çıkar, hata yok",
  topluSonToastDeger() && topluSonToastDeger().mesaj === "Bu hafta için işaretlenecek ders yok." && topluSonToastDeger().geriAl === false && topluGeriAlVarMi() === false);

/* ---- 4) Ay seçici: çoklu seçim + kısayollar + önizleme sayıları ---- */
console.log("4) Ay seçici, kısayollar ve önizleme:");
function ayModalKur() {
  DB.dersler = [
    dersYap("aug-plan1", "2026-08-10"),
    dersYap("aug-plan2", "2026-08-11"),
    dersYap("aug-yap", "2026-08-12", { durum: "tamamlandi", katilimDurumu: "yapildi" }),
    dersYap("aug-gel", "2026-08-13", { durum: "iptal", katilimDurumu: "katilmadi" }),
    dersYap("aug-iptal", "2026-08-14", { durum: "iptal" }),
    dersYap("sep-plan", "2026-09-10"),
    dersYap("sep-yap", "2026-09-11", { durum: "tamamlandi", katilimDurumu: "yapildi" }),
    dersYap("oct-diger", "2026-10-10", { donemId: "donem-baska" }),
    dersYap("sonraki-donem", "2027-03-10", { donemId: "donem-baska" })
  ];
  menuKur();
}
ayModalKur();
topluAyAc();
t("Ay seçici açılır, menü kapanır, seçim boş + modal görünür",
  ui.topluMenuAcik === false && reg["topluAyModal"].classList.contains("hidden") === false && topluAySecimDeger().length === 0);
const ayAcik = topluSon();
t("Ay listesi Ağustos 2026 + Eylül 2026 düğmelerini içerir; ay etiketi Türkçe",
  ayAcik.icerik.includes('data-toplu-ay="2026-08"') && ayAcik.icerik.includes('data-toplu-ay="2026-09"') &&
  ayAcik.icerik.includes(">Ağustos 2026</button>") && ayAcik.icerik.includes(">Eylül 2026</button>") &&
  ayEtiket("2026-08") === "Ağustos 2026" && ayEtiket("2026-09") === "Eylül 2026" && ayKeyGecerli("2026-13") === false);
t("Hızlı kısayol düğmeleri: Son 3 ay · Tüm dönem · Bu dönem",
  ayAcik.icerik.includes('data-toplu-ay-kisayol="son3"') && ayAcik.icerik.includes("Son 3 ay") &&
  ayAcik.icerik.includes('data-toplu-ay-kisayol="tum"') && ayAcik.icerik.includes("Tüm dönem") &&
  ayAcik.icerik.includes('data-toplu-ay-kisayol="bu"') && ayAcik.icerik.includes("Bu dönem"));
topluAySec("2026-08"); topluAySec("2026-09");
t("çoklu ay seçimi: Ağustos 2026 + Eylül 2026 birlikte seçili (aria-pressed=true)",
  topluAySecimDeger().join(",") === "2026-08,2026-09" &&
  /data-toplu-ay="2026-08" aria-pressed="true"/.test(topluSon().icerik) &&
  /data-toplu-ay="2026-09" aria-pressed="true"/.test(topluSon().icerik));
t("aynı aya tekrar tıklama seçimden çıkarır; geri eklenince yine iki ay seçili kalır",
  (() => { topluAySec("2026-08"); const tek = topluAySecimDeger().join(",") === "2026-09"; topluAySec("2026-08"); return tek && topluAySecimDeger().join(",") === "2026-08,2026-09"; })());
const oniz = topluSon().text;
t("ay önizleme sayıları: Ağustos 2026 · 2 işaretlenecek · 1 zaten işaretli · 2 korunacak",
  oniz.includes("Ağustos 2026: 2 ders işaretlenecek · 1 zaten işaretli atlanacak · 2 korunacak (Gelmedi/iptal)"));
t("ay önizleme sayıları: Eylül 2026 · 1 işaretlenecek · 1 zaten işaretli · 0 korunacak",
  oniz.includes("Eylül 2026: 1 ders işaretlenecek · 1 zaten işaretli atlanacak · 0 korunacak (Gelmedi/iptal)"));
t("toplam önizleme: 3 ders işaretlenecek · 2 zaten işaretli atlanacak · 2 korunacak (Gelmedi/iptal)",
  oniz.includes("Toplam: 3 ders işaretlenecek · 2 zaten işaretli atlanacak · 2 korunacak (Gelmedi/iptal)") &&
  topluSon().btn.disabled === false && topluSon().btn.getAttribute("data-toplu-ay-onay") === "1");
topluAySec("2026-10");
t("aktif dönem dışı ay (Ekim 2026, başka dönem) seçilince o aydaki ders bulunur: 1 işaretlenecek",
  topluSon().text.includes("Ekim 2026: 1 ders işaretlenecek · 0 zaten işaretli atlanacak · 0 korunacak (Gelmedi/iptal)"));
topluAySec("2026-10");
const bosAy = topluAylarTum().find(a => topluAySayimlari([a]).toplam.toplam === 0);
topluAyKapat(); topluAyAc();
topluAySec(bosAy);
t("ders olmayan ay seçilince \"Bu aylarda ders bulunamadı\" uyarısı çıkar, onay pasif olur",
  !!bosAy && topluSon().text.includes("Bu aylarda ders bulunamadı") && topluSon().btn.disabled === true && topluSon().btn.getAttribute("data-toplu-ay-onay") === "0");
topluAyKapat();
t("Escape: MODAL_IDLERI'de topluAyModal var ve modalEscapeKapat kapatır",
  MODAL_IDLERI.indexOf("topluAyModal") >= 0 && (() => { topluAyAc(); modalEscapeKapat("topluAyModal"); return reg["topluAyModal"].classList.contains("hidden") === true; })());

/* ---- 5) Kısayol seçimleri ---- */
console.log("5) Kısayollar:");
DB.dersler = [
  dersYap("k-son", ayEkle(BUGUN_AY, -1) + "-10"),
  dersYap("k-bu", BUGUN_AY + "-10"),
  dersYap("k-eski", ayEkle(BUGUN_AY, -5) + "-10"),
  dersYap("k-gelecek", ayEkle(BUGUN_AY, 3) + "-10"),
  dersYap("k-diger", ayEkle(BUGUN_AY, -2) + "-10", { donemId: "donem-baska" })
];
menuKur(); topluAyAc();
topluAyKisayol("son3");
t("Son 3 ay: bu ay + önceki 2 ay (başka dönem kaydı olan ay dahil)",
  topluAySecimDeger().join(",") === [ayEkle(BUGUN_AY, -2), ayEkle(BUGUN_AY, -1), BUGUN_AY].join(","));
topluAyKisayol("tum");
t("Tüm dönem: yalnız aktif dönemin ders bulunan ayları (gelecek ay dahil, başka dönem hariç)",
  topluAySecimDeger().join(",") === [ayEkle(BUGUN_AY, -5), ayEkle(BUGUN_AY, -1), BUGUN_AY, ayEkle(BUGUN_AY, 3)].join(","));
topluAyKisayol("bu");
t("Bu dönem: aktif dönemin ilk ayından bugünün ayına kadar (gelecek ay hariç)",
  topluAySecimDeger().join(",") === [ayEkle(BUGUN_AY, -5), ayEkle(BUGUN_AY, -4), ayEkle(BUGUN_AY, -3), ayEkle(BUGUN_AY, -2), ayEkle(BUGUN_AY, -1), BUGUN_AY].join(",") &&
  topluAySecimDeger().indexOf(ayEkle(BUGUN_AY, 3)) < 0);
topluAyKapat();

/* ---- 6) Ay onayı: uygula + koruma + Geri Al; boş ay uyarısı ---- */
console.log("6) Ay onayı ve Geri Al:");
ayModalKur(); topluAyAc(); topluAySec("2026-08"); topluAySec("2026-09");
const ayOnay = topluAyOnayla();
t("Ay onayı: yalnız seçilen ayların Planlandı dersleri işaretlendi (Ağustos 2 + Eylül 1 = 3), modal kapandı",
  ayOnay === true && reg["topluAyModal"].classList.contains("hidden") === true &&
  bul("aug-plan1").durum === "tamamlandi" && bul("aug-plan1").katilimDurumu === "yapildi" &&
  bul("aug-plan2").katilimDurumu === "yapildi" && bul("sep-plan").durum === "tamamlandi" && bul("sep-plan").katilimDurumu === "yapildi");
t("Ay onayı KORUMA: Gelmedi, eski iptal, zaten Yapıldı ve seçilmeyen aylar/dönemler değişmedi",
  bul("aug-gel").durum === "iptal" && bul("aug-gel").katilimDurumu === "katilmadi" &&
  bul("aug-iptal").durum === "iptal" && !Object.prototype.hasOwnProperty.call(bul("aug-iptal"), "katilimDurumu") &&
  bul("aug-yap").durum === "tamamlandi" && bul("sep-yap").katilimDurumu === "yapildi" &&
  bul("oct-diger").durum === "planlandi" && bul("sonraki-donem").durum === "planlandi");
t("Ay onayı toast'ı + Geri Al: mesaj ve düğme hazır",
  topluSonToastDeger().mesaj === "Seçilen aylar 3 ders 'Yapıldı' işaretlendi" && topluSonToastDeger().geriAl === true &&
  (() => { const c = sonToastChild(); return !!c && c.innerHTML.includes("data-toast-geri-al=\"1\""); })());
t("Ay onayı Geri Al: üç ders de eski durumuna döner (katılım alanı yeniden yok)",
  topluGeriAl() === true && bul("aug-plan1").durum === "planlandi" && !Object.prototype.hasOwnProperty.call(bul("aug-plan1"), "katilimDurumu") &&
  bul("aug-plan2").durum === "planlandi" && bul("sep-plan").durum === "planlandi" && bul("sep-plan").katilimDurumu === undefined);
ayModalKur(); topluAyAc(); topluAySec(bosAy);
const bosOnay = topluAyOnayla();
t("boş ay onaylanamaz: veri değişmez, \"Bu aylarda ders bulunamadı\" toast'ı, modal açık kalır",
  bosOnay === false && topluSonToastDeger().mesaj === "Bu aylarda ders bulunamadı." && topluSonToastDeger().geriAl === false &&
  reg["topluAyModal"].classList.contains("hidden") === false && bul("aug-plan1").durum === "planlandi");
topluAyKapat();
t("Ay seçici modalı üç index kopyasında da var (kök + public + isolate)",
  ["index.html", "public/index.html", "isolate/index.html"].every(f => {
    const h = readFileSync(f, "utf8");
    return h.includes('id="topluAyModal"') && h.includes('id="topluAyIcerik"') && h.includes('id="topluAyOnizleme"') && h.includes('id="topluAyOnayBtn"');
  }));
t("ks-toplu-yapildi.mjs test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-toplu-yapildi\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
