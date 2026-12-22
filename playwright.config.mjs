import { defineConfig } from "@playwright/test";

/* E2E: uygulama Vite geliştirme sunucusundan servis edilir; Tailwind CSS (/src/index.css) derlenir.
   Kök index.html + app.js doğruluk kaynağıdır; dist kopyasına bakılmaz.
   PARALEL: her test kendi izole tarayıcı bağlamında koşar (paylaşılan localStorage yok);
   fullyParallel + 4 işçi toplam süreyi kısaltır, kapsam aynıdır. */
export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "off"
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173/index.html",
    reuseExistingServer: true,
    timeout: 30000
  }
});
