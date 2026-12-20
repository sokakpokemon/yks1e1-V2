let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 37) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-gun-izgara-hizalama.mjs kosan=" + __kosan + " beklenen=37"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-gun-izgara-hizalama.mjs:" + __kosan + ":37"); } });
/* ks-gun-izgara-hizalama.mjs — KS-GRID-HIZALA regresyon süiti.
   Kapsam (üç ızgara: gunlukTablo, haftalikOgrtTablo, bosGunTabloHTML):
     1) Hücre içi yatay+dikey ortalama + padding azaltma (colgroup oranları korunur)
     2) A seçeneği: gün başlığı iki satır (gün adı + kısa tarih), saat başlığı değişmez
     3) Renk lejantı (tek satır, noktalı; mobilde (i) butonuyla katlanır)
     4) Kilit rozeti (aria-pressed + eylem fiili + FontAwesome kilit; kalıcılık/not)
     5) Sticky thead + kaydırma kabı
     6) Kopyala / İndir butonları + PNG üretimi (panoya yazma / indirme mock'lu)
        + PNG yakalama hedefi: aksiyon çubuğu / kilit açıklaması / yana kaydırma ipucu hariç, lejant dahil
     7) üç kopya + damga + test.mjs kaydı
   app.js'e YAZMAZ; yalnız okur ve render fonksiyonlarını çağırır. */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const takipSrc = readFileSync("takip-sistem.js", "utf8");
