/* scripts/senkron-kopya.mjs — TEK KOMUT: kök → public/ + isolate/ kopyalarını senkronla,
   üç index.html (kök + public + isolate) ?v= damgalarını canlı SHA16 ile güncelle ve doğrula.
   Kullanım:
     npm run senkron
     node scripts/senkron-kopya.mjs
   Kural: kök dosyalar doğruluk kaynağıdır. Beklenen damga dosyadan CANLI hesaplanır; sabit değer yoktur.
   - Kopyalar atomik yazılır (geçici dosya → doğrula → rename); içerik aynıysa dosyaya dokunulmaz.
   - index.html: kök → public/index.html + isolate/index.html kopyalanır; damga dört script için
     (app.js · ek-ders.js · takip-sistem.js · depo-indexeddb.js) güncellenir.
   - dist/ varsa dist kopyaları da kökle eşitlenir, dist/index.html damgası güncellenir ve sonunda
     scripts/publish-guard.mjs koşturulur (kırmızıysa bu script de kırmızı düşer).
   - Son adımda bağımsız doğrulama: her hedefte byte-birebirlik + her index.html'de damga == SHA16.
   Idempotent: ikinci koşu hiçbir dosyayı değiştirmez. */
import { readFileSync, writeFileSync, existsSync, renameSync, rmSync, mkdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, basename, join } from "node:path";
import { spawnSync } from "node:child_process";

const VARLIKLAR = [
  "app.js",
  "ek-ders.js",
  "takip-sistem.js",
  "depo-indexeddb.js",
  "vendor/xlsx.full.min.js",
  "vendor/tailwind.js",
  "vendor/fontawesome.css",
  "vendor/fonts.css",
  "vendor/html2canvas.js",
  "vendor/chart.js",
  "vendor/fonts/montserrat-900-italic.woff2",
];
const DAMGALANAN = ["app.js", "ek-ders.js", "takip-sistem.js", "depo-indexeddb.js"];
const HEDEFLER = ["public", "isolate"];
const DIST_VAR = existsSync("dist");
if (DIST_VAR) HEDEFLER.push("dist");
const INDEX_KOPYA = ["index.html", "public/index.html", "isolate/index.html"];
const DAMGA_DOSYALARI = INDEX_KOPYA.concat(existsSync("dist/index.html") ? ["dist/index.html"] : []);

const hatalar = [];
const shaBuf = (b) => createHash("sha256").update(b).digest("hex");
const shaDosya = (f) => shaBuf(readFileSync(f));

/* Atomik kopya: önce geçici dosyaya yaz, geri okuyup doğrula, sonra rename et. */
function atomikYaz(hedef, icerik) {
  mkdirSync(dirname(hedef), { recursive: true });
  const gecici = join(dirname(hedef), "." + basename(hedef) + ".tmp-" + process.pid);
  try {
    writeFileSync(gecici, icerik);
    const geri = readFileSync(gecici);
    if (geri.length !== icerik.length || shaBuf(geri) !== shaBuf(icerik)) {
      throw new Error("DOĞRULAMA BAŞARISIZ: " + gecici + " → " + hedef);
    }
    renameSync(gecici, hedef);
  } catch (e) {
    rmSync(gecici, { force: true });
    throw e;
  }
}

/* 1) Kök varlıklar: mevcut ve boş değil + SHA16 damgası */
const kokSha = {};
for (const f of VARLIKLAR) {
  if (!existsSync(f) || statSync(f).size === 0) { hatalar.push("KÖK VARLIK YOK/BOŞ: " + f); continue; }
  kokSha[f] = shaDosya(f);
}
if (!existsSync("index.html")) hatalar.push("KÖK index.html YOK");
if (hatalar.length) {
  console.error("SENKRON KIRMIZI — kök kaynak eksik:\n  - " + hatalar.join("\n  - "));
  process.exit(1);
}

