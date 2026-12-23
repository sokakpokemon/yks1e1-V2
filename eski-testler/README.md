# eski-testler — arşiv

Bu klasördeki dosyalar test runner'a (`test.mjs`) ve manifeste kayıtlı değildir; CI'da koşmaz.

## ks-yama-gunluk-ders-tasi.mjs

- `GUNLUK-DERS-TASI-YAMASI` uygulayıcı betiği (tek seferlik yama aracı; test süiti değil).
- Arşiv nedeni: 5 yama bloğundan 3'ü (satır döngüsü `ogrtId`, günlük birebir hücresi draggable, günlük boş hücre drop-zone) `app.js` zamanla değiştiği için stale kaldı; betik bu haliyle kırmızı veriyor.
- Yama `app.js`'e zaten uygulanmış durumda; bu dosya yalnız tarihsel kayıt için tutulur.
- Gerekirse geri alınabilir: kök dizine taşınıp ilgili `yeni` blokları güncellenebilir.

## ks-yama-excel-csv.mjs

- `EXCEL-CSV-YAMASI` uygulayıcı betiği (tek seferlik yama aracı; test süiti değil).
- Arşiv nedeni: yama `app.js`'e zaten uygulanmış durumda (`EXCEL-CSV-YAMASI` işareti var); betik ikinci koşuda exit 2 ile çıkar. Yama betikleri test runner'a (`test.mjs`) kayıtlı değildir.
- `ks-excel-csv.mjs` süiti yama betiğini koşmaz; yalnız kaynak metninden bir satırı okur (`eski-testler/ks-yama-excel-csv.mjs`).

## ks-yama-excel-k-import.mjs

- `EXCEL-K-IMPORT-YAMASI` uygulayıcı betiği (tek seferlik yama aracı; test süiti değil).
- Arşiv nedeni: yama zaten uygulanmış (`ks-excel-k-import-uygulandi.flag` kökte); betik ikinci koşuda exit 2 ile çıkar. Kökteki yardımcı veri dosyaları (`ks-excel-k-veri.json`, `program-guncel.xml`, işaret ve DB anlık görüntüsü) yerinde kalır.
- `ks-excel-k-import.mjs` süiti betiği no-op koşumla çağırır (`eski-testler/ks-yama-excel-k-import.mjs`); kök çalışma dizininden çalıştığı için işaret dosyasını kökte bulur.
