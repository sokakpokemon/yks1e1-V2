let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 25) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-risk-radari.mjs kosan=" + __kosan + " beklenen=25"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-risk-radari.mjs:" + __kosan + ":25"); } });
/* ks-risk-radari.mjs — RİSK RADARI süiti.
   Kapsam: üç kural (devamsızlık · ödev · net düşüşü) · 4 haftalık pencere ·
   boş durum kartı · renkli rozetler · Detay/Mesaj butonları · riske özel mesaj
   metni (riskMesaji) · açılış toast'ı (tek kez). */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
const reg = {};
const toastlar = [];
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(x) { this._s.add(x); }, remove(x) { this._s.delete(x); }, toggle() {}, contains(x) { return this._s.has(x); } },
    appendChild(c) { if (id === "toastAlan") toastlar.push(c); }, remove() {}, click() {}, focus() {}, scrollIntoView() {},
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
global.Chart.defaults = {};

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-risk-radari — Risk Radarı ===");

function ac() {
  return new Function(scripts + "\nreturn { DB, ui, LS_KEY, riskRadarHesapla, riskRadarHTML, riskRadarToast, renderOzet, aktifDonemId, todayKey, addDaysKey, waUrl, waLink, riskMesaji, riskliMesajMetni, riskMesajGonder, ogrenciMesajMetni, riskSinifSec, riskSinifListesi, riskSirali };\n")();
}

let api;
try { api = ac(); } catch (e) { console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1); }
const W = global.window;
const DB = api.DB;
const D = api.aktifDonemId();
const bugun = api.todayKey();
const gun = (n) => api.addDaysKey(bugun, -n);

DB.ogrenciler = [
  { id: "o1", ad: "Ali Vural", sinif: "12-A" },
  { id: "o2", ad: "Buse Kaya", sinif: "12-A" },
  { id: "o3", ad: "Cem Demir", sinif: "11-B" },
  { id: "o4", ad: "Deniz Ak", sinif: "11-B" }
];
function sifirla() {
  DB.dersler = [];
  DB.denemeler = [];
  store[api.LS_KEY] = JSON.stringify({ odevler: [] });
}

t("boot hatasız ve riskRadarHesapla tek kaynak olarak dışa açık", typeof W.riskRadarHesapla === "function" && typeof W.__riskliOgrencileriHesapla === "function");

/* ---- Boş durum ---- */
sifirla();
const bos = api.riskRadarHesapla();
const bosKart = api.riskRadarHTML(bos);
t("Risk: veri yokken liste boş", Array.isArray(bos) && bos.length === 0);
t("Boş kart: yeşil tik + \"Harika! Şu an risk altında öğrenci yok.\"",
  bosKart.includes('id="riskRadarKart"') && bosKart.includes("fa-check") && bosKart.includes("Harika! Şu an risk altında öğrenci yok."));
t("Kart başlığı: 🚨 Risk Radarı ve 4 haftalık kapsam yazar",
  bosKart.includes("🚨") && bosKart.includes("Risk Radarı") && bosKart.includes("Son 4 hafta"));

/* ---- 1) Devamsızlık ---- */
sifirla();
DB.dersler = [
  { id: "d1", ogrenciId: "o1", ogrenciAd: "Ali Vural", dersId: "mat", tarih: gun(3), durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "d2", ogrenciId: "o1", ogrenciAd: "Ali Vural", dersId: "mat", tarih: gun(9), durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "d3", ogrenciId: "o2", ogrenciAd: "Buse Kaya", dersId: "mat", tarih: gun(4), durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "d4", ogrenciId: "o4", ogrenciAd: "Deniz Ak", dersId: "mat", tarih: gun(35), durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "d5", ogrenciId: "o4", ogrenciAd: "Deniz Ak", dersId: "mat", tarih: gun(40), durum: "iptal", katilimDurumu: "katilmadi", donemId: D }
];
let liste = api.riskRadarHesapla();
let ali = liste.filter((r) => r.ogrenciId === "o1")[0];
t("Devamsızlık: son 4 haftada 2 gelmedi → riskli + kırmızı 'Devamsızlık' rozeti",
  !!ali && ali.nedenler.some((n) => n.kod === "devamsizlik") && api.riskRadarHTML(liste).includes(">Devamsızlık</span>"));
t("Devamsızlık: tek gelmedi risk saymaz", !liste.some((r) => r.ogrenciId === "o2"));
t("Devamsızlık: 4 haftadan eski kayıtlar pencere dışında", !liste.some((r) => r.ogrenciId === "o4"));

