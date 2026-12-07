let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 44) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-birebir-katilim.mjs kosan=" + __kosan + " beklenen=44"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-birebir-katilim.mjs:" + __kosan + ":44"); } });
/* ks-birebir-katilim.mjs — D70-BIREBIR-KATILIM süiti
   Kapsam: katilimDurumu veri alanı (yapildi/katilmadi/null), tek tıkla işaretleme + toggle,
   günün toplu işaretlemesi, Takip özet kartı (bugün X/Y/Z + tıklayınca güne gidiş),
   listede Katılım sütunu/satır zemini ve WhatsApp taslak kısayolu, kalıcılık (localStorage).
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
    return { DB, ui, yenile, renderDersler, renderBirebirKatilimOzet, katilimDurumu, katilimTik, katilimOzetVerisi,
      katilimOzetMetni, gununTumunuYapildi, birebirGununeGit, waDurumKisayol, waTaslakAliciTipi,
      waTaslakKoduOf: () => waAktifTaslak, waAliciTipiOf: () => waAliciTipi, ogrenciMesajMetni,
      todayKey, addDaysKey, aktifDonemId, fmtTR, esc, DBLS: () => LS_KEY };
  `)();
  t("boot hatasız", true);
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}
const { DB, ui, yenile, katilimDurumu, katilimTik, katilimOzetVerisi, katilimOzetMetni, gununTumunuYapildi,
  birebirGununeGit, waDurumKisayol, waTaslakAliciTipi, waTaslakKoduOf, waAliciTipiOf, ogrenciMesajMetni,
  todayKey, addDaysKey, aktifDonemId, fmtTR, DBLS } = P;
const { renderDersler, renderBirebirKatilimOzet } = P;

const BUGUN = todayKey(), DUN = addDaysKey(BUGUN, -1);
const ogr = DB.ogrenciler[0];
const ogrt = DB.ogretmenler[0];
ogr.tel = "05321112233"; ogr.veliTel = "05332223344"; ogr.anneTel = ""; ogr.babaTel = "";
const OKUL = { ogrenciId: ogr.id, ogrenciAd: ogr.ad, dersId: "mat", ogretmenId: ogrt.id, ogretmenAd: ogrt.ad, donemId: aktifDonemId() };

/* Fixture: bugün 4 aktif ders (yapildi · katilmadi · işaretsiz · null) + 1 iptal + 1 dün */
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

/* ---- 1) Veri alanı sözleşmesi ---- */
console.log("1) katilimDurumu veri alanı:");
t("alan yok → null (eski kayıt bozulmaz)", katilimDurumu({ id: "x" }) === null);
t("'yapildi' geçerli", katilimDurumu({ katilimDurumu: "yapildi" }) === "yapildi");
t("'katilmadi' geçerli", katilimDurumu({ katilimDurumu: "katilmadi" }) === "katilmadi");
t("geçersiz değer → null", katilimDurumu({ katilimDurumu: "geldi" }) === null && katilimDurumu(null) === null);

/* ---- 2) Tek tıkla işaretleme + toggle + kalıcılık ---- */
console.log("2) katilimTik:");
katilimTik("k-bos", "yapildi");
t("yapildi yazar", bul("k-bos").katilimDurumu === "yapildi");
t("localStorage arşivine kaydedildi (yenile → saveDB)", !!JSON.parse(store[DBLS()]).dersler.find(l => l.id === "k-bos" && l.katilimDurumu === "yapildi"));
katilimTik("k-bos", "yapildi");
t("aynı duruma tekrar tık → null (toggle)", bul("k-bos").katilimDurumu === null);
katilimTik("k-bos", "katilmadi");
t("katilmadi yazar", bul("k-bos").katilimDurumu === "katilmadi");
katilimTik("k-bos", "katilmadi");
t("katilmadi tekrar tık → null", bul("k-bos").katilimDurumu === null);
t("başka dersin işareti değişmedi", bul("k-yap").katilimDurumu === "yapildi" && bul("k-kat").katilimDurumu === "katilmadi");
t("başka günün dersi değişmedi", bul("k-dun").katilimDurumu == null);

/* ---- 3) Günün toplu işaretlemesi ---- */
console.log("3) gununTumunuYapildi:");
kur();
gununTumunuYapildi();
t("günün işaretsiz dersi yapildi oldu (#1)", bul("k-bos").katilimDurumu === "yapildi");
t("günün null dersi yapildi oldu (#2)", bul("k-null").katilimDurumu === "yapildi");
t("katilmadi KORUNUR (ezilmez)", bul("k-kat").katilimDurumu === "katilmadi");
t("iptal ders işaretlenmez", bul("k-iptal").katilimDurumu == null && katilimDurumu(bul("k-iptal")) === null);
t("başka gün dokunulmaz", bul("k-dun").katilimDurumu == null);

