let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 40) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-odev-kitap-rapor.mjs kosan=" + __kosan + " beklenen=40"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-odev-kitap-rapor.mjs:" + __kosan + ":40"); } });
/* ks-odev-kitap-rapor.mjs — ÖDEV (çoklu sınıf + WhatsApp + tür/kitap + durum) ve ÖZEL RAPOR regresyon süiti.
   Kapsam: çoklu sınıf seçimi · ödev türü + kitap alanları · durum etiketleri/özeti ·
   tek tıkla işaretleme · wa.me tabanlı WhatsApp bildirimi (API yok) · Özel Rapor sekmesi ·
   dört veri türünün tek CSV'de birleşmesi · üç index.html kopyası · süit kaydı. */
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const takipSrc = readFileSync("takip-sistem.js", "utf8");
const scripts = [appSrc, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" } };
const reg = {};
const el = (id) => {
  const e = {
    id, textContent: "", value: "", checked: false, style: {}, dataset: {}, options: [], files: null,
    classList: { _s: new Set(), add(...c) { c.forEach(x => this._s.add(x)); }, remove(...c) { c.forEach(x => this._s.delete(x)); }, toggle() {}, contains(c) { return this._s.has(c); } },
    appendChild() {}, remove() {}, click() {}, focus() {}, scrollIntoView() {},
    addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [], getContext: () => null,
    getAttribute: () => null, setAttribute() {}, innerHTML: ""
  };
  reg[id] = e;
  return e;
};
for (const m of html.matchAll(/id="([^"]+)"/g)) el(m[1]);
/* index.html IIFE'si .takip-alt-btn listesi boşsa erken döner → sahte bir düğüm döndürülür. */
const sahteDugum = () => [el("sahte" + Math.random())];
global.document = {
  getElementById: (i) => reg[i] || null,
  addEventListener() {}, removeEventListener() {},
  createElement: () => el("anon" + Math.random()),
  body: { appendChild() {}, removeChild() {} },
  querySelectorAll: sahteDugum
};
global.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
global.Chart = function () { this.destroy = () => {}; };

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

console.log("=== ks-odev-kitap-rapor — Ödev + Kitap Kontrolü + Özel Rapor ===");

let api;
try {
  api = new Function(scripts + "\nreturn { DB, odevDurumEtiketi, ogrenciOdevKayitlari, ogrenciDetayIcerikHTML, gecikenOdevSayisi };\n")();
} catch (e) {
  console.log("  ✗ boot hatasız → " + e.message); fail = 1; process.exit(1);
}
const W = global.window;
t("boot hatasız (app.js + index.html)", typeof W.__odDurumEtiket === "function");

/* ---- 1) Çoklu sınıf seçimi ---- */
const ekranSrc = html;
t("Sınıfa Ödev: tekli sınıf <select> KALDIRILDI", !html.includes('id="__odSinif"'));
t("Sınıfa Ödev: çoklu sınıf checkbox listesi var",
  html.includes('id="__odSinifListe"') && html.includes('class="__odSinifKutu"') && html.includes('type="checkbox"'));
t("Seçili sınıflar yalnız işaretli kutulardan okunur",
  /__odSeciliSiniflar = function \(\) \{[\s\S]*?kutular\[i\]\.checked/.test(html));
t("Kaydet: seçilen TÜM sınıfların öğrencilerine atanır",
  /siniflar\.indexOf\(o\.sinif\) >= 0\) odev\.durumlar\[o\.id\] = "bekliyor"/.test(ekranSrc));
t("Kaydet: odev.siniflar dizisi + sinif etiketi saklanır",
  /sinif: siniflar\.join\(", "\), siniflar: siniflar/.test(ekranSrc));
t("Kaydet: sınıf seçilmezse uyarı (atama yok)", /if \(!siniflar\.length\)/.test(ekranSrc));

/* ---- 2) Ödev türü + kitap alanları ---- */
t("Ödev Türü alanı: Standart Ödev + Kitap Kontrolü",
  html.includes('id="__odTur"') && html.includes("Standart Ödev") && html.includes("Kitap Kontrolü"));
t("Kitap Kontrolü: Kitap Adı + Çözülen Sayfa/Soru alanları",
  html.includes('id="__odKitapAdi"') && html.includes('id="__odKitapSayfa"') && html.includes("Çözülen Sayfa / Soru Sayısı"));
t("Kitap alanları tür seçilince açılır (__odTurDegisti)", /__odTurDegisti = function \(\) \{[\s\S]*?kitap/.test(html));
t("Kitap türünde kitap adı + sayfa zorunlu",
  html.includes("Kitap adı zorunlu.") && html.includes("Çözülen sayfa/soru sayısı zorunlu."));
t("Tür + kitap bilgisi kayda yazılır", /tur: tur, kitapAdi: kitapAdi, kitapSayfa: kitapSayfa/.test(ekranSrc));

/* ---- 3) Durum takibi ---- */
t("Durum etiketi: bekliyor→Verildi, yapildi→Kontrol Edildi, yapmadi→Yapılmadı",
  W.__odDurumEtiket("bekliyor") === "Verildi" && W.__odDurumEtiket("yapildi") === "Kontrol Edildi" && W.__odDurumEtiket("yapmadi") === "Yapılmadı");
const hepsiBekleyen = W.__odDurumOzet({ durumlar: { a: "bekliyor", b: "bekliyor" } });
t("Durum özeti: hepsi Verildi → 'Verildi'", hepsiBekleyen.etiket === "Verildi", hepsiBekleyen.etiket);
const hepsiYapildi = W.__odDurumOzet({ durumlar: { a: "yapildi", b: "yapildi" } });
t("Durum özeti: hepsi Kontrol Edildi → 'Kontrol Edildi'", hepsiYapildi.etiket === "Kontrol Edildi", hepsiYapildi.etiket);
const karisik = W.__odDurumOzet({ durumlar: { a: "yapildi", b: "bekliyor" } });
t("Durum özeti: karışık → 'Devam Ediyor' + sayaçlar", karisik.etiket === "Devam Ediyor" && karisik.yapildi === 1 && karisik.bekleyen === 1, karisik.etiket);
t("Verilen Ödevler listesinde Durum sütunu var",
  /\["Sınıf", "Ders \/ Konu", "Tür", "Verildi", "Teslim", "Durum", "İşlem"\]/.test(html));
t("Tek tıkla işaretleme: Kontrol Edildi / Yapılmadı butonları",
  html.includes("__odIsaretle(") && html.includes("✓ Kontrol Edildi") && html.includes("✗ Yapılmadı") &&
  /odev\.durumlar\[ogrId\] = durum;/.test(html));

/* ---- 4) WhatsApp (yalnız tarayıcı wa.me) ---- */
t("Her ödev satırında 'WhatsApp ile Bildir' butonu",
  html.includes("WhatsApp ile Bildir") && html.includes("window.__odWaOnizle("));
t("WhatsApp bağlantısı https://wa.me/ + encodeURIComponent",
  /https:\/\/wa\.me\/" \+ t \+ "\?text=" \+ encodeURIComponent\(mesaj\)/.test(html) && html.includes("wa.me/?text="));
t("Ödev WhatsApp: tüm atanan öğrenciler listelenir",
  /Object\.keys\(odev\.durumlar \|\| \{\}\)\.map/.test(html) && html.includes('id="odWaModal"'));
t("WhatsApp: hiçbir dış API çağrısı yok (fetch/XHR/axios YOK)",
  !/\b(fetch|XMLHttpRequest|axios)\s*\(/.test(html) && !/api\.whatsapp|graph\.facebook/i.test(html + takipSrc));
const url = W.__odWaUrl("0532 123 45 67", "Merhaba");
t("__odWaUrl: '0532…' → 90532… (uluslararası biçim)", url === "https://wa.me/905321234567?text=" + encodeURIComponent("Merhaba"), url);
t("__odWaUrl: numara yoksa wa.me/?text=", W.__odWaUrl("", "x") === "https://wa.me/?text=" + encodeURIComponent("x"));
const mesaj = W.__odWaMesaj({ ders: "MATEMATİK", konu: "Türev", tur: "kitap", kitapAdi: "Kitap A", kitapSayfa: "sf. 10-20", teslimTarihi: "2026-12-20", ogretmen: "AYŞE K" }, { adSoyad: "Ali Veli" });
t("__odWaMesaj: öğrenci + ders + kitap + sayfa + teslim yazılır",
  mesaj.includes("Ali Veli") && mesaj.includes("MATEMATİK") && mesaj.includes("Kitap A") && mesaj.includes("sf. 10-20") && mesaj.includes("2026-12-20"));
t("odWaModal Escape ile kapanır (MODAL_IDLERI + dal)",
  /MODAL_IDLERI = \[[^\]]*"odWaModal"/.test(appSrc) && /id === "odWaModal"\) \{[\s\S]*?__odWaKapat/.test(appSrc));

/* ---- 5) Özel Rapor ---- */
t("Rapor Merkezi'nde 'Özel Rapor Oluştur' ve 'Eksik Veli Numarası' sekmeleri",
  /k: "ozel", ad: "Özel Rapor Oluştur"/.test(appSrc) && /k: "numara", ad: "Eksik Veli Numarası"/.test(appSrc) && /\["liste", "devamsizlik", "numara", "ozel"\]/.test(appSrc));
t("Özel Rapor: dört veri türü seçilebilir (Birebir/Ödev/Sınav/Görüşme)",
  ["Birebir Dersler", "Ödevler / Kitap Kontrolü", "Sınav Yoklaması", "Görüşmeler"].every(s => appSrc.includes(s)));
t("Özel Rapor: tarih aralığı + seçilen türler tek CSV'de birleşir",
  /rpOzelTarihte/.test(appSrc) && /csvIndir\("yks-ozel-rapor-/.test(appSrc) &&
  appSrc.includes("arsiv.odevler") && appSrc.includes("arsiv.sinavYoklamalari") && appSrc.includes("arsiv.gorusmeler"));

/* ---- 6) Ödev durumu Öğrenci Detay + Bakış uyarısı ---- */
t("Ödev durum etiketi: Verildi / Kontrol Edildi / Yapılmadı",
  api.odevDurumEtiketi("bekliyor") === "Verildi" && api.odevDurumEtiketi("yapildi") === "Kontrol Edildi" && api.odevDurumEtiketi("yapmadi") === "Yapılmadı");
store["yksOto_arsiv_v1"] = JSON.stringify({ dersler: [], ogrenciler: [], odevler: [
  { id: "d1", ders: "MATEMATİK", konu: "Türev", teslimTarihi: "2020-01-01", olusturmaTarihi: "2019-12-01", durumlar: { "o-test": "bekliyor", "o-baska": "yapildi" } },
  { id: "d2", ders: "FİZİK", konu: "Kuvvet", teslimTarihi: "2999-01-01", olusturmaTarihi: "2026-01-01", durumlar: { "o-gecmis": "yapildi" } },
  { id: "d3", ders: "KİMYA", konu: "Mol", teslimTarihi: "2999-01-01", olusturmaTarihi: "2019-06-01", durumlar: { "o-gecmis": "yapmadi" } }
] });
api.DB.ogrenciler = [{ id: "o-gecmis", ad: "Geçmiş Öğrenci", sinif: "12-A" }];
api.DB.dersler = [];
const detayOdev = api.ogrenciDetayIcerikHTML("o-gecmis");
t("Öğrenci Detay: ödev geçmişi bölümü durumla listelenir",
  detayOdev.includes("Ödev Geçmişi") && detayOdev.includes("Kontrol Edildi") && detayOdev.includes("Yapılmadı"));
const odevKayit = api.ogrenciOdevKayitlari("o-gecmis");
t("Öğrenci Detay: ödev kayıtları en yeniden eskiye",
  odevKayit.length === 2 && odevKayit[0].odev.id === "d2" && odevKayit[1].odev.id === "d3", JSON.stringify(odevKayit.map(k => k.odev.id)));
const gec = api.gecikenOdevSayisi();
t("gecikenOdevSayisi: yalnız teslimi geçmiş bekleyen atama sayılır", gec === 1, String(gec));
t("Bakış panosunda 'Geciken Ödev' kırmızı uyarı kartı",
  /"Geciken Ödev"/.test(appSrc) && /gecikenOdevSayisi\(\)/.test(appSrc) && /#fff1f2/.test(appSrc));

/* ---- 7) WhatsApp mesaj kopyalama ---- */
t("WhatsApp penceresinde 'Mesajı Kopyala' butonu (her alıcı)",
  html.includes("__odWaKopyala(") && html.includes('title="Mesajı Kopyala"'));
t("Kopyalama: clipboard + execCommand yedeği, dış API yok",
  /navigator\.clipboard\.writeText/.test(html) && /execCommand\("copy"\)/.test(html));

/* ---- 8) Özel Rapor 'sadece yapılan' filtresi ---- */
t("Özel Rapor: 'Sadece Yapılan Birebir Dersler' seçeneği",
  appSrc.includes("Sadece Yapılan Birebir Dersler") && /__rpOzelYalniz/.test(appSrc));
t("Filtre açıkken yapılmayan/planlanan dersler çıktıya girmez",
  /sadeceYapilan && durumBirlesik\(l\) !== "yapildi"/.test(appSrc));

/* ---- 9) Ayna kopyalar + süit kaydı ---- */
const kopyalar = ["index.html", "public/index.html", "isolate/index.html"].map(p => readFileSync(p, "utf8"));
t("index.html üç kopyada aynı ödev araçları",
  kopyalar.every(s => s.includes('id="__odSinifListe"') && s.includes('id="odWaModal"') && s.includes('id="__odTur"')));
const tm = readFileSync("test.mjs", "utf8");
t("ks-odev-kitap-rapor.mjs test.mjs'te tam 1 kez", (tm.match(/ks-odev-kitap-rapor\.mjs/g) || []).length === 1);

console.log(fail === 0 ? "HEPSİ GEÇTİ" : "BAZI TESTLER KIRMIZI");
process.exit(fail);
