/* elle-vaka-manifesti.mjs — MANUEL (ELLE YAZILMIS) VAKA SAYI MANIFESTI
   Kaynak: SUIT DOSYALARININ MANUEL SAYIMI (elle, satır satır sayıldı) —
   koşumdan ve t( satır-regexinden ÜRETİLMEDİ. suit-manifest.mjs'teki sayılar
   ve suit-vakalar/*.txt ile birebir karşılaştırılır; fark → runner FAIL.
   (sayi) = elle sayılan koşulsuz/koşullu t( assertion sayısı.
   Elle fark girişleri: DÖNGÜ-8'de eklendi: birebir +1 (#16), d1 +1 (#14),
   ekders +1 (#41), kart-kolon +1 (#45), etiket +3 (#6/#10/#12), tasima +1 (#56). */
export const elleManifest = {
  "ks-yedek-guvenlik.mjs": 15, /* D58-YEDEK-GUVENLIK: 15 assertion (ELLE yazıldı, suit-manifest da 15 ile tutarlı) */
  "ks-harness.mjs": 34,
  "ks-test-render.mjs": 14,
  "ks-durum-fn.mjs": 20,
  "ks-grup-uyum.mjs": 41,
  "ks-panel-secim.mjs": 36,
  "ks-grup-gorunum.mjs": 53, /* D55-RAPOR-EMOJI: 51 + 2 (PNG raporu tablo başlıkları: 7 <th> emoji ÖNEKLİ birebir + başlık METİNLERİ önek öncesiyle AYNI) */
  "ks-istekten-grup.mjs": 32,
  "ks-grup-istegi.mjs": 68,
  "ks-istek-sil.mjs": 27, /* ISTEK-SIL: elle sayım (boot 1 · sil butonu 3 · onay 5 · onay sonrası 7 · Geri Al 3 · dönüşmüş 2 · statik 6 = 27) */
  "ks-benzersiz-id.mjs": 46,
  "ks-gercek-kadro.mjs": 80,
  "ks-donem-ilk.mjs": 46,
  "ks-donem-damga.mjs": 50,
  "ks-donem-secici.mjs": 77,
  "ks-excel-csv.mjs": 85,
  "ks-donem-olusturma.mjs": 86,
  "ks-donem-secici-gorunum.mjs": 51, /* DONEM-YONETIMI-TASIMA: +4 · OGRENCI-SINIF-AYRIMI: Sınıf sekmesi geçişi +3 */
  "ks-donem-secici-dom.mjs": 22,
  "ks-sinifprog-csv.mjs": 57,
  "ks-sablon-kopya.mjs": 73, /* OGRENCI-SINIF-AYRIMI: Sınıf sekmesi geçişi +1 */
  "ks-render-sahipligi.mjs": 30,
  "ks-d1-render-refactor.mjs": 48, /* OGRENCI-SINIF-AYRIMI: Sınıf sekmesi snapshot'ları +3 */
  "ks-kapali-gorunum.mjs": 19,
  "ks-ek-ders-donem.mjs": 58,
  "ks-ekders-gorunum.mjs": 51,
  "ks-ekders-ozet-csv.mjs": 43,
  "ks-birebir-gorunum.mjs": 34,
  "ks-sinif-ogretmen-uyum.mjs": 33,
  "ks-sinif-prog-uyum-onar.mjs": 36, /* OGRENCI-SINIF-AYRIMI: grid render artık sinifTab() üzerinden */
  "ks-sinif-prog-etiket.mjs": 24,
  "ks-kart-sirasi.mjs": 36,
  "ks-kart-kolon.mjs": 56,
  "ks-brans-ders-kurali.mjs": 54,
  "ks-excel-ui-kontrol.mjs": 34,
  "ks-wa-sablon.mjs": 54, /* D64-TASLAK: +5 (yapildi/katilmadi varsayılanları + tek depo + kart seçimi) */
  "ks-wa-onizleme.mjs": 36,
  "ks-wa-durum.mjs": 38,
  "ks-wa-alici.mjs": 115,
  "ks-birebir-katilim.mjs": 48, /* D71-DURUM-BIRLESTIR: elle sayım (boot 1 · eşleme 6 · seçim 7 · toplu 5 · özet 6 · güne gidiş 2 · liste 11 · WA 4 · kalıcılık/statik 2) */ /* D64-MODAL/HAFTA: +5 · D65: +6 · D66-OVERRIDE: +12 · D67-HATIRLAMA: +8 · D68-ROZET-TEL: +5 · D69-GUNLUK: +6 (taslak başına kalıcı alıcı + rozette numara + kalıcı gönderim günlüğü/Son rozeti) */ /* D41-TELEFON 49 → 56; D42-WA-ALICI-TIP 56 → 62 (elle sayım: seçili alıcıya göre satır durumu + alıcı değişince liste tazeleme); D56-WA-GUN-FILTRE 62 → 69 (elle sayım: gün filtresi + gün barı üretimi/çizimi); D60B 69 → 70 (dinamik gün pill'leri + tarihsel etiket aktivasyonu — elle sayım koşumla birebir) */
  "ks-excel-k-import.mjs": 23,
  "ks-kadro-kolon.mjs": 61,
  "ks-kadro-telefon3.mjs": 73, /* D61-VELI-TEL: elle sayım 57 → 75 (veliTel canonical modeli; donmuş liste + koşum ile birebir) */
  "ks-ders-tasi.mjs": 90,
  "ks-gunluk-ders-tasi.mjs": 123, /* D36-BOS-AD-KILIT: elle sayım (120 → 121) */
  "ks-ders-karti.mjs": 121, /* D33-LOGO-KİLİDİ: 109 + 1 yeni master-kaynak kapısı (logo-master/formul-kurs-logo.html) · D46-KART-EMOJI: 110 + 3 (bento emoji öneki + etiket metni korundu + SVG yerine geçmedi) · D47-LOGO-HIZA: 113 + 2 (alt yazı marka kutusunun DIŞINDA/denge + çizgi görünürlük) · D49-LOGO-FOOTER: 115 + 3 (alt yazı 2px ölçek kapısı + footer 6 blok/birebir + imza ayraç-harf aralığı) · D52-SVG-HEIGHT: 118 + 1 (height:auto kaldırıldı → açık ölçü: kart 8.4px / master 32px) · D53-SVG-RASTER: 119 + 2 (onclone klonunda YALNIZ #fk-logo → standalone data-URI img · raster SVG'de konum/height:auto YOK + açık width/height) */
  "ks-ders-karti-tasima.mjs": 56,
  "ks-ogrt-ders-karti.mjs": 91,
  "ks-ogrt-denetim.mjs": 42, /* OGRT-TAMGUN-KART: elle sayım */
  "ks-dongu26.mjs": 26, /* DÖNGÜ-26: elle sayım */
  "ks-dongu27.mjs": 31, /* DÖNGÜ-27: elle sayım */
  "ks-dongu28.mjs": 26, /* DÖNGÜ-28 + SINIF-CHIP (6 yeni vaka): elle sayım */
  "ks-index-kimlik.mjs": 8,
  "ks-dongu29.mjs": 25, /* DÖNGÜ-29: elle sayım */
  "ks-d32-grup-birebir-e2e.mjs": 20, /* D32-GRUP-2UYE: elle sayım (gerçek form akışı + eşik regresyonu) */
  "ks-grup-uye-yaz.mjs": 49, /* D34-GRUP-UYE-YAZ: elle sayım (TEK KAPI invariant: 4 yazım yolu + düzenleme koruması + havuz editörü + WA) · D37-HUCRE-GRUP +6 (havuz kartı DOM yerleşimi: TEK dış grid hücresi) · D38-UYE-BUTON-TOGGLE +5 (buton aç/kapa: "Kapat" · aynı buton kapatır · TEK açık editör) · D39-UYE-ARAMA +13 (editörde öğrenci arama: NFC+tr-TR normalize · seçili üye filtre dışında da görünür/İŞARETLİ · odak korunur) */
  "ks-d35-ad-sinif.mjs": 26, /* D35-AD-SINIF + RİSK: elle sayım (çizelge hücresi ad+sınıf · uzun soyad kısaltma · nowrap kapsamı · dar hücre fixture · boş sınıf hücre/chip · etki sınırı) */
  "ks-cakisma-raporu.mjs": 33, /* D63-CAKISMA-RAPORU: elle sayım (10 davranış: a-f + g/h + i/j + HTML sözleşmesi + ayarTab entegrasyonu) */
  "ks-accordion.mjs": 24, /* KATLA: elle sayım (boot 1 · ui.katla 1 · Ayarlar kartları 8 · katlaHTML 3 · Detaylı Analiz 3 · DOM toggle 3 · süit 1 = 20) + 1 = 21 */
  "ks-devamsizlik-bos.mjs": 13, /* DEVAMSIZLIK-BOS-DURUM: elle sayım (boş liste: throw yok · boş mesaj · 0 öğrenci sayacı · tablo/sticky yok · 3 dönem butonu · NaN/undefined yok · salt-okuma · idempotent · derssiz öğrenci satırı · son30 · süit kaydı) */
  "ks-hayalet-ders.mjs": 15, /* HAYALET-DERS-YAMASI: elle sayım (boot · 12 DİL hayalet slot · geçerlilik true/false · grid renk/Boş · DB temizliği · identity · idempotent · Kapalı temizliği · togSinif sil/açma · toast · kilit uyarısı · süit kaydı) */
  "ks-dis-liste.mjs": 102, /* D61-DIS-LISTE + OGR-NUMARA + OGR-ESLESME: elle sayım (6/5 sütun · yeni sıra: numara → ad+soyad → öğrenci tel → veli tel → yeni; sınıf kullanılmaz · mükerrer aynı ad/ortak telefon · Geri Al birebir · idempotent bölüm · disListeTetik) */
  "ks-ogrenci-detay.mjs": 30, /* OGRENCI-DETAY (+ numara başlık altı 2): elle sayım (boot · kayıt sayısı · yabancı kayıt dışı · grup üyesi · sıra · aktif dönem · özet toplam/katıldı/oran · boş öğrenci · altı kart · tablo sırası · ders/öğretmen/konu/durum · salt-okunur · accordion 9 (varsayılanlar · Birebir açık · Ödev kapalı · Deneme kapalı · özet rozet · aç/kapa + grafik hook · katlaAcinca hook · koşullu çizim) · Escape · göz ikonu · boş hücre yönlendirmesi · üç index.html · süit kaydı) */
  "ks-deneme-sinavi.mjs": 30, /* DENEME-SINAVI: elle sayım (alt sekme · yönlendirme · Net/Boş/Toplam · TYT+AYT listeleri · filtreler · form alanları · accordion 6 (varsayılan kapalı · markup · hidden içerik + grafik/liste açık · ui true açık panel · katlaToggle aç/kapa) · doğrulama · kayıt · kayıt sonrası form açık 1 · tablo · grafik (Chart.js, artan sıra) · üç index.html · süit kaydı) */
  "ks-aylik-takvim.mjs": 20, /* AYLIK-TAKVIM: elle sayım (boot · görünüm değiştirici · 7 kolon · 31 gün/35 hücre · gün rozeti · iptal/eski dönem hariç · bugün halkası · önceki/sonraki ay · güne tıklama · aya dönüş · mobil ölçü · detay bölümü/tablo · öğrenci netleri sırası · Chart.js TYT/AYT · boş öğrenci · içerik entegrasyonu · modal sonrası çizim · üç kopya · süit kaydı) */
  "ks-veli-raporu.mjs": 21, /* VELI-RAPORU: elle sayım (boot · gün sayıları · 2/2-0/2-1/1 · yeşil/kırmızı · ipucu · lejant · TYT ortalama/değişim · AYT ayrı · tek deneme null · detay özet panel · rapor başlık/kartlar/%75 · takvim renkleri · ay denemeleri · ortalama satırı · boş ay · Veli Özetleri alt sekmesi+ayRaporBar · seçici · ay gezinme · PDF print · üç kopya · süit kaydı) */
  "ks-haftalik-veli-ozeti.mjs": 30, /* HAFTALIK-VELI-OZETI: elle sayım (hafta aralığı · ders/ödev/deneme sayımı · mesaj satırları · sıra · Kopyala/wa.me · gezinme · modal · Escape · API yok · Veli Özetleri alt sekmesi · üç kopya · süit kaydı) */
  "ks-odev-kitap-rapor.mjs": 40, /* ODEV-KITAP-RAPOR: çoklu sınıf · ödev türü/kitap · durum etiketleri ve özeti · tek tık işaretleme · wa.me WhatsApp bildirimi (API yok) · Özel Rapor sekmesi ve CSV · üç index.html · süit kaydı */
  "ks-komut-paleti.mjs": 30, /* KOMUT-PALETI (+ numara arama/görünüm 3): elle sayım (kısayol · modal · dört arama türü · son 3 işlem · sıra/markup · dört yönlendirme · Escape · üç kopya · süit kaydı) */
  "ks-tema-sinif-filtre.mjs": 32, /* TEMA-SINIF-FILTRE: elle sayım (tema 6 · sınıf filtresi 6 · klavye 6 · not kalıcılığı 3 · ipucu 3 · grafik 4 · veli/aylık sınıf 3 · üç kopya 1) */
  "ks-risk-radari.mjs": 25, /* RISK-RADARI: elle sayım (boş durum 3 · devamsızlık 3 · ödev 3 · net 3 · çoklu+aksiyon 2 · Mesaj URL 1 · risk mesajı 3 · son mesaj rozeti 1 · sınıf filtresi 1 · sıralama 1 · toast 2 · kart 1) */
  "ks-gun-filtre.mjs": 56, /* GUN-FILTRE: elle sayım (boot 1 · varsayılan 1 · çoklu seçim 6 · Hafta pili 3 · tablo 4 · görünüm değiştirici 8 · öğretmen 2 · kısayol görünürlük 3 · Dün/Bugün/Yarın 7 · toplu işaretleme 8 · aylık→gün 3 · filtre 2 · mobil 3 · süit 1 = 52) */
  "ks-toplu-yapildi.mjs": 47, /* TOPLU-YAPILDI: elle sayım (kapsam menüsü 8 · Bu hafta+koruma+toast+Geri Al 11 · diğer kapsamlar 7 · ay seçici/kısayol/önizleme 11 · kısayol seçimleri 3 · ay onayı+Geri Al+boş ay+kopya+süit 7 = 47) */
  "ks-genel-bakis.mjs": 24 /* GENEL-BAKIS-SERIDI: elle sayım · OGRENCI-SINIF-AYRIMI: sınıf sayacı → Sınıf paneli (+1) */,
  "ks-yonetim-accordion.mjs": 57, /* YONETIM-ACCORDION + OGRENCI-SINIF-AYRIMI: 5 panel · Öğrenci paneli arama+sınıf filtresi+sayaç+boş durum+Temizle · Sınıf paneli program (33 → 48) */
  "ks-takip-bolum.mjs": 18, /* TAKIP-BOLUM: elle sayım (index başlık+sıra+hidden 4 · kaynak/gosterAlt 3 · varsayılan kapalı 1 · aç/kapat/hatırlama 5 · etiket eşlemesi 1 · takipSekmeAc 2 (+1 master toggle içerik assertion'ı) · app.js+kopya+kayıt 2 = 18) */
  "ks-grup-uyesi-gorunum.mjs": 22, /* GRUP-UYESI-GORUNUM: 22 assertion — 1 tekil + 5 grup dersi olan grup üyesi Zeynep için detay toplam/geçmiş/özet · liste sayacı (liste + arama) · Ders Planla arama · Rapor Merkezi Ders Listesi/Devamsızlık/CSV/Özel Rapor · Veli haftalık+aylık · Karne · Komut paleti · Risk Radarı · takip-sistem.js · üç kopya senkronu */
  "ks-gun-izgara-duzen.mjs": 28, /* KS-GRID-DUZEN: elle sayım — boot 1 · gunlukTablo 5 · CSS 6 · haftalikOgrtTablo 2 · bosGunTabloHTML 1 · üç kopya 1 · damga/CSS 1 · süit kaydı 1 = 18 */
  "ks-gun-izgara-okunurluk.mjs": 36, /* KS-GRID-OKUNURLUK: adSoyadAyir + iki satır ad/soyad (ortak birebirHucreHTML) · sınıf kodu bloğu + nowrap/ellipsis · Mola boş nötr şerit · boş hücre + kilit/hover/aria · üç kopya + damga */
  "ks-gun-izgara-hizalama.mjs": 37, /* KS-GRID-HIZALA: elle sayım — boot 1 · hizalama/padding/colgroup 4 · gün başlığı+saat 6 · lejant 3 · kilit 2 · sticky 2 · Kopyala/İndir+PNG 15 (hedef işaretleme + ignoreElements + onclone dahil) · kopya/damga/kayıt 2 · akış hata 2 = 37 */
  "ks-rp-ogrenci-combo.mjs": 34, /* RP-OGR-COMBO: elle sayım — boot 1 · markup 3 · arama 6 · seçim/temizleme 4 · AND/Temizle/CSV/diğer 4 · yazma/klavye/Esc/dış/olay/taşma 6 = 24 */
  "ks-rp-ogretmen-combo.mjs": 34, /* RP-OGRT-COMBO: elle sayım — boot 1 · markup 3 · arama 6 · seçim/temizleme 5 · AND/Temizle/CSV/diğer 3 · yazma/klavye/Esc/dış/olay/taşma 5 · kopya 1 = 24 */
  "ks-katilim-notu.mjs": 37 /* KATILIM-NOTU: elle sayım — boot 1 · veri modeli 4 · Gelmedi+modal 5 · satır/düzenleme 7 · durum değişimi 4 · rapor (liste+CSV) 6 · Özel Rapor 3 · detay/aylık/devamsızlık/grup 4 · statik+kopyalar+süit 3 = 37 */,
  "ks-rp-ders-filtre.mjs": 27,
  "ks-depolama-kalkani.mjs": 22,
  "ks-analiz-genisletme.mjs": 25,
  "ks-wa-durum-filtre.mjs": 66
};