const scripts = [appKaynak, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true, writable: true });
const reg = {};
const created = [];
const yeniEl = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null, innerHTML: "", className: "",
    _attrs: {},
    classList: { _s: new Set(), add(x) { this._s.add(x); }, remove(x) { this._s.delete(x); }, toggle(x) { this._s.has(x) ? this._s.delete(x) : this._s.add(x); return this._s.has(x); }, contains(x) { return this._s.has(x); } },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getContext: () => null,
    getAttribute(k) { return this._attrs[k] ?? null; }, setAttribute(k, v) { this._attrs[k] = String(v); },
    parentElement: null, nodeType: 1
  };
  return e;
};
for (const m of html.matchAll(/id="([^"]+)"/g)) reg[m[1]] = yeniEl(m[1]);
global.document = {
  getElementById: (i) => reg[i] || null,
  addEventListener() {}, removeEventListener() {},
  createElement: (tag) => { const e = yeniEl("anon-" + tag + "-" + Math.random()); created.push(e); return e; },
  createRange: () => ({ selectNodeContents() {} }),
  execCommand: () => false,
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll() { return []; }
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

console.log("=== ks-gun-izgara-hizalama — ortalama + gün başlığı + lejant + kilit + sticky + Kopyala/İndir ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo, birebirHucreHTML, kisaTarihTR, ksLejantHTML, izgaraAksiyonHTML, cizelgeKilitBtnHTML, cizelgeKilitNotHTML, izgaraKopyala, izgaraIndir, izgaraPngUret, izgaraPngYakalaDisiMi, izgaraPngKlonTemizle, izgaraDosyaAdi }; \n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const { DB, ui, aktifDonemId, haftaBaslangiciD, gunlukTablo, haftalikOgrtTablo, kisaTarihTR, ksLejantHTML, cizelgeKilitBtnHTML, cizelgeKilitNotHTML, izgaraKopyala, izgaraIndir, izgaraPngUret, izgaraPngYakalaDisiMi, izgaraPngKlonTemizle, izgaraDosyaAdi } = api;
t("boot hatasız (gunlukTablo + haftalikOgrtTablo + yardımcılar)", typeof gunlukTablo === "function" && typeof haftalikOgrtTablo === "function" && typeof izgaraKopyala === "function" && typeof cizelgeKilitBtnHTML === "function");

/* ---------- Fixture ---------- */
const D = aktifDonemId();
const P0 = haftaBaslangiciD("2030-01-07"); /* Pazartesi */
const T1 = DB.ogretmenler[0];
DB.ogretmenler.forEach((x) => { x.avail = { sinif: {}, musait: [] }; });
const SO = { id: "hz-ogrenci", ad: "Bedia Sade", sinif: "11 SAY 1", tel: "" };
DB.ogrenciler.push(SO);
DB.dersler = [
  { id: "hz-d1", donemId: D, ogrenciId: SO.id, ogrenciAd: SO.ad, dersId: "mat", konu: "", ogretmenId: T1.id, ogretmenAd: T1.ad, tarih: P0, saat: "09:40", kod: "2", durum: "planlandi", olusturma: "2026-09-01" }
];
DB.ekDersler = [];
ui.filtre = "gun"; ui.anchor = P0; ui.gunSecim = P0; ui.haftalikOgrtId = null; ui.cizelgeKilitli = false;
const gi = gunlukTablo();
ui.filtre = "hafta"; ui.anchor = P0; ui.gunSecim = ""; ui.gunSecimler = []; ui.haftalikOgrtId = T1.id;
const hi = haftalikOgrtTablo();
const bosBlok = takipSrc.slice(takipSrc.indexOf("function bosGunTabloHTML"), takipSrc.indexOf("window.__bosGunHucreSec"));
const theadAl = (h) => h.slice(h.indexOf("<thead"), h.indexOf("</thead>"));
const siraAl = (h) => (theadAl(h).match(/>(1|2|3|4|Mola|5|6|7|8|9|10|11)</g) || []).map((x) => x.slice(1, -1));
const BEKLENEN_SIRA = ["1", "2", "3", "4", "Mola", "5", "6", "7", "8", "9", "10", "11"];

/* ---------- 1) Hizalama + padding ---------- */
console.log("1) Hücre içi ortalama, padding, colgroup:");
t("CSS: tbody td yatay+dikey ortalı (text-align: center + vertical-align: middle)",
  html.includes("table.ks-gun-grid tbody td { padding: 3px 2px !important; text-align: center !important; vertical-align: middle !important; }") &&
  html.includes("table.ks-gun-grid thead th { padding: 4px 3px !important; text-align: center !important;") &&
  html.includes("vertical-align: middle !important; }"));
t("CSS: padding azaltıldı (thead 4px 3px · tbody 3px 2px · ilk kolon 6px 4px)",
  html.includes("table.ks-gun-grid thead th { padding: 4px 3px !important;") &&
  html.includes("table.ks-gun-grid tbody td { padding: 3px 2px !important;") &&
  html.includes("table.ks-gun-grid tbody td:first-child { padding: 6px 4px !important; }") &&
  !html.includes("padding: 6px 4px !important; text-align: center !important; text-transform: none"));
t("CSS: ad/soyad ve konu ortada (align-items: center + text-align: center)",
  html.includes("table.ks-gun-grid td .ks-adsoyad { display: flex; flex-direction: column; align-items: center; min-width: 0; text-align: center; }") &&
  html.includes("table.ks-gun-grid td .ks-adsoyad .ks-ad { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; max-width: 100%; overflow: hidden; white-space: normal; overflow-wrap: anywhere; text-align: center; }") &&
  html.includes("table.ks-gun-grid td .ks-konu { white-space: normal; overflow-wrap: anywhere; text-align: center; }"));
t("colgroup oranları korunur (136px / 104px / 56px) — dengeleme gerekmedi",
  html.includes("table.ks-gun-grid col.ks-col-ogrt { width: 136px; }") &&
  html.includes("table.ks-hafta-grid col.ks-col-ogrt { width: 104px; }") &&
  html.includes("table.ks-gun-grid col.ks-col-mola { width: 56px; }"));

/* ---------- 2) A seçeneği: gün başlığı iki satır ---------- */
console.log("2) Gün başlığı iki satır (gün + kısa tarih) ve saat başlığı:");
t("kisaTarihTR: \"2030-01-07\" → \"7 Ocak\" (yıl yok)",
  kisaTarihTR("2030-01-07") === "7 Ocak" && kisaTarihTR("2030-12-15") === "15 Aralık" && kisaTarihTR("") === "");
t("gunlukTablo: gün başlığı iki satır (gün adı + kısa tarih, data-gun-tarih)",
  gi.includes('<h3 class="text-[16px] font-black text-slate-800 tracking-wide uppercase">Pazartesi</h3>') &&
  gi.includes('<div class="ks-gun-tarih text-[10.5px] font-semibold text-slate-400" data-gun-tarih="1">7 Ocak</div>') &&
  (gi.match(/data-gun-tarih="1"/g) || []).length === 1);
t("haftalikOgrtTablo: gün hücresi iki satır (Pazartesi + 7 Ocak)",
  hi.includes('<div class="ks-gun-adi">Pazartesi</div><div class="ks-gun-tarih text-[10.5px] font-semibold text-slate-400" data-gun-tarih="1">7 Ocak</div>') &&
  hi.includes('<div class="ks-gun-adi">Pazar</div><div class="ks-gun-tarih text-[10.5px] font-semibold text-slate-400" data-gun-tarih="1">13 Ocak</div>'));
t("haftalikOgrtTablo: 7 gün hücresinde gün adı + kısa tarih (yan yana değil alt alta; yıl yok)",
  (hi.match(/data-gun-tarih="1"/g) || []).length === 7 && hi.includes(">Salı</div>") && hi.includes(">Çarşamba</div>") &&
  hi.includes(">8 Ocak</div>") && !/>7 Ocak 2030</.test(hi) && hi.includes("ks-gun-adi") && hi.includes("ks-gun-tarih"));
t("bosGunTabloHTML kaynağı: gün başlığı iki satır (kisaTarihY + data-gun-tarih)",
  bosBlok.includes("escY(kisaTarihY(tarih))") && bosBlok.includes('data-gun-tarih="1"') &&
  takipSrc.includes("function kisaTarihY(") && takipSrc.includes('return g + " " + aylar[m - 1];'));
t("gunlukTablo saat başlığı yapısı değişmedi (13 th, kolon başına 3 satır, sıra 1..4,Mola,5..11)",
  (theadAl(gi).match(/<th\b/g) || []).length === 13 && (theadAl(gi).match(/<div\b/g) || []).length === 36 &&
  JSON.stringify(siraAl(gi)) === JSON.stringify(BEKLENEN_SIRA));
t("haftalikOgrtTablo saat başlığı yapısı değişmedi (13 th, kolon başına 3 satır, sıra 1..4,Mola,5..11)",
  (theadAl(hi).match(/<th\b/g) || []).length === 13 && (theadAl(hi).match(/<div\b/g) || []).length === 36 &&
  JSON.stringify(siraAl(hi)) === JSON.stringify(BEKLENEN_SIRA));

/* ---------- 3) Renk lejantı ---------- */
console.log("3) Renk lejantı:");
const lejant = ksLejantHTML();
t("renk lejantı üç ızgarada (Birebir ders · Sınıf dersi · Ek ders · Mola)",
  lejant.includes(">Birebir ders</span>") && lejant.includes(">Sınıf dersi<") && lejant.includes(">Ek ders<") && lejant.includes(">Mola<") &&
  gi.includes('data-ks-lejant="1"') && gi.includes("Birebir ders") && gi.includes("Mola") &&
  hi.includes('data-ks-lejant="1"') && hi.includes("Birebir ders") && hi.includes("Mola") &&
  bosBlok.includes("window.ksLejantHTML") && bosBlok.includes("ks-izgara-altbilgi"));
t("lejant renk noktaları kart renkleriyle uyumlu (mavi · gül · amber · nötr gri)",
  html.includes(".ks-lejant-birebir { background: #3b82f6; }") && html.includes(".ks-lejant-sinif { background: #fb7185; }") &&
  html.includes(".ks-lejant-ek { background: #f59e0b; }") && html.includes(".ks-lejant-mola { background: #cbd5e1; }"));
t("lejant mobilde (i) butonuyla katlanır (ks-lejant-btn + >=768px her zaman açık)",
  lejant.includes('class="ks-lejant-btn"') && lejant.includes('aria-label="Renk lejantını göster"') && lejant.includes("fa-circle-info") &&
  html.includes(".ks-lejant-liste { display: none;") && html.includes(".ks-lejant.ks-acik .ks-lejant-liste { display: flex; }") &&
  /@media \(min-width: 768px\) \{\s*\.ks-lejant-btn \{ display: none; \}\s*\.ks-lejant-liste \{ display: flex; \}\s*\}/.test(html));

/* ---------- 4) Kilit rozeti ---------- */
console.log("4) Kilit rozeti:");
ui.cizelgeKilitli = false;
const kBtnAcik = cizelgeKilitBtnHTML();
ui.cizelgeKilitli = true;
const kBtnKilit = cizelgeKilitBtnHTML();
ui.cizelgeKilitli = false;
t("kilit rozeti: aria-pressed + FontAwesome kilit ikonu + eylem fiili (Kilitle / Kilidi aç; emoji yok)",
  kBtnAcik.includes('aria-pressed="false"') && kBtnAcik.includes('class="fa-solid fa-lock-open"') && kBtnAcik.includes(">Kilitle</span></button>") &&
  kBtnKilit.includes('aria-pressed="true"') && kBtnKilit.includes('class="fa-solid fa-lock"') && kBtnKilit.includes(">Kilidi aç</span></button>") &&
  !kBtnAcik.includes("🔒") && !kBtnAcik.includes("🔓") && !kBtnAcik.includes("Kilit Açık") &&
  !appKaynak.includes("🔒 Kilitli") && !appKaynak.includes("🔓 Kilit Açık"));
const notAcik = cizelgeKilitNotHTML();
ui.cizelgeKilitli = true;
const notKilit = cizelgeKilitNotHTML();
ui.cizelgeKilitli = false;
t("kilit notu: localStorage + neden kilitli tek cümle (kilitli/açık) — üç ızgarada görünür",
  notKilit.includes("Kilitli:") && notKilit.includes("localStorage") && notKilit.includes("kapalı") &&
  notAcik.includes("Kilit açık:") && notAcik.includes("localStorage") &&
  (notKilit.replace(/<[^>]*>/g, "").match(/\./g) || []).length === 1 &&
  gi.includes('data-cizelge-kilit-not="1"') && hi.includes('data-cizelge-kilit-not="1"') && appKaynak.includes("cizelgeKilitNotHTML()"));

/* ---------- 5) Sticky thead + kaydırma kabı ---------- */
console.log("5) Sticky thead ve kaydırma kabı:");
t("thead sticky CSS: thead th position sticky + top 0 + z-index 3; ilk th z-index 4",
  /table\.ks-gun-grid thead th \{[^}]*position:\s*sticky\s*!important[^}]*top:\s*0\s*!important[^}]*z-index:\s*3\s*!important/.test(html) &&
  /table\.ks-gun-grid thead th:first-child \{[^}]*z-index:\s*4\s*!important/.test(html));
