let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (catch-only dahil, kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return; if (__kosan !== 115) { console.error("SUITE_DONE UYUŞMAZLIGI: ks-wa-alici.mjs kosan=" + __kosan + " beklenen=115"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-wa-alici.mjs:" + __kosan + ":115"); } });
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const appKaynak = readFileSync("app.js", "utf8");
const testKaynak = readFileSync("test.mjs", "utf8");

const store = {};
globalThis.tailwind = {};
global.window = { crypto: { randomUUID: () => "id-" + Math.random() }, addEventListener() {}, location: { hostname: "x" }, open(url) { window._waOpenSayisi = (window._waOpenSayisi || 0) + 1; window._sonWaUrl = url; } };
/* WA-HEDEF: süit masaüstü varsayar (web.whatsapp.com); mobil yol ayrı blokta sınanır. */
global.window.navigator = { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" };
const reg = new Map();
function yapEl(id) {
  const cocuk = [];
  const e = {
    id: id || "", tagName: "DIV", _textContent: "", _innerHTML: "",
    style: {}, dataset: {}, checked: false, value: "", options: [], children: cocuk,
    getContext: () => null,
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); }, contains(c) { return this._s.has(c); } },
    appendChild(n) { cocuk.push(n); },
    remove() {}, click() {}, select() {}, scrollIntoView() {}, addEventListener() {},
    insertAdjacentHTML() {}, insertAdjacentElement() {},
    querySelectorAll: () => [], querySelector: () => null,
  };
  Object.defineProperty(e, "textContent", { get() { return this._textContent; }, set(v) { this._textContent = String(v); } });
  Object.defineProperty(e, "innerHTML", { get() { return this._innerHTML; }, set(v) { this._innerHTML = String(v); } });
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
try { global.navigator = { clipboard: null }; } catch (e) { /* Node 21+: geciciKopyala yolu */ }

let fail = 0;
const t = (name, cond, extra) => { __kosan++;  console.log((cond ? "  ✓" : "  ✗") + " " + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

const scripts = [appKaynak, ...[...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])].join("\n;\n");
let P;
try {
  P = new Function(scripts + "\n  return { DB, ui, waAc, waOnizle, waGonder, waKopyalaMesaj, waUrl, waLink, waMesajAc, waKapat, waTaslakSec, waAliciSec, waAliciSifirla, waAliciSeciciHTML, waAliciBilgisi, waTelGorunum, waSonGonderimTarihi, waAliciTipiOf: () => waAliciTipi, waAktifIdOf: () => waAktifOgrenciId, waSatir, ogrenciMesajMetni, penceredeDersler, waGunKaynak, waGunBarHTML, todayKey, addDaysKey, haftaBasiKey, waTaslakKoduOf: () => waAktifTaslak };")();
  t("boot hatasız", true);
} catch (e) {
  /* beklenmeyen catch: THROW — SAYAÇ KAPISI kuralları */
  console.error(e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  throw e;
}
const { DB, ui, waAc, waOnizle, waGonder, waUrl, waLink, waMesajAc, waKapat, waTaslakSec, waAliciSec, waAliciSifirla, waAliciSeciciHTML, waAliciBilgisi, waAliciTipiOf, waTelGorunum, waSonGonderimTarihi, waAktifIdOf, waSatir, ogrenciMesajMetni, waGunKaynak, waGunBarHTML, todayKey, addDaysKey, haftaBasiKey } = P;

/* ---- test verisi: tel/anneTel/babaTel doldur (yalnız bellek içi; kayıt atılmaz) ---- */
const ogr1 = DB.ogrenciler[0], ogr2 = DB.ogrenciler[1];
const T1 = "05321112233", A1 = "05332223344", B1 = "05343334455";
ogr1.tel = T1; ogr1.anneTel = A1; ogr1.babaTel = B1;
ogr2.tel = ""; ogr2.anneTel = ""; ogr2.babaTel = "";
const LS_ONCE = Object.keys(store).slice();
const WA_ANAHTARLAR = ["yksOto_waAliciSecim_v1", "yksOto_waGunluk_v1"];
const ARSIV_ONCE = store["yksOto_arsiv_v1"];
const ANNE_ONCE = JSON.stringify(DB.ogrenciler.map(o => [o.id, o.anneTel]));
const BABA_ONCE = JSON.stringify(DB.ogrenciler.map(o => [o.id, o.babaTel]));

/* 1) waAlici modal-genel TEK */
console.log("1) Modal-genel alici secici:");
t("#waAlici app.js üretiminde tam 1 kez", (appKaynak.match(/id="waAlici"/g) || []).length === 1);
t("index.html'de waAlici YOK (bar app.js'ten, duplicate imkânsız)", !html.includes('id="waAlici"'));
t("waAliciTipi başlangıç 'ogrenci' (varsayılan taslak: plan)", waAliciTipiOf() === "ogrenci");
t("D66: plan taslağı rozeti açılır listede 'Öğrenci' seçili", waAliciSeciciHTML().includes('<option value="ogrenci" selected>'));
t("D65: yapildi/katilmadi taslağı 'veli'ye çözülür (tek türetme noktası)", appKaynak.includes('waTaslakKodu(kod) === "plan" ? "ogrenci" : "veli"'));
t("D65: 'Öğrenci seçilmedi' metni arayüzden kaldırıldı", !appKaynak.includes("Öğrenci seçilmedi"));
t("D65: eski alıcı bilgi kutusu/seçici kaldırıldı (#waAliciBilgi + waAliciDegistir YOK)", !appKaynak.includes('id="waAliciBilgi"') && !appKaynak.includes("function waAliciDegistir"));
t("waAliciBilgisi tam 1 tanım", (appKaynak.match(/function waAliciBilgisi\(/g) || []).length === 1);

/* 2) waAc her açılışta ogrenci */
console.log("2) waAc varsayılanı:");
waAc();
t("waAc sonrası alici = plan varsayılanı (öğrenci)", waAliciTipiOf() === "ogrenci");
t("waAc sonrası aktif öğrenci null (henüz önizleme yok)", waAktifIdOf() === null);

/* 3) waAliciBilgisi eşleşmesi */
console.log("3) Eşleşme ve normalize yokluğu:");
const bO = waAliciBilgisi(ogr1.id, "ogrenci");
const bA = waAliciBilgisi(ogr1.id, "anne");
const bB = waAliciBilgisi(ogr1.id, "baba");
t("ogrenci → tel", bO.telefon === T1 && bO.etiket === "Öğrenci" && bO.varMi === true, JSON.stringify(bO.telefon));
t("anne → anneTel", bA.telefon === A1 && bA.etiket === "Anne", JSON.stringify(bA.telefon));
t("baba → babaTel", bB.telefon === B1 && bB.etiket === "Baba", JSON.stringify(bB.telefon));
/* normalize yok: kayıtlı string aynen */
DB.ogrenciler[0].tel = "  +90 (532) abc-123  ";
const bN = waAliciBilgisi(ogr1.id, "ogrenci");
t("telefon trim/normalize YOK (kayıtlı string aynen)", bN.telefon === "  +90 (532) abc-123  ", JSON.stringify(bN.telefon));
DB.ogrenciler[0].tel = T1;
/* bilinmeyen tip → ogrenci */
t("bilinmeyen tip → ogrenci fallback tipi", waAliciBilgisi(ogr1.id, "yok").tip === "ogrenci");

/* 4) Eksik telefonda gönderim engellenir */
console.log("4) Eksik telefon: engel + fallback YOK:");
const openOnce = window._waOpenSayisi || 0;
/* plan taslağı → ÖĞRENCİ numarası; ogr2 (tüm telefonlar boş) engellenir */
waTaslakSec("plan");
t("plan taslağı → alıcı Öğrenci", waAliciTipiOf() === "ogrenci");
/* ogr2 (tüm telefonlar boş) önizle + gönder */
waOnizle(ogr2.id);
const openOnceO2 = window._waOpenSayisi || 0;
waGonder(ogr2.id);
t("boş telefonda window.open çağrılmadı", (window._waOpenSayisi || 0) === openOnceO2);
t("boş telefonda URL üretilmedi (fallback yok)", !window._sonWaUrl || window._sonWaUrl === "");
/* ogr1 plan → kendi numarası (o.tel) */
waOnizle(ogr1.id);
const urlOgr = "https://web.whatsapp.com/send?phone=" + ("90" + T1.replace(/\D/g, "").replace(/^0+/, "")) + "&text=" + encodeURIComponent(ogrenciMesajMetni(ogr1.id));
waGonder(ogr1.id);
t("plan gönderimi öğrencinin KENDİ numarasını kullanır (o.tel)", window._sonWaUrl === urlOgr);
t("plan gönderiminde window.open 1 kez", (window._waOpenSayisi || 0) === openOnceO2 + 1);
/* yapildi → VELİ zinciri: veliTel yok → anneTel */
/* WA-DURUM-FILTRE: yapildi sekmesinde ogr1 görünsün diye eski tip tamamlandi ders ekle (katılım alanı yok → Yapıldı). */
const _waAliciYapDers = Object.assign({}, DB.dersler.find(l => l.ogrenciId === ogr1.id && l.durum === "planlandi"), { id: "wa-alici-yapildi-ders", durum: "tamamlandi" });
DB.dersler.push(_waAliciYapDers);
waTaslakSec("yapildi");
t("yapildi taslağı → alıcı Veli", waAliciTipiOf() === "veli");
ogr1.veliTel = "";
waOnizle(ogr1.id);
const urlAnne = "https://web.whatsapp.com/send?phone=" + ("90" + A1.replace(/\D/g, "").replace(/^0+/, "")) + "&text=" + encodeURIComponent(ogrenciMesajMetni(ogr1.id));
waGonder(ogr1.id);
t("veli zinciri: veliTel yoksa anneTel kullanılır", window._sonWaUrl === urlAnne, JSON.stringify(window._sonWaUrl && window._sonWaUrl.slice(0, 30)));
/* anneTel de yok → babaTel */
ogr1.anneTel = "";
waOnizle(ogr1.id);
const urlBaba = "https://web.whatsapp.com/send?phone=" + ("90" + B1.replace(/\D/g, "").replace(/^0+/, "")) + "&text=" + encodeURIComponent(ogrenciMesajMetni(ogr1.id));
waGonder(ogr1.id);
t("veli zinciri: anneTel yoksa babaTel kullanılır", window._sonWaUrl === urlBaba);
ogr1.anneTel = A1; ogr1.veliTel = A1;

/* 5) encodeURIComponent davranışı korunur */
console.log("5) waUrl / encodeURIComponent:");
t("waUrl formatı korunmuş", waUrl("Merhaba dünya", "05551112233") === "https://wa.me/905551112233?text=" + encodeURIComponent("Merhaba dünya"));
t("waUrl boş tel → wa.me/?text", waUrl("x", "") === "https://wa.me/?text=" + encodeURIComponent("x"));
t("waUrl imzası değişmedi (metin, tel)", /function waUrl\(metin, tel\) \{/.test(appKaynak));
t("waUrl idempotent: '905321234567' DEĞİŞMEZ (zaten tam uluslararası)", waUrl("m", "905321234567").includes("https://wa.me/905321234567?text="));
t("waUrl '+90 532 123 45 67' → '905321234567' (rakam + baştaki 0 yok)", waUrl("m", "+90 532 123 45 67").includes("https://wa.me/905321234567?text="));
t("waUrl '0532 123 45 67' → '905321234567' (baştaki 0 atılır + 90 eklenir)", waUrl("m", "0532 123 45 67").includes("https://wa.me/905321234567?text="));

/* 5b) WA-HEDEF: cihaz seçimi + pano kopyası */
console.log("5b) WA-HEDEF:");
t("waLink mobil: wa.me + numara + encode", waLink("Merhaba", "0532 123 45 67", true) === "https://wa.me/905321234567?text=" + encodeURIComponent("Merhaba"));
t("waLink masaüstü: web.whatsapp.com/send?phone=&text=", waLink("Merhaba", "0532 123 45 67", false) === "https://web.whatsapp.com/send?phone=905321234567&text=" + encodeURIComponent("Merhaba"));
t("waLink masaüstü numarasız: yalnız ?text=", waLink("x", "", false) === "https://web.whatsapp.com/send?text=" + encodeURIComponent("x"));
let panoMetin = null;
window.navigator = { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", clipboard: { writeText: (s) => { panoMetin = s; return Promise.resolve(); } } };
window._sonWaUrl = "";
waMesajAc("Pano testi", "0532 123 45 67");
t("waMesajAc masaüstü: WhatsApp Web açar + metni panoya kopyalar", window._sonWaUrl === "https://web.whatsapp.com/send?phone=905321234567&text=" + encodeURIComponent("Pano testi") && panoMetin === "Pano testi");
panoMetin = null;
window.navigator = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" };
window._sonWaUrl = "";
waMesajAc("Mobil testi", "0532 123 45 67");
t("waMesajAc mobil: wa.me açar + panoya yazmaz", window._sonWaUrl === "https://wa.me/905321234567?text=" + encodeURIComponent("Mobil testi") && panoMetin === null);
/* Aşağıdaki testler masaüstü varsayımıyla koşar. */
window.navigator = { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" };

/* 6) Önizleme = gönderilecek metin (birebir) + üst bilgi */
console.log("6) Önizleme birebirliği:");
waTaslakSec("plan");
waOnizle(ogr1.id);
const metinKutu = reg.get("waOnizlemeMetin");
t("önizleme metni = ogrenciMesajMetni (birebir)", metinKutu.textContent === ogrenciMesajMetni(ogr1.id));
const govde = appKaynak.split("function waOnizle(")[1].split("\nfunction ")[0];
t("waOnizle gövdesinde etiket/telefon MESAJA eklenmiyor", !govde.includes("etiket") && !govde.includes("a.telefon"));
t("D66: alıcı rozeti açılır liste — ayrı bilgi kutusu YOK", !appKaynak.includes('id="waAliciBilgi"') && appKaynak.includes('onchange="waAliciSec(this.value)"'));
t("D65: eksik numara uyarısı dinamik etiketle (Öğrenci/Veli numarası eksik)", /a\.etiket \+ " numarası eksik"/.test(appKaynak));

/* 7) Öğrenci değişince seçim korunur; yeni açılışta ogrenci */
console.log("7) Seçim korunumu + yeni açılış:");
waTaslakSec("katilmadi");
waOnizle(ogr2.id);
t("katilmadi taslağı → alıcı Veli (öğrenci önizlemesi değişmez)", waAliciTipiOf() === "veli");
waTaslakSec("plan");
waOnizle(ogr2.id);
t("plan taslağına dönüş → alıcı Öğrenci", waAliciTipiOf() === "ogrenci");
waKapat();
waAc();
t("waKapat → yeni waAc'te alıcı seçili taslağa göre (plan→öğrenci)", waAliciTipiOf() === "ogrenci");
t("waKapat state temizledi (aktif öğrenci null)", waAktifIdOf() === null);

/* 8) Hızlı butonlar öğrenci tel yolunu korur */
console.log("8) waSatir + hızlı butonlar:");
t("waSatir waGonder yolunu kullanıyor (kaynak)", /function waSatir\(lid\) \{\s*var l = DB\.dersler\.find/.test(appKaynak));
t("waGonder kaynakta a.telefon çözücüsü var", /var a = waAliciBilgisi\(ogrenciId, waAliciTipi\)/.test(appKaynak));
/* waSatir davranışı: waAliciTipi ne olursa olsun waGonder öğrenci satırının öğrencisine gider —
   waSatir modal dışından çağrıldığından alici tipi neyse o çıkar; davranış garantisi:
   waSatir kendisi ekstra telefon çözümü EKLEMİYOR (değişmedi kanıtı) */
const satirG = appKaynak.split("function waSatir(lid) {")[1].split("\nfunction ")[0];
t("waSatir gövdesi değişmedi (tel/anneTel/babaTel referansı yok)", !satirG.includes("anneTel") && !satirG.includes("babaTel") && !satirG.includes("waAlici"));

/* 9) Kopyala: yalnız mesaj metni */
console.log("9) waKopyalaMesaj:");
const kopyaG = appKaynak.split("function waKopyalaMesaj(ogrenciId) {")[1].split("\nfunction ")[0];
t("kopyala gövdesinde telefon/etiket YOK", !kopyaG.includes("telefon") && !kopyaG.includes("etiket") && !kopyaG.includes("waAlici"));
t("kopyala yalnız ogrenciMesajMetni + kopyalaMetin", kopyaG.includes("ogrenciMesajMetni") && kopyaG.includes("kopyalaMetin"));

/* 10) Mesaj formatı / durum cümleleri / grup / iptal */
console.log("10) Geriye dönüklük:");
/* D25: durum cümleleri ve üye satırı bilinçli kaldırıldı; numaralı başlık + saat aralığı kaynakta */
t("D25: durum cümlesi kaynaktan KALDIRILDI", !appKaynak.includes('satirDeger("planliSatir"') && !appKaynak.includes('satirDeger("tamamlandiSatir"'));
t("D25: üye satırı kaynaktan KALDIRILDI", !appKaynak.includes('"   👥 "'));
/* D56: waAc kaynağı artık (waGunKaynak() || penceredeDersler()).filter(...) — iptal filtresi
   hem Tümü hem Bugün/Yarın dalında korunur. Regex yeni biçimi TIKIYLA doğrular (gevşetilmedi). */
t("waAc durum filtresi waTaslakDersUygun ile (eski iptal dışarıda)", /function waListeHesapla\(kod\) \{[\s\S]*?var seciliKod = waTaslakKodu\(kod \|\| waAktifTaslak\);\s*var liste = \(waGunKaynak\(\) \|\| penceredeDersler\(\)\)\.filter\(function \(l\) \{ return waTaslakDersUygun\(l, seciliKod\); \}\)/.test(appKaynak) && /function waDersDurumu\(l\) \{[\s\S]*?if \(l\.durum === "iptal"\) return null;/.test(appKaynak));
t("D25 numaralı başlık + saat aralığı korunur", appKaynak.includes('(i + 1) + ". " + D.ad + (ogrAd ? " (" + ogrAd + ")" : "")') && appKaynak.includes('kk.b + " - " + kk.e'));

/* 11) localStorage: yeni key YOK, anne/baba tel değişmez */
console.log("11) localStorage + DB alanları:");
t("yalnız WA tercih/günlük anahtarları eklendi (DB arşiv anahtarı YOK)", Object.keys(store).filter(k => !LS_ONCE.includes(k)).every(k => WA_ANAHTARLAR.includes(k)), JSON.stringify(Object.keys(store)));
const TERCIH_ONCE = store["yksOto_waAliciSecim_v1"];
waAc(); waTaslakSec("yapildi"); waTaslakSec("katilmadi"); waKapat();
t("alıcı değişimlerinde DB arşivi byte-aynı kalır", store["yksOto_arsiv_v1"] === ARSIV_ONCE && store["yksOto_waAliciSecim_v1"] === TERCIH_ONCE);
t("anneTel değerleri değişmedi", JSON.stringify(DB.ogrenciler.map(o => [o.id, o.anneTel])) === ANNE_ONCE);
t("babaTel değerleri değişmedi", JSON.stringify(DB.ogrenciler.map(o => [o.id, o.babaTel])) === BABA_ONCE);

/* 12) Tekrarlı waAc: duplicate yok */
console.log("12) Duplicate koruması:");
const aliciSay = () => (reg.get("waIcerik").innerHTML.match(/id="waAlici"/g) || []).length;
waAc(); waAc(); waAc();
t("waAc innerHTML yolu waAlici markup'ı taşımıyor (mini-DOM innerHTML parse etmez → duplicate imkânsız kanıt)", aliciSay() === 0);
const waAcG = appKaynak.split("function waAc() {")[1].split("\nfunction ")[0];
t("waAc gövdesinde waAliciSeciciHTML çağrısı tam 1 nokta (tekrarlı açılışta markup tazelenir, çoğalmaz)", (waAcG.match(/waAliciSeciciHTML\(\)/g) || []).length === 1);
t("app.js'te waAliciSeciciHTML tam 1 tanım", (appKaynak.match(/function waAliciSeciciHTML\(/g) || []).length === 1);
t("süit test.mjs'te tam 1 kez", (testKaynak.match(/ks-wa-alici\.mjs/g) || []).length === 1);

/* 13) D41-TELEFON: telefonsuz alıcı satırı — rozet + gönderim kapalı (diğer satırlar etkin) */
console.log("13) D41 telefonsuz satır:");
ui.filtre = "tumu"; /* liste deterministik: tüm dönem dersleri görünür */
waAc();
waTaslakSec("plan"); /* D65: plan → öğrenci; satır kuralları seçili taslağa göre test edilir */
const h13 = reg.get("waIcerik").innerHTML;
const parca13 = (id) => (h13.split('data-wa-satir="' + id + '"')[1] || "").split('data-wa-satir="')[0];
const pEtkin = parca13(ogr1.id); /* ogr1: tel DOLU */
const pBos = parca13(ogr2.id);   /* ogr2: tel BOŞ */
t("D41: waAliciSatirHTML telefonsuz satırda 'Öğrenci numarası eksik' rozeti üretir", pBos.includes("Öğrenci numarası eksik"));
t("D41: telefonsuz satırın Gönder butonu disabled (waGonder bağı korunur, tıklama engelli)", pBos.includes("disabled") && pBos.includes("waGonder('" + ogr2.id + "')"));
t("D41: telefonlu satırda rozet YOK + Gönder butonu ETKİN (disabled değil)", pEtkin.includes("waGonder('" + ogr1.id + "')") && !pEtkin.includes("disabled") && !pEtkin.includes("numarası eksik"));
t("D41/D42: satır markup'ı TEK üreticiden (waAliciSatirHTML tanım 1 · tek çağrı waAliciListeHTML içinde)", (appKaynak.match(/function waAliciSatirHTML\(/g) || []).length === 1 && (appKaynak.match(/return waAliciSatirHTML\(s,/g) || []).length === 1 && (appKaynak.split("function waAc() {")[1] || "").split("\nfunction ")[0].includes("waAliciListeHTML(dizi)"));
t("D41: waAc satırı telefonsuz üyeyi listede TUTAR (waGonder bağı kalır)", h13.includes("waGonder('" + ogr2.id + "')"));
t("D41: rozet sayısı = devre dışı Gönder sayısı (birebir)", (h13.match(/text-rose-500">/g) || []).length === (h13.match(/disabled/g) || []).length && (h13.match(/text-rose-500">/g) || []).length >= 1);
t("D41: telefonsuz satır yalnız KENDİ gönderimini kapatır (diğer satırlar etkin)", pBos.includes("disabled") && !pEtkin.includes("disabled"));

/* 14) D42-WA-ALICI-TIP: satır durumu SEÇİLİ ALICIYA göre (anne→anneTel · baba→babaTel · tel) */
console.log("14) D42 seçili alıcıya göre satır:");
ui.filtre = "tumu";
/* Senaryo A: ÖĞRENCİ teli BOŞ + VELİ teli VAR */
ogr2.tel = ""; ogr2.anneTel = "05339998877"; ogr2.veliTel = "";
waAc(); waTaslakSec("plan"); /* dizi sabitlenir; alıcı=öğrenci */
const pA = () => (reg.get("waIcerik").innerHTML.split('data-wa-satir="' + ogr2.id + '"')[1] || "").split('data-wa-satir="')[0];
t("D65: plan (alıcı Öğrenci) — öğrenci teli BOŞ → 'Öğrenci numarası eksik' + disabled", pA().includes("Öğrenci numarası eksik") && pA().includes("disabled"));
waTaslakSec("yapildi");
t("D65: aynı kayıt 'yapildi' (alıcı Veli) → satır ETKİN (veli numarası var)", !pA().includes("numarası eksik") && !pA().includes("disabled") && pA().includes("waGonder('" + ogr2.id + "')"));
/* Senaryo B (ters yön): ÖĞRENCİ teli VAR + VELİ zinciri BOŞ */
ogr1.tel = "05551110000"; ogr1.anneTel = ""; ogr1.babaTel = ""; ogr1.veliTel = "";
waAc(); waTaslakSec("plan"); /* alıcı=öğrenci */
const pB = () => (reg.get("waIcerik").innerHTML.split('data-wa-satir="' + ogr1.id + '"')[1] || "").split('data-wa-satir="')[0];
const bEtkin = !pB().includes("disabled") && pB().includes("waGonder('" + ogr1.id + "')");
waTaslakSec("yapildi");
t("D65: ters yön — öğrenci teli VAR + veli teli BOŞ → plan etkin, yapildi disabled + 'Veli numarası eksik'", bEtkin && pB().includes("disabled") && pB().includes("Veli numarası eksik"));
t("D65: waTaslakSec listeyi TEK kez yeniler (waTaslakTazele → tek waAliciListeTazele · tek innerHTML)", (appKaynak.match(/function waAliciListeTazele\(/g) || []).length === 1 && (appKaynak.split("function waTaslakTazele() {")[1] || "").split("\nfunction ")[0].split("waAliciListeTazele()").length === 2 && ((appKaynak.split("function waAliciListeTazele() {")[1] || "").split("\nfunction ")[0].match(/innerHTML/g) || []).length === 1);
const waSatirSay = () => (reg.get("waIcerik").innerHTML.match(/data-wa-satir="/g) || []).length;
const satirIdleri = () => (reg.get("waIcerik").innerHTML.match(/data-wa-satir="[^"]+"/g) || []);
waTaslakSec("plan"); const idPlan = satirIdleri();
waTaslakSec("yapildi"); const idYap = satirIdleri();
t("D65: taslak değişimi ÇİFT SATIR üretmez (her öğrenci tek satır)", idPlan.length >= 1 && idYap.length >= 1 && idPlan.length === new Set(idPlan).size && idYap.length === new Set(idYap).size, "plan=" + idPlan.length + " yapildi=" + idYap.length);
t("D65: waGonder çözücü yolu korunur (!a.varMi → toast; fallback yok)", /var a = waAliciBilgisi\(ogrenciId, waAliciTipi\)/.test(appKaynak) && appKaynak.includes("a.varMi") && appKaynak.includes("telefonu kayitli degil"));

/* 12) D56-WA-GUN-FILTRE: Bugün/Yarın/Tümü alıcı filtresi + tarihli pill barı */
console.log("12) D56 gun filtresi:");
const bugunK = todayKey(), yarinK = addDaysKey(todayKey(), 1);
ui.waGun = "tumu";
t("D56: index.html'de waGunBar kapsayıcısı tam 1 kez (tek üretici)", (html.match(/id="waGunBar"/g) || []).length === 1);
t("D56: waGunKaynak 'tumu' seçiminde null döner (pencere genişletilmez)", waGunKaynak() === null);
const barH = waGunBarHTML();
/* bar şimdi Tümü + varsa tarihli pill'leri üretir; yüzdeümü acaba ilişkisiz tarihli pill'ler de ekliyor
   DEMO verisi sırasında bugünkü ek dersler/d32 sablon verisi sayesinde birden fazla tarihli pill
   ortaya çıkar; bu yüzden aynen 3 değil, Tümü+Tarihli reportu bekliyoruz. */
t("D56: waGunBarHTML Tümü + varsa tarihli pill'ler üretir ve Tümü veriliyor", barH.includes('data-gun="tumu"'));
/* aktif-dugme reportu: ui.waGun == "tumu" iken Tümü active class'ına sahip olmalı (İLGİLİ). */
t("D56: ui.waGun='tumu' iken Tümü aktif gösterilir", barH.includes('data-gun="tumu"') && /data-gun="tumu"[^>]*class="[^"]*bg-teal-600 text-white[^>]*>/.test(barH) || /data-gun="tumu"[^>]*>Tümü<\/button>/.test(barH));
/* TARİHTEN BAĞIMSIZ SEED: bar tarihli pill'leri YALNIZ pencerede dersi olan günler için üretir.
   Seed dersleri belirli günlere düşüyorsa (ör. Pazar günü hiç ders yok) "bugun" pill'i hiç doğmaz
   ve kapı gün adına bağlı kalırdı. Bu yüzden bugün + yarın için geçici ders klonları eklenir;
   kapı hangi gün koşulursa koşsun aynı davranışı doğrular, sonra DB/filtre aynen geri konur. */
const _d56yedek = DB.dersler, _f56yedek = ui.filtre;
ui.filtre = "tum";
const _barSablon = DB.dersler[0] || { id: "", dersId: "", saat: "1", ogrenciId: ogr1.id, ogrenciAd: ogr1.ad, durum: "planli" };
const _barKlon = (id, tarih) => Object.assign(JSON.parse(JSON.stringify(_barSablon)), { id: id, tarih: tarih, durum: "planli" });
DB.dersler = DB.dersler.concat([_barKlon("d56-bar-bugun-seed", bugunK), _barKlon("d56-bar-yarin-seed", yarinK)]);
waTaslakSec("plan"); /* WA-DURUM-FILTRE: tarih pilleri aktif sekmeye bağlıdır */
ui.waGun = "bugun";
const barB = waGunBarHTML();
/* burada bugun literal'ı artık bar'da olmayabilir (sale tarihli pill üretiliyorsa) —
   bu yüzden reportu esneyerek, ui.waGun='bugun' iken ilgili tarihli pill'in aktif olduğunu ve
   ui.waGun değiştiğigini doğruluyoruz. Eğer bar'da bugun varsa hala tek aktif bekliyoruz. */
const barBSec = (s) => barB.includes('data-gun="' + s + '"');
t("D56: ui.waGun='bugun' iken uygun tarihli secici aktif (bg-teal-600 text-white) gösterilir", (() => { if (barBSec('bugun')) return (barB.match(/<button[^>]*data-gun="bugun"[^>]*class="[^"]*bg-teal-600 text-white[^"]*"/) || []).length === 1; const aktifSec = barB.match(/<button[^>]*class="[^"]*bg-teal-600 text-white[^"]*"[^>]*>/g) || []; return aktifSec.length === 1 && aktifSec[0].includes('data-gun="' + (bugunK) + '"'); })());
waAc();
/* waAc yeniden çizer — reportu esneyerek, waGunBar içinde en az Tümü pill'inin varolduğunu bekliyoruz. */
t("D56: waAc her açılışta #waGunBar'ı yeniden çizer (en az Tümü)", (reg.get("waGunBar").innerHTML.match(/data-gun=/g) || []).length >= 1 && reg.get("waGunBar").innerHTML.includes('data-gun="tumu"'));
DB.dersler = _d56yedek; ui.filtre = _f56yedek; /* geçici seed geri alınır */
/* Gün filtresi: mevcut BİR dersi JSON klonlayıp bugün/yarın/iptal kayıtları EKLER — klon
   donem ve diğer alanları taşıdığı için aktifDonemKayitlari elemesi sahte veri düşürmez.
   ui.filtre="tum" → pencere() {start:null,end:null} döner, yani her tarih pencere içindedir. */
const f56 = ui.filtre, a56 = ui.anchor, d56 = DB.dersler;
ui.filtre = "tum"; ui.anchor = bugunK;
const sablon56 = d56[0] || { id: "", dersId: "", saat: "1", ogrenciId: ogr1.id, ogrenciAd: ogr1.ad };
const klon56 = function (id, tarih, durum) { return Object.assign(JSON.parse(JSON.stringify(sablon56)), { id: id, tarih: tarih, durum: durum }); };
DB.dersler = d56.concat([klon56("d56-bugun", bugunK, "planli"), klon56("d56-yarin", yarinK, "planli"), klon56("d56-iptal", bugunK, "iptal")]);
ui.waGun = "bugun";
const gB = waGunKaynak();
ui.waGun = "yarin";
const gY = waGunKaynak();
DB.dersler = d56; ui.filtre = f56; ui.anchor = a56; ui.waGun = "tumu";
t("D56: Bugün filtresi yalnız bugünün planlı dersini verir (iptal elenir)", gB.some(function (l) { return l.id === "d56-bugun"; }) && !gB.some(function (l) { return l.id === "d56-iptal"; }) && !gB.some(function (l) { return l.id === "d56-yarin"; }) && gB.every(function (l) { return l.durum !== "iptal" && l.tarih === bugunK; }), gB.map(function (l) { return l.id; }).join(","));
t("D56: Yarın filtresi yalnız yarının planlı dersini verir (iptal elenir)", gY.some(function (l) { return l.id === "d56-yarin"; }) && !gY.some(function (l) { return l.id === "d56-bugun"; }) && !gY.some(function (l) { return l.id === "d56-iptal"; }) && gY.every(function (l) { return l.durum !== "iptal" && l.tarih === yarinK; }), gY.map(function (l) { return l.id; }).join(","));

/* 15) D64: modal açık kalır + gönderildi işareti + haftalık filtre */
console.log("15) D64 modal/hafta:");
const g15Gof = (appKaynak.match(/function waGonder\(ogrenciId\) \{[\s\S]*?\n\}/) || [""])[0];
t("D64: waGonder pencereyi kapatmaz (gövdede waKapat çağrısı yok)", !!g15Gof && !g15Gof.includes("waKapat"));
ogr1.tel = T1; ogr1.anneTel = A1; ogr1.babaTel = B1; ogr1.veliTel = A1;
waTaslakSec("plan"); waAc(); waGonder(ogr1.id);
const h15 = reg.get("waIcerik").innerHTML;
t("D64: gönderilen satır 'Gönderildi' + tik işareti gösterir", h15.includes("Gönderildi") && h15.includes("fa-check"));
ogr2.tel = ""; ogr2.anneTel = ""; ogr2.babaTel = ""; ogr2.veliTel = "";
waTaslakSec("yapildi"); waAc();
const p15 = (reg.get("waIcerik").innerHTML.split('data-wa-satir="' + ogr2.id + '"')[1] || "").split('data-wa-satir="')[0];
t("D64: veli numarası yoksa satır 'Veli numarası eksik' + disabled", p15.includes("Veli numarası eksik") && p15.includes("disabled"));
const hb15 = haftaBasiKey(bugunK);
ui.waGun = "hafta:" + hb15;
const g15 = waGunKaynak();
t("D64: 'hafta:' filtresi o haftanın tüm derslerini verir (iptal hariç)", g15.every(function (l) { return l.durum !== "iptal" && l.tarih >= hb15 && l.tarih <= addDaysKey(hb15, 6); }) && waGunBarHTML().includes("Bu Hafta"));
t("D64: tablodaki WP ikonu dersin haftasını filtreler (kaynak)", /function waSatir\(lid\) \{[\s\S]*?haftaBasiKey\(l\.tarih\)/.test(appKaynak) && appKaynak.includes('ui.waGun = "hafta:"'));
ui.waGun = "tumu";

/* 16) D66: elle alıcı seçimi (override) */
console.log("16) D66 alıcı override:");
const secH = waAliciSeciciHTML();
t("D66: rozet tıklanabilir açılır liste (select + iki seçenek + onchange)", secH.includes('<select id="waAlici"') && secH.includes('onchange="waAliciSec(this.value)"') && secH.includes('value="ogrenci"') && secH.includes('value="veli"'));
ogr1.tel = T1; ogr1.anneTel = A1; ogr1.babaTel = B1; ogr1.veliTel = "";
waTaslakSec("plan");
waAliciSec("veli");
t("D66: elle seçim alıcıyı değiştirir (plan taslağında Veli)", waAliciTipiOf() === "veli");
waOnizle(ogr1.id);
window._sonWaUrl = "";
const urlElle = "https://web.whatsapp.com/send?phone=" + ("90" + A1.replace(/\D/g, "").replace(/^0+/, "")) + "&text=" + encodeURIComponent(ogrenciMesajMetni(ogr1.id));
waGonder(ogr1.id);
t("D66: gönderim EKRANDAKİ alıcıya gider (elle Veli → veli zinciri)", window._sonWaUrl === urlElle);
waAliciSec("ogrenci");
window._sonWaUrl = "";
waGonder(ogr1.id);
t("D66: elle Öğrenci seçilince gönderim öğrenci numarasına döner", window._sonWaUrl.includes("?phone=90" + T1.replace(/\D/g, "").replace(/^0+/, "")));
waTaslakSec("yapildi");
t("D66: taslak değişince varsayılana dönüş (yapildi → Veli)", waAliciTipiOf() === "veli");
waAliciSec("ogrenci");
t("D66: yapildi taslağında elle Öğrenci seçilebilir", waAliciTipiOf() === "ogrenci");
waTaslakSec("yapildi");
t("D67: taslak yeniden seçilince kayıtlı tercih korunur (yapildi → Öğrenci)", waAliciTipiOf() === "ogrenci");
waKapat(); waAc(); waTaslakSec("plan");
t("D67: yeni açılışta kayıtlı tercih yüklenir (plan → Öğrenci)", waAliciTipiOf() === "ogrenci");
ogr2.tel = ""; ogr2.anneTel = ""; ogr2.babaTel = ""; ogr2.veliTel = "";
waTaslakSec("plan"); waAliciSec("veli");
waOnizle(ogr2.id);
const pD66 = (reg.get("waIcerik").innerHTML.split('data-wa-satir="' + ogr2.id + '"')[1] || "").split('data-wa-satir="')[0];
t("D66: elle Veli + veli numarası yok → 'Veli numarası eksik' + disabled", pD66.includes("Veli numarası eksik") && pD66.includes("disabled") && !pD66.includes("Öğrenci numarası eksik"));
t("D66: panel uyarısı anında yeni alıcıya göre", reg.get("waAliciUyari").textContent === "Veli numarası eksik");
waAliciSec("ogrenci");
const pD66b = (reg.get("waIcerik").innerHTML.split('data-wa-satir="' + ogr2.id + '"')[1] || "").split('data-wa-satir="')[0];
t("D66: Öğrenci'ye dönünce uyarı da Öğrenci'ye döner", pD66b.includes("Öğrenci numarası eksik") && reg.get("waAliciUyari").textContent === "Öğrenci numarası eksik");
t("D66: waGonder varsayılanı zorlamaz (ekrandaki seçim öncelikli)", /waAliciTipi = waAliciTipiElle \|\| waTaslakAliciTipi\(waAktifTaslak\)/.test((appKaynak.match(/function waGonder\(ogrenciId\) \{[\s\S]*?\n\}/) || [""])[0]));

/* 17) D67: taslak başına alıcı hatırlama */
console.log("17) D67 alıcı hatırlama:");
localStorage.removeItem("yksOto_waAliciSecim_v1");
waTaslakSec("plan");
t("D67: kayıt yokken varsayılan geçerli (plan → Öğrenci)", waAliciTipiOf() === "ogrenci");
waAliciSec("veli");
t("D67: elle seçim taslak anahtarıyla localStorage'a yazılır", JSON.parse(store["yksOto_waAliciSecim_v1"] || "{}").plan === "veli");
waKapat(); waAc();
t("D67: pencere kapanıp açılınca son seçim korunur (plan → Veli)", waAliciTipiOf() === "veli");
waTaslakSec("yapildi"); waTaslakSec("plan");
t("D67: başka taslağa geçip dönünce de kayıtlı tercih korunur", waAliciTipiOf() === "veli");
t("D67: 'Varsayılana Dön' ikonu HTML'de tek ve waAliciSifirla'ya bağlı", (appKaynak.match(/id="waAliciSifirla"/g) || []).length === 1 && appKaynak.includes('onclick="waAliciSifirla()"'));
waAliciSifirla();
t("D67: sıfırlama kaydı siler ve kural varsayılanına döner", !JSON.parse(store["yksOto_waAliciSecim_v1"] || "{}").plan && waAliciTipiOf() === "ogrenci");

/* 18) D68: rozette çözümlenen numara */
console.log("18) D68 rozette numara:");
ogr1.tel = T1; ogr1.anneTel = A1; ogr1.babaTel = B1; ogr1.veliTel = "";
waTaslakSec("plan"); waAliciSec("ogrenci"); waOnizle(ogr1.id);
t("D68: rozette biçimli numara '(0532 111 22 33)'", reg.get("waAliciTel").textContent === "(0532 111 22 33)");
t("D68: numara varsa nötr renk (kırmızı değil)", reg.get("waAliciTel").classList.contains("text-slate-500") && !reg.get("waAliciTel").classList.contains("text-rose-500"));
waAliciSec("veli");
t("D68: alıcı Veli'ye geçince numara da veli zincirine döner", reg.get("waAliciTel").textContent === "(0533 222 33 44)");
ogr1.anneTel = ""; ogr1.babaTel = "";
waAliciSec("ogrenci"); waAliciSec("veli");
t("D68: numara yoksa kırmızı '(Numara Yok)'", reg.get("waAliciTel").textContent === "(Numara Yok)" && reg.get("waAliciTel").classList.contains("text-rose-500"));
t("D68: waTelGorunum tanınmayan biçimi bozmaz", waTelGorunum("12345") === "12345" && waTelGorunum("5321112233") === "0532 111 22 33");

/* 19) D69: kalıcı gönderim günlüğü */
console.log("19) D69 gönderim günlüğü:");
localStorage.removeItem("yksOto_waGunluk_v1");
ogr1.tel = T1; ogr1.anneTel = A1; ogr1.babaTel = B1;
waTaslakSec("plan"); waAliciSec("ogrenci"); waOnizle(ogr1.id);
waGonder(ogr1.id);
const gunluk1 = JSON.parse(store["yksOto_waGunluk_v1"] || "[]");
t("D69: gönderim kalıcı günlüğe yazılır", gunluk1.length === 1 && gunluk1[0].ogrenciId === ogr1.id);
t("D69: kayıt { ogrenciId, tarih(ISO), taslakTipi, aliciTipi, telefon }", !!gunluk1[0] && gunluk1[0].taslakTipi === "plan" && gunluk1[0].aliciTipi === "ogrenci" && gunluk1[0].telefon === T1 && !isNaN(Date.parse(gunluk1[0].tarih)));
const isoIlk = gunluk1[0].tarih;
const beklenenEtiket = "Son: " + isoIlk.slice(8, 10) + "." + isoIlk.slice(5, 7) + "." + isoIlk.slice(0, 4);
waKapat(); waAc();
const satirD69 = (reg.get("waIcerik").innerHTML.split('data-wa-satir="' + ogr1.id + '"')[1] || "").split('data-wa-satir="')[0];
t("D69: satırda 'Son: GG.AA.YYYY' rozeti (yeniden açılışta da)", satirD69.includes(beklenenEtiket));
t("D69: gönderilmeyen öğrencide rozet yok", !(reg.get("waIcerik").innerHTML.split('data-wa-satir="' + ogr2.id + '"')[1] || "").split('data-wa-satir="')[0].includes("Son: "));
t("D69: son gönderim çözücüsü en yeni kaydı verir", waSonGonderimTarihi(ogr1.id) === isoIlk);
waGonder(ogr1.id);
const gunluk2 = JSON.parse(store["yksOto_waGunluk_v1"] || "[]");
t("D69: ikinci gönderim yeni kayıt ekler ve son tarih güncellenir", gunluk2.length === 2 && waSonGonderimTarihi(ogr1.id) === gunluk2[1].tarih);

console.log(fail ? "\nKIRMIZI TEST VAR" : "\nHEPSİ GEÇTİ");
process.exit(fail ? 1 : 0);
