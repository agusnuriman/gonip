# Recon map: Simulasi CAT BKN v2.0 (web)

Scope: alur simulasi SKD CPNS (pilih ujian, kerjakan, lihat hasil, evaluasi)
For: latihan CPNS pribadi dan proyek portofolio
Date: 2026-12-22

Metode: membaca halaman sebagai pengguna yang login dengan akunnya sendiri, ditambah sumber publik.
Kode sumber, API, dan bank soal situs asli tidak diambil. Ujian tidak dimulai karena hanya bisa dikerjakan 1 kali.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Situs asli, akun pengguna | https://cat.bkn.go.id/simulasi/dashboard | dilihat langsung: S01, S03-S06, S09, S10 |
| 2 | CNBC, 28 Nov 2026 | https://cnbcindonesia.com/news/20261128091856-4-789277/passing-grade-cpns-2026-resmi-ditetapkan-ini-rinciannya | ambang batas, durasi |
| 3 | CNBC, 27 Nov 2026 | https://www.cnbcindonesia.com/news/20261127153302-4-789120/batas-nilai-lolos-skd-cpns-2026-resmi-terbit-ini-bocoran-materinya | kisi-kisi, skor per soal |
| 4 | Gebrak.id, 28 Nov 2026 | https://www.gebrak.id/?p=64814 | jadwal SKD |
| 5 | detikNews, 9 Sep 2024 | https://news.detik.com/berita/d-7531630/cara-mengikuti-simulasi-cat-bkn-untuk-persiapan-tes-cpns-2024 | alur mengerjakan soal, bisa jadi versi lama |

Naskah asli KepmenPANRB 674/2026 belum dibaca. Angka di bawah berasal dari pemberitaan.

## Core loop

Kerjakan 110 soal dalam 100 menit di suasana seperti CAT asli, lalu ketahui skornya.

## Screens

| ID | screen | route | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Login | /auth/login | masuk | form, captcha, ingat saya | filled, captcha gagal dimuat |
| S02 | Daftar | /register/peserta | buat akun | belum dibuka | - |
| S03 | Dashboard | /dashboard | menu utama | 4 kartu menu | filled |
| S04 | Daftar simulasi | /ujian_peserta | pilih ujian | kartu ujian: durasi, periode, jumlah soal, passing grade | filled (SKD CPNS, PPPK) |
| S05 | Info ujian | /ujian_peserta/info/:id | aturan sebelum mulai | tabel info, materi, peringatan | filled |
| S06 | Konfirmasi mulai | modal di S05 | cegah salah klik | modal Batal / Ya | hanya terbaca di struktur halaman |
| S07 | Layar ujian | tidak dibuka | kerjakan soal | radio, Simpan dan Lanjutkan, Lewati, Selesai (sumber 5) | - |
| S08 | Hasil | tidak dibuka | skor | tidak diketahui | - |
| S09 | Riwayat | /ujian_peserta/riwayat | hasil lama | - | "404, belum tersedia" |
| S10 | Bantuan | /ujian_peserta/bantuan | FAQ | - | "404, belum tersedia" |
| S11 | Profil | /ujian_peserta/profil | data diri | sengaja tidak dibuka (data pribadi) | - |

## Flows

```
F01 Mengerjakan simulasi
    S03 -> S04 -> S05 -> S06 -> S07 -> S08
    klik dari dashboard sampai soal pertama: 4
    edge: waktu habis, koneksi putus, refresh, soal kosong saat selesai
F02 Melihat riwayat
    S03 -> S09 (belum tersedia di situs asli)
```

## Celah yang bisa diperbaiki

1. Ujian hanya bisa dikerjakan 1 kali. Tidak cocok untuk latihan berulang.
2. Riwayat dan Bantuan belum tersedia.
3. Passing grade ditulis 311 sebagai satu angka. Untuk formasi umum, syaratnya per bagian (65 + 80 + 166 = 311), jadi total 311 belum tentu lulus.
4. Tidak terlihat mode latihan per topik. Pembahasan soal belum bisa dipastikan ada atau tidak.

## Aturan SKD 2026

| bagian | soal | skor | maks | ambang umum |
| --- | --- | --- | --- | --- |
| TWK | 30 | benar 5, salah/kosong 0 | 150 | 65 |
| TIU | 35 | benar 5, salah/kosong 0 | 175 | 80 |
| TKP | 45 | tiap opsi 1-5, kosong 0 | 225 | 166 |

- Total 110 soal, maksimum 550, 100 menit (130 menit untuk disabilitas netra).
- Cumlaude dan diaspora: total 311, TIU 85. Disabilitas dan Papua: total 286, TIU 60.
- TWK: nasionalisme, integritas, bela negara, empat konsensus kebangsaan, Bahasa Indonesia.
- TIU: silogisme, induktif, analitis; berhitung, deret, perbandingan, soal cerita; serial, analogi, matriks gambar.
- TKP: pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, anti radikalisme.
- Jadwal SKD: 2-21 Februari 2027 (sumber 4, bisa berubah).

## Components

| component | variants | used on |
| --- | --- | --- |
| Button | primary, success, secondary | S01, S03-S06 |
| Card | menu, ujian, info, peringatan | S03-S05 |
| Header | sudah login | S03-S05, S09, S10 |
| Modal | konfirmasi | S06 |
| Timer, navigasi nomor, opsi jawaban | belum teramati | S07 |

## Inferred data model

```
Exam      id, title, duration_min, available_from, available_to, sections[]    high (S04, S05)
Section   code, name, question_count, threshold                                high (S05, sumber 2)
Question  id, section, topic, stem, options[{text, score}], explanation        medium (sumber 3)
Attempt   id, exam_id, started_at, ends_at, submitted_at, status               medium (S05)
Answer    attempt_id, question_id, option_id, flagged                          guess
```

Relationships: Exam 1-n Section 1-n Question, Exam 1-n Attempt 1-n Answer.

## Feature matrix

Lihat `features.csv`.

## Out of scope

- Logo, nama, dan identitas BKN: aplikasi harus punya merek sendiri dan keterangan "bukan aplikasi resmi".
- Bank soal BKN: soal harus ditulis sendiri sesuai kisi-kisi.
- Pendaftaran resmi dan captcha.

## Size

11 layar, 2 alur, 5 entitas. Bagian tersulit: bank soal berkualitas dengan pembahasan, soal figural, timer yang tahan refresh. Size: M.
