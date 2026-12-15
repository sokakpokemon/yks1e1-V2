let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 30) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-haftalik-veli-ozeti.mjs kosan=" + __kosan + " beklenen=30"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-haftalik-veli-ozeti.mjs:" + __kosan + ":30"); } });
/* ks-haftalik-veli-ozeti.mjs — HAFTALIK-VELI-OZETI regresyon süiti.
   Kapsam: Pazartesi–Pazar aralığı · ders katılımı sayımı · ödev sayımı (veriliş/teslim) ·
   deneme son net + son 3 ortalama · WhatsApp mesaj taslağı · öğrenci sırası ·
   Kopyala (pano) / wa.me bağlantısı · hafta gezinme · modal aç/kapat · Escape ·
   API yok · üç kopya · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
global.window.toast = () => {};
const pano = { metin: "", adet: 0 };
Object.defineProperty(globalThis.navigator, "clipboard", {
  value: { writeText: (m) => { pano.metin = m; pano.adet++; return Promise.resolve(); } }, configurable: true
});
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
  querySelectorAll() { return [el("sahte" + Math.random())]; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-haftalik-veli-ozeti — Haftalık Veli Özeti ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, veliHaftaBas, veliHaftaAraligi, veliOzetHesap, veliOzetMesaji, veliOzetSatirlari, veliOzetHTML, veliHaftaCiz, veliHaftaSec, veliHaftaAc, veliHaftaKapat, aktifDonemId };")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
const DB = api.DB;
const D = api.aktifDonemId();
t("boot hatasız (haftalık özet fonksiyonları + Kopyala köprüsü)",
  typeof api.veliHaftaAraligi === "function" && typeof api.veliOzetHesap === "function" &&
  typeof api.veliOzetMesaji === "function" && typeof api.veliOzetHTML === "function" &&
  typeof api.veliHaftaAc === "function" && typeof W.__veliOzetKopyala === "function");

/* ---- Kontrollü veri: 7–13 Aralık 2026 haftası ---- */
DB.ogrenciler = [
  { id: "o1", ad: "Ali Veli", sinif: "12-A", veliTel: "0532 123 45 67" },
  { id: "o2", ad: "Buse Yılmaz", sinif: "11-B" },
  { id: "o3", ad: "Cem Ak", sinif: "12-C", veliTel: "5551112233" }
];
DB.dersler = [
  { id: "a1", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-07", saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a2", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "fiz", tarih: "2026-12-08", saat: "16:20", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a3", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "kim", tarih: "2026-12-09", saat: "10:30", durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "a4", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-10", saat: "11:20", durum: "planlandi", katilimDurumu: null, donemId: D },
  { id: "a5", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-14", saat: "09:40", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a6", ogrenciId: "o1", ogrenciAd: "Ali Veli", ogretmenAd: "AYŞE K", dersId: "mat", tarih: "2026-12-06", saat: "13:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D },
  { id: "a7", ogrenciId: "o2", ogrenciAd: "Buse Yılmaz", ogretmenAd: "MEHMET T", dersId: "tur", tarih: "2026-12-11", saat: "17:10", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: D }
];
DB.odevler = [
  { id: "od1", ders: "Matematik", konu: "Türev", olusturmaTarihi: "2026-12-08", teslimTarihi: "2026-12-14", durumlar: { o1: "yapildi", o2: "bekliyor" } },
  { id: "od2", ders: "Fizik", konu: "Newton", olusturmaTarihi: "2026-12-09", teslimTarihi: null, durumlar: { o1: "bekliyor" } },
  { id: "od3", ders: "Kimya", konu: "Mol", olusturmaTarihi: "2026-11-30", teslimTarihi: "2026-12-12", durumlar: { o1: "yapmadi" } },
  { id: "od4", ders: "Türkçe", konu: "Paragraf", olusturmaTarihi: "2026-11-20", teslimTarihi: "2026-11-25", durumlar: { o1: "yapildi" } }
];
DB.denemeler = [
  { id: "n1", tarih: "2026-11-20", ad: "Kasım AYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "ayt", dersler: [], toplamNet: 44 },
  { id: "n2", tarih: "2026-12-04", ad: "3D TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 90 },
  { id: "n3", tarih: "2026-12-06", ad: "Bilgi TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 95 },
  { id: "n4", tarih: "2026-12-08", ad: "Karma TYT", ogrenciId: "o1", ogrenciAd: "Ali Veli", tur: "tyt", dersler: [], toplamNet: 85 }
];
api.ui.veliHafta = "2026-12-09";
const r = api.veliHaftaAraligi(api.ui.veliHafta);

/* ---- 1) Hafta aralığı ---- */
t("Hafta aralığı Pazartesi–Pazar (07.12 – 13.12.2026)",
  r.bas === "2026-12-07" && r.son === "2026-12-13" && r.etiket === "07.12.2026 – 13.12.2026",
  JSON.stringify(r));
t("Pazar günü de aynı haftaya düşer; Pazartesi yeni hafta başlatır",
  api.veliHaftaAraligi("2026-12-13").bas === "2026-12-07" && api.veliHaftaAraligi("2026-12-14").bas === "2026-12-14");

/* ---- 2) Ders katılımı ---- */
const h1 = api.veliOzetHesap("o1", r.bas, r.son);
t("Ders sayımı: 2 yapıldı · 1 gelmedi · 1 planlı (4 ders)",
  h1.dersler.toplam === 4 && h1.dersler.yapildi === 2 && h1.dersler.gelmedi === 1 && h1.dersler.planlandi === 1,
  JSON.stringify(h1.dersler));
t("Hafta dışı dersler (06.12 ve 14.12) sayılmaz: yapıldı 2 kalır",
  h1.dersler.toplam === 4 && h1.dersler.yapildi === 2, JSON.stringify(h1.dersler));

/* ---- 3) Ödev sayımı ---- */
t("Ödev sayımı: 3 verildi · 1 tamamlandı · 1 bekliyor · 1 yapılmadı",
  h1.odevler.toplam === 3 && h1.odevler.yapildi === 1 && h1.odevler.bekleyen === 1 && h1.odevler.yapmadi === 1,
  JSON.stringify(h1.odevler));
t("Teslim tarihi haftada olan eski ödev de sayılır; hafta dışı ödev sayılmaz",
  h1.odevler.toplam === 3 && api.veliOzetHesap("o1", "2026-11-16", "2026-11-22").odevler.toplam === 1);

/* ---- 4) Deneme özeti ---- */
t("Deneme: son TYT 85 net · son 3 TYT ortalaması 90 (AYT karışmaz)",
  h1.deneme && h1.deneme.tur === "TYT" && h1.deneme.net === 85 && h1.deneme.ortalama === 90 &&
  h1.deneme.adet === 3 && h1.deneme.tarih === "2026-12-08", JSON.stringify(h1.deneme));
t("Denemesi olmayan öğrencide deneme özeti null (uydurma yok)",
  api.veliOzetHesap("o2", r.bas, r.son).deneme === null);

/* ---- 5) Mesaj taslağı ---- */
const m1 = api.veliOzetMesaji("o1", r);
t("Mesaj başlığı: veliye hitap + hafta aralığı",
  m1.startsWith("Merhaba Ali Veli velisi,") && m1.includes("📅 07.12.2026 – 13.12.2026 haftalık özet"));
t("Mesaj ders satırı: 2 ders yapıldı, 1 derse gelmedi, 1 ders planlı",
  m1.includes("• 2 ders yapıldı, 1 derse gelmedi, 1 ders planlı (4 ders)"), m1);
t("Mesaj ödev satırı: 3 ödev verildi: 1 tamamlandı, 1 bekliyor, 1 yapılmadı",
  m1.includes("• 3 ödev verildi: 1 tamamlandı, 1 bekliyor, 1 yapılmadı"), m1);
t("Mesaj deneme satırları: son deneme + son 3 ortalama",
  m1.includes("• Son deneme: TYT · 85 net (08.12.2026)") && m1.includes("• Son 3 TYT ortalaması: 90 net"), m1);
const m3 = api.veliOzetMesaji("o3", r);
t("Kaydı olmayan öğrencide üç bölüm de açıkça 'yok' der",
  m3.includes("• Bu hafta birebir ders yok.") && m3.includes("• Bu hafta ödev yok.") && m3.includes("• Deneme kaydı yok."), m3);

/* ---- 6) Sıra + HTML ---- */
const satirlar = api.veliOzetSatirlari(r);
t("Sıra: haftada kaydı olanlar önce (Ali, Buse), sonra Cem",
  satirlar.map(s => s.ogrenci.id).join(",") === "o1,o2,o3", satirlar.map(s => s.ogrenci.id).join(","));
const htmlOzet = api.veliOzetHTML(r);
t("HTML: Kopyala butonu + WhatsApp Web bağlantısı (tam mesaj kodlanır)",
  htmlOzet.includes('onclick="__veliOzetKopyala(\'o1\')"') &&
  htmlOzet.includes("https://web.whatsapp.com/send?phone=905321234567&amp;text=" + encodeURIComponent(m1)));
t("HTML: veli numarası olmayan öğrencide 'Veli numarası yok' + 'Numara yok'",
  htmlOzet.includes(">Veli numarası yok<") && htmlOzet.includes(">Numara yok<"));

/* ---- 6b) Diğerleri filtresi + öğretmen notu ---- */
const htmlDiger = api.veliOzetHTML(r);
t("Filtre: ana listede yalnız haftada kaydı olanlar; kaydı olmayan Cem 'Diğerleri (1)' altında",
  htmlDiger.indexOf('data-veli-ogr="o1"') < htmlDiger.indexOf("<details") &&
  htmlDiger.indexOf("<details") < htmlDiger.indexOf('data-veli-ogr="o3"') &&
  htmlDiger.includes("Diğerleri (1) · bu hafta kaydı yok"), htmlDiger.slice(0, 200));
t("Diğerleri katlanabilir başlar (details açık değil) ve not kutusu her satırda var",
  htmlDiger.indexOf("<details") >= 0 && !htmlDiger.includes("<details open") &&
  (htmlDiger.match(/data-veli-not="/g) || []).length === 3);
W.__veliNot({ getAttribute: () => "o1", value: "Deneme notu" });
const mNotlu = api.veliOzetMesaji("o1", r);
t("Öğretmen notu mesajın en sonuna eklenir",
  mNotlu === m1 + "\n\n📝 Öğretmen notu: Deneme notu", mNotlu.slice(-60));
await W.__veliOzetKopyala("o1");
t("Kopyala notu da taşır; not silinince mesaj eski hâline döner",
  pano.metin === mNotlu && api.veliOzetMesaji("o1", r, "") === m1);
W.__veliNot({ getAttribute: () => "o1", value: "" });

/* ---- 7) Kopyala ---- */
await W.__veliOzetKopyala("o1");
t("Kopyala: pano tam mesaj taslağını alır", pano.adet === 2 && pano.metin === m1, pano.metin.slice(0, 60));

/* ---- 8) Hafta gezinme ---- */
api.ui.veliHafta = "2026-12-09";
api.veliHaftaSec(-1);
t("Önceki hafta: 30.11.2026 – 06.12.2026",
  reg["veliHaftaBar"].innerHTML.includes("30.11.2026 – 06.12.2026"), reg["veliHaftaBar"].innerHTML);
api.veliHaftaSec(0);
const buHafta = api.veliHaftaAraligi().etiket;
t("'Bu hafta' bugünün haftasına döner ve içerik yeniden çizilir",
  reg["veliHaftaBar"].innerHTML.includes(buHafta) && reg["veliHaftaIcerik"].innerHTML.includes("Ali Veli"), buHafta);
api.ui.veliHafta = "2026-12-09";

/* ---- 9) Modal ---- */
api.veliHaftaAc();
const acik = !reg["veliHaftaModal"].classList.contains("hidden") && reg["veliHaftaIcerik"].innerHTML.includes("Buse Yılmaz");
api.veliHaftaKapat();
t("Modal açılır (içerik dolar) ve kapanır",
  acik && reg["veliHaftaModal"].classList.contains("hidden"));
t("Escape: MODAL_IDLERI'de ve kapatma dalı bağlı",
  /MODAL_IDLERI = \[[^\]]*"veliHaftaModal"/.test(appSrc) && /id === "veliHaftaModal"\) \{[\s\S]*?veliHaftaKapat/.test(appSrc));
t("Gönderim yok: yeni blokta fetch / XMLHttpRequest kullanılmaz",
  (() => {
    const bas = appSrc.indexOf("HAFTALIK-VELI-OZETI"), son = appSrc.indexOf("/* ---- PNG raporu ---- */");
    const blok = appSrc.slice(bas, son);
    return bas > 0 && son > bas && !/fetch\s*\(|XMLHttpRequest/.test(blok);
  })());

/* ---- 9b) Veli Özetleri alt sekmesi (yeni buton konumu) ---- */
const ozetEkran = typeof W.__veliOzetleriEkran === "function" ? W.__veliOzetleriEkran() : "";
const aksiyonBas = appSrc.indexOf("var aksiyon =");
const aksiyonBlok = appSrc.slice(aksiyonBas, appSrc.indexOf("waAc()", aksiyonBas));
const takipSrc = readFileSync("takip-sistem.js", "utf8");
t("Veli Özetleri alt sekmesinde 'Haftalık Veli Özeti' kartı; Ders Planla aksiyon çubuğunda yok",
  typeof W.__veliOzetleriEkran === "function" && ozetEkran.includes("veliHaftaAc()") && ozetEkran.includes("Haftalık Veli Özeti") &&
  aksiyonBas > 0 && !aksiyonBlok.includes("veliHaftaAc()") && !aksiyonBlok.includes("ayRaporAc()") &&
  html.includes('data-alt="veli"') && html.includes("Veli Özetleri") && takipSrc.includes('alt === "veli"'));

/* ---- 10) Aynalar + süit kaydı ---- */
const appKopya = ["app.js", "public/app.js", "isolate/app.js"].map(p => readFileSync(p, "utf8"));
const htmlKopya = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
t("Ayna kopyalar: haftalık özet üç app.js + üç index.html kopyasında",
  appKopya.every(s => s.includes("function veliOzetMesaji(") && s.includes("window.__veliOzetKopyala")) &&
  htmlKopya.every(s => s.includes('id="veliHaftaModal"') && s.includes('id="veliHaftaIcerik"')));
const tm = readFileSync("test.mjs", "utf8");
t("ks-haftalik-veli-ozeti.mjs test.mjs'te tam 1 kez",
  (tm.match(/ks-haftalik-veli-ozeti\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
