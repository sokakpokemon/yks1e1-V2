let __kosan = 0; /* SAYAÇ KAPISI: yalnız t() assertion çağrıları sayılır (kosan=beklenen manifest) */
process.on("exit", (c) => { if (c !== 0) return;   if (__kosan !== 18) { console.error("SUITE_DONE UYUŞMAZLIĞI: ks-takip-bolum.mjs kosan=" + __kosan + " beklenen=18"); process.exitCode = 1; } else { console.log("SUITE_DONE:ks-takip-bolum.mjs:" + __kosan + ":18"); } });
/* ks-takip-bolum.mjs — TAKIP-BOLUM süiti
   Kapsam: Takip alt sekmeleri (9 sekme) tek başlık ("Bölümler") altında açılır-kapanır çubuk.
   MASTER TOGGLE: kapalıyken hem #takipSecimleri hem #takipIcerik gizlenir (hidden + display:none).
   Varsayılan kapalı · localStorage anahtarı yksTakipBolumAcik ile hatırlama · başlıkta kapalıyken
   aktif sekme adı (.takip-alt-btn.aktif → data-alt eşlemesi) · takipSekmeAc derin bağlantı yardımcısı ·
   gosterAlt gövdesi ve çağrıları değişmedi · Genel Bakış yönlendirmeleri yardımcıya bağlandı. */
import { readFileSync } from "node:fs";
const html = readFileSync("index.html", "utf8");
const appSrc = readFileSync("app.js", "utf8");
const takipSrc = readFileSync("takip-sistem.js", "utf8");
const tsrc = readFileSync("test.mjs", "utf8");

let fail = 0;
const t = (name, cond, extra) => { __kosan++; console.log((cond ? "  ✓ " : "  ✗ ") + name); if (!cond) { fail = 1; if (extra !== undefined) console.log("     ↳ " + extra); } };

/* ---- 1) index.html: başlık butonu + sıra ---- */
const barIdx = html.indexOf('id="takipBolumBar"');
const secIdx = html.indexOf('id="takipSecimleri"');
const barBas = barIdx >= 0 ? html.slice(barIdx, barIdx + 700) : "";
const barTag = barIdx >= 0 ? html.slice(html.lastIndexOf("<button", barIdx), html.indexOf(">", barIdx) + 1) : "";
t("başlık gerçek <button type=\"button\">: takipBolumBar + aria-expanded=false + aria-controls=takipSecimleri + onclick=takipBolumToggle()",
  barIdx > 0 && barTag.startsWith('<button type="button"') &&
  barTag.includes('id="takipBolumBar"') && barTag.includes('aria-expanded="false"') && barTag.includes('aria-controls="takipSecimleri"') && barTag.includes('onclick="takipBolumToggle()"'));
t("başlıkta 'Bölümler' + kapalıyken aktif sekme adı '· Ders Yoklaması' + chevron ilk halde rotate-180 YOK (kapalıyken aşağı); emoji yok; takip-alt-btn sınıfı ALMAZ",
  barBas.includes("Bölümler") && barBas.includes('id="takipBolumAktif"') && barBas.includes("· Ders Yoklaması") &&
  barBas.includes('id="takipBolumOk"') && !/rotate-180/.test(barBas) && !/takip-alt-btn/.test(barBas) && !/📈|📊|✉️|📞/.test(barBas));
t("sıra: takipBaslikSatiri < birebirKatilimOzet < takipBolumBar < takipSecimleri; __waTaslakBtn < takipSecimleri (ks-birebir-katilim uyumu)",
  html.indexOf('id="takipBaslikSatiri"') > 0 && html.indexOf('id="takipBaslikSatiri"') < html.indexOf('id="birebirKatilimOzet"') &&
  html.indexOf('id="birebirKatilimOzet"') < barIdx && barIdx < secIdx &&
  html.indexOf('id="__waTaslakBtn"') > html.indexOf('id="takipBaslikSatiri"') && html.indexOf('id="__waTaslakBtn"') < secIdx);
