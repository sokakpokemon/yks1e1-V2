/* suit-manifest.mjs — SÜİT SAYI MANİFESTİ (tek gerçek kaynak)
   "Beklenen" sayılar BURADA EXPLICIT yazılır; t( satır sayımından TÜRETİLMEZ.
   Kural: her süit sonunda tam 1 adet  SUITE_DONE:<ad>:<kosan>:<beklenen>  satırı basar.
   test.mjs bu satırı zorunlu kılar: exit=0 · tam 1 marker · kosan === beklenen === manifest.
   Marker yoksa / duplicate ise süit FAIL sayılır. Catch-only assert'ler normal sayıma girmez. */

export const manifest = {
  "ks-yedek-guvenlik.mjs": 15, /* D58-YEDEK-GUVENLIK: 15 assertion — manifest beklenen sayısı (elle ile tutarlı) */
  "ks-harness.mjs": 34,
  "ks-test-render.mjs": 14,
  "ks-durum-fn.mjs": 20,
  "ks-grup-uyum.mjs": 41,
  "ks-panel-secim.mjs": 36,
  "ks-grup-gorunum.mjs": 53, /* D55-RAPOR-EMOJI: 51 + 2 (PNG raporu tablo başlıkları: 7 <th> emoji ÖNEKLİ birebir + başlık METİNLERİ önek öncesiyle AYNI) */
  "ks-istekten-grup.mjs": 32,
  "ks-grup-istegi.mjs": 68,
  "ks-istek-sil.mjs": 27, /* ISTEK-SIL: havuz kartında sil butonu (bekleyen + dönüştürülmüş) · onayAc modalı · onay öncesi dokunmama · DB.istekler'den kaldırma + saveDB + havuz/sayaç tazeleme · DB.dersler korunur · toast "İstek silindi" + Geri Al snapshot */
  "ks-benzersiz-id.mjs": 46,
  "ks-gercek-kadro.mjs": 80,
  "ks-donem-ilk.mjs": 46,
  "ks-donem-damga.mjs": 50,
  "ks-donem-secici.mjs": 77,
  "ks-excel-csv.mjs": 85,
  "ks-donem-olusturma.mjs": 86,
  "ks-donem-secici-gorunum.mjs": 51, /* DONEM-YONETIMI-TASIMA: +4 (üst çubuk dönem rozeti: statik header + karta gidiş + dönem değişiminde güncelleme) · OGRENCI-SINIF-AYRIMI: Sınıf sekmesi geçişi +3 */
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
  "ks-wa-durum.mjs": 38,  "ks-wa-alici.mjs": 115,
  "ks-birebir-katilim.mjs": 48, /* D71-DURUM-BIRLESTIR: tek Durum sütunu + 3'lü segmented kontrol + arka plan eşlemesi + toplu işaretleme + özet + WA (44 assertion) */ /* D64-MODAL/HAFTA: +5 · D65: +6 · D66-OVERRIDE: +12 · D67-HATIRLAMA: +8 · D68-ROZET-TEL: +5 · D69-GUNLUK: +6 (taslak başına kalıcı alıcı + rozette numara + kalıcı gönderim günlüğü/Son rozeti) */
 /* D41-TELEFON +7 → 56 (telefonsuz satır rozeti + Gönder disabled); D42-WA-ALICI-TIP +6 → 62 (satır durumu SEÇİLİ ALICIYA göre + liste tazeleme); D56-WA-GUN-FILTRE +7 → 69 (waGunKaynak gün filtresi + waGunBar üretimi/çizimi) */
  "ks-excel-k-import.mjs": 23,
  "ks-kadro-kolon.mjs": 61,
  "ks-kadro-telefon3.mjs": 73, /* D61-VELI-TEL: 57 → 75 (tek canonical veli telefonu modeli: veliTel migration + tek "Veli Telefonu" formu + legacy ayna + WA veli çözücüsü + round-trip/boş-kolon/geriye-uyum assert'leri) */
  "ks-ders-tasi.mjs": 90,
  "ks-gunluk-ders-tasi.mjs": 123, /* D36-ANA-SATIR +6 → 120; D36-BOS-AD-KILIT +1 → 121 (haftalık boş ad → kilitli hücre) */
  "ks-ders-karti.mjs": 121, /* D47-LOGO-HIZA: 113 + 2 (alt yazı marka kutusunun DIŞINDA/denge + çizgi görünürlük) · D49-LOGO-FOOTER: 115 + 3 (alt yazı 2px ölçek kapısı + footer 6 blok/birebir + imza ayraç-harf aralığı) · D52-SVG-HEIGHT: 118 + 1 (height:auto kaldırıldı → açık ölçü: kart 8.4px / master 32px) · D53-SVG-RASTER: 119 + 2 (onclone klonunda YALNIZ #fk-logo → standalone data-URI img · raster SVG'de konum/height:auto YOK + açık width/height) */
  "ks-ders-karti-tasima.mjs": 56,
  "ks-ogrt-ders-karti.mjs": 91,
  "ks-ogrt-denetim.mjs": 42,
  "ks-dongu26.mjs": 26,
  "ks-dongu27.mjs": 31,
  "ks-dongu28.mjs": 26,
  "ks-index-kimlik.mjs": 8,
  "ks-dongu29.mjs": 25,
  "ks-d32-grup-birebir-e2e.mjs": 20,
  "ks-grup-uye-yaz.mjs": 49, /* D37-HUCRE-GRUP +6 → 31 (havuz kartı DOM yerleşimi: TEK dış grid hücresi); D38-UYE-BUTON-TOGGLE +5 → 36 (buton aç/kapa); D39-UYE-ARAMA +13 → 49 (editörde öğrenci arama) */
  "ks-d35-ad-sinif.mjs": 26,
  "ks-cakisma-raporu.mjs": 33, /* D63-CAKISMA-RAPORU: Öğrenci Saat Çakışma Raporu (salt-okuma) — 33 assertion (elle sayım koşumla birebir) */
  "ks-accordion.mjs": 24, /* KATLA: ortak accordion yardımcısı + Ayarlar kartları + Detaylı Analiz — 21 assertion */
  "ks-devamsizlik-bos.mjs": 13, /* DEVAMSIZLIK-BOS-DURUM: Rapor Merkezi › Devamsızlık Raporu boş liste — çökme yok · boş mesaj TAM 1 kez · tablo/sticky yok · dönem filtreleri · salt-okuma · idempotent */
  "ks-hayalet-ders.mjs": 15, /* HAYALET-DERS-YAMASI: elle sayım — geçerlilik kaynağı · hayalet temizliği (DB + Kapalı) · grid render · togSinif koruması · toast tek bildirim/3 sn · kilit uyarısı · süit kaydı */
  "ks-dis-liste.mjs": 102, /* D61-DIS-LISTE + OGR-NUMARA + OGR-ESLESME: "Dış Liste Yükle" toplu içe aktarma (yeni sıra: numara → ad+soyad → öğrenci tel → veli tel → yeni; sınıf kullanılmaz · mükerrer: aynı ad veya ortak telefon, sınıf/yazım farkı duyarsız · Geri Al · idempotent bölüm · disListeTetik) */
  "ks-ogrenci-detay.mjs": 30, /* OGRENCI-DETAY (+ OGR-NUMARA başlık altı): öğrenci detay modalı — kayıt seçimi (aktif dönem + grup üyesi) · sıra (yeni→eski) · özet/oran · salt-okunur HTML · accordion bölümleri (Birebir açık · Ödev/Deneme kapalı · özet rozetler · katlaToggle + katlaAcinca grafik hook) · Escape · göz ikonu · boş hücre yönlendirmesi · üç index.html · süit kaydı */
  "ks-deneme-sinavi.mjs": 30, /* DENEME-SINAVI: Takip › Deneme Sınavı alt sekmesi · TYT/AYT ders listeleri · Net + otomatik Boş · form/doğrulama · Yeni Deneme Ekle accordion (kapalı varsayılan · aria · katlaToggle · kayıt sonrası açık kalma) · localStorage kaydı · liste+filtre · Chart.js net gelişim grafiği · üç index.html · süit kaydı */
  "ks-aylik-takvim.mjs": 20, /* AYLIK-TAKVIM + DENEME-DETAY: görünüm değiştirici (Haftalık|Aylık) · Pzt başlangıçlı 7 kolonlu ızgara · gün rozeti (iptal/başka dönem hariç) · bugün vurgusu · önceki/sonraki ay · güne tıklayınca gün listesi · mobil kutu ölçüleri · Öğrenci Detay › Deneme Sınavları (tablo + Net Gelişim Grafiği) · üç kopya · süit kaydı */
  "ks-veli-raporu.mjs": 21, /* VELI-RAPORU: takvim rozeti (yapıldı/toplam · renk · ipucu · lejant) · deneme istatistiği (son 3 ortalama · değişim · TYT/AYT ayrı · tek deneme) · Aylık Veli Raporu (takvim + deneme + katılım) · seçici/PNG/PDF · Veli Özetleri alt sekmesi · üç kopya · süit kaydı */
  "ks-haftalik-veli-ozeti.mjs": 30, /* HAFTALIK-VELI-OZETI: Pzt–Paz haftası · ders katılımı · ödev durumu · son deneme + son 3 ortalama · WhatsApp mesaj taslağı · Kopyala/wa.me · hafta gezinme · modal · Veli Özetleri alt sekmesi · üç kopya · süit kaydı */
  "ks-odev-kitap-rapor.mjs": 40, /* ODEV-KITAP-RAPOR: çoklu sınıf · ödev türü/kitap · durum etiketleri ve özeti · tek tık işaretleme · wa.me WhatsApp bildirimi (API yok) · Özel Rapor sekmesi ve CSV · üç index.html · süit kaydı */
  "ks-komut-paleti.mjs": 30, /* KOMUT-PALETI (+ OGR-NUMARA arama/gösterim): Ctrl/Cmd+K · bulanık modal · öğrenci/öğretmen/ders/ödev araması · boş aramada son 3 işlem · yönlendirme · Escape · üç kopya · süit kaydı */
  "ks-tema-sinif-filtre.mjs": 32, /* TEMA-SINIF-FILTRE: karanlık tema · sınıf filtresi (liste + devamsızlık) · öğretmen notu kalıcılığı · ok tuşu seçimi · kısayol ipucu · grafik tema renkleri · veli özeti/aylık rapor sınıf filtresi · üç kopya · süit kaydı */
  "ks-risk-radari.mjs": 25, /* RISK-RADARI: 3 kural (devamsızlık · ödev · net düşüşü) · 4 haftalık pencere · boş durum · rozetler · Detay/Mesaj (+ wa.me URL üretimi) · riske özel mesaj metni (3) · son mesaj rozeti · sınıf filtresi · neden sayısına göre sıralama · tek kez toast · kart yerleşimi */
  "ks-gun-filtre.mjs": 56, /* GUN-FILTRE: çoklu gün seçimi · sayaç · Hafta pili · Dün/Bugün/Yarın sınır geçişi · toplu işaretleme · tek günde tarihli tablo · öğretmen gizleme · aylık→gün · mobil şerit */
  "ks-toplu-yapildi.mjs": 47, /* TOPLU-YAPILDI: kapsam menüsü · koruma kuralı · toast + Geri Al · ay çoklu seçim/kısayollar · ay önizleme sayıları */
  "ks-genel-bakis.mjs": 24 /* GENEL-BAKIS-SERIDI: Yönetim üstü kalıcı şerit · OGRENCI-SINIF-AYRIMI: sınıf sayacı → Sınıf paneli (+1) */,
  "ks-yonetim-accordion.mjs": 57, /* YONETIM-ACCORDION + OGRENCI-SINIF-AYRIMI: 5 panel (Öğretmen·Öğrenci·Sınıf·Ek Ders·Ayarlar) · Öğrenci paneli arama+sınıf filtresi+sayaç+boş durum+Temizle · Sınıf paneli program (33 → 48) */
  "ks-takip-bolum.mjs": 18, /* TAKIP-BOLUM: elle sayım (index başlık+sıra+hidden 4 · kaynak/gosterAlt 3 · varsayılan kapalı 1 · aç/kapat/hatırlama 5 · etiket eşlemesi 1 · takipSekmeAc 2 (+1 master toggle içerik assertion'ı) · app.js+kopya+kayıt 2 = 18) */
  "ks-grup-uyesi-gorunum.mjs": 22, /* GRUP-UYESI-GORUNUM: 1 tekil + 5 grup = 6 — ortak dersOgrenciyeAitMi yardımcısı ve tüm ekranlar (detay · liste sayacı · Ders Planla arama · Rapor Merkezi/CSV/Özel Rapor · Veli haftalık+aylık · Karne · Komut paleti · Risk Radarı · takip-sistem.js · üç kopya) */
  "ks-gun-izgara-duzen.mjs": 28, /* KS-GRID-DUZEN: gunlukTablo + haftalikOgrtTablo + bosGunTabloHTML sabit tablo düzeni · colgroup 136/56/104 · sticky ilk kolon + koyu tema · ipucu · th/td sözleşmeleri · üç kopya + damga */
  "ks-gun-izgara-okunurluk.mjs": 36, /* KS-GRID-OKUNURLUK: adSoyadAyir + iki satır ad/soyad (ortak birebirHucreHTML) · sınıf kodu bloğu + nowrap/ellipsis · Mola boş nötr şerit · boş hücre + kilit/hover/aria · üç kopya + damga */
  "ks-gun-izgara-hizalama.mjs": 37, /* KS-GRID-HIZALA: ortalama + padding · gün başlığı iki satır (gün + kısa tarih) · saat başlığı korunur · renk lejantı · kilit rozeti aria-pressed + FontAwesome · sticky thead · Kopyala/İndir PNG (mock akış) + PNG yakalama hedefi (aksiyon/kilit notu/ipucu hariç, lejant dahil; ignoreElements + onclone) · üç kopya + damga */
  "ks-rp-ogrenci-combo.mjs": 34, /* RP-OGR-COMBO: Rapor Merkezi › Ders Listesi öğrenci filtresi aramalı seçici — arama · seçim · temizleme · AND · CSV · klavye/Esc/dış tıklama · üç kopya */
  "ks-rp-ogretmen-combo.mjs": 34, /* RP-OGRT-COMBO: Rapor Merkezi › Ders Listesi öğretmen filtresi aramalı seçici — arama (ad/branş/telefon) · ad · branş etiketi · seçim · temizleme · AND · CSV · klavye/Esc/dış tıklama · üç kopya */
  "ks-katilim-notu.mjs": 37 /* KATILIM-NOTU: katilimNotu modeli + normalize varsayılanı · Gelmedi'de not modalı (kaydet/düzenle/sil/atla/Escape) · durum değişince temizleme · satır göstergesi · Rapor Merkezi Ders Listesi + CSV Açıklama sütunu · Özel Rapor · Öğrenci Detayı · Aylık Veli Raporu · Devamsızlık oranı korunur · grup ortak not · üç kopya + süit kaydı */,
  "ks-rp-ders-filtre.mjs": 27,
  "ks-depolama-kalkani.mjs": 22,
  "ks-analiz-genisletme.mjs": 25,
  "ks-wa-durum-filtre.mjs": 66
};

/* Süit içi yardımcı: kosan sayacını manifest ile KENDİ sunar.
   Kullanım: import { suiteDone } from "./suit-manifest.mjs";  …  suiteDone(import.meta.url, kosan); */
export function suiteDone(suitUrl, kosan) {
  const ad = String(suitUrl).split("/").pop();
  const beklenen = manifest[ad];
  if (typeof beklenen !== "number") {
    console.error("SUITE_HATA: manifestte yok: " + ad);
    process.exit(1);
  }
  console.log("SUITE_DONE:" + ad + ":" + kosan + ":" + beklenen);
  /* Kosan ≠ beklenen ise süit kendi hatasını görür ve exit 1 ile düşer (runner ayrıca yakalar). */
  if (kosan !== beklenen) {
    console.error("SUITE_DONE UYUŞMAZLIĞI: " + ad + " kosan=" + kosan + " beklenen=" + beklenen);
    process.exit(1);
  }
}
