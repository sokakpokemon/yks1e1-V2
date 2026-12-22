# eski-testler — arşiv

Bu klasördeki dosyalar test runner'a (`test.mjs`) ve manifeste kayıtlı değildir; CI'da koşmaz.

## ks-yama-gunluk-ders-tasi.mjs

- `GUNLUK-DERS-TASI-YAMASI` uygulayıcı betiği (tek seferlik yama aracı; test süiti değil).
- Arşiv nedeni: 5 yama bloğundan 3'ü (satır döngüsü `ogrtId`, günlük birebir hücresi draggable, günlük boş hücre drop-zone) `app.js` zamanla değiştiği için stale kaldı; betik bu haliyle kırmızı veriyor.
- Yama `app.js`'e zaten uygulanmış durumda; bu dosya yalnız tarihsel kayıt için tutulur.
- Gerekirse geri alınabilir: kök dizine taşınıp ilgili `yeni` blokları güncellenebilir.
