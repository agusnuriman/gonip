import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

process.loadEnvFile();
const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl || testUrl === process.env.DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL wajib diisi dan harus berbeda dari DATABASE_URL.");
}

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    // Semua tes, termasuk kode aplikasi, hanya menyentuh database tes.
    env: { DATABASE_URL: testUrl },
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: "tests/helpers/migrate.ts",
          fileParallelism: false,
        },
      },
    ],
  },
});