/* ---- 4) Takip özet kartı ---- */
console.log("4) Takip özeti:");
kur();
const v = katilimOzetVerisi();
t("bugün toplam 4 ders (iptal sayılmaz)", v.toplam === 4);
t("yapıldı sayısı 1", v.yapildi === 1);
t("katılmadı sayısı 1", v.katilmadi === 1);
t("özet metni BİREBİR", katilimOzetMetni() === "Bugün planlanan 4 dersten 1 tanesi yapıldı, 1 tanesine katılım sağlanmadı");
renderBirebirKatilimOzet();
const ozetHTML = reg["birebirKatilimOzet"].innerHTML;
t("kartta 'Birebir Ders Katılımı' başlığı", ozetHTML.includes("Birebir Ders Katılımı"));
t("kartta güncel özet metni + tıklama", ozetHTML.includes("Bugün planlanan 4 dersten 1 tanesi yapıldı") && ozetHTML.includes('onclick="birebirGununeGit()"'));

/* ---- 5) Özetten güne gidiş ---- */
console.log("5) birebirGununeGit:");
birebirGununeGit();
t("filtre gün oldu", ui.filtre === "gun");
t("tarih bugüne sabitlendi", ui.anchor === BUGUN && ui.gunSecim === null);
t("günlük liste bugünü gösteriyor", reg["derslerBolum"].innerHTML.includes(ogr.ad) && reg["derslerBolum"].innerHTML.includes("15:30"));

/* ---- 6) Liste görünümü ---- */
console.log("6) Ders listesi Katılım sütunu:");
ui.filtre = "tumu"; ui.gunSecim = null; ui.sayfaBoyut = 9999; ui.sayfa = 1;
renderDersler();
const listeHTML = reg["derslerBolum"].innerHTML;
t("'Katılım' sütun başlığı var", listeHTML.includes(">Katılım</th>"));
t("satırda Yapıldı + Katılmadı butonları", listeHTML.includes('data-katilim="yapildi"') && listeHTML.includes('data-katilim="katilmadi"'));
t("yapildi satırı yeşil zemin sınıfı", listeHTML.includes("katilim-yapildi bg-emerald-50/60"));
t("katilmadi satırı kırmızı zemin sınıfı", listeHTML.includes("katilim-katilmadi bg-rose-50/60"));
t("işaretsiz satırlar nötr (ekran + yazdırma: 2 yeşil + 2 kırmızı)", (listeHTML.match(/katilim-yapildi/g) || []).length === 2 && (listeHTML.match(/katilim-katilmadi/g) || []).length === 2);
t("işaretli satırlarda WhatsApp kısayolu (2 adet)", (listeHTML.match(/data-katilim-wa=/g) || []).length === 2);
t("ekran + PDF tablosunda Katılım başlığı, PDF'te metin rozeti", (listeHTML.match(/>Katılım<\/th>/g) || []).length === 2 && listeHTML.includes("Yapıldı</span>"));

/* ---- 7) WhatsApp taslak kısayolu ---- */
console.log("7) WhatsApp kısayolu:");
waDurumKisayol("k-yap", "yapildi");
t("Yapıldı → 'yapildi' taslağı seçilir", waTaslakKoduOf() === "yapildi");
t("yapildi taslağı veliye gider", waTaslakAliciTipi("yapildi") === "veli");
t("mesaj metni 'yapıldı' içerir", ogrenciMesajMetni(ogr.id).toLowerCase().includes("yapıldı"));
waDurumKisayol("k-kat", "katilmadi");
t("Katılmadı → 'katilmadi' taslağı seçilir", waTaslakKoduOf() === "katilmadi");
t("katilmadi taslağı veliye gider", waTaslakAliciTipi("katilmadi") === "veli" && waAliciTipiOf() === "veli");
t("mesaj metni 'katılmadı' içerir", ogrenciMesajMetni(ogr.id).toLowerCase().includes("katılmadı"));

/* ---- 8) Kalıcılık / statik sözleşme ---- */
console.log("8) Kalıcılık ve statik sözleşme:");
const anahtarlar = Object.keys(store).sort();
t("yeni localStorage anahtarı YOK (yalnız arşiv)", anahtarlar.length === 1 && anahtarlar[0] === DBLS(), anahtarlar.join(","));
t("yedek/arşiv biçimi katilimDurumu'nu taşır", JSON.parse(store[DBLS()]).dersler.some(l => l.katilimDurumu === "katilmadi"));
t("index.html'de #birebirKatilimOzet tam 1 kez", (html.match(/id="birebirKatilimOzet"/g) || []).length === 1);
t("app.js'te katilimTik/katilimHucreHTML tek tanım", (appKaynak.match(/function katilimTik\(/g) || []).length === 1 && (appKaynak.match(/function katilimHucreHTML\(/g) || []).length === 1);
t("test.mjs'te bu süit tam 1 kez", (testKaynak.match(/ks-birebir-katilim\.mjs/g) || []).length === 1);

if (fail) process.exitCode = 1;
