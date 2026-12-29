/* scripts/tarih-matrisi.mjs — TARİH MATRİSİ KONTROLÜ: kayıtlı tüm regresyon süitlerini
   sabit sınır tarihlerinde (Pazar, ay başı, ay sonu/yıl sonu, yıl başı, artık gün) koşturur.
   Yöntem:
     1) Kontrol koşumu: her matris tarihi için --import preload ile Date'in gerçekten
        sabitlendiği AYRI bir Node sürecinde kanıtlanır (yanlışlıkla gerçek tarihte koşum yok).
     2) Matris: suit-manifest.mjs'teki TÜM kayıtlı süitler × sabit tarihler. Her koşum kendi
        Node sürecinde, TZ=UTC ve SABIT_TARIH=<tarih>T12:00:00Z ortamıyla koşar.
     3) Kapı (test.mjs ile aynı fikir): exit 0 · ✗ yok · TEK SUITE_DONE marker ·
        marker adı == süit · kosan == beklenen == manifest[süit] · ✓ satır sayısı == manifest[süit].
     4) Sonuçlar deterministik sırada basılır; en az bir koşum düşerse exit 1.
   Kullanım:
     npm run tarih-matrisi                  (tam matris: 5 sabit tarih)
     node scripts/tarih-matrisi.mjs            (varsayılan 4 işçi)
     node scripts/tarih-matrisi.mjs --hizli    (hızlı: Pazar + ay/yıl sonu = 2 tarih; ana CI)
     node scripts/tarih-matrisi.mjs --isci=2   (1..8 işçi)
   --hizli ile --isci birlikte kullanılabilir. Argümansız çağrı tam matristir (nightly + yerel).
   Kaynak dosyalara yazmaz; yalnız okur ve süreç koşturur. */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { manifest } from "../suit-manifest.mjs";

const KOK = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PRELOAD_URL = pathToFileURL(join(KOK, "scripts", "tarih-sabitle.mjs")).href;

/* Sabit matris: tarih etiketi + ISO an (12:00 UTC — gün sınırı kayması olmasın diye öğle). */
const MATRIS = [
  { etiket: "Ay başı (Salı)", iso: "2026-12-01T12:00:00.000Z" },
  { etiket: "Pazar", iso: "2026-12-06T12:00:00.000Z" },
  { etiket: "Ay sonu + Yıl sonu (Perşembe)", iso: "2026-12-31T12:00:00.000Z" },
  { etiket: "Yıl başı (Cuma)", iso: "2027-01-01T12:00:00.000Z" },
  { etiket: "Artık gün (29 Şubat, Salı)", iso: "2028-02-29T12:00:00.000Z" },
];

/* Hızlı sürüm (--hizli): yalnız iki kritik tarih. Tam matris nightly ve yerel çağrıda koşar;
   hızlı + nightly birleşimi 5 tarihin tamamını kapsar. */
const HIZLI_ISO = [
  "2026-12-06T12:00:00.000Z", /* Pazar */
  "2026-12-31T12:00:00.000Z", /* Ay sonu + Yıl sonu */
];
const HIZLI = process.argv.includes("--hizli");
const MATRIS_SECILEN = HIZLI ? MATRIS.filter((t) => HIZLI_ISO.includes(t.iso)) : MATRIS;
if (HIZLI && MATRIS_SECILEN.length !== HIZLI_ISO.length) {
  console.error("TARIH MATRISI KIRMIZI: --hizli tarih listesi MATRIS ile uyuşmuyor.");
  process.exit(1);
}

const isciArg = process.argv.find((a) => a.startsWith("--isci="));
const ISCI_SAYISI = isciArg ? Number(isciArg.slice("--isci=".length)) : 4;
if (!Number.isInteger(ISCI_SAYISI) || ISCI_SAYISI < 1 || ISCI_SAYISI > 8) {
  console.error("TARIH MATRISI KIRMIZI: --isci=1..8 arasında tam sayı olmalı.");
  process.exit(1);
}
if (!existsSync(join(KOK, "scripts", "tarih-sabitle.mjs"))) {
  console.error("TARIH MATRISI KIRMIZI: scripts/tarih-sabitle.mjs yok.");
  process.exit(1);
}

/* Alt süreç: verilen node argümanlarını çalıştırır, çıktıyı tamponlar (zaman aşımlı). */
function kosNode(args, envEk, zamanAsimiMs = 60000) {
  return new Promise((resolveSonuc) => {
    const p = spawn(process.execPath, args, { cwd: KOK, env: { ...process.env, ...envEk } });
    const parcalar = [];
    let bitti = false;
    const zaman = setTimeout(() => {
      try { p.kill("SIGKILL"); } catch {}
    }, zamanAsimiMs);
    p.stdout.on("data", (d) => parcalar.push(d));
    p.stderr.on("data", (d) => parcalar.push(d));
    const bitir = (status, sinyal) => {
      if (bitti) return;
      bitti = true;
      clearTimeout(zaman);
      resolveSonuc({ cikti: Buffer.concat(parcalar).toString("utf8"), status, sinyal });
    };
    p.on("close", (kod, sinyal) => bitir(kod, sinyal));
    p.on("error", () => bitir(null, null));
  });
}