const icerikIdx = html.indexOf('id="takipIcerik"');
t("#takipSecimleri ve #takipIcerik hidden + iki [hidden] CSS kuralı; 6 statik buton doğrudan çocuk (data-alt sırası, tek id)",
  secIdx > 0 && html.slice(secIdx, html.indexOf(">", secIdx)).includes(" hidden") && html.includes("#takipSecimleri[hidden] { display: none !important; }") &&
  icerikIdx > secIdx && html.slice(icerikIdx, html.indexOf(">", icerikIdx)).includes(" hidden") && html.includes("#takipIcerik[hidden] { display: none !important; }") &&
  (html.match(/id="takipSecimleri"/g) || []).length === 1 && (html.match(/id="takipIcerik"/g) || []).length === 1 &&
  html.indexOf('data-alt="yoklama"') > secIdx && html.indexOf('data-alt="yoklama"') < html.indexOf('data-alt="odevler"') && html.indexOf('data-alt="odevler"') < html.indexOf('data-alt="kutuphane"'));

/* ---- 2) takip-sistem.js: blok + gosterAlt dokunulmazlığı ---- */
const blokBas = takipSrc.indexOf("/* ---- TAKIP-BOLUM-BASLANGIC");
const blokSon = takipSrc.indexOf("/* ---- TAKIP-BOLUM-SON ---- */") + "/* ---- TAKIP-BOLUM-SON ---- */".length;
const blok = blokBas >= 0 && blokSon > blokBas ? takipSrc.slice(blokBas, blokSon) : "";
const etiketler = [["yoklama", "Ders Yoklaması"], ["odevler", "Ödevler"], ["kutuphane", "Kütüphane"], ["sinav", "Sınav Yoklaması"], ["gorusmeler", "Görüşmeler"], ["analiz", "Analiz"], ["denemeler", "Deneme Sınavı"], ["raporlar", "Rapor Merkezi"], ["veli", "Veli Özetleri"]];
t("TAKIP-BOLUM bloğu: anahtar yksTakipBolumAcik + 9 sekme etiketi tam + DB/arşiv anahtarına yazmaz",
  blok.length > 1000 && blok.includes('var TAKIP_BOLUM_ANAHTAR = "yksTakipBolumAcik";') &&
  etiketler.every(([k, v]) => blok.includes(k + ': "' + v + '"')) && !blok.includes("yksOto_arsiv_v1") && !blok.includes("saveDB"));
const gosterFn = takipSrc.slice(takipSrc.indexOf("window.gosterAlt = function (alt) {"), takipSrc.indexOf("// === SINAV YOKLAMASI"));
t("gosterAlt gövdesi değişmedi: tek tanım + 'denemeler' dalı aynı + çubuk açma kodu gövdede yok",
  (takipSrc.match(/window\.gosterAlt = function \(alt\)/g) || []).length === 1 &&
  /alt === "denemeler" && typeof window\.__dsEkran === "function"\) icerik\.innerHTML = window\.__dsEkran\(\)/.test(gosterFn) &&
  !gosterFn.includes("takipBolum") && !gosterFn.includes("takipSekmeAc"));
