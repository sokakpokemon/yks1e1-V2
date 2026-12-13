import { defineConfig } from "@playwright/test";

/* E2E: uygulama kök dizinden statik olarak servis edilir (derleme gerekmez).
   Kök index.html + app.js doğruluk kaynağıdır; dist kopyasına bakılmaz. */
export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "off"
  },
  webServer: {
    command: "python3 -m http.server 4173 --bind 127.0.0.1",
    url: "http://127.0.0.1:4173/index.html",
    reuseExistingServer: true,
    timeout: 30000
  }
});
