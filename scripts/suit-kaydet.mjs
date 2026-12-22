/* scripts/suit-kaydet.mjs — TEK KOMUT: yeni bir test süitini beş kayıt yerine yaz ve sayıları doğrula.
   Kullanım:
     npm run suit-kaydet -- ks-yeni-suit.mjs
     node scripts/suit-kaydet.mjs ks-yeni-suit.mjs
   Yaptıkları:
     1) Süiti koşturur (node <süit>); exit 0 + TEK SUITE_DONE:<ad>:<kosan>:<beklenen> + kosan==beklenen şart.
     2) Assertion adlarını çıktıdaki ✓ satırlarından toplar; ✗ yok, adlar boş/tekrarlı değil, sayı marker ile eşit olmalı.
     3) test.mjs (suites listesi), suit-manifest.mjs, elle-vaka-manifesti.mjs, elle-vaka-adlari.mjs ve
        suit-vakalar/<süit>.txt dosyalarını ekler/günceller (idempotent: zaten doğruysa dokunmaz).
     4) Yazdıktan sonra bağımsız doğrular: modülleri taze import eder; beş yerdeki sayı/ad listesi koşumla birebir olmalı.
   Kırmızıda hiçbir dosya yazılmaz (koşum/ayrıştırma hataları önce yakalanır; yazım atomiktir). */
import { readFileSync, writeFileSync, existsSync, renameSync, rmSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const hatalar = [];
const bitir = () => {
  if (hatalar.length) {
    console.error("SUIT-KAYDET KIRMIZI:\n  - " + hatalar.join("\n  - "));
    process.exit(1);
  }
};

const arg = process.argv[2];
if (!arg) {
  console.error("Kullanım: node scripts/suit-kaydet.mjs <ks-suit.mjs>");
  process.exit(1);
}
const ad = basename(arg);
if (!/^[a-z0-9][a-z0-9-]*\.mjs$/.test(ad) || !existsSync(ad) || statSync(ad).size === 0) {
  console.error("SUIT-KAYDET KIRMIZI: süit dosyası kökte yok ya da ad geçersiz: " + ad);
  process.exit(1);
}
for (const gerekli of ["test.mjs", "suit-manifest.mjs", "elle-vaka-manifesti.mjs", "elle-vaka-adlari.mjs"]) {
  if (!existsSync(gerekli)) { console.error("SUIT-KAYDET KIRMIZI: kök dosya yok: " + gerekli); process.exit(1); }
}

/* 1-2) Süiti koştur ve çıktıyı ayrıştır */
const kosum = spawnSync(process.execPath, [ad], { encoding: "utf8", timeout: 180000 });
const cikti = (kosum.stdout || "") + (kosum.stderr || "");
if (kosum.status !== 0) {
  console.error("SUIT-KAYDET KIRMIZI: süit başarısız (exit " + kosum.status + "): " + ad);
  console.error(cikti.split("\n").filter((s) => /✗|HATA|Error/.test(s)).slice(0, 8).join("\n"));
  process.exit(1);
}
const markerlar = [...cikti.matchAll(/^SUITE_DONE:(\S+):(\d+):(\d+)$/gm)];
if (markerlar.length !== 1) { console.error("SUIT-KAYDET KIRMIZI: SUITE_DONE marker " + markerlar.length + " kez bulundu (1 olmalı)."); process.exit(1); }
const [, markerAd, kosanS, beklenenS] = markerlar[0];
const kosan = Number(kosanS), beklenen = Number(beklenenS);
if (markerAd !== ad) hatalar.push("marker adı uyuşmuyor: " + markerAd + " ≠ " + ad);
if (kosan !== beklenen) hatalar.push("kosan (" + kosan + ") ≠ beklenen (" + beklenen + ")");
if ((cikti.match(/✗/g) || []).length) hatalar.push("koşumda ✗ (kırmızı assertion) var");
const adlar = [...cikti.matchAll(/^\s*✓ (.*)$/gm)].map((m) => m[1].trim());
if (adlar.length !== kosan) hatalar.push("✓ satır sayısı (" + adlar.length + ") ≠ kosan (" + kosan + ")");
if (!adlar.length) hatalar.push("hiç assertion adı bulunamadı");
if (adlar.some((n) => !n)) hatalar.push("boş assertion adı var");
const tekrar = adlar.filter((n, i) => adlar.indexOf(n) !== i);
if (tekrar.length) hatalar.push("tekrarlı assertion adı: " + [...new Set(tekrar)].slice(0, 3).join(" | "));
bitir();
const sayi = adlar.length;

/* Atomik yazım */
const sha = (b) => createHash("sha256").update(b).digest("hex");
function atomikYaz(yol, icerik) {
  const buf = Buffer.isBuffer(icerik) ? icerik : Buffer.from(icerik, "utf8");
  const gecici = join(dirname(yol), "." + basename(yol) + ".tmp-" + process.pid);
  try {
    writeFileSync(gecici, buf);
    if (sha(readFileSync(gecici)) !== sha(buf)) throw new Error("doğrulama başarısız: " + gecici);
    renameSync(gecici, yol);
  } catch (e) {
    rmSync(gecici, { force: true });
    throw e;
  }
}
const kacis = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* 3a) test.mjs — suites listesine ekle (tam 1 kez) */
function testGuncelle(src) {
  const re = new RegExp('"' + kacis(ad) + '"', "g");
  const kez = (src.match(re) || []).length;
  if (kez === 1) return { src, durum: "zaten kayıtlı" };
  if (kez > 1) { hatalar.push("test.mjs'te " + ad + " " + kez + " kez geçiyor (1 olmalı)"); return { src, durum: "hata" }; }
  const bas = "const suites = [";
  const i = src.indexOf(bas);
  if (i < 0) { hatalar.push("test.mjs'te suites dizisi bulunamadı"); return { src, durum: "hata" }; }
  const j = src.indexOf("];", i);
  if (j < 0) { hatalar.push("test.mjs'te suites dizisi kapanışı bulunamadı"); return { src, durum: "hata" }; }
  const icerik = src.slice(i + bas.length, j).replace(/\s+$/, "");
  const ayrac = icerik.endsWith(",") ? "" : ",";
  return { src: src.slice(0, i + bas.length) + icerik + ayrac + ' "' + ad + '"' + src.slice(j), durum: "eklendi" };
}

