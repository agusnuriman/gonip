import { expect, test, type Page } from "@playwright/test";
import { sql } from "drizzle-orm";
import { db } from "@/db";

const PASSWORD = "rahasia123";

async function daftar(page: Page, email: string) {
  await page.goto("/daftar");
  await page.fill("#name", email.split("@")[0]!);
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function mulai(page: Page) {
  await page.getByRole("link", { name: "Mulai simulasi" }).click();
  await page
    .getByRole("button", { name: "Mulai simulasi", exact: true })
    .click();
  await page.getByRole("button", { name: /^Paket 1/ }).click();
  await expect(
    page.getByRole("heading", { name: "Simulasi SKD" }),
  ).toBeVisible();
}

function attemptId(page: Page) {
  const match = /\/(?:simulasi|hasil)\/([0-9a-f-]{36})/.exec(page.url());
  if (!match) throw new Error(`id percobaan tidak ditemukan di ${page.url()}`);
  return match[1]!;
}

const emailBaru = (prefix: string) => `${prefix}-${Date.now()}@contoh.test`;

test("simulasi penuh: jawab, ragu, refresh, selesai, dan skor cocok dengan hitungan terpisah", async ({
  page,
}) => {
  await daftar(page, emailBaru("e2e-penuh"));
  await mulai(page);

  for (let soal = 1; soal <= 3; soal++) {
    await page.locator(`input[name="jawaban-${soal}"][value="A"]`).check();
    if (soal < 3)
      await page.getByRole("button", { name: "Berikutnya" }).click();
  }
  await page.getByRole("button", { name: "Berikutnya" }).click();
  await page.getByRole("button", { name: "Ragu-ragu" }).click();
  await expect(
    page.getByRole("button", { name: /Soal 4, terjawab|Soal 4, kosong/ }),
  ).toBeVisible();

  // Tunggu antrean simpan selesai dikirim sebelum reload, agar jawaban sudah di server.
  await expect(page.getByText("Tersimpan")).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Simulasi SKD" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /^Soal 1,/ })
    .first()
    .click();
  await expect(
    page.locator('input[name="jawaban-1"][value="A"]'),
  ).toBeChecked();

  await page.getByRole("button", { name: "Selesai ujian" }).click();
  await page.getByRole("button", { name: "Ya, selesaikan" }).click();
  await expect(page).toHaveURL(/\/hasil\//);
  await expect(
    page.getByRole("heading", { name: "Hasil simulasi" }),
  ).toBeVisible();

  const id = attemptId(page);
  const { rows } = await db.execute<{
    snapshot: { options: { key: string; points: number }[] };
    selected_key: string | null;
  }>(
    sql`select snapshot, selected_key from attempt_items where attempt_id = ${id}`,
  );
  const expected = rows.reduce((total, row) => {
    if (!row.selected_key) return total;
    return (
      total +
      (row.snapshot.options.find((o) => o.key === row.selected_key)?.points ??
        0)
    );
  }, 0);
  await expect(
    page.getByText(`Total skor ${expected}`, { exact: false }),
  ).toBeVisible();
});

test("jawaban offline tetap tersimpan dan terkirim setelah jaringan kembali", async ({
  page,
}) => {
  await daftar(page, emailBaru("e2e-offline"));
  await mulai(page);

  await page.context().setOffline(true);
  await page.locator('input[name="jawaban-1"][value="B"]').check();
  await expect(
    page.getByText("Offline, jawaban disimpan di perangkat ini"),
  ).toBeVisible();

  await page.context().setOffline(false);
  await page.reload();
  await page
    .getByRole("button", { name: /^Soal 1,/ })
    .first()
    .click();
  await expect(
    page.locator('input[name="jawaban-1"][value="B"]'),
  ).toBeChecked();
  await expect(page.getByText("Tersimpan")).toBeVisible();
});

test("waktu habis mengarahkan pengguna ke halaman hasil", async ({ page }) => {
  await daftar(page, emailBaru("e2e-habis"));
  await mulai(page);

  const id = attemptId(page);
  await db.execute(
    sql`update attempts set ends_at = now() - interval '1 minute' where id = ${id}`,
  );
  await page.reload();
  await expect(page).toHaveURL(/\/hasil\//);
  await expect(page.getByText("Waktu habis", { exact: false })).toBeVisible();
});

test("hasil milik pengguna lain dijawab 404", async ({ page, context }) => {
  await daftar(page, emailBaru("e2e-pemilik"));
  await mulai(page);
  const id = attemptId(page);

  const lain = await context.newPage();
  await daftar(lain, emailBaru("e2e-penyusup"));
  await lain.goto(`/hasil/${id}`);
  await expect(lain.getByText("404", { exact: false })).toBeVisible();
});

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]) {
  test(`dialog pilih paket berada di tengah layar ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await daftar(page, emailBaru(`e2e-dialog-${viewport.width}`));
    await page.getByRole("link", { name: "Mulai simulasi" }).click();
    await page
      .getByRole("button", { name: "Mulai simulasi", exact: true })
      .click();

    const box = await page.getByRole("dialog").boundingBox();
    if (!box) throw new Error("dialog tidak tampil");
    expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2);
    expect(
      Math.abs(box.y + box.height / 2 - viewport.height / 2),
    ).toBeLessThan(2);
  });
}

test("halaman mulai tanpa pilihan bagian; tab bagian di ujian pindah ke soal 31 dan 66", async ({
  page,
}) => {
  await daftar(page, emailBaru("e2e-bagian"));
  await page.getByRole("link", { name: "Mulai simulasi" }).click();
  await expect(page.getByRole("heading", { name: "Mulai simulasi" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Formasi" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Mulai dari bagian" })).toHaveCount(0);
  await page
    .getByRole("button", { name: "Mulai simulasi", exact: true })
    .click();
  await page.getByRole("button", { name: /^Paket 1/ }).click();

  await expect(page.getByText(/Soal 1 dari 110 — TWK/)).toBeVisible();
  const bagian = page.getByRole("navigation", { name: "Bagian ujian" });
  await bagian.getByRole("button", { name: /^TIU/ }).click();
  await expect(page.getByText(/Soal 31 dari 110 — TIU/)).toBeVisible();
  await bagian.getByRole("button", { name: /^TKP/ }).click();
  await expect(page.getByText(/Soal 66 dari 110 — TKP/)).toBeVisible();
});

test("tombol gulir membawa ke bawah dan kembali ke atas di layar ponsel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await daftar(page, emailBaru("e2e-gulir"));
  await page.goto("/simulasi");
  const judul = page.getByRole("heading", { name: "Mulai simulasi" });
  const kaki = page.getByText("Aplikasi latihan mandiri, bukan aplikasi resmi BKN.", { exact: true });
  await expect(judul).toBeInViewport();
  await expect(page.getByRole("button", { name: "Gulir ke atas" })).toBeHidden();

  await page.getByRole("button", { name: "Gulir ke bawah" }).click();
  await expect(kaki).toBeInViewport();
  await expect(page.getByRole("button", { name: "Gulir ke bawah" })).toBeHidden();

  await page.getByRole("button", { name: "Gulir ke atas" }).click();
  await expect(judul).toBeInViewport();
});

test("hapus riwayat: batal tidak menghapus, konfirmasi mengosongkan beranda", async ({ page }) => {
  await daftar(page, emailBaru("e2e-reset"));
  await expect(page.getByRole("button", { name: "Hapus riwayat" })).toHaveCount(0);

  await mulai(page);
  await page.getByRole("button", { name: "Selesai ujian" }).click();
  await page.getByRole("button", { name: "Ya, selesaikan" }).click();
  await expect(page.getByRole("heading", { name: "Hasil simulasi" })).toBeVisible();

  await page.getByRole("button", { name: "Hapus riwayat" }).click();
  await expect(page.getByRole("heading", { name: "Hapus 1 simulasi yang sudah selesai?" })).toBeVisible();
  await page.getByRole("button", { name: "Batal" }).click();
  await expect(page.getByRole("heading", { name: "Hasil simulasi" })).toBeVisible();

  await page.getByRole("button", { name: "Hapus riwayat" }).click();
  await page.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(page.getByRole("link", { name: "Mulai simulasi" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Lihat hasil terakhir" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hapus riwayat" })).toHaveCount(0);
});

test("Paket 2 terkunci sampai Paket 1 selesai, lalu terkunci lagi setelah riwayat dihapus", async ({ page }) => {
  await daftar(page, emailBaru("e2e-paket"));
  const bukaPilihan = async () => {
    await page.goto("/simulasi");
    await page.getByRole("button", { name: "Mulai simulasi", exact: true }).click();
  };
  const paket2 = page.getByRole("button", { name: /^Paket 2/ });
  await bukaPilihan();
  await expect(paket2).toBeDisabled();

  await page.getByRole("button", { name: /^Paket 1/ }).click();
  await page.getByRole("button", { name: "Selesai ujian" }).click();
  await page.getByRole("button", { name: "Ya, selesaikan" }).click();
  await expect(page.getByText(/^Paket 1 · Formasi/)).toBeVisible();

  await bukaPilihan();
  await expect(paket2).toBeEnabled();
  await expect(page.getByRole("button", { name: /^Paket 1.*Selesai/ })).toBeEnabled();

  await page.goto("/");
  await page.getByRole("button", { name: "Hapus riwayat" }).click();
  await page.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(page.getByRole("button", { name: "Hapus riwayat" })).toHaveCount(0);
  await bukaPilihan();
  await expect(paket2).toBeDisabled();
});

test("halaman hasil ringkas: 10 soal per tampilan, pilihan jawaban tertutup, saringan mengulang hitungan", async ({ page }) => {
  await daftar(page, emailBaru("e2e-hasil"));
  await mulai(page);
  await page.getByRole("button", { name: "Selesai ujian" }).click();
  await page.getByRole("button", { name: "Ya, selesaikan" }).click();

  await expect(page.getByRole("heading", { name: "Apa yang kurang" })).toBeVisible();
  await expect(page.getByText("110 dari 110 soal tidak dijawab.")).toBeVisible();
  const kartu = page.getByRole("heading", { level: 3, name: /^Soal \d+/ });
  await expect(kartu).toHaveCount(10);
  await expect(page.getByText(/Kunci \(superadmin\)/)).toHaveCount(0);

  await page.getByRole("button", { name: "Tampilkan 10 soal lagi" }).click();
  await expect(kartu).toHaveCount(20);
  await page.getByRole("button", { name: /^TIU 35/ }).click();
  await expect(kartu).toHaveCount(10);
  await page.getByText("Lihat pilihan jawaban").first().click();
  await expect(page.locator("details[open] li")).toHaveCount(5);
});

test("nomor soal muat di kotaknya dan footer ringkas selama ujian", async ({ page }) => {
  await daftar(page, emailBaru("e2e-navigasi"));

  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: /^Email/ })).toHaveAttribute("href", /^mailto:/);
  await expect(footer.getByRole("link", { name: /^Instagram/ })).toHaveAttribute(
    "href",
    "https://www.instagram.com/agusnrimn/",
  );

  await mulai(page);
  // Di tengah ujian tidak ada tautan yang mengajak keluar dari halaman.
  await expect(footer.getByRole("link")).toHaveCount(0);

  await page.getByRole("button", { name: "Soal 110, kosong" }).click();
  await page.getByRole("button", { name: "Ragu-ragu" }).click();
  await expect(page.getByRole("button", { name: "Soal 110, kosong, ragu-ragu" })).toBeVisible();

  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const meluap = await page
      .getByRole("navigation", { name: "Daftar nomor soal" })
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => {
            const range = document.createRange();
            range.selectNodeContents(button);
            const isi = range.getBoundingClientRect();
            const kotak = button.getBoundingClientRect();
            return isi.left < kotak.left + 2 || isi.right > kotak.right - 2;
          })
          .map((button) => button.textContent),
      );
    expect(meluap, `lebar ${width}px`).toEqual([]);
  }
});
