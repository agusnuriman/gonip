# Prompt untuk Qoder: lanjutkan GoNIP tahap 1

Salin semua teks di bawah garis ini ke Qoder.

---

Kamu melanjutkan proyek **GoNIP** di `D:\Projects\GONIP`, aplikasi web latihan SKD CPNS milik saya untuk belajar dan untuk portofolio. Sesi Claude sebelumnya menyusun rancangan dan rencana, lalu berhenti di tengah Tugas 1. Tugasmu: menyelesaikan **tahap 1** sesuai rencana yang sudah saya setujui. Jangan mengubah rancangan tanpa bertanya.

## 1. Skill yang dipakai

Pakai root skill Qoder: `C:\Users\Maisha\.agents\skills`.

1. Jalankan `/zcode` dan ikuti urutannya: muat `caveman`, baca `dev-router\MAPPING.md`, lalu patuhi `dev-router\SOULcode.md` sebelum menulis kode.
2. Pilihan skill dari router untuk pekerjaan ini:
   - `executing-plans`: rencana sudah ada, kerjakan tugas demi tugas.
   - `test-driven-development`: tulis tes, lihat gagal, baru tulis kode.
   - `verification-before-completion`: jangan bilang selesai tanpa perintah dan hasilnya.
   - Untuk Tugas 6 dan 7 (UI): `design-taste-frontend` dan `impeccable`. GoNIP adalah aplikasi kerja, jadi pakai mode **Operate** dan `reference/craft-floor.md` dari `impeccable`. Jangan jalankan gate halaman pemasaran milik `design-taste-frontend`; keputusan ini sudah dicatat di ledger.
3. Pakai `/zresearch` hanya di Tugas 8, untuk mengecek fakta soal TWK (pasal UUD 1945, sejarah, kaidah Bahasa Indonesia) dari sumber resmi, lengkap dengan tanggal aksesnya.
4. `/zrefrensi` tidak dipakai, karena khusus video dan sosmed. Simpan untuk nanti jika saya membuat video demo portofolio.
5. Jika ada skill yang tidak ditemukan di root Qoder, beri tahu saya. Jangan diam-diam memakai skill lain.

## 2. Baca dulu, sesuai urutan

1. `AGENTS.md`: Next.js 16.5 berbeda dari yang kamu kenal. Baca panduan di `node_modules/next/dist/docs/` sebelum menulis kode Next.js.
2. `docs/superpowers/specs/2026-12-22-gonip-design.md`: rancangan yang sudah disetujui. Ini acuan tertinggi.
3. `docs/superpowers/plans/2026-12-22-gonip-tahap-1-inti.md`: rencana 9 tugas. Kerjakan persis seperti ini.
4. `replica/architecture.md` dan `replica/schema.sql`: detail teknis.
5. `.superpowers/sdd/2026-12-22-gonip-tahap-1-inti/progress.md`: ledger berisi keputusan (`Ruling:`) yang wajib kamu ikuti. Tambahkan catatanmu ke berkas yang sama.
6. `replica/recon.md`: hasil pemetaan situs simulasi BKN, untuk konteks.

## 3. Kondisi saat ini

Branch: `2026-12-22-gonip-tahap-1-inti`. Hanya dokumen yang sudah di-commit (`1964b44`). Semua kode masih belum di-commit.

| Tugas | Status |
| --- | --- |
| 1. Proyek, database, akun | Sebagian. Kerangka Next.js, paket, `src/db/*`, konfigurasi Better Auth, route `/api/auth/[...all]`, migrasi `drizzle/0000_init.sql`, dan tes skema sudah ada. **Belum:** langkah 8 (halaman `/masuk` dan `/daftar`), langkah 9 (cek di browser, `tsc`, `lint`, `build`), langkah 10 (commit). |
| 2. Aturan ujian | Kode dan tes selesai (`src/lib/exam/rules.ts`, `question.ts`, `tests/unit/*`), tetapi belum di-commit. |
| 3 sampai 9 | Belum dimulai. |

Hasil terakhir yang diverifikasi: `pnpm vitest run` menghasilkan 29 tes lolos (3 berkas), dan `pnpm lint` bersih.