/* 3b) sayı manifestleri — anahtar varsa sayıyı güncelle, yoksa sona ekle */
function sayiManifestGuncelle(src, baslik) {
  const re = new RegExp('("' + kacis(ad) + '"\\s*:\\s*)(\\d+)');
  const eslesme = src.match(re);
  if (eslesme) {
    if (Number(eslesme[2]) === sayi) return { src, durum: "zaten doğru" };
    return { src: src.replace(re, (m, p1) => p1 + sayi), durum: "sayı güncellendi" };
  }
  const i = src.indexOf(baslik);
  if (i < 0) { hatalar.push(baslik + " bulunamadı"); return { src, durum: "hata" }; }
  const j = src.indexOf("\n};", i);
  if (j < 0) { hatalar.push(baslik + " kapanışı bulunamadı"); return { src, durum: "hata" }; }
  let govde = src.slice(0, j).replace(/\s+$/, "");
  if (!govde.endsWith(",")) govde += ",";
  return { src: govde + '\n  "' + ad + '": ' + sayi + src.slice(j), durum: "eklendi" };
}

/* 3c) elle-vaka-adlari — süit varsa diziyi yenile, yoksa ekle */
function adListesiBlok() {
  return '   "' + ad + '": [\n' + adlar.map((n) => "      " + JSON.stringify(n)).join(",\n") + "\n   ]";
}
function adlariGuncelle(src) {
  const re = new RegExp('(   "' + kacis(ad) + '": \\[)[\\s\\S]*?(\\n   \\])');
  if (re.test(src)) {
    const yeni = src.replace(re, () => adListesiBlok());
    return { src: yeni, durum: yeni === src ? "zaten doğru" : "adlar güncellendi" };
  }
  const bas = "export const elleVakaAdlari = {";
  const i = src.indexOf(bas);
  if (i < 0) { hatalar.push("elle-vaka-adlari.mjs başlığı bulunamadı"); return { src, durum: "hata" }; }
  const j = src.indexOf("\n};", i);
  if (j < 0) { hatalar.push("elle-vaka-adlari.mjs kapanışı bulunamadı"); return { src, durum: "hata" }; }
  let govde = src.slice(0, j).replace(/\s+$/, "");
  if (!govde.endsWith(",")) govde += ",";
  return { src: govde + "\n" + adListesiBlok() + src.slice(j), durum: "eklendi" };
}

