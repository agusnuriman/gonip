# GoNIP — latihan SKD CPNS

Aplikasi web latihan mandiri untuk Seleksi Kompetensi Dasar (SKD) CPNS: satu simulasi berisi 110 soal (30 TWK, 35 TIU, 45 TKP), skor per bagian, ambang batas per formasi, dan pembahasan setelah ujian selesai.

**GoNIP adalah aplikasi latihan mandiri, bukan aplikasi resmi BKN.** Tidak ada logo BKN dan tidak ada soal resmi BKN di dalam proyek ini.

## Tujuan

- Latihan simulasi SKD dengan aturan skor dan ambang batas yang mengikuti format ujian 2026.
- Portofolio: contoh aplikasi Next.js dengan aturan bisnis sebagai fungsi murni, antrean simpan offline, dan pengujian unit, integrasi, serta E2E.

## Teknologi

Next.js 16.5 (App Router), React 19, Tailwind 4, PostgreSQL 16, Drizzle 0.45, Better Auth 1.7, Zod 4, Vitest 5, Playwright 1.66, pnpm 12.

## Tampilan

Arah visual memakai gaya **riso**: dua warna di atas satu permukaan kertas hangat, dengan cetak-shadow tanpa blur.

- Permukaan kertas `#FBF7F0`, teks `#111827`.
- Biru federal `#2C40A7` untuk semua heading, border kuat, dan print-shadow.
- Pink fluoresen `#F237A1` hanya sebagai aksen pendorong interaksi — fokus, tombol aksi utama, penanda aktif. Pink tidak dipakai untuk teks body kecil karena gagal kontras AA 4,5:1 di atas kertas.
- Tipografi: Space Grotesk (teks utama dan display) + Overpass Mono (angka, timer, skor).
- Status tidak pernah hanya warna: label teks tetap ada ("terjawab", "kosong", "ragu-ragu").
- Target sentuh minimal 44 px dan `:focus-visible` terlihat jelas untuk penggunaan keyboard-only.

Token warna dan skala diatur di `src/app/globals.css` lewat Tailwind 4 `@theme`.

## Menjalankan aplikasi

1. Siapkan PostgreSQL 16 dan buat dua database: `gonip` (utama) dan `gonip_test` (dihapus setiap kali tes berjalan).
2. Salin `.env.example` menjadi `.env`, lalu isi:
   - `DATABASE_URL` — koneksi ke `gonip`.
   - `TEST_DATABASE_URL` — koneksi ke `gonip_test`, wajib berbeda dari `DATABASE_URL`.
   - `BETTER_AUTH_SECRET` — minimal 32 karakter acak.
   - `BETTER_AUTH_URL` — `http://localhost:3000` untuk pengembangan.
3. Pasang dependensi dan jalankan migrasi:
   ```bash
   pnpm install
   pnpm db:migrate
   ```
4. Impor soal (hanya soal berstatus `published` yang bisa dipakai simulasi):
   ```bash
   pnpm seed
   ```
5. Jalankan aplikasi:
   ```bash
   pnpm dev
   ```
   Buka `http://localhost:3000/daftar`, buat akun, lalu mulai simulasi dari beranda.

## Meninjau dan menerbitkan soal

Soal disimpan sebagai berkas JSON di `content/questions/`, satu berkas per topik (21 berkas). Bentuk berkas:

```json
{
  "section": "TWK",
  "topic": "Nasionalisme",
  "status": "draft",
  "questions": [
    {
      "slug": "twk-nasionalisme-1",
      "stem": "...",
      "options": [
        { "key": "A", "text": "...", "points": 5 },
        { "key": "B", "text": "...", "points": 0 }
      ],
      "explanation": "...",
      "reference": "..."
    }
  ]
}
```

Aturan isi:

- TWK dan TIU: tepat satu opsi bernilai 5, sisanya 0.
- TKP: opsi bernilai 1 sampai 5, masing-masing tepat sekali.
- Kunci harus lima opsi berurutan A sampai E.
- `status` berlaku untuk satu berkas, jadi peninjauan selesai dengan mengubah satu kata menjadi `published`, lalu menjalankan `pnpm seed`.
- Slug yang hilang dari berkas menjadi `archived`, bukan dihapus, supaya hasil simulasi lama tetap utuh.

Simulasi tidak bisa dimulai selama jumlah soal terbit belum mencapai kuota `BLUEPRINT`; aplikasi menjawab `503 not_enough_questions` dan layar menampilkan "Soal terbit belum cukup untuk memulai simulasi."

## Menguji

```bash
pnpm vitest run          # unit dan integrasi (memakai TEST_DATABASE_URL)
pnpm e2e                 # Playwright, menjalankan aplikasi di port 3100 dengan database tes
pnpm tsc --noEmit        # tipe, termasuk tipe rute hasil next typegen
pnpm lint                # eslint
pnpm build               # build produksi
```

Tes integrasi berbagi satu database tes, jadi `fileParallelism` dimatikan dan migrasi dijalankan lewat `globalSetup` Vitest.

## Aturan ujian

- Durasi 100 menit; formasi `disabilitas_netra` 130 menit. Waktu dihitung server, bukan jam perangkat.
- Ambang batas: umum TWK 65, TIU 80, TKP 166. Cumlaude dan diaspora: total 311 dan TIU 85. Disabilitas, disabilitas netra, dan Papua: total 286 dan TIU 60.
- Kunci jawaban, poin, pembahasan, dan rujukan tidak pernah dikirim ke browser selama simulasi aktif.
- Percobaan milik pengguna lain dijawab 404, sama seperti percobaan yang tidak ada.

## Struktur penting

| jalur | isi |
| --- | --- |
| `src/lib/exam/rules.ts` | kuota soal, durasi, skor, ambang batas |
| `src/lib/exam/question.ts` | skema Zod berkas soal |
| `src/lib/exam/seed.ts` | impor soal dalam satu transaksi |
| `src/lib/exam/attempts.ts` | mulai, baca, simpan, selesaikan, hasil |
| `src/lib/exam/save-queue.ts` | antrean simpan di browser, ulang coba 1-2-4 sampai 15 detik |
| `src/app/api/attempts/*` | route handler API simulasi |
| `content/questions/` | berkas soal per topik |
| `docs/superpowers/` | rancangan dan rencana |