Masalah yang diketahui:
- `pnpm tsc --noEmit` gagal dengan `Cannot find name 'LayoutProps'` di `src/app/layout.tsx`. Kemungkinan tipe rute Next.js belum dibuat. Cari di dokumentasi Next.js perintah pembuat tipe (misalnya `next typegen`) atau jalankan `pnpm build` dulu. Jangan menghapus tipe itu untuk menutupi error.
- `src/app/layout.tsx`, `page.tsx`, dan `globals.css` masih bawaan `create-next-app` (bahasa `en`, font Geist). Ganti saat Tugas 6: `lang="id"`, judul GoNIP, dan footer wajib.
- `pnpm-workspace.yaml` menolak build script `esbuild`. `drizzle-kit` tetap berjalan; ubah hanya jika ada yang gagal.

## 4. Database

Database sementara milik sesi Claude sudah dimatikan. Jangan memakai foldernya.

Siapkan database tes milikmu sendiri tanpa menyentuh database PostgreSQL utama saya:

```bash
export PATH="$PATH:/c/Program Files/PostgreSQL/16/bin"
initdb -D D:/Projects/GONIP/.superpowers/pg -U gonip -A trust -E UTF8 --locale=C
pg_ctl -D D:/Projects/GONIP/.superpowers/pg -o "-p 55432 -h 127.0.0.1" -l D:/Projects/GONIP/.superpowers/pg.log -w start
createdb -h 127.0.0.1 -p 55432 -U gonip gonip
createdb -h 127.0.0.1 -p 55432 -U gonip gonip_test
pnpm db:migrate
```

Folder `.superpowers/` sudah diabaikan Git. `.env` yang ada sudah menunjuk ke `127.0.0.1:55432` dan berisi `BETTER_AUTH_SECRET`. Jangan pernah meng-commit `.env`, menampilkan isinya, atau meminta password saya lewat chat. Untuk database asli saya, cukup beri tahu saya bagian `.env` yang perlu diisi.

## 5. Aturan kerja

- Kerjakan di branch yang ada. Jangan bekerja di `main`, jangan `push`, jangan merge.
- Satu tugas, satu atau beberapa commit dengan Conventional Commits berbahasa Indonesia, sesuai langkah commit di rencana. Selesaikan Tugas 1 dulu, lalu commit Tugas 1 dan Tugas 2 secara terpisah.
- Jangan meng-commit `.env`, `replica/screens/` (berisi nama saya), `.superpowers/`, dan `node_modules/`.
- Teks UI berbahasa Indonesia. Setiap halaman memuat footer: "GoNIP adalah aplikasi latihan mandiri, bukan aplikasi resmi BKN." Tanpa logo BKN dan tanpa soal BKN.
- Kunci jawaban, poin, pembahasan, dan rujukan tidak boleh terkirim ke browser selama simulasi masih aktif.
- Percobaan milik pengguna lain dijawab 404.
- Setiap penyimpangan dari rencana dicatat di ledger dengan format `Task N: Ruling: <keputusan> — <alasan> — <risiko jika salah>`.
- Perintah yang lama (tes, build, E2E) dijalankan terpisah atau paralel. Jangan tunggu satu perintah panjang yang bisa dibagi.

## 6. Berhenti dan tanya saya hanya jika

1. Butuh password atau data database asli saya.
2. Tugas 8 langkah 8: 110 soal draf selesai. Saya akan meninjau tiap berkas di `content/questions/` lalu mengubah statusnya menjadi `published`. Tanpa itu simulasi tidak bisa dimulai, dan itu memang disengaja.
3. Ada tindakan yang menghapus data atau tidak bisa dibatalkan.
4. Rencana bertentangan dengan rancangan sehingga setiap pilihan hanyalah tebakan.

Di luar itu, lanjutkan tanpa menunggu persetujuan per tugas.

## 7. Selesai berarti

- Semua 9 tugas punya baris `Task N: complete` di ledger.
- Perintah ini lolos dan hasilnya kamu baca: `pnpm tsc --noEmit`, `pnpm lint`, `pnpm vitest run`, `pnpm build`, `pnpm e2e`.
- Satu simulasi diselesaikan hanya dengan keyboard, dan respons `GET /api/attempts/:id` sudah dicek tidak memuat kunci jawaban.
- Ada satu review menyeluruh terhadap branch sebelum melapor. Temuan penting diperbaiki dengan tes yang gagal dulu.

## 8. Laporan akhir untuk saya

Tulis dalam bahasa Indonesia yang jelas:
1. Yang sudah jalan, dengan bukti perintah dan hasilnya.
2. Yang belum jalan atau belum diuji.
3. Semua `Ruling:` yang kamu buat, beserta risikonya.
4. Yang harus saya lakukan: meninjau soal, mengisi `.env` untuk database asli, dan cara menjalankan aplikasi.
5. Satu baris bukti skill yang kamu pakai dan alasannya.
