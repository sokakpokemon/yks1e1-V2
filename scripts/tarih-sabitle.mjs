/* scripts/tarih-sabitle.mjs — TEST PRELOAD: SABIT_TARIH ile "şimdi"yi sabit bir ana kilitler.
   Kullanım (tarih-matrisi.mjs tarafından --import ile yüklenir):
     SABIT_TARIH=2026-12-06T12:00:00Z node --import ./scripts/tarih-sabitle.mjs <süit.mjs>
   Kural: SABIT_TARIH yoksa hiçbir şey değiştirmez (normal koşum etkilenmez).
   Sabitlendiğinde:
     - new Date()            → sabit an
     - Date.now()            → sabit an (ms)
     - Date()                → sabit anın metin hali (string)
     - new Date(...) / Date.parse / Date.UTC → gerçek Date davranışı AYNEN korunur
   Geçersiz SABIT_TARIH → süreç hata ile düşer (sessizce gerçek tarihe dönülmez). */
const ham = process.env.SABIT_TARIH;
if (ham !== undefined && ham !== "") {
  const ms = Date.parse(ham);
  if (!Number.isFinite(ms)) {
    console.error("TARIH-SABITLE KIRMIZI: geçersiz SABIT_TARIH: " + JSON.stringify(ham));
    process.exit(1);
  }
  const GercekDate = Date;
  function SabitDate(...args) {
    if (!new.target) return new GercekDate(ms).toString();
    if (args.length === 0) return new GercekDate(ms);
    return new GercekDate(...args);
  }
  SabitDate.prototype = GercekDate.prototype;
  SabitDate.now = () => ms;
  SabitDate.parse = GercekDate.parse;
  SabitDate.UTC = GercekDate.UTC;
  globalThis.Date = SabitDate;
}
