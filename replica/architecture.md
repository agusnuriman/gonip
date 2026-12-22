# Arsitektur GoNIP

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | Next.js App Router + TypeScript | UI dan server dalam satu proyek |
| styling | Tailwind CSS | cepat, token warna terpusat |
| database | PostgreSQL | sudah terpasang lokal (v16); Neon saat deploy |
| ORM | Drizzle | dekat dengan SQL, migrasi tersimpan sebagai berkas |
| auth | Better Auth, email dan password | sesi di database sendiri, mendukung akun anonim |
| validasi | Zod | satu skema untuk form, API, dan impor soal |
| test | Vitest, Playwright | unit/integrasi dan E2E |
| hosting | Vercel + Neon | dibuat pemilik proyek saat tahap 4 |

Tidak ada email pada versi pertama, jadi belum ada verifikasi email dan reset password.

## Data

Skema: `replica/schema.sql`. Tabel auth (`user`, `session`, `account`, `verification`) dibuat oleh Better Auth.

- `attempt_items.snapshot` menyimpan salinan soal, bobot, dan pembahasan. Hasil lama tetap sama walau soal diubah.
- Akses diperiksa di lapisan data: setiap query percobaan wajib memakai `user_id` dari sesi. Admin diperiksa terpisah.

## API

| method path | what it does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| POST /api/attempts | mulai simulasi, latihan, atau ulang soal salah | pengguna | mode, topik?, jumlah?, sumber? | id | F01 |
| GET /api/attempts/:id | soal tanpa kunci, jawaban, sisa waktu | pemilik | - | percobaan | F01 |
| PUT /api/attempts/:id/items/:position | simpan jawaban atau tanda ragu | pemilik | optionKey, flagged, revision | revision; pembahasan jika latihan | F01 |
| POST /api/attempts/:id/submit | selesai dan nilai | pemilik | - | hasil | F01 |
| GET /api/attempts/:id/result | hasil dan pembahasan | pemilik, setelah selesai | - | hasil | F01, F02 |
| GET /api/attempts | riwayat | pengguna | halaman | daftar | F02 |
| GET /api/stats | persentase per topik | pengguna | - | daftar | F02 |
| PATCH, DELETE /api/me | ubah formasi, hapus akun | pengguna | formasi | - | profil |
| GET, POST /api/admin/questions | daftar dan tambah soal | admin | soal | soal | admin |
| PATCH /api/admin/questions/:id | ubah atau ganti status | admin | soal | soal | admin |
| POST /api/admin/questions/import | impor JSON, semua atau tidak sama sekali | admin | berkas, maks 2 MB | jumlah atau daftar galat | admin |

Job harian: hapus akun tamu yang lebih tua dari 7 hari.

## Bagian yang rawan

- **Waktu:** `ends_at` disimpan sebagai UTC. Browser hanya menampilkan hitung mundur berdasarkan waktu server.
- **Waktu habis saat tab tertutup:** percobaan dinilai ketika dibaca berikutnya, dengan `submitted_at = ends_at`. Tidak perlu job.
- **Selesai dua kali:** transaksi mengunci baris percobaan. Permintaan kedua mengembalikan hasil yang sama.
- **Mulai dua kali:** indeks unik parsial. Permintaan kedua diarahkan ke simulasi yang aktif.
- **Koneksi putus:** jawaban masuk antrean di browser dan dikirim ulang. `revision` mencegah jawaban lama menimpa yang baru. Jika dua tab bentrok, server menolak dengan 409 dan browser memuat ulang jawaban terbaru.
- **Kebocoran kunci:** respons simulasi dibentuk dari daftar kolom yang diizinkan, lalu diuji.
- **Penyalahgunaan:** batas laju pada login, daftar, dan akun tamu.
- **Hapus akun:** semua percobaan ikut terhapus.
- **SVG soal:** ditampilkan sebagai gambar (`<img>`), bukan disisipkan ke halaman, supaya skrip di dalamnya tidak berjalan.

## Urutan

1. Inti: S01-S08, tabel auth, questions, attempts, attempt_items.
2. Belajar: S09, latihan, statistik.
3. Kelola: S10, S11, admin, tamu.
4. Portofolio: deploy, README, 330 soal.