/* 1) Kontrol koşumu: preload gerçekten "şimdi"yi sabitliyor mu? */
const kontrolKodu = [
  "const d = new Date();",
  "const ok = d.toISOString() === process.env.SABIT_TARIH && Date.now() === Date.parse(process.env.SABIT_TARIH)",
  "  && typeof Date() === 'string' && d instanceof Date && new Date(2020, 0, 2).getFullYear() === 2020",
  "  && new Date('2020-01-02T00:00:00Z').toISOString() === '2020-01-02T00:00:00.000Z'",
  "  && Date.UTC(2020, 0, 2) === 1577923200000 && Date.parse('2020-01-02T00:00:00Z') === 1577923200000;",
  "if (!ok) { console.error('SABITLEME YOK: ' + d.toISOString()); process.exit(1); }",
  "console.log('SABIT:' + d.toISOString());",
].join(" ");
let hepsiOk = true;
for (const tarih of MATRIS_SECILEN) {
  const r = await kosNode(["--import", PRELOAD_URL, "-e", kontrolKodu], { TZ: "UTC", SABIT_TARIH: tarih.iso }, 15000);
  if (r.status !== 0 || r.cikti.trim() !== "SABIT:" + tarih.iso) {
    console.error(`TARIH MATRISI KIRMIZI: kontrol koşumu başarısız (${tarih.iso}, exit ${r.status}) ${r.cikti.trim()}`);
    hepsiOk = false;
  }
}
if (!hepsiOk) process.exit(1);

/* 2) Matris: kayıtlı süitler × sabit tarihler */
const suitler = Object.keys(manifest);
const isler = [];
for (const tarih of MATRIS_SECILEN) for (const suit of suitler) isler.push({ tarih, suit });
const sonuclar = new Array(isler.length);
let sirada = 0;

async function isci() {
  for (;;) {
    const i = sirada++;
    if (i >= isler.length) return;
    const { tarih, suit } = isler[i];
    const r = await kosNode(["--import", PRELOAD_URL, suit], { TZ: "UTC", SABIT_TARIH: tarih.iso }, 60000);
    const cikti = r.cikti;
    const markerlar = [...cikti.matchAll(/^SUITE_DONE:(\S+):(\d+):(\d+)$/gm)];
    const okSatir = (cikti.match(/^\s*✓ /gm) || []).length;
    const kotuSatir = (cikti.match(/✗/g) || []).length;
    const beklenen = manifest[suit];
    const hatalar = [];
    if (r.status !== 0) hatalar.push("exit " + r.status + (r.sinyal ? " (" + r.sinyal + ")" : ""));
    if (kotuSatir > 0) hatalar.push(kotuSatir + " kırmızı assertion");
    if (markerlar.length === 0) hatalar.push("SUITE_DONE yok");
    else if (markerlar.length > 1) hatalar.push(markerlar.length + " SUITE_DONE (çift)");
    else {
      const [, ad, kosan, bek] = markerlar[0];
      if (ad !== suit) hatalar.push("marker adı " + ad);
      if (+kosan !== +bek) hatalar.push(`kosan=${kosan} ≠ beklenen=${bek}`);
      if (+bek !== beklenen) hatalar.push(`beklenen=${bek} ≠ manifest=${beklenen}`);
      if (okSatir !== beklenen) hatalar.push(`✓ satır sayısı ${okSatir} ≠ manifest=${beklenen}`);
    }
    sonuclar[i] = { tarih, suit, ok: hatalar.length === 0, hatalar, okSatir, cikti };
  }
}
await Promise.all(Array.from({ length: ISCI_SAYISI }, () => isci()));

/* 3) Rapor: tarih sırasına göre özet; düşenler ayrıntılı */
const toplamAssertion = suitler.reduce((a, s) => a + manifest[s], 0);
let toplamKosum = 0, gecenKosum = 0, gecenAssertion = 0;
const dusenler = [];
for (const tarih of MATRIS_SECILEN) {
  const gunSonuc = sonuclar.filter((x) => x.tarih === tarih);
  const gecen = gunSonuc.filter((x) => x.ok);
  const gunAssertion = gunSonuc.reduce((a, x) => a + x.okSatir, 0);
  toplamKosum += gunSonuc.length;
  gecenKosum += gecen.length;
  gecenAssertion += gunAssertion;
  console.log(`${gecen.length === gunSonuc.length ? "✓" : "✗"} ${tarih.etiket} · ${tarih.iso} — ${gecen.length}/${gunSonuc.length} süit · ${gunAssertion}/${toplamAssertion} assertion`);
  for (const x of gunSonuc) {
    if (x.ok) continue;
    dusenler.push(`${tarih.iso} ${x.suit}: ${x.hatalar.join(", ")}`);
    const ilkKotu = x.cikti.split("\n").filter((s) => /✗|HATA|Error/.test(s)).slice(0, 3).join(" | ");
    if (ilkKotu) console.log("    ↳ " + x.suit + ": " + ilkKotu);
  }
}

console.log("");
if (dusenler.length === 0) {
  console.log(`TARIH MATRISI YEŞİL${HIZLI ? " (hızlı)" : ""}: ${suitler.length} süit × ${MATRIS_SECILEN.length} sabit tarih = ${toplamKosum} koşum · ${gecenAssertion} assertion · BİREBİR ✓`);
  process.exit(0);
} else {
  console.log("DÜŞEN KOŞUMLAR:\n  - " + dusenler.join("\n  - "));
  console.log(`TARIH MATRISI KIRMIZI: ${gecenKosum}/${toplamKosum} koşum geçti.`);
  process.exit(1);
}