t(".ks-tablo-kaydir kaydırma kabı CSS + üç ızgarada sınıf",
  html.includes(".ks-tablo-kaydir { max-height: 70vh; overflow: auto; -webkit-overflow-scrolling: touch; }") &&
  gi.includes('<div class="ks-tablo-kaydir overflow-x-auto">') && hi.includes('<div class="ks-tablo-kaydir overflow-x-auto">') &&
  bosBlok.includes('<div class="ks-tablo-kaydir overflow-x-auto"><table'));

/* ---------- 6) Kopyala / İndir ---------- */
console.log("6) Kopyala / İndir butonları:");
const kopyaBtn = /<button type="button" data-izgara-kopyala="1" onclick="izgaraKopyala\(this\)" aria-label="Izgarayı görsel olarak panoya kopyala" title="Görseli panoya kopyala"/;
const indirBtn = /<button type="button" data-izgara-indir="1" onclick="izgaraIndir\(this\)" aria-label="Izgarayı PNG olarak indir" title="PNG olarak indir"/;
t("gunlukTablo: Kopyala + İndir butonları (aria-label, type=button)",
  kopyaBtn.test(gi) && indirBtn.test(gi) && (gi.match(/data-izgara-kopyala="1"/g) || []).length === 1 && (gi.match(/data-izgara-indir="1"/g) || []).length === 1);
