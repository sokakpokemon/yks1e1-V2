let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 30) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-komut-paleti.mjs kosan=" + __kosan + " beklenen=30"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-komut-paleti.mjs:" + __kosan + ":30"); } });
/* ks-komut-paleti.mjs — KOMUT-PALETI regresyon süiti.
   Kapsam: Ctrl/Cmd+K kısayolu · bulanık arka planlı modal · öğrenci/öğretmen/
   ders/ödev araması · boş aramada son 3 işlem · sonuç sırası ve markup ·
   öğrenci detayı / öğretmen sekmesi / gün görünümü / ödev önizlemesi yönlendirmesi ·
   Escape · API yok · üç kopya · süit kaydı. */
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
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
    getContext: () => null, hasAttribute: () => false, contains: () => false,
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
  querySelector: () => null,
  querySelectorAll() { return [el("sahte" + Math.random())]; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-komut-paleti — Komut Paleti (Ctrl+K) ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, MODAL_IDLERI, komutNorm, komutPaletiGruplari, komutPaletiCiz, komutPaletiAc, komutPaletiKapat, komutPaletiSec, aktifDonemId };\n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
const DB = api.DB;
const D = api.aktifDonemId();
t("boot hatasız (komut paleti fonksiyonları + window köprüleri)",
  typeof api.komutPaletiGruplari === "function" && typeof api.komutPaletiAc === "function" &&
  typeof api.komutPaletiSec === "function" && typeof W.__komutPaletiAc === "function" && typeof W.__komutPaletiCiz === "function");

t("Ctrl+K / Cmd+K kaynağı: ctrlKey|metaKey + k + preventDefault",
  /ctrlKey \|\| e\.metaKey/.test(appSrc) && /k === "k" \|\| k === "K"/.test(appSrc) && /komutPaletiAc\(\)/.test(appSrc));
t("Modal: bulanık arka plan + arama kutusu + sonuç alanı",
  html.includes('id="komutPaletiModal"') && html.includes("backdrop-blur-md") &&
  html.includes('id="komutPaletiInput"') && html.includes('id="komutPaletiSonuc"'));

/* ---- Kontrollü veri ---- */
DB.ogrenciler = [
  { id: "o1", ad: "Ali Veli", sinif: "12-A", numara: "101" },
  { id: "o2", ad: "Zeynep Kaya", sinif: "11-B", numara: "" }
];
DB.ogretmenler = [
  { id: "t1", ad: "AYŞE K", brans: "mat", avail: { sinif: {}, musait: [] } },
  { id: "t2", ad: "MEHMET T", brans: "fiz", avail: { sinif: {}, musait: [] } }
];
DB.dersler = [
  { id: "a1", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", konu: "Türev", tarih: "2026-12-07", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a2", ogrenciId: "o2", ogrenciAd: "Zeynep Kaya", ogretmenAd: "MEHMET T", dersId: "fiz", konu: "Kuvvet", tarih: "2026-12-09", saat: "16:20", durum: "planlandi", katilimDurumu: null, donemId: D }
];
DB.odevler = [
  { id: "od1", ders: "Matematik", konu: "Türev", olusturmaTarihi: "2026-12-08", teslimTarihi: "2026-12-14", durumlar: { o1: "bekliyor" } }
];
DB.denemeler = [];
store["yksOto_arsiv_v1"] = JSON.stringify({ ogrenciler: DB.ogrenciler, odevler: DB.odevler });

/* ---- Boş arama: son 3 işlem ---- */
const bos = api.komutPaletiGruplari("");
t("Boş aramada yalnız 'Son İşlemler' ve en çok 3 sonuç",
  bos.length === 1 && bos[0].baslik === "Son İşlemler" && bos[0].items.length <= 3, JSON.stringify(bos));
t("Son işlemler: son eklenen öğrenci Zeynep Kaya",
  bos[0].items[0].tur === "ogrenci" && bos[0].items[0].id === "o2" && bos[0].items[0].alt === "Son eklenen öğrenci");
t("Son işlemler: son planlanan ders 09.12.2026",
  bos[0].items[1].tur === "ders" && bos[0].items[1].id === "a2" && bos[0].items[1].alt.indexOf("09.12.2026") >= 0, JSON.stringify(bos[0].items[1]));
t("Son işlemler: son verilen ödev Matematik",
  bos[0].items[2].tur === "odev" && bos[0].items[2].id === "od1" && bos[0].items[2].baslik.indexOf("Matematik") === 0);

/* ---- Arama ---- */
const ogrGrubu = (q) => api.komutPaletiGruplari(q).find(g => g.baslik === "Öğrenciler") || { items: [] };
t("Öğrenci adıyla arama ('ali' → Ali Veli)",
  ogrGrubu("ali").items.length === 1 && ogrGrubu("ali").items[0].id === "o1");
t("Öğrenci sınıfıyla arama ('12-A' → Ali Veli)",
  ogrGrubu("12-A").items.length === 1 && ogrGrubu("12-A").items[0].id === "o1");
t("Öğrenci numarasıyla arama ('101' → Ali Veli) + sonuç alt satırında 'No: 101' görünür",
  ogrGrubu("101").items.length === 1 && ogrGrubu("101").items[0].id === "o1" && ogrGrubu("101").items[0].alt.includes("No: 101"));