/* ---- 2) Ödev ---- */
sifirla();
store[api.LS_KEY] = JSON.stringify({ odevler: [
  { id: "od1", ders: "Mat", konu: "T1", olusturmaTarihi: gun(2), teslimTarihi: gun(-2), durumlar: { o2: "yapmadi" } },
  { id: "od2", ders: "Mat", konu: "T2", olusturmaTarihi: gun(5), teslimTarihi: gun(-1), durumlar: { o2: "eksik" } },
  { id: "od3", ders: "Fiz", konu: "K1", olusturmaTarihi: gun(1), teslimTarihi: gun(1), durumlar: { o3: "yapmadi" } },
  { id: "od4", ders: "Fiz", konu: "K2", olusturmaTarihi: gun(3), teslimTarihi: gun(1), durumlar: { o3: "bekliyor" } },
  { id: "od5", ders: "Kim", konu: "E1", olusturmaTarihi: gun(45), teslimTarihi: gun(40), durumlar: { o4: "yapmadi" } },
  { id: "od6", ders: "Kim", konu: "E2", olusturmaTarihi: gun(50), teslimTarihi: gun(44), durumlar: { o4: "yapmadi" } }
] });
liste = api.riskRadarHesapla();
const buse = liste.filter((r) => r.ogrenciId === "o2")[0];
const cem = liste.filter((r) => r.ogrenciId === "o3")[0];
t("Ödev: 2 'Yapılmadı/Eksik' → riskli + turuncu 'Ödev Eksik' rozeti",
  !!buse && buse.nedenler.some((n) => n.kod === "odev") && api.riskRadarHTML([buse]).includes(">Ödev Eksik</span>"));
t("Ödev: teslimi geçmiş 'Verildi' + 1 yapılmadı → riskli (2 sorun)", !!cem && cem.nedenler.some((n) => n.kod === "odev"));
t("Ödev: pencere dışındaki eski yapılmayanlar risk saymaz", !liste.some((r) => r.ogrenciId === "o4"));

/* ---- 3) Deneme düşüşü ---- */
sifirla();
DB.denemeler = [
  { id: "n1", ogrenciId: "o3", tur: "tyt", tarih: gun(12), toplamNet: 92 },
  { id: "n2", ogrenciId: "o3", tur: "tyt", tarih: gun(4), toplamNet: 80 },
  { id: "n3", ogrenciId: "o4", tur: "tyt", tarih: gun(3), toplamNet: 85 },
  { id: "n4", ogrenciId: "o4", tur: "tyt", tarih: gun(10), toplamNet: 70 },
  { id: "n5", ogrenciId: "o1", tur: "tyt", tarih: gun(6), toplamNet: 90 },
  { id: "n6", ogrenciId: "o1", tur: "ayt", tarih: gun(2), toplamNet: 20 }
];
liste = api.riskRadarHesapla();
const cemNet = liste.filter((r) => r.ogrenciId === "o3")[0];
t("Net: 92 → 80 düşüşü → riskli + mavi 'Net Düşüşü' rozeti (düşüş 12)",
  !!cemNet && cemNet.nedenler.some((n) => n.kod === "net" && n.detay.indexOf("önceki 92") >= 0) && api.riskRadarHTML([cemNet]).includes(">Net Düşüşü</span>"));
t("Net: 70 → 85 artışı risk saymaz", !liste.some((r) => r.ogrenciId === "o4"));
t("Net: farklı tür (TYT 90 / AYT 20) karşılaştırılmaz", !liste.some((r) => r.ogrenciId === "o1"));

/* ---- Çoklu neden + aksiyon butonları ---- */
sifirla();
DB.dersler = [
  { id: "x1", ogrenciId: "o2", ogrenciAd: "Buse Kaya", dersId: "mat", tarih: gun(2), durum: "iptal", katilimDurumu: "katilmadi", donemId: D },
  { id: "x2", ogrenciId: "o2", ogrenciAd: "Buse Kaya", dersId: "mat", tarih: gun(7), durum: "iptal", katilimDurumu: "katilmadi", donemId: D }
];
store[api.LS_KEY] = JSON.stringify({ odevler: [
  { id: "y1", olusturmaTarihi: gun(1), teslimTarihi: gun(-1), durumlar: { o2: "yapmadi" } },
  { id: "y2", olusturmaTarihi: gun(3), teslimTarihi: gun(-1), durumlar: { o2: "yapmadi" } }
] });
DB.denemeler = [
  { id: "z1", ogrenciId: "o2", tur: "ayt", tarih: gun(8), toplamNet: 40 },
  { id: "z2", ogrenciId: "o2", tur: "ayt", tarih: gun(1), toplamNet: 33 }
];
liste = api.riskRadarHesapla();
const coklu = liste.filter((r) => r.ogrenciId === "o2")[0];
const cokluHTML = api.riskRadarHTML([coklu]);
t("Üç kural birlikte: aynı öğrencide 3 rozet", !!coklu && coklu.nedenler.length === 3 && ["Devamsızlık", "Ödev Eksik", "Net Düşüşü"].every((et) => (cokluHTML.match(new RegExp(">" + et + "</span>", "g")) || []).length === 1));
t("Aksiyon: 'Detay' ogrenciDetayAc + 'Mesaj' risk mesajı gönderir (doğru id)",
  cokluHTML.includes("ogrenciDetayAc('o2')") && cokluHTML.includes("riskMesajGonder('o2')") && cokluHTML.includes(">Detay<") && cokluHTML.includes(">Mesaj<"));