/* Dosyaları oku → bellekte dönüştür → hepsi başarılıysa yaz */
const eski = {
  test: readFileSync("test.mjs", "utf8"),
  manifest: readFileSync("suit-manifest.mjs", "utf8"),
  elle: readFileSync("elle-vaka-manifesti.mjs", "utf8"),
  adlar: readFileSync("elle-vaka-adlari.mjs", "utf8"),
};
const yeniTest = testGuncelle(eski.test);
const yeniManifest = sayiManifestGuncelle(eski.manifest, "export const manifest = {");
const yeniElle = sayiManifestGuncelle(eski.elle, "export const elleManifest = {");
const yeniAdlar = adlariGuncelle(eski.adlar);
bitir();

const yazilacak = [
  ["test.mjs", eski.test, yeniTest.src, yeniTest.durum],
  ["suit-manifest.mjs", eski.manifest, yeniManifest.src, yeniManifest.durum],
  ["elle-vaka-manifesti.mjs", eski.elle, yeniElle.src, yeniElle.durum],
  ["elle-vaka-adlari.mjs", eski.adlar, yeniAdlar.src, yeniAdlar.durum],
];
const txtYol = "suit-vakalar/" + ad + ".txt";
const txtIcerik = adlar.join("\n") + "\n";
const eskiTxt = existsSync(txtYol) ? readFileSync(txtYol, "utf8") : null;
const txtDurum = eskiTxt === txtIcerik ? "zaten doğru" : (eskiTxt === null ? "eklendi" : "güncellendi");
const degisen = [];
for (const [yol, onceki, sonraki, durum] of yazilacak) {
  if (sonraki !== onceki) { atomikYaz(yol, sonraki); degisen.push(yol + " (" + durum + ")"); }
  else console.log("  " + yol + ": " + durum + " → dokunulmadı");
}
if (eskiTxt !== txtIcerik) { atomikYaz(txtYol, txtIcerik); degisen.push(txtYol + " (" + txtDurum + ")"); }
else console.log("  " + txtYol + ": zaten doğru → dokunulmadı");

/* 4) Bağımsız doğrulama: modülleri taze import et, beş yeri koşumla karşılaştır */
const modYolu = (f) => pathToFileURL(resolve(f)).href + "?v=" + Date.now() + "-" + Math.random();
const { manifest } = await import(modYolu("suit-manifest.mjs"));
const { elleManifest } = await import(modYolu("elle-vaka-manifesti.mjs"));
const { elleVakaAdlari } = await import(modYolu("elle-vaka-adlari.mjs"));
const testSrc = readFileSync("test.mjs", "utf8");
const testKez = (testSrc.match(new RegExp('"' + kacis(ad) + '"', "g")) || []).length;
if (testKez !== 1) hatalar.push("DOĞRULAMA: test.mjs'te " + ad + " " + testKez + " kez (1 olmalı)");
if (manifest[ad] !== sayi) hatalar.push("DOĞRULAMA: suit-manifest " + manifest[ad] + " ≠ " + sayi);
if (elleManifest[ad] !== sayi) hatalar.push("DOĞRULAMA: elle-vaka-manifesti " + elleManifest[ad] + " ≠ " + sayi);
const elleAdlar = elleVakaAdlari[ad];
if (!Array.isArray(elleAdlar) || elleAdlar.length !== sayi) hatalar.push("DOĞRULAMA: elle-vaka-adlari uzunluğu " + (Array.isArray(elleAdlar) ? elleAdlar.length : "yok") + " ≠ " + sayi);
else {
  const fark = adlar.findIndex((n, i) => n !== elleAdlar[i]);
  if (fark >= 0) hatalar.push("DOĞRULAMA: elle-vaka-adlari #" + (fark + 1) + " farklı: " + JSON.stringify(elleAdlar[fark]));
}
const txtSon = readFileSync(txtYol, "utf8").split("\n").filter(Boolean);
if (txtSon.length !== sayi) hatalar.push("DOĞRULAMA: " + txtYol + " satır " + txtSon.length + " ≠ " + sayi);
else {
  const fark = adlar.findIndex((n, i) => n !== txtSon[i]);
  if (fark >= 0) hatalar.push("DOĞRULAMA: " + txtYol + " #" + (fark + 1) + " farklı: " + JSON.stringify(txtSon[fark]));
}
bitir();
console.log("SUIT-KAYDET YEŞİL: " + ad + " · " + sayi + " assertion · test.mjs " + yeniTest.durum + " · suit-manifest " + manifest[ad] +
  " · elle-manifest " + elleManifest[ad] + " · elle-adlar " + elleAdlar.length + " · " + txtYol + " " + txtDurum +
  (degisen.length ? " · değişen: " + degisen.length + " dosya" : " · değişen: 0 dosya"));