/* 2) Kopyalar: kök → public + isolate (+ dist varsa) */
let guncellenen = 0, zatenGuncel = 0;
for (const hedef of HEDEFLER) {
  for (const f of VARLIKLAR) {
    const hedefYol = join(hedef, f);
    const kaynak = readFileSync(f);
    if (existsSync(hedefYol) && shaDosya(hedefYol) === kokSha[f]) { zatenGuncel++; continue; }
    atomikYaz(hedefYol, kaynak);
    console.log("  kopyalandı: " + hedefYol + " ← " + f + " (" + kokSha[f].slice(0, 16) + ")");
    guncellenen++;
  }
}

/* 3) index.html: önce KÖK damgaları güncelle, sonra kök → public + isolate kopyala, dist varsa damgasını güncelle */
const damga16 = {};
for (const f of DAMGALANAN) damga16[f] = kokSha[f].slice(0, 16);

function damgaGuncelle(h) {
  if (!existsSync(h)) { hatalar.push("DAMGA DOSYASI YOK: " + h); return; }
  const onceki = readFileSync(h, "utf8");
  let html = onceki;
  for (const f of DAMGALANAN) {
    const kacis = f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp('(src="' + kacis + '\\?v=)[0-9a-fA-F]+(")', "g");
    const bulunan = html.match(re) || [];
    if (bulunan.length !== 1) { hatalar.push(h + ": " + f + " damga etiketi " + bulunan.length + " kez bulundu (1 olmalı)"); continue; }
    html = html.replace(re, (m, p1, p2) => p1 + damga16[f] + p2);
  }
  if (html !== onceki) {
    atomikYaz(h, Buffer.from(html, "utf8"));
    console.log("  damga güncellendi: " + h);
    guncellenen++;
  }
}

damgaGuncelle("index.html");
const kokIndexGuncel = readFileSync("index.html");
for (const hedef of ["public/index.html", "isolate/index.html"]) {
  if (!existsSync(hedef) || shaBuf(readFileSync(hedef)) !== shaBuf(kokIndexGuncel)) {
    atomikYaz(hedef, kokIndexGuncel);
    console.log("  kopyalandı: " + hedef + " ← index.html");
    guncellenen++;
  }
}
if (DIST_VAR && existsSync("dist/index.html")) damgaGuncelle("dist/index.html");
if (hatalar.length) {
  console.error("SENKRON KIRMIZI:\n  - " + hatalar.join("\n  - "));
  process.exit(1);
}

/* 4) Bağımsız doğrulama: byte-birebirlik + damga == SHA16 */
const kokIndexSon = readFileSync("index.html");
for (const hedef of HEDEFLER) {
  for (const f of VARLIKLAR) {
    if (shaDosya(join(hedef, f)) !== kokSha[f]) hatalar.push("DOĞRULAMA: " + hedef + "/" + f + " kökle byte-birebir değil");
  }
}
for (const h of INDEX_KOPYA) {
  if (shaDosya(h) !== shaBuf(kokIndexSon)) hatalar.push("DOĞRULAMA: " + h + " kök index.html ile aynı değil");
}
for (const h of DAMGA_DOSYALARI) {
  const html = readFileSync(h, "utf8");
  for (const f of DAMGALANAN) {
    if (!html.includes('src="' + f + "?v=" + damga16[f] + '"')) hatalar.push("DOĞRULAMA: " + h + " " + f + " damgası ≠ SHA16 (" + damga16[f] + ")");
  }
}
if (hatalar.length) {
  console.error("SENKRON KIRMIZI — doğrulama düştü:\n  - " + hatalar.join("\n  - "));
  process.exit(1);
}
console.log("SENKRON YEŞİL: " + VARLIKLAR.length + " varlık × " + HEDEFLER.length + " hedef (" + HEDEFLER.join("+") + ") kökle byte-birebir; " +
  DAMGALANAN.length + " damga × " + DAMGA_DOSYALARI.length + " index.html = SHA16. Değişen: " + guncellenen + " · zaten güncel: " + zatenGuncel + ".");

/* 5) dist varsa resmi kalkanı da koştur (publish-guard kırmızıysa bu script kırmızı düşer) */
if (DIST_VAR) {
  const r = spawnSync(process.execPath, ["scripts/publish-guard.mjs"], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status || 1);
}