const ornekMetin = "Merhaba Buse, yarın 15:30 dersin var.";
t("Mesaj: waGonder → waMesajAc → cihaza göre WhatsApp URL (telefon 905321234567 + metin encode)",
  api.waUrl(ornekMetin, "0532 123 45 67") === "https://wa.me/905321234567?text=" + encodeURIComponent(ornekMetin) &&
  api.waLink(ornekMetin, "0532 123 45 67", false) === "https://web.whatsapp.com/send?phone=905321234567&text=" + encodeURIComponent(ornekMetin) &&
  /waMesajAc\(metin, a\.telefon\)/.test(appSrc));

/* ---- Riske özel mesaj metni (riskMesaji) ---- */
t("Mesaj metni: tek nedenli cümle tam beklenen metin",
  api.riskMesaji("Ali Vural", ali.nedenler) === "Merhaba Ali Vural, son 4 haftada 2 derse gelmedin. Birlikte bir plan yapalım.",
  api.riskMesaji("Ali Vural", ali.nedenler));
t("Mesaj metni: çoklu neden '; ' ile ve sabit sırada (devamsızlık → ödev → net)",
  api.riskMesaji("Buse Kaya", coklu.nedenler) === "Merhaba Buse Kaya, son 4 haftada 2 derse gelmedin; 2 ödevin eksik; deneme netin 7 geriledi. Birlikte bir plan yapalım." &&
  api.riskMesaji("Buse Kaya", [coklu.nedenler[2], coklu.nedenler[1], coklu.nedenler[0]]) === api.riskMesaji("Buse Kaya", coklu.nedenler),
  api.riskMesaji("Buse Kaya", coklu.nedenler));
api.ui.waGun = "tumu";
DB.dersler = DB.dersler.concat([{ id: "m1", ogrenciId: "o1", ogrenciAd: "Ali Vural", dersId: "mat", tarih: bugun, durum: "planlandi", donemId: D }]);
const aliasMesaj = api.ogrenciMesajMetni("o1");
t("Mesaj metni: risksiz öğrencide mesaj hâlâ ogrenciMesajMetni",
  !!aliasMesaj && api.riskliMesajMetni("o1") === aliasMesaj && aliasMesaj.indexOf("son 4 haftada") < 0,
  JSON.stringify(String(aliasMesaj).slice(0, 60)));

/* ---- Risk UX: son mesaj rozeti · sınıf filtresi · sıralama ---- */
const ikiRiskli = [
  { ogrenciId: "o3", ad: "Cem Demir", sinif: "11-B", nedenler: [{ kod: "devamsizlik", sayi: 2 }] },
  { ogrenciId: "o2", ad: "Buse Kaya", sinif: "12-A", nedenler: [{ kod: "devamsizlik", sayi: 2 }, { kod: "odev", sayi: 2 }, { kod: "net", fark: 7 }] }
];
store["yksOto_waGunluk_v1"] = JSON.stringify([{ ogrenciId: "o2", tarih: bugun }]);
const uxHTML = api.riskRadarHTML(ikiRiskli);
t("Risk satırı: son mesaj tarihi rozeti waGunluk'tan gelir (Son: GG.AA.YYYY)",
  uxHTML.includes("Son: " + bugun.slice(8, 10) + "." + bugun.slice(5, 7) + "." + bugun.slice(0, 4)),
  bugun);
api.riskSinifSec("11-B");
const filtreHTML = api.riskRadarHTML(ikiRiskli);
t("Sınıf filtresi: Tüm sınıflar + sınıf seçenekleri ve seçili sınıfta yalnız o sınıfın satırı",
  uxHTML.includes('id="riskSinifFiltre"') && uxHTML.includes('<option value="12-A">') && uxHTML.includes('<option value="11-B">') &&
  uxHTML.includes('<option value="">Tüm sınıflar</option>') &&
  filtreHTML.includes('data-risk-ogr="o3"') && !filtreHTML.includes('data-risk-ogr="o2"'));
api.riskSinifSec("");
t("Sıralama: en çok risk nedeni olan öğrenci üstte (3 neden > 1 neden)",
  api.riskRadarHTML(ikiRiskli).indexOf('data-risk-ogr="o2"') < api.riskRadarHTML(ikiRiskli).indexOf('data-risk-ogr="o3"'));

/* ---- Toast ---- */
toastlar.length = 0;
api.riskRadarToast();
const ilkToast = toastlar.filter((x) => x && x.id !== "yok");
const metin = (e) => String(e && e.innerHTML || "");
t("Toast: riskli varken 'Dikkat: 1 öğrenci risk altında!' bir kez gösterilir",
  ilkToast.length === 1 && metin(ilkToast[0]).includes("Dikkat: 1 öğrenci risk altında!"));
api.riskRadarToast();
t("Toast: ikinci çağrı yeni bildirim üretmez (tek kez)", toastlar.length === 1);

/* ---- Kart renderOzet içinde ---- */
api.renderOzet();
t("Bakış panosu: Risk Radarı kartı renderOzet çıktısında",
  String(reg["ozetBolum"].innerHTML).includes("riskRadarKart") && String(reg["ozetBolum"].innerHTML).includes("Risk Radarı"));

console.log(fail ? "BAŞARISIZ" : "HEPSİ GEÇTİ");
process.exit(fail);