t("Numarasız öğrencide alt satırda 'No:' yok (Zeynep Kaya)",
  ogrGrubu("zeynep").items.length === 1 && !ogrGrubu("zeynep").items[0].alt.includes("No:"));
const ogrtGrubu = (q) => api.komutPaletiGruplari(q).find(g => g.baslik === "Öğretmenler") || { items: [] };
t("Öğretmen adıyla arama, Türkçe harf duyarsız ('ayse' → AYŞE K)",
  ogrtGrubu("ayse").items.length === 1 && ogrtGrubu("ayse").items[0].id === "t1");
t("Öğretmen branş adıyla arama ('matematik' → AYŞE K)",
  ogrtGrubu("matematik").items.some(x => x.id === "t1"));
const dersGrubu = (q) => api.komutPaletiGruplari(q).find(g => g.baslik === "Dersler") || { items: [] };
t("Ders araması öğrenci adıyla ('zeynep' → planlanan ders)",
  dersGrubu("zeynep").items.length === 1 && dersGrubu("zeynep").items[0].id === "a2");
t("Ders araması konuyla ('turev' → 07.12.2026 dersi)",
  dersGrubu("turev").items.some(x => x.id === "a1") && dersGrubu("turev").items[0].alt.indexOf("07.12.2026") >= 0);
t("Ders araması öğretmen adıyla ('ayse' → a1)",
  dersGrubu("ayse").items.some(x => x.id === "a1"));
const odevGrubu = (q) => api.komutPaletiGruplari(q).find(g => g.baslik === "Ödevler") || { items: [] };
t("Ödev araması ders adıyla ('matematik' → Türev ödevi)",
  odevGrubu("matematik").items.length === 1 && odevGrubu("matematik").items[0].id === "od1");
t("Ödev araması konuyla ('turev' → teslim tarihi alt satırı)",
  odevGrubu("turev").items.length === 1 && odevGrubu("turev").items[0].alt.indexOf("14.12.2026") >= 0);
t("Eşleşmeyen arama boş sonuç döner (uydurma yok)",
  api.komutPaletiGruplari("zzzz-yok").length === 0);
t("Grup sırası: Öğrenciler → Öğretmenler → Dersler → Ödevler",
  api.komutPaletiGruplari("a").map(g => g.baslik).join(",") === "Öğrenciler,Öğretmenler,Dersler,Ödevler");

/* ---- Çizim ---- */
const inp = reg["komutPaletiInput"];
inp.value = "ali";
api.komutPaletiCiz();
const sonuc = reg["komutPaletiSonuc"].innerHTML;
t("HTML: başlık + tıklanabilir sonuç (data-komut-idx + komutPaletiSec)",
  sonuc.includes("Öğrenciler") && sonuc.includes('data-komut-idx="0"') && sonuc.includes("komutPaletiSec('ogrenci','o1')") && sonuc.includes("Ali Veli"));
t("HTML: öğrenci sonucunda numara alt satırı görünür ('No: 101 · 12-A · Öğrenci')", sonuc.includes("No: 101 · 12-A · Öğrenci"));

/* ---- Aç / kapat ---- */
api.komutPaletiAc();
t("Aç: modal görünür, arama temiz, sonuç 'Son İşlemler' ile dolu",
  !reg["komutPaletiModal"].classList.contains("hidden") &&
  reg["komutPaletiInput"].value === "" &&
  reg["komutPaletiSonuc"].innerHTML.includes("Son İşlemler"));
api.komutPaletiKapat();
t("Kapat: modal gizlenir", reg["komutPaletiModal"].classList.contains("hidden"));
t("Escape: MODAL_IDLERI'de ve kapatma dalı bağlı",
  /MODAL_IDLERI = \[[^\]]*"komutPaletiModal"/.test(appSrc) && /id === "komutPaletiModal"\) \{[\s\S]*?komutPaletiKapat/.test(appSrc));

/* ---- Yönlendirme ---- */
api.komutPaletiSec("ogrenci", "o1");
t("Öğrenciye tıkla → öğrenci detay penceresi açılır",
  !reg["ogrenciDetayModal"].classList.contains("hidden") && reg["ogrenciDetayIcerik"].innerHTML.includes("Ali Veli"));
api.ogrenciDetayKapat && api.ogrenciDetayKapat();
api.komutPaletiSec("ogretmen", "t1");
t("Öğretmene tıkla → Yönetim › Öğretmen sekmesi, öğretmen seçili",
  api.ui.sekme === "ogretmen" && api.ui.ogrId === "t1");
api.komutPaletiSec("ders", "a1");
t("Derse tıkla → gün görünümünde 07.12.2026",
  api.ui.filtre === "gun" && api.ui.anchor === "2026-12-07");
api.komutPaletiSec("odev", "od1");
t("Ödeve tıkla → ödev önizleme penceresi açılır",
  !reg["odWaModal"].classList.contains("hidden") && reg["odWaIcerik"].innerHTML.includes("Türev"));

/* ---- Aynalar + süit kaydı ---- */
const appKopya = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
const htmlKopya = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
const tm = readFileSync("test.mjs", "utf8");
t("Üç kopya + süit kaydı: komut paleti app/index dosyalarında, test.mjs'te tam 1 kez",
  appKopya.every(s => s.includes("function komutPaletiAc()")) &&
  htmlKopya.every(s => s.includes('id="komutPaletiModal"')) &&
  (tm.match(/ks-komut-paleti\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
