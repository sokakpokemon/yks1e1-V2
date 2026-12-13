# YKS Birebir Takip

YKS kurs/etüt merkezleri için **birebir ders takip uygulaması**. Uygulama tamamen tarayıcıda
çalışır: sunucu, hesap veya veritabanı yoktur. Tüm veri kullanıcının bilgisayarında kalır.

## Ne yapar

- Birebir ders planlama (öğrenci, ders, konu, öğretmen, tarih, saat) ve haftalık/günlük çizelge.
- Öğrenci istek havuzu: istek ekleme, filtreleme, isteği plana aktarma, ortak grup isteği.
- Grup birebir dersleri: ana öğrenci + ek üyeler, katılım durumu.
- Dönem (periyot) yönetimi: dönem seçici, dönem kopyalama, dönem bazlı raporlar.
- Sağlık raporu / rapor merkezi: tarih bazlı ders listesi, öğrenci devamsızlığı, çakışma raporu.
- WhatsApp mesaj önizlemesi ve ders kartı PNG üretimi. Gönderim bağlantısı evrensel
  `https://wa.me/` biçimindedir; masaüstünde ve mobilde aynı çalışır.
- Excel/CSV dışa aktarma (kadro, dersler, istekler, ek dersler, sınıf programı) ve atomik içe
  aktarma: kuru çalıştırma önizlemesi → onay → tek yazım. Hata varsa hiçbir veri değişmez.
- Otomatik yedek: `localStorage` yanında IndexedDB tabanlı yedek katmanı.

## Teknolojiler

- **Vanilla JavaScript (ES5 uyumlu sözdizimi)** — framework yok, state global `DB` nesnesinde.
- **HTML + Tailwind CSS** — önceden derlenmiş `vendor/tailwind.js` ve `src/index.css`.
- **localStorage** — birincil veri deposu (`LS_KEY`), **IndexedDB** — otomatik yedek.
- **Vite** — yalnızca geliştirme sunucusu ve dağıtım klasörü üretimi için.
- **Node.js test runner** — `test.mjs` ve `ks-*.mjs` süitleri (harici test kütüphanesi yok).

Tarayıcıda çalışan React, Convex, Radix, router veya ORM **yoktur**.

## Dosya yapısı

| Yol | Görev |
| --- | --- |
| `index.html` | Tek sayfa; tüm bölümlerin statik markup'ı ve `?v=<sha16>` damgaları. |
| `app.js` | Ana uygulama: render, planlama, raporlar, CSV, PNG, WhatsApp. |
| `takip-sistem.js` | Tarih/çizelge katmanı ve uygulama sonrası düzeltme katmanı. |
| `ek-ders.js` | Sınıf ek dersleri ve sınıf programı. |
| `depo-indexeddb.js` | IndexedDB otomatik yedek/geri yükleme. |
| `vendor/` | Önceden derlenmiş kütüphaneler (Tailwind, Font Awesome, xlsx, html2canvas, Chart.js, fontlar). |
| `src/index.css` | Tailwind giriş dosyası (`npm run build` sırasında derlenir). |
| `scripts/copy-static.mjs` | Kök varlıkları `dist/` ve `public/` içine atomik kopyalar. |
| `scripts/publish-guard.mjs` | Yayın öncesi kalkan: kök = dist = isolate byte-birebir + damga kontrolü. |
| `test.mjs` | Tüm süitleri sırayla koşar ve `SUITE_DONE` kapısını doğrular. |
| `ks-*.mjs` | Tek tek regresyon süitleri. |
| `suit-vakalar/` | Süit başına donmuş vaka adı listesi. |
| `public/`, `isolate/` | Yayın kopyaları; kökle byte-birebir tutulur. |

**Doğruluk kaynağı kökteki `app.js` ve `index.html`'dir.** `public/` ve `isolate/` yalnızca
kopyadır; kök değişince yeniden kopyalanır.

## Kurulum ve çalıştırma

```bash
npm install          # yalnızca gereken bağımlılıklar (Vite, Tailwind, TypeScript, ESLint)
npm run dev          # geliştirme sunucusu: http://localhost:5173
npm run build        # tsc -b + vite build + copy-static + publish-guard
npm test             # tüm regresyon süitleri (node test.mjs)
```

`npm run build` üç adımı zincirler:

1. `tsc -b` — TypeScript yapılandırma/araç dosyalarını denetler.
2. `vite build` — `dist/index.html` + `assets/` üretir, kök varlıkları `dist/` içine atomik kopyalar.
3. `postbuild` — `copy-static` (`dist/` + `public/` senkron) ve `publish-guard` (SHA/damga kapısı).

## Veri ve güvenlik kuralları

- Veri tarayıcıda `localStorage`'da tutulur; sunucuya hiçbir şey gönderilmez.
- Yazma yolları tek bir kapıdan geçer (`saveDB`); yedek almak kullanıcının elindedir.
- CSV içe aktarma atomiktir: tüm dosyalar önce doğrulanır, sonra kopya üzerinde uygulanır;
  tek hata bile varsa hiçbir kayıt değişmez.
- Geçersiz tarih (`31.02.2026`, boş metin vb.) veri bozmaz; satır reddedilir ve neden bildirilir.
- `index.html` içindeki `?v=<sha16>` damgaları `app.js`/`ek-ders.js`/`takip-sistem.js`/
  `depo-indexeddb.js` SHA-256 ilk 16 hanesidir. `publish-guard` uyuşmazlıkta build'i kırmızıya düşürür.

## Testler

`npm test` süitleri tek tek çalıştırır ve şu kapıları arar:

- `SUITE_DONE:<ad>:<koşan>:<beklenen>` satırı tam bir kez basılmalı ve `suit-manifest.mjs`
  ile `elle-vaka-manifesti.mjs` sayılarıyla eşleşmelidir.
- Basılan vaka adları `suit-vakalar/<ad>.txt` donmuş listesiyle **sırayla ve birebir** aynı olmalıdır.

Bu yüzden bir vakayı yeniden adlandırırken üç yer birlikte güncellenir: süit dosyası,
`suit-vakalar/*.txt` ve `elle-vaka-adlari.mjs`.

## Notlar

- Testler mini bir DOM taklidi kullanır; `app.js` içinde yeni DOM çağrıları
  (`setAttribute`, `querySelector`, `contains`) korumalı yazılmalıdır, yoksa süitler düşer.
- `dist/` üretilen çıktıdır ve sürüm kontrolüne girmez.
- Arabirim Türkçedir; tarih biçimi `YYYY-AA-GG` (girdi) ve `GG.AA.YYYY` (görünüm).
