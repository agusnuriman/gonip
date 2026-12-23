import { defineConfig } from "@playwright/test";

process.loadEnvFile();

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) throw new Error("TEST_DATABASE_URL wajib diisi untuk E2E.");

// global-setup dan spec mengimpor `@/db`, yang membuat pool saat modul dievaluasi.
// Set DATABASE_URL ke DB tes di sini (sebelum modul apa pun memuat `@/db`) supaya
// seed, pembacaan attempt_items, dan update ends_at semuanya menunjuk DB tes.
process.env.DATABASE_URL = testUrl;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  // Dev server mengompilasi rute saat pertama dikunjungi; assertion butuh waktu lebih.
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  globalSetup: "tests/e2e/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:3100",
    navigationTimeout: 30_000,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next dev -p 3100",
    url: "http://127.0.0.1:3100/masuk",
    reuseExistingServer: true,
    timeout: 180_000,
    env: {
      DATABASE_URL: testUrl,
      BETTER_AUTH_URL: "http://127.0.0.1:3100",
    },
  },
});
