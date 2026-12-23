import { auth } from "../src/lib/auth";
import { db } from "../src/db";

const email = process.env.SUPERADMIN_EMAIL?.trim();
const password = process.env.SUPERADMIN_PASSWORD;
if (!email || !password) {
  console.error("Isi SUPERADMIN_EMAIL dan SUPERADMIN_PASSWORD di file env yang dipakai skrip.");
  process.exit(1);
}

async function main() {
  try {
    await auth.api.signUpEmail({ body: { name: "Superadmin", email: email!, password: password! } });
    console.log("Akun superadmin dibuat.");
  } catch (error) {
    console.error("Gagal membuat akun (mungkin sudah ada):", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
  await db.$client.end();
}

void main();
