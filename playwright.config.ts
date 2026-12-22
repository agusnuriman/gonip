import { defineConfig } from "@playwright/test";

process.loadEnvFile();

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) throw new Error("TEST_DATABASE_URL wajib diisi untuk E2E.");

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  globalSetup: "tests/e2e/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:3100",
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
