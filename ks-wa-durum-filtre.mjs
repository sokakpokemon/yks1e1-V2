let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 66) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-wa-durum-filtre.mjs kosan=" + __kosan + " beklenen=66"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-wa-durum-filtre.mjs:" + __kosan + ":66"); } });
/* ks-wa-durum-filtre.mjs — WA-DURUM-FILTRE: waModal üç taslak sekmesi öğrenci listesini,
   tarih pillerini ve mesaj ders listesini duruma göre filtreler.
   Kapsam:
     - waDersDurumu: planlandi / yapildi / katilmadi; eski tamamlandi → yapildi; eski iptal → null.
     - Sekme × tarih × alıcı AND: Planı, Yapıldı, Katılmadı listeleri.
     - Eski iptal hiçbir sekmede ve mesajda görünmez.
     - Mesaj ders listesi aktif taslağa göre filtrelenir.
     - Sekme değişince liste yeniden hesaplanır; seçili öğrenci yoksa seçim+önizleme temizlenir.
     - Tarih etiketi (satır + başlık) ve duruma/tarihe özel boş mesaj. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const testKaynak = readFileSync("test.mjs", "utf8");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
const reg = new Map();
function yapEl(id) {
  const cocuk = [];
  const e = {
    id: id || "", tagName: "DIV", _textContent: "", _innerHTML: "",
    style: {}, dataset: {}, checked: false, value: "", options: [], children: cocuk,
    getContext: () => null,
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); }, contains(c) { return this._s.has(c); } },
    appendChild(n) { cocuk.push(n); }, remove() {}, click() {}, select() {}, scrollIntoView() {}, addEventListener() {},
    insertAdjacentHTML() {}, insertAdjacentElement() {},
    querySelectorAll: () => [], querySelector: () => null,
  };
  Object.defineProperty(e, "textContent", { get() { return this._textContent; }, set(v) { this._textContent = String(v); this.children.length = 0; this._innerHTML = ""; } });
  Object.defineProperty(e, "innerHTML", { get() { return this._innerHTML; }, set(v) { this._innerHTML = String(v); this.children.length = 0; this._textContent = ""; } });
  if (id) reg.set(id, e);
  return e;
}
global.document = {
  getElementById: (id) => reg.get(id) || yapEl(id),
  addEventListener() {}, removeEventListener() {},
  createElement: () => yapEl(), body: { appendChild() {}, removeChild() {} },
  querySelectorAll: () => [],
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };
try { global.navigator = { clipboard: null }; } catch (e) { /* Node 21+: getter */ }

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const scripts = [appKaynak, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");
let P;
try {
  P = new Function(scripts + "\n  return { DB, ui, waAc, waOnizle, waTaslakSec, waTaslakAdi, waTaslakBarHTML, ogrenciMesajMetni, waDersDurumu, waTaslakDersUygun, waGunKaynak, waGunListe, waTarihEtiket, waGunFiltreEtiket, waGunEtiket, waListeHesapla, pencereAdi, addDaysKey, waAktifIdOf: () => waAktifOgrenciId, waAktifTaslakOf: () => waAktifTaslak };")();
  t("boot hatasız", true);
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  throw e;
}
const { DB, ui, waAc, waOnizle, waTaslakSec, waTaslakAdi, waTaslakBarHTML, ogrenciMesajMetni, waDersDurumu, waTaslakDersUygun, waGunKaynak, waGunListe, waTarihEtiket, waGunFiltreEtiket, waGunEtiket, waListeHesapla, pencereAdi, addDaysKey, waAktifIdOf, waAktifTaslakOf } = P;

const Pzt = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
const Sali = addDaysKey(Pzt, 1);
const Persembe = addDaysKey(Pzt, 3);
const ayse = DB.ogrenciler.find(o => o.ad === "Ayşe Demir");
const zeynep = DB.ogrenciler.find(o => o.ad === "Zeynep Kaya");
const emir = DB.ogrenciler.find(o => o.ad === "Emir Aydın");
t("seed öğrenciler var (Ayşe, Zeynep, Emir)", !!ayse && !!zeynep && !!emir);

ui.filtre = "tumu";
ui.waGun = "tumu";
DB.dersler = [];
let _ti = 0;
function ders(id, ogr, dersId, tarih, durum, katilim) {
  const ogrT = DB.ogretmenler[_ti++ % DB.ogretmenler.length];
  const l = { id: id, donemId: DB.aktifDonemId, ogrenciId: ogr.id, ogrenciAd: ogr.ad, dersId: dersId, konu: "", ogretmenId: ogrT.id, ogretmenAd: ogrT.ad, tarih: tarih, saat: "15:30", kod: "8", durum: durum, olusturma: "" };
  if (katilim !== undefined) l.katilimDurumu = katilim;
  DB.dersler.push(l);
  return l;
}
ders("fd-ayse-plan-1", ayse, "mat", Pzt, "planlandi");
ders("fd-ayse-plan-2", ayse, "mat", Sali, "planlandi");
ders("fd-ayse-yap", ayse, "fiz", Pzt, "tamamlandi", "yapildi");
ders("fd-zeynep-eski-tam", zeynep, "tur", Pzt, "tamamlandi");
ders("fd-zeynep-eski-iptal", zeynep, "biy", Pzt, "iptal");
ders("fd-emir-yap", emir, "fiz", Pzt, "tamamlandi", "yapildi");
ders("fd-emir-yap-2", emir, "fiz", Persembe, "tamamlandi", "yapildi");
DB.dersler.find(l => l.id === "fd-emir-gel");
const _fdEmirGel1 = ders("fd-emir-gel", emir, "kim", Pzt, "iptal", "katilmadi");
_fdEmirGel1.katilimNotu = "hastaydı";
const _fdEmirGel2 = ders("fd-emir-gel-2", emir, "kim", Pzt, "iptal", "katilmadi");
_fdEmirGel2.saat = "16:20";
_fdEmirGel2.katilimNotu = "evde değildi";

/* 1) waDersDurumu eşlemesi */
console.log("1) waDersDurumu eşlemesi:");
t("planlandi ders → planlandi", waDersDurumu({ durum: "planlandi" }) === "planlandi");
t("katilimDurumu yapildi → yapildi", waDersDurumu({ durum: "tamamlandi", katilimDurumu: "yapildi" }) === "yapildi");
t("katilimDurumu katilmadi → katilmadi", waDersDurumu({ durum: "iptal", katilimDurumu: "katilmadi" }) === "katilmadi");
t("eski tamamlandi (katılım alanı yok) → yapildi", waDersDurumu({ durum: "tamamlandi" }) === "yapildi");
t("eski iptal (katılım alanı yok) → null", waDersDurumu({ durum: "iptal" }) === null);
t("geçersiz kayıt → null", waDersDurumu(null) === null && waDersDurumu("x") === null);
t("eski iptal hiçbir sekmeye uygun değil", ["plan", "yapildi", "katilmadi"].every(k => !waTaslakDersUygun({ durum: "iptal" }, k)));
t("eski tamamlandi yalnız Yapıldı sekmesine uygun", waTaslakDersUygun({ durum: "tamamlandi" }, "yapildi") && !waTaslakDersUygun({ durum: "tamamlandi" }, "plan") && !waTaslakDersUygun({ durum: "tamamlandi" }, "katilmadi"));
t("katilmadi kaydı yalnız Katılmadı sekmesine uygun", waTaslakDersUygun({ durum: "iptal", katilimDurumu: "katilmadi" }, "katilmadi") && !waTaslakDersUygun({ durum: "iptal", katilimDurumu: "katilmadi" }, "plan") && !waTaslakDersUygun({ durum: "iptal", katilimDurumu: "katilmadi" }, "yapildi"));

/* 2) Sekme listesi (waAc) */
console.log("2) Sekme listesi:");
const icerik = () => reg.get("waIcerik").innerHTML;
const alt = () => reg.get("waAlt").textContent;
const varMi = (id) => icerik().includes('data-wa-satir="' + id + '"');
waAc();
waTaslakSec("plan");
t("Planı: yalnız Ayşe satırda", varMi(ayse.id) && !varMi(zeynep.id) && !varMi(emir.id));
t("Planı: başlık 1 öğrenci", alt().includes("1 öğrenci"), alt());
t("Planı: Ayşe 2 ders sayar (tarih filtresi Tümü)", icerik().includes("2 ders · "), icerik().slice(0, 300));
waTaslakSec("yapildi");
t("Yapıldı: Ayşe + Zeynep + Emir listede", varMi(ayse.id) && varMi(zeynep.id) && varMi(emir.id));
t("Yapıldı: başlık 3 öğrenci", alt().includes("3 öğrenci"), alt());
t("Yapıldı: Zeynep eski tamamlandı 1 ders (eski iptal sayılmaz)", (() => { const p = (icerik().split('data-wa-satir="' + zeynep.id + '"')[1] || "").split('data-wa-satir="')[0]; return p.includes("1 ders · "); })());
t("Yapıldı: Emir 2 ders (yapildi kayıtları)", (() => { const p = (icerik().split('data-wa-satir="' + emir.id + '"')[1] || "").split('data-wa-satir="')[0]; return p.includes("2 ders · "); })());
waTaslakSec("katilmadi");
t("Katılmadı: yalnız Emir satırda", varMi(emir.id) && !varMi(ayse.id) && !varMi(zeynep.id));
t("Katılmadı: başlık 1 öğrenci", alt().includes("1 öğrenci"), alt());

/* 3) Tarih kaynağı, tarih pilleri ve AND */
console.log("3) Tarih filtresi ve AND:");
ui.waGun = Pzt;
t("Gün kaynağı katilmadi kaydını içerir", (waGunKaynak() || []).some(l => l.id === "fd-emir-gel"));
t("Gün kaynağı eski iptal kaydını dışlar", !(waGunKaynak() || []).some(l => l.id === "fd-zeynep-eski-iptal"));
ui.waGun = "hafta:" + Pzt;
t("Hafta kaynağı katilmadi içerir, eski iptal dışlar", (waGunKaynak() || []).some(l => l.id === "fd-emir-gel") && !(waGunKaynak() || []).some(l => l.id === "fd-zeynep-eski-iptal"));
ui.waGun = "tumu";
waTaslakSec("plan");
t("Tarih pilleri Planı sekmesinde yalnız plan günleri", JSON.stringify(waGunListe()) === JSON.stringify([Pzt, Sali]), JSON.stringify(waGunListe()));
waTaslakSec("yapildi");
t("Tarih pilleri Yapıldı sekmesinde yapildi günleri (Persembe dahil)", waGunListe().includes(Pzt) && waGunListe().includes(Persembe) && !waGunListe().includes(Sali), JSON.stringify(waGunListe()));
waTaslakSec("katilmadi");
t("Tarih pilleri Katılmadı sekmesinde yalnız katilmadi günü", JSON.stringify(waGunListe()) === JSON.stringify([Pzt]), JSON.stringify(waGunListe()));
waTaslakSec("plan");
ui.waGun = Sali;
waAc();
t("Gün + sekme AND: Planı + Salı → Ayşe 1 öğrenci", alt().includes("1 öğrenci") && varMi(ayse.id), alt());
ui.waGun = Persembe;
waTaslakSec("plan");
t("Gün + sekme AND: Planı + Persembe → boş liste", alt().includes("0 öğrenci") && !varMi(ayse.id), alt());
t("Boş mesaj sekme adını ve tarih etiketini içerir", icerik().includes("Birebir Ders Planı") && icerik().includes(waGunEtiket(Persembe)) && icerik().includes("bilgilendirilecek ders yok"), icerik());

/* 4) Mesaj ders listesi sekmeye göre filtrelenir + eski iptal */
console.log("4) Mesaj ders listesi:");
ui.waGun = "tumu";
const mPlan = ogrenciMesajMetni(ayse.id, "plan");
const mYap = ogrenciMesajMetni(ayse.id, "yapildi");
t("Plan mesajı yalnız plan dersini içerir", !!mPlan && mPlan.includes("MATEMATİK") && !mPlan.includes("FİZİK"));
t("Yapıldı mesajı yalnız yapildi dersini içerir", !!mYap && mYap.includes("FİZİK") && !mYap.includes("MATEMATİK"));
const mEmirGel = ogrenciMesajMetni(emir.id, "katilmadi");
t("Katılmadı mesajı yalnız katilmadi dersini içerir", !!mEmirGel && mEmirGel.includes("KİMYA") && !mEmirGel.includes("FİZİK") && !mEmirGel.includes("MATEMATİK"));
const mZeynepYap = ogrenciMesajMetni(zeynep.id, "yapildi");
t("Zeynep Yapıldı mesajı eski tamamlandıyı içerir, eski iptali dışlar", !!mZeynepYap && !mZeynepYap.includes("BİYOLOJİ") && mZeynepYap.includes("1. "));
t("Zeynep Plan mesajı yok (null; eski iptal/tamamlandı plana girmez)", ogrenciMesajMetni(zeynep.id, "plan") === null);
t("Emir Plan mesajı yok (null)", ogrenciMesajMetni(emir.id, "plan") === null);

/* 5) Sekme değişimi: liste yeniden hesaplanır, seçim korunur/temizlenir */
console.log("5) Sekme değişimi ve seçim:");
ui.waGun = "tumu";
waAc();
waTaslakSec("plan");
waOnizle(ayse.id);
t("Planı: seçili öğrenci aktif", waAktifIdOf() === ayse.id);
waTaslakSec("katilmadi");
t("Katılmadı sekmeye geçince Ayşe listede yok → seçim temizlenir", waAktifIdOf() === null);
t("Seçim temizlenince önizleme placeholder'a döner", reg.get("waOnizlemeMetin").textContent === "Önizlemek için bir öğrenci seçin", reg.get("waOnizlemeMetin").textContent);
waTaslakSec("yapildi");
waOnizle(ayse.id);
waTaslakSec("plan");
t("Listede kalan öğrencide seçim korunur (Yapıldı → Planı)", waAktifIdOf() === ayse.id);
t("Korunan seçimin önizlemesi yeni sekme metnini gösterir", reg.get("waOnizlemeMetin").textContent === ogrenciMesajMetni(ayse.id));
t("waTaslakSec gövdesinde çift waOnizle çağrısı yok", !(appKaynak.split("function waTaslakSec(kod) {")[1] || "").split("\nfunction ")[0].includes("waOnizle(" && "x") && !(appKaynak.split("function waTaslakSec(kod) {")[1] || "").split("\nfunction ")[0].includes("waOnizle("));
t("waTaslakTazele listeyi waListeHesapla ile yeniden kurar", /function waTaslakTazele\(\) \{[\s\S]*?var dizi = waListeHesapla\(\);/.test(appKaynak));

/* 6) Tarih etiketi + Tümü + boş mesaj */
console.log("6) Tarih etiketi ve boş mesaj:");
ui.waGun = Pzt;
waTaslakSec("plan");
waAc();
t("Satır etiketi seçili günü gösterir (pencere haftası değil)", icerik().includes("1 ders · " + waGunEtiket(Pzt)) && !icerik().includes("1 ders · " + pencereAdi()), icerik().slice(0, 400));
t("waTarihEtiket gün için gün etiketi verir", waTarihEtiket() === waGunEtiket(Pzt));
ui.waGun = "hafta:" + Pzt;
t("waTarihEtiket hafta için hafta etiketi verir", waTarihEtiket() !== pencereAdi() && waTarihEtiket().includes("–"));
ui.waGun = "tumu";
waAc();
t("Tümü başlığı açık etiketlenir", waGunFiltreEtiket() === " · Tümü" && alt().includes(" · Tümü · "), alt());
t("Tümü'nde satır etiketi ana penceredir", waTarihEtiket() === pencereAdi());

/* 7) İkinci tur: sayaç, ikon, aria-pressed, not, tie-break */
console.log("7) Sayaç, ikon, aria-pressed, not, tie-break:");
ui.waGun = "tumu";
waAc();
const barH = waTaslakBarHTML();
const btnParca = (h, kod) => (h.split('data-taslak="' + kod + '"')[1] || "").split("</button>")[0];
t("Sekme sayacı: Planı (1)", btnParca(barH, "plan").includes("Birebir Ders Planı (1)"), btnParca(barH, "plan"));
t("Sekme sayacı: Yapıldı (3)", btnParca(barH, "yapildi").includes("Birebir Ders Yapıldı (3)"), btnParca(barH, "yapildi"));
t("Sekme sayacı: Katılmadı (1)", btnParca(barH, "katilmadi").includes("Birebir Derse Katılmadı (1)"), btnParca(barH, "katilmadi"));
t("Sekme ikonları: Planı • / Yapıldı ✓ / Katılmadı ×", btnParca(barH, "plan").includes(">•</span>") && btnParca(barH, "yapildi").includes(">✓</span>") && btnParca(barH, "katilmadi").includes(">×</span>"));
waTaslakSec("yapildi");
const barH2 = waTaslakBarHTML();
t("aria-pressed yalnız aktif sekmede true", btnParca(barH2, "yapildi").includes('aria-pressed="true"') && btnParca(barH2, "plan").includes('aria-pressed="false"') && btnParca(barH2, "katilmadi").includes('aria-pressed="false"'));
ui.waGun = Sali;
const barSali = waTaslakBarHTML();
t("Sayaç tarih piliyle kesişir: Salı Planı (1)", btnParca(barSali, "plan").includes("Birebir Ders Planı (1)"), btnParca(barSali, "plan"));
t("Sayaç 0 ise sayı yok: Salı Yapıldı ve Katılmadı sayacı gizli", !/\s\(\d+\)/.test(btnParca(barSali, "yapildi")) && !/\s\(\d+\)/.test(btnParca(barSali, "katilmadi")), btnParca(barSali, "yapildi") + " | " + btnParca(barSali, "katilmadi"));
t("WA_TASLAK_LISTE ortak etiketsiz kaldı (Ayarlar kartı etkilenmez)", appKaynak.includes('["plan", "Birebir Ders Planı"]') && appKaynak.includes('["yapildi", "Birebir Ders Yapıldı"]') && appKaynak.includes('["katilmadi", "Birebir Derse Katılmadı"]'));
ui.waGun = "tumu";
waTaslakSec("katilmadi");
waAc();
const emirSatir = () => (icerik().split('data-wa-satir="' + emir.id + '"')[1] || "").split('data-wa-satir="')[0];
t("Katılmadı satırında en yeni not görünür", emirSatir().includes("Not: evde değildi"), emirSatir());
t("Eski not yerine +N not ipucu verilir", emirSatir().includes("+1 not") && !emirSatir().includes("hastaydı"), emirSatir());
const _fdNotYok = ders("fd-zeynep-gel-notsuz", zeynep, "kim", Pzt, "iptal", "katilmadi");
waAc();
const zeynepSatir = () => (icerik().split('data-wa-satir="' + zeynep.id + '"')[1] || "").split('data-wa-satir="')[0];
t("Notu olmayan Katılmadı satırında not alanı yok", zeynepSatir().length > 0 && !zeynepSatir().includes("data-katilim-notu") && !zeynepSatir().includes("Not:"), zeynepSatir());
DB.dersler = DB.dersler.filter(l => l.id !== "fd-zeynep-gel-notsuz");
waTaslakSec("yapildi");
t("Katılım notu yalnız Katılmadı sekmesinde görünür", !emirSatir().includes("data-katilim-notu") && !emirSatir().includes("Not:"));
const oZul = { id: "fd-o-zul", ad: "Züleyha Test", sinif: "12-A", tel: "", veliTel: "", anneTel: "", babaTel: "", numara: "901" };
const oAhm = { id: "fd-o-ahm", ad: "Ahmet Test", sinif: "12-A", tel: "", veliTel: "", anneTel: "", babaTel: "", numara: "902" };
DB.ogrenciler.push(oZul, oAhm);
const _fdTieZ = ders("fd-tie-zul", oZul, "mat", Pzt, "planlandi");
const _fdTieA = ders("fd-tie-ahm", oAhm, "mat", Pzt, "planlandi");
const planDizi = waListeHesapla("plan");
const iA = planDizi.findIndex(s => s.id === "fd-o-ahm"), iZ = planDizi.findIndex(s => s.id === "fd-o-zul");
t("Eşit ders sayısında Türkçe ada göre ikincil sıralama", iA >= 0 && iZ >= 0 && iA < iZ, iA + " / " + iZ);
DB.dersler = DB.dersler.filter(l => l.id !== "fd-tie-zul" && l.id !== "fd-tie-ahm");
DB.ogrenciler = DB.ogrenciler.filter(o => o.id !== "fd-o-zul" && o.id !== "fd-o-ahm");

/* 8) Kaynak kanıtları + süit kaydı */
console.log("8) Kaynak ve kayıt:");
t("WA-DURUM-FILTRE işareti app.js'te ve waListeHesapla tek tanım", appKaynak.includes("WA-DURUM-FILTRE") && (appKaynak.match(/function waListeHesapla\(/g) || []).length === 1);
t("waGunKaynak eski iptali waDersDurumu ile eler", /function waGunKaynak\(\) \{[\s\S]*?waDersDurumu\(l\) !== null && l\.tarih === g/.test(appKaynak));
t("waGunListe aktif sekmeye bağlı (waTaslakDersUygun)", /function waGunListe\(\) \{[\s\S]*?waTaslakDersUygun\(l, waAktifTaslak\)/.test(appKaynak));
t("ogrenciMesajMetni ders listesi waTaslakDersUygun kullanır", /function ogrenciMesajMetni\([^)]*\) \{[\s\S]*?&& waTaslakDersUygun\(l, _waKod\)/.test(appKaynak));
t("waAliciListeHTML boş mesajda sekme adı ve tarih etiketi kullanır", appKaynak.split("function waAliciListeHTML(dizi) {")[1].split("\nfunction ")[0].includes("waTaslakAdi(waAktifTaslak)") && appKaynak.split("function waAliciListeHTML(dizi) {")[1].split("\nfunction ")[0].includes("waTarihEtiket()"));
t("ks-wa-durum-filtre.mjs test.mjs'te tam 1 kez", testKaynak.split('"ks-wa-durum-filtre.mjs"').length - 1 === 1);

console.log(fail ? "\nKIRMIZI VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
