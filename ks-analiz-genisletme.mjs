let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 25) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-analiz-genisletme.mjs kosan=" + __kosan + " beklenen=25"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-analiz-genisletme.mjs:" + __kosan + ":25"); } });
/* ks-analiz-genisletme.mjs — ANALIZ-GENISLETME süiti
   Kapsam: Detaylı Analiz'in yeni bölümleri — öğretmen haftalık yük (Pzt–Paz, aktif dönem, iptal hariç),
   sınıf katılım oranı (işaretlenmiş katılım; grup üyesi kendi sınıfında; iptal hariç),
   dönem karşılaştırma (dönem başına ders/yapıldı/ek ders), deneme net trendi (tür başına son 3 / önceki 3),
   boş durumlar, Excel/PDF dışa aktarma, salt-okuma, üç kopya + süit kaydı. */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const scripts = [appKaynak, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open() {} };
const elStub = () => ({ options: [], getContext: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, innerHTML: "", textContent: "", value: "", appendChild() {}, remove() {}, click() {}, scrollIntoView() {}, addEventListener() {}, dataset: {}, querySelectorAll: () => [] });
const ids = { analizBolum: elStub() };
global.document = {
  getElementById: (id) => { if (ids[id]) return ids[id]; return elStub(); },
  addEventListener() {}, removeEventListener() {},
  createElement: () => elStub(),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll: () => []
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓ " : "  ✗ ") + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const EXPORTS = "{ db: () => DB, ui, renderAnaliz, analizToggle, analizEklentiVerisi, analizEklentiHTML, analizYazdirHTML, analizExcelIndir, analizYazdir, aktifDonemId, bugun: () => todayKey() }";
let api;
try {
  api = new Function(scripts + "\n  return " + EXPORTS + ";\n")();
  t("boot hatasız (analizEklentiVerisi + analizEklentiHTML + analizExcelIndir + analizYazdir)", typeof api.analizEklentiVerisi === "function" && typeof api.analizEklentiHTML === "function" && typeof api.analizExcelIndir === "function" && typeof api.analizYazdir === "function");
} catch (e) {
  console.error(e.stack ? e.stack.split("\n").slice(0, 8).join("\n") : e);
  throw e;
}
const DB = api.db();

/* ---------- Fixture: iki dönem, üç öğrenci, grup dersi, iptal, denemeler ---------- */
const AK = "donem-2026-2027", ESKI = "donem-2025-2026";
const bugun = api.bugun();
function gunKaydir(k, n) { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
DB.donemler = [{ id: AK, ad: "2026/2027", aktif: true }, { id: ESKI, ad: "2025/2026", aktif: false }];
DB.aktifDonemId = AK;
DB.ogrenciler = [
  { id: "o1", ad: "Ali Veli", sinif: "12-A", numara: "001", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o2", ad: "Ayşe Demir", sinif: "12-B", numara: "002", tel: "", veliTel: "", anneTel: "", babaTel: "" },
  { id: "o3", ad: "Can Üç", sinif: "12-A", numara: "003", tel: "", veliTel: "", anneTel: "", babaTel: "" }
];
DB.ogretmenler = [{ id: "t1", ad: "Mat Hoca", brans: "mat", avail: { sinif: {}, musait: [] } }, { id: "t2", ad: "Fiz Hoca", brans: "fiz", avail: { sinif: {}, musait: [] } }];
function ders(id, oid, tid, tarih, ek) {
  const x = { id: id, ogrenciId: oid, ogrenciAd: (DB.ogrenciler.find((o) => o.id === oid) || {}).ad || "", ogretmenId: tid, ogretmenAd: tid === "t1" ? "Mat Hoca" : "Fiz Hoca", dersId: tid === "t1" ? "mat" : "fiz", tarih: tarih, saat: "15:30", durum: "tamamlandi", katilimDurumu: "yapildi", donemId: AK };
  if (ek) Object.assign(x, ek);
  return x;
}
DB.dersler = [
  ders("l1", "o1", "t1", bugun),                                                        /* bu hafta · 12-A · yapıldı */
  ders("l2", "o2", "t2", bugun),                                                        /* bu hafta · 12-B · yapıldı */
  ders("l3", "o3", "t1", bugun, { durum: "iptal", katilimDurumu: "katilmadi" }),       /* iptal → hiçbir sayıma girmez */
  ders("l4", "o1", "t1", gunKaydir(bugun, -14)),                                       /* geçen hafta · 12-A · yapıldı */
  ders("l5", "o2", "t2", gunKaydir(bugun, -14), { katilimDurumu: "katilmadi" }),       /* geçen hafta · 12-B · gelmedi */
  ders("l6", "o1", "t1", bugun, { donemId: ESKI }),                                    /* eski dönem · aktif analizde yok */
  ders("l7", "o1", "t2", bugun, { ogrenciIds: ["o2"] })                                /* grup dersi: o1 + o2, t2 */
];
DB.ekDersler = [
  { id: "ek1", ogretmenAd: "Mat Hoca", donemId: AK, durum: "planlandi" },
  { id: "ek2", ogretmenAd: "Mat Hoca", donemId: AK, durum: "iptal" },
  { id: "ek3", ogretmenAd: "Mat Hoca", donemId: ESKI, durum: "planlandi" }
];
DB.denemeler = [
  { id: "n4", tarih: "2026-12-04", tur: "tyt", toplamNet: 50, ogrenciId: "o1" },
  { id: "n1", tarih: "2026-11-01", tur: "tyt", toplamNet: 40, ogrenciId: "o1" },
  { id: "n3", tarih: "2026-11-20", tur: "tyt", toplamNet: 48, ogrenciId: "o1" },
  { id: "n2", tarih: "2026-11-10", tur: "tyt", toplamNet: 44, ogrenciId: "o1" },
  { id: "n5", tarih: "2026-12-10", tur: "tyt", toplamNet: 54, ogrenciId: "o1" },
  { id: "n6", tarih: "2026-12-20", tur: "tyt", toplamNet: 58, ogrenciId: "o1" },
  { id: "a1", tarih: "2026-11-15", tur: "ayt", toplamNet: 20, ogrenciId: "o1" },
  { id: "a2", tarih: "2026-12-15", tur: "ayt", toplamNet: 30, ogrenciId: "o1" }
];

const v = api.analizEklentiVerisi();

console.log("1) Öğretmen haftalık yük:");
t("bu hafta (Pzt–Paz): Fiz Hoca 2 ders (grup dersi tek kayıt), Mat Hoca 1 ders (iptal l3 hariç)", v.ogrtHafta.length === 2 && v.ogrtHafta[0].ad === "Fiz Hoca" && v.ogrtHafta[0].ders === 2 && v.ogrtHafta[1].ad === "Mat Hoca" && v.ogrtHafta[1].ders === 1, JSON.stringify(v.ogrtHafta));
t("hafta aralığı bugünü kapsar (bas ≤ bugun ≤ bit)", v.haftaBas <= bugun && bugun <= v.haftaBit && v.haftaBit === gunKaydir(v.haftaBas, 6));

console.log("2) Sınıf katılım oranı:");
const sA = v.sinifKatilim.find((x) => x.sinif === "12-A"), sB = v.sinifKatilim.find((x) => x.sinif === "12-B");
t("12-A: %100 · 3/3 (l1 + l4 + grup l7; iptal l3 sayılmaz)", !!sA && sA.oran === 100 && sA.yapildi === 3 && sA.katilmadi === 0, JSON.stringify(sA));
t("12-B: %67 · 2/3 (l2 + grup l7 yapıldı, l5 gelmedi)", !!sB && sB.oran === 67 && sB.yapildi === 2 && sB.katilmadi === 1 && sB.toplam === 3, JSON.stringify(sB));
t("sınıflar orana göre azalan sıralı (12-A önce)", v.sinifKatilim[0].sinif === "12-A" && v.sinifKatilim[1].sinif === "12-B");

console.log("3) Dönem karşılaştırma:");
t("iki dönem satırı: aktif 2026/2027 (5 ders, 4 yapıldı, 1 ek ders) ve 2025/2026 (1 ders, 1 yapıldı, 1 ek ders)", (() => {
  const a = v.donemSatir.find((x) => x.id === AK), e = v.donemSatir.find((x) => x.id === ESKI);
  return v.donemSatir.length === 2 && a && e && a.aktif === true && a.ders === 5 && a.tamam === 4 && a.ek === 1 && e.aktif === false && e.ders === 1 && e.tamam === 1 && e.ek === 1;
})(), JSON.stringify(v.donemSatir));

console.log("4) Deneme net trendi:");
const tyt = v.netTrend.find((x) => x.tur === "tyt"), ayt = v.netTrend.find((x) => x.tur === "ayt");
t("Tür sırası TYT → AYT", v.netTrend.length === 2 && v.netTrend[0].tur === "tyt" && v.netTrend[1].tur === "ayt");
t("TYT: 6 deneme · son 3 ortalama 54 · önceki 3 ortalama 44 · fark +10", !!tyt && tyt.adet === 6 && tyt.son === 54 && tyt.onceki === 44 && tyt.fark === 10, JSON.stringify(tyt));
t("AYT: 2 deneme · son 3 ortalama 25 · önceki yok (fark null)", !!ayt && ayt.adet === 2 && ayt.son === 25 && ayt.onceki === null && ayt.fark === null, JSON.stringify(ayt));

console.log("5) Detaylı Analiz HTML:");
api.ui.filtre = "hafta"; api.ui.katla.analiz = true; api.ui.analizAcik = true;
api.renderAnaliz();
const h = ids.analizBolum.innerHTML;
t("eski bölümler korunur (En çok ders alan/veren + Ek Ders kategorisi)", h.includes("En çok ders alan öğrenciler") && h.includes("En çok ders veren öğretmenler") && h.includes("Ek Ders kategorisi"));
t("yeni dört bölüm başlığı + Excel/PDF butonları var", ["Öğretmen haftalık yük", "Sınıf katılım oranı", "Dönem karşılaştırma", "Deneme net trendi"].every((b) => h.includes(b)) && h.includes('id="analizExcelBtn"') && h.includes('onclick="analizExcelIndir()"') && h.includes('id="analizPdfBtn"') && h.includes('onclick="analizYazdir()"'));
t("değerler HTML'de: 2 ders · 2 saat · %67 · 2/3 · (aktif) · +10 net", h.includes("2 ders · 2 saat") && h.includes("%67 · 2/3") && h.includes("(aktif)") && h.includes("+10 net") && h.includes("54 net"));
t("HTML'de NaN ve undefined YOK", !/\bNaN\b/.test(h) && !/\bundefined\b/.test(h));
t("salt-okuma: renderAnaliz + analizEklentiVerisi + analizYazdirHTML DB'yi değiştirmez", (() => { const once = JSON.stringify(DB); api.renderAnaliz(); api.analizEklentiVerisi(); api.analizYazdirHTML(); return JSON.stringify(DB) === once; })());

console.log("6) Boş durumlar:");
const yedek = { dersler: DB.dersler, ekDersler: DB.ekDersler, denemeler: DB.denemeler, donemler: DB.donemler };
DB.dersler = []; DB.ekDersler = []; DB.denemeler = []; DB.donemler = [{ id: AK, ad: "2026/2027", aktif: true }];
let bosHata = null, bosH = "";
try { api.renderAnaliz(); bosH = ids.analizBolum.innerHTML; } catch (e) { bosHata = e; }
t("boş veri: çökme yok · dört boş mesaj görünür", bosHata === null && bosH.includes("Bu hafta (Pzt–Paz) ders kaydı yok.") && bosH.includes("Bu dönemde işaretlenmiş katılım yok.") && bosH.includes("Karşılaştırma için kayıtlı ikinci dönem yok.") && bosH.includes("Deneme kaydı yok."), bosHata && bosHata.message);
t("boş veri HTML'de NaN/undefined YOK", !/\bNaN\b/.test(bosH) && !/\bundefined\b/.test(bosH));
DB.dersler = yedek.dersler; DB.ekDersler = yedek.ekDersler; DB.denemeler = yedek.denemeler; DB.donemler = yedek.donemler;

console.log("7) Dışa aktarma:");
const pdfHTML = api.analizYazdirHTML();
t("analizYazdirHTML: dört bölüm + değerler (Fiz Hoca, %67, +10) + NaN yok", pdfHTML.includes("Detaylı Analiz") && ["Öğretmen haftalık yük", "Sınıf katılım oranı", "Dönem karşılaştırma", "Deneme net trendi"].every((b) => pdfHTML.includes(b)) && pdfHTML.includes("Fiz Hoca") && pdfHTML.includes("%67") && pdfHTML.includes("+10") && !/\bNaN\b/.test(pdfHTML));
let excelSon = null;
globalThis.XLSX = {
  utils: {
    book_new: () => ({ SheetNames: [], Sheets: {} }),
    aoa_to_sheet: (rows) => ({ rows: rows }),
    book_append_sheet: (wb, ws, ad) => { wb.SheetNames.push(ad); wb.Sheets[ad] = ws; }
  },
  writeFile: (wb, ad) => { excelSon = { wb: wb, ad: ad }; }
};
api.analizExcelIndir();
t("Excel: 4 sayfa (Öğretmen Haftalık Yük · Sınıf Katılım Oranı · Dönem Karşılaştırma · Deneme Net Trendi)", !!excelSon && excelSon.wb.SheetNames.join("|") === "Öğretmen Haftalık Yük|Sınıf Katılım Oranı|Dönem Karşılaştırma|Deneme Net Trendi");
t("Excel: dosya adı şeması + sayfa içeriği (Fiz Hoca, 2; 12-B, 67)", !!excelSon && /^yks-detayli-analiz-donem-2026-2027-\d{4}-\d{2}-\d{2}\.xlsx$/.test(excelSon.ad) && JSON.stringify(excelSon.wb.Sheets["Öğretmen Haftalık Yük"].rows).includes("Fiz Hoca") && JSON.stringify(excelSon.wb.Sheets["Sınıf Katılım Oranı"].rows).includes("12-B") && JSON.stringify(excelSon.wb.Sheets["Sınıf Katılım Oranı"].rows).includes("67"));
let pdfYaz = "", pdfPrint = false;
const gercekOpen = global.window.open;
global.window.open = () => ({ document: { open() {}, write(s) { pdfYaz += s; }, close() {} }, focus() {}, print() { pdfPrint = true; } });
api.analizYazdir();
global.window.open = gercekOpen;
t("analizYazdir: yazdırma penceresine Detaylı Analiz HTML'i yazılır ve print() çağrılır", pdfPrint === true && pdfYaz.includes("Detaylı Analiz") && pdfYaz.includes("Fiz Hoca") && pdfYaz.includes("@page"));

console.log("8) Bütünlük ve kayıt:");
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
t("üç kopya byte-birebir (kök = public = isolate)", sha("app.js") === sha("public/app.js") && sha("app.js") === sha("isolate/app.js"));
const appSha = sha("app.js").slice(0, 16);
t("üç index.html app.js damgası = SHA16", ["index.html", "public/index.html", "isolate/index.html"].every((f) => readFileSync(f, "utf8").includes("app.js?v=" + appSha)));
t("ANALIZ-GENISLETME işareti app.js'te tam 1 kez", (appKaynak.match(/ANALIZ-GENISLETME/g) || []).length === 1);
t("ks-analiz-genisletme.mjs test.mjs'te tam 1 kez", (readFileSync("test.mjs", "utf8").match(/ks-analiz-genisletme\.mjs/g) || []).length === 1);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