t("gosterAlt çağrı sayısı korunur (takip-sistem.js 15 = eski 14 + takipSekmeAc içi 1 · app.js 2) + ilk çizim gosterAlt('yoklama')",
  (takipSrc.match(/window\.gosterAlt\(/g) || []).length === 15 && (appSrc.match(/window\.gosterAlt\(/g) || []).length === 2 &&
  takipSrc.includes('try { window.gosterAlt("yoklama"); } catch (e) { console.warn("[gosterAlt] ilk çizim:", e); }'));

/* ---- 3) Blok davranışı: sahte DOM ile yalıtılmış koşum ---- */
function kurulum(opts) {
  opts = opts || {};
  const reg = {}, store = Object.assign({}, opts.store || {}), cagri = { gosterAlt: [], scroll: [] };
  const siniflar = new Set(opts.siniflar || []);
  const mkEl = (id, extra) => Object.assign({
    id, textContent: "", hidden: false, style: { display: "" }, _attrs: {},
    getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    removeAttribute(k) { delete this._attrs[k]; },
    scrollIntoView(o) { cagri.scroll.push([id, o && o.block]); },
    classList: { toggle(c, f) { if (f) siniflar.add(c); else siniflar.delete(c); }, contains(c) { return siniflar.has(c); } }
  }, extra || {});
  const bar = mkEl("takipBolumBar", { _attrs: { "aria-expanded": "false" } });
  const panel = mkEl("takipSecimleri", { hidden: true });
  const icerik = mkEl("takipIcerik", { hidden: true, style: { display: "none" } });
  const ok = mkEl("takipBolumOk");
  const etiket = mkEl("takipBolumAktif");
  const aktifBtn = { getAttribute: (k) => (k === "data-alt" ? (opts.aktif || "yoklama") : null) };
  reg.takipBolumBar = bar; reg.takipSecimleri = panel; reg.takipIcerik = icerik; reg.takipBolumOk = ok; reg.takipBolumAktif = etiket; reg.takipBolum = mkEl("takipBolum");
  const document = { getElementById: (id) => reg[id] || null, querySelector: (sel) => (sel === ".takip-alt-btn.aktif" ? aktifBtn : null) };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const window = { gosterAlt: (a) => { cagri.gosterAlt.push(a); } };
  if (opts.gosterAlt) window.gosterAlt = opts.gosterAlt;
  const fn = new Function("document", "localStorage", "window", blok + "\n return { takipBolumAcikMi, takipBolumDurumUygula, takipBolumToggle, takipBolumTercihUygula, takipSekmeAc, TAKIP_SEKME_ETIKET, TAKIP_BOLUM_ANAHTAR };");
  const api = fn(document, localStorage, window);
  return { api, bar, panel, icerik, ok, etiket, store, cagri, siniflar };
}

console.log("1) Varsayılan kapalı:");
const k0 = kurulum();
k0.api.takipBolumTercihUygula();
t("boş localStorage → çubuk kapalı: panel + içerik hidden/display none + aria-expanded=false + chevron rotate-180 YOK (aşağı) + etiket '· Ders Yoklaması'",
  k0.panel.hidden === true && k0.panel.style.display === "none" && k0.icerik.hidden === true && k0.icerik.style.display === "none" &&
  k0.bar.getAttribute("aria-expanded") === "false" &&
  !k0.siniflar.has("rotate-180") && k0.etiket.textContent === "· Ders Yoklaması" && k0.api.takipBolumAcikMi() === false);

console.log("2) Açma/kapama + hatırlama:");
const k1 = kurulum();
k1.api.takipBolumTercihUygula();
const acikSonuc = k1.api.takipBolumToggle();
t("başlığa tıkla (takipBolumToggle) → açık: panel + içerik görünür + aria-expanded=true + rotate-180 eklenir (yukarı) + tercih '1' yazılır",
  acikSonuc === true && k1.panel.hidden === false && k1.panel.style.display === "" && k1.icerik.hidden === false && k1.icerik.style.display === "" &&
  k1.bar.getAttribute("aria-expanded") === "true" &&
  k1.siniflar.has("rotate-180") && k1.store.yksTakipBolumAcik === "1" && k1.api.takipBolumAcikMi() === true);
t("açıkken başlıkta aktif sekme adı gösterilmez (etiket boş + gizli)",
  k1.etiket.textContent === "" && k1.etiket.style.display === "none");
const k1b = kurulum({ store: { yksTakipBolumAcik: "1" } });
k1b.api.takipBolumTercihUygula();
t("tercih '1' ile yeniden yükleme → çubuk açık gelir (aria-expanded=true, panel + içerik görünür, rotate-180 var)",
  k1b.bar.getAttribute("aria-expanded") === "true" && k1b.panel.hidden === false && k1b.panel.style.display === "" &&
  k1b.icerik.hidden === false && k1b.icerik.style.display === "" && k1b.siniflar.has("rotate-180"));
const k2 = kurulum({ store: { yksTakipBolumAcik: "1" } });
k2.api.takipBolumTercihUygula();
const kapatSonuc = k2.api.takipBolumToggle();
t("başlığa tekrar tıkla → kapanır: panel + içerik hidden + aria-expanded=false + rotate-180 yok + tercih '0' yazılır",
  kapatSonuc === false && k2.panel.hidden === true && k2.panel.style.display === "none" && k2.icerik.hidden === true && k2.icerik.style.display === "none" &&
  k2.bar.getAttribute("aria-expanded") === "false" &&
  !k2.siniflar.has("rotate-180") && k2.store.yksTakipBolumAcik === "0");
const k2b = kurulum({ store: { yksTakipBolumAcik: "0" } });
k2b.api.takipBolumTercihUygula();
t("tercih '0' ile yeniden yükleme → çubuk kapalı gelir (panel + içerik hidden); başlıkta aktif sekme adı görünür",
  k2b.panel.hidden === true && k2b.icerik.hidden === true && k2b.bar.getAttribute("aria-expanded") === "false" && k2b.etiket.textContent === "· Ders Yoklaması");

console.log("3) Başlıkta aktif sekme adı (.aktif tek kaynak):");
const etiketSonuclari = etiketler.map(([kod, ad]) => {
  const k = kurulum({ store: { yksTakipBolumAcik: "0" }, aktif: kod });
  k.api.takipBolumTercihUygula();
  return k.etiket.textContent === "· " + ad;
});
t("9 sekmenin tamamı .takip-alt-btn.aktif[data-alt] → '· <etiket>' eşlemesine dönüşür",
  etiketSonuclari.every(Boolean) && etiketler.length === 9 &&
  Object.keys(kurulum().api.TAKIP_SEKME_ETIKET).length === 9);

console.log("4) Derin bağlantı yardımcısı takipSekmeAc:");
const k3 = kurulum({ store: {}, aktif: "yoklama" });
k3.api.takipBolumTercihUygula();
const donus = k3.api.takipSekmeAc("raporlar", "takipBolum");
t("takipSekmeAc('raporlar','takipBolum'): çubuğu + içeriği açar + gosterAlt('raporlar') çağırır + hedefe scrollIntoView(block:start) + tercih yazmaz",
  donus === true && k3.bar.getAttribute("aria-expanded") === "true" && k3.panel.hidden === false && k3.icerik.hidden === false && k3.icerik.style.display === "" &&
  k3.cagri.gosterAlt.length === 1 && k3.cagri.gosterAlt[0] === "raporlar" &&
  k3.cagri.scroll.length === 1 && k3.cagri.scroll[0][0] === "takipBolum" && k3.cagri.scroll[0][1] === "start" &&
  !("yksTakipBolumAcik" in k3.store));
const k4 = kurulum({ store: {}, aktif: "yoklama" });
k4.api.takipBolumTercihUygula();
const k4Kapali = { panel: k4.panel.hidden, icerik: k4.icerik.hidden };
k4.api.takipSekmeAc("odevler", "takipBolum");
t("kapalıyken #takipIcerik hidden; takipSekmeAc sonrası #takipSecimleri ve #takipIcerik ikisi de açık (hidden kalkar, display boş, aria-expanded=true)",
  k4Kapali.panel === true && k4Kapali.icerik === true &&
  k4.panel.hidden === false && k4.icerik.hidden === false && k4.icerik.style.display === "" && k4.panel.style.display === "" &&
  k4.bar.getAttribute("aria-expanded") === "true");

console.log("5) Genel Bakış yönlendirmeleri + kopyalar + kayıt:");
t("app.js genelBakisGit: eksik veli → takipSekmeAc('raporlar','takipBolum') · geciken ödev → takipSekmeAc('odevler','takipBolum'); #takipBolum kaydırması korunur",
  appSrc.includes('window.takipSekmeAc("raporlar", "takipBolum")') && appSrc.includes('window.takipSekmeAc("odevler", "takipBolum")') &&
  (appSrc.match(/window\.takipSekmeAc\(/g) || []).length === 2 &&
  (appSrc.match(/var t2 = document\.getElementById\("takipBolum"\)/g) || []).length === 1 &&
  (appSrc.match(/var t = document\.getElementById\("takipBolum"\)/g) || []).length === 1);
const kopyalar = ["index.html", "public/index.html", "isolate/index.html"].map((p) => readFileSync(p, "utf8"));
t("üç index.html kopyası da takipBolumBar + hidden #takipSecimleri + hidden #takipIcerik + takipBolumAktif içerir; ks-takip-bolum.mjs test.mjs'te tam 1 kez",
  kopyalar.every((s) => s.includes('id="takipBolumBar"') && s.includes('id="takipBolumAktif"') && s.includes('id="takipSecimleri" class="flex flex-wrap gap-2 mb-6" hidden') && s.includes('id="takipIcerik" class="takip-icerik" hidden')) &&
  (tsrc.match(/ks-takip-bolum\.mjs/g) || []).length === 1);