t("haftalikOgrtTablo: Kopyala + İndir butonları (aria-label, type=button)",
  kopyaBtn.test(hi) && indirBtn.test(hi) && (hi.match(/data-izgara-kopyala="1"/g) || []).length === 1 && (hi.match(/data-izgara-indir="1"/g) || []).length === 1);
t("bosGunTabloHTML kaynağı: Kopyala + İndir butonları (izgaraAksiyonHTML)",
  bosBlok.includes("window.izgaraAksiyonHTML") && appKaynak.includes('data-izgara-kopyala="1"') && appKaynak.includes('data-izgara-indir="1"'));
t("kart kökü data-izgara-kart + data-izgara-tarih (günlük · haftalık · boş)",
  gi.includes('data-izgara-kart="gunluk" data-izgara-tarih="2030-01-07"') &&
  hi.includes('data-izgara-kart="haftalik" data-izgara-tarih="2030-01-07"') &&
  bosBlok.includes("data-izgara-kart=\"bos\" data-izgara-tarih=\"" + String.fromCharCode(39) + " + escY(tarih)"));
t("butonlar klavye erişilebilir: type=button + aria-label (kaynak)",
  (appKaynak.match(/data-izgara-kopyala="1" onclick="izgaraKopyala\(this\)" aria-label="[^"]+"/g) || []).length === 1 &&
  (appKaynak.match(/data-izgara-indir="1" onclick="izgaraIndir\(this\)" aria-label="[^"]+"/g) || []).length === 1 &&
  (appKaynak.match(/data-izgara-kopyala="1"[^>]*type=/g) || []).length === 0);

/* ---------- Mock PNG / pano / toast ---------- */
let toastSon = "";
reg.toastAlan = reg.toastAlan || yeniEl("toastAlan");
reg.toastAlan.querySelectorAll = () => [];
reg.toastAlan.appendChild = (t2) => { toastSon = (t2 && t2.innerHTML) || ""; };
document.getElementById = (i) => reg[i] || null;

const canvasMock = () => ({ toBlob: (cb) => cb({ type: "image/png", boyut: 8 }), toDataURL: () => "data:image/png;base64,AAAA" });
let h2cCagri = null;
const h2cKur = (davranis) => {
  window.html2canvas = (el, opt) => {
    const kd = el && el.querySelector ? el.querySelector(".ks-tablo-kaydir") : null;
    h2cCagri = { el, opt, maxH: kd ? kd.style.maxHeight : null, ovf: kd ? kd.style.overflow : null, sl: kd ? kd.scrollLeft : null, st: kd ? kd.scrollTop : null };
    return davranis === "hata" ? Promise.reject(new Error("png yok")) : Promise.resolve(canvasMock());
  };
};
const sahteKart = (tur, tarih) => {
  const kaydir = { style: { maxHeight: "70vh", overflow: "auto" }, scrollLeft: 120, scrollTop: 40, querySelector: () => null };
  const kart = {
    nodeType: 1, scrollWidth: 1024, scrollHeight: 640,
    _attrs: { "data-izgara-kart": tur, "data-izgara-tarih": tarih },
    getAttribute(k) { return this._attrs[k] ?? null; },
    querySelector(sel) { return sel === ".ks-tablo-kaydir" ? kaydir : null; },
    parentElement: null
  };
  const btn = { nodeType: 1, getAttribute: () => null, parentElement: kart };
  return { btn, kart, kaydir };
};

t("izgaraDosyaAdi: yks-izgara-<tarih>.png", (() => {
  const fk = sahteKart("gunluk", "2030-01-07");
  return izgaraDosyaAdi(fk.kart) === "yks-izgara-2030-01-07.png";
})());

/* PNG üretimi: hedef kart — kaydırma kabı açılır, scroll sıfır, width = scrollWidth, açık zemin;
   dışlama ignoreElements + onclone ile klona uygulanır, yükseklik klondan ölçülür. */
const fk1 = sahteKart("haftalik", "2030-01-07");
h2cKur("ok");
const pngSonuc = await izgaraPngUret(fk1.btn);
t("PNG: hedef kart (kaydırma kabı açılır, scroll sıfır, width = scrollWidth, açık zemin #ffffff, ignoreElements + onclone)",
  !!pngSonuc && !!pngSonuc.canvas && h2cCagri && h2cCagri.el === fk1.kart &&
  h2cCagri.opt && h2cCagri.opt.width === 1024 && h2cCagri.opt.height === undefined &&
  h2cCagri.opt.backgroundColor === "#ffffff" && h2cCagri.opt.scale === 2 &&
  typeof h2cCagri.opt.ignoreElements === "function" && typeof h2cCagri.opt.onclone === "function" &&
  h2cCagri.maxH === "none" && h2cCagri.ovf === "visible" && h2cCagri.sl === 0 && h2cCagri.st === 0,
  JSON.stringify(h2cCagri));
t("PNG: üretim sonrası kaydırma kabı eski haline döner (maxHeight/overflow/scroll)",
  pngSonuc.dosya === "yks-izgara-2030-01-07.png" && fk1.kaydir.style.maxHeight === "70vh" && fk1.kaydir.style.overflow === "auto" &&
  fk1.kaydir.scrollLeft === 120 && fk1.kaydir.scrollTop === 40);

/* PNG yakalama hedefi: ekranda kalanlar işaretli (data-izgara-yakala-disi), lejant işaretsiz. */
t("PNG hedefi: aksiyon çubuğu + kilit açıklaması + yana kaydırma ipucu + kaydırma gölgesi işaretli, lejant ve tablo işaretsiz (üç ızgara)",
  (gi.match(/data-izgara-yakala-disi="1"/g) || []).length === 4 + (gi.match(/class="ks-hucre-detay-btn" data-izgara-yakala-disi="1"/g) || []).length &&
  (gi.match(/class="ks-hucre-detay-btn" data-izgara-yakala-disi="1"/g) || []).length >= 1 &&
  (hi.match(/data-izgara-yakala-disi="1"/g) || []).length === 4 + (hi.match(/class="ks-hucre-detay-btn" data-izgara-yakala-disi="1"/g) || []).length &&
  (hi.match(/class="ks-hucre-detay-btn" data-izgara-yakala-disi="1"/g) || []).length >= 1 &&
  (bosBlok.match(/data-izgara-yakala-disi="1"/g) || []).length === 3 &&
  gi.includes('<div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div>') &&
  hi.includes('<div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div>') &&
  bosBlok.includes('<div class="ks-tablo-kaydir-golge" aria-hidden="true" data-izgara-yakala-disi="1"></div>') &&
  gi.includes('<div data-izgara-yakala-disi="1" style="display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;flex:0 0 auto;margin-left:auto;">') &&
  hi.includes('<div data-izgara-yakala-disi="1" style="display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;flex:0 0 auto;margin-left:auto;">') &&
  bosBlok.includes('<div data-izgara-yakala-disi="1" style="display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;flex:0 0 auto;margin-left:auto;">') &&
  gi.includes('data-cizelge-kilit-not="1" data-izgara-yakala-disi="1"') &&
  hi.includes('data-cizelge-kilit-not="1" data-izgara-yakala-disi="1"') &&
  gi.includes('data-ks-yana-kaydir="1" data-izgara-yakala-disi="1"') && hi.includes('data-ks-yana-kaydir="1" data-izgara-yakala-disi="1"') &&
  bosBlok.includes('data-ks-yana-kaydir="1" data-izgara-yakala-disi="1"') &&
  !lejant.includes("yakala-disi") && !/data-izgara-altbilgi="1"[^>]*data-izgara-yakala-disi/.test(gi) &&
  !/data-izgara-altbilgi="1"[^>]*data-izgara-yakala-disi/.test(hi) &&
  gi.includes('data-ks-lejant="1"') && hi.includes('data-ks-lejant="1"') && bosBlok.includes("window.ksLejantHTML") &&
  appKaynak.includes('b.setAttribute("data-izgara-yakala-disi", "1")'),
  "gi=" + (gi.match(/data-izgara-yakala-disi="1"/g) || []).length + " hi=" + (hi.match(/data-izgara-yakala-disi="1"/g) || []).length + " bos=" + (bosBlok.match(/data-izgara-yakala-disi="1"/g) || []).length);
const sahteDugum = (attrs) => ({ getAttribute: (k) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null) });
const aksiyonD = sahteDugum({ "data-izgara-yakala-disi": "1" });
const kilitD = sahteDugum({ "data-izgara-yakala-disi": "1" });
const ipucuD = sahteDugum({ "data-izgara-yakala-disi": "1" });
const golgeD = sahteDugum({ "class": "ks-tablo-kaydir-golge", "aria-hidden": "true", "data-izgara-yakala-disi": "1" });
const lejantD = sahteDugum({ "data-ks-lejant": "1" });
const tabloD = sahteDugum({ "class": "ks-gun-grid" });
t("PNG ignoreElements: aksiyon çubuğu + kilit açıklaması + ipucu + kaydırma gölgesi dışlanır; lejant ve tablo dahil edilir",
  h2cCagri.opt.ignoreElements(aksiyonD) === true && h2cCagri.opt.ignoreElements(kilitD) === true &&
  h2cCagri.opt.ignoreElements(ipucuD) === true && h2cCagri.opt.ignoreElements(golgeD) === true &&
  h2cCagri.opt.ignoreElements(lejantD) === false && h2cCagri.opt.ignoreElements(tabloD) === false &&
  izgaraPngYakalaDisiMi(aksiyonD) === true && izgaraPngYakalaDisiMi(golgeD) === true && izgaraPngYakalaDisiMi(lejantD) === false);
const klondaSilinen = [];
const klonDugum = (ad) => ({ ad, parentNode: { removeChild: (x) => klondaSilinen.push(x.ad) } });
const klonKart = { style: {}, querySelectorAll: (sel) => sel === '[data-izgara-yakala-disi="1"]' ? [klonDugum("aksiyon"), klonDugum("kilit"), klonDugum("ipucu"), klonDugum("golge")] : [] };
h2cCagri.opt.onclone({}, klonKart);
t("PNG onclone: klonda dışlanan düğümler kaldırılır + kart yakalama genişliğine açılır (kenarlık kırpılmaz)",
  klondaSilinen.length === 4 && klondaSilinen.join(",") === "aksiyon,kilit,ipucu,golge" &&
  klonKart.style.width === "1024px" && klonKart.style.overflow === "visible" &&
  izgaraPngKlonTemizle({}, null, 1024) === undefined);

/* Kopyala — Clipboard API */
let panoyaYazilan = null;
globalThis.ClipboardItem = class { constructor(obj) { this.obj = obj; } };
navigator.clipboard = { write: (arr) => { panoyaYazilan = arr; return Promise.resolve(); } };
const fk2 = sahteKart("gunluk", "2030-01-07");
h2cKur("ok");
toastSon = "";
izgaraKopyala(fk2.btn);
await bekle(20);
t("Kopyala: PNG panoya yazılır (Clipboard API) + toast \"Görsel panoya kopyalandı\"",
  Array.isArray(panoyaYazilan) && panoyaYazilan.length === 1 && panoyaYazilan[0] instanceof ClipboardItem &&
  !!panoyaYazilan[0].obj["image/png"] && toastSon.includes("Görsel panoya kopyalandı"));

/* Kopyala yedeği — Clipboard API yokken execCommand("copy") */
let execSay = 0;
navigator.clipboard = undefined;
globalThis.ClipboardItem = undefined;
document.execCommand = () => { execSay++; return true; };
const fk3 = sahteKart("bos", "2030-01-07");
h2cKur("ok");
toastSon = "";
izgaraKopyala(fk3.btn);
await bekle(20);
t("Kopyala yedeği: Clipboard API yokken execCommand(\"copy\") + toast başarı",
  execSay === 1 && toastSon.includes("Görsel panoya kopyalandı"));

/* İndir */
const fk4 = sahteKart("gunluk", "2030-01-07");
h2cKur("ok");
toastSon = "";
izgaraIndir(fk4.btn);
await bekle(20);
const indirilenA = created.filter((x) => x.download).pop();
t("İndir: yks-izgara-<tarih>.png indirilir (a.download + click) + toast",
  !!indirilenA && indirilenA.download === "yks-izgara-2030-01-07.png" && indirilenA.href === "data:image/png;base64,AAAA" &&
  toastSon.includes("Görsel indirildi"));

/* İndir hata */
const fk5 = sahteKart("gunluk", "2030-01-07");
h2cKur("hata");
toastSon = "";
izgaraIndir(fk5.btn);
await bekle(20);
t("İndir hata: PNG üretilemezse hata toast + kaydırma kabı geri yüklenir",
  toastSon.includes("Görsel oluşturulamadı") && fk5.kaydir.style.maxHeight === "70vh" && fk5.kaydir.style.overflow === "auto");

/* Kopyala hata — panoya yazılamazsa */
const fk6 = sahteKart("gunluk", "2030-01-07");
navigator.clipboard = { write: () => Promise.reject(new Error("izin yok")) };
document.execCommand = () => false;
globalThis.ClipboardItem = class { constructor(obj) { this.obj = obj; } };
h2cKur("ok");
toastSon = "";
izgaraKopyala(fk6.btn);
await bekle(20);
t("Kopyala hata: panoya yazılamazsa hata toast",
  toastSon.includes("Görsel panoya kopyalanamadı") && fk6.kaydir.style.maxHeight === "70vh");

/* ---------- 7) Üç kopya + damga + kayıt ---------- */
console.log("7) Üç kopya, damga ve kayıt:");
const esit = (a, b) => readFileSync(a, "utf8") === readFileSync(b, "utf8");
const sha16 = (f) => createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 16);
const app16 = sha16("app.js"), tak16 = sha16("takip-sistem.js");
const idxKopya = ["index.html", "public/index.html", "isolate/index.html"].map((f) => readFileSync(f, "utf8"));
t("üç kopya (app.js + takip-sistem.js + index.html) byte-birebir ve güncel damga + KS-GRID-HIZALA",
  esit("app.js", "public/app.js") && esit("app.js", "isolate/app.js") &&
  esit("takip-sistem.js", "public/takip-sistem.js") && esit("takip-sistem.js", "isolate/takip-sistem.js") &&
  esit("index.html", "public/index.html") && esit("index.html", "isolate/index.html") &&
  idxKopya.every((x) => x.includes("KS-GRID-HIZALA") && x.includes('src="app.js?v=' + app16 + '"') && x.includes('src="takip-sistem.js?v=' + tak16 + '"')));
t("bu süit test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-gun-izgara-hizalama\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
