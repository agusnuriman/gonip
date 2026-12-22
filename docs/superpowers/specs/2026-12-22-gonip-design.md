# Rancangan GoNIP: latihan SKD CPNS

Status: disetujui 22 Desember 2026. Detail teknis: `replica/architecture.md`, `replica/schema.sql`.

"GoNIP" diambil dari nama folder proyek. Ini usulan, bisa diganti.

## Tujuan

1. Dipakai pemilik proyek untuk belajar sebelum SKD (diberitakan 2-21 Februari 2027, bisa berubah).
2. Menjadi proyek portofolio full-stack yang bisa dicoba orang lain.

Berhasil jika: satu simulasi 110 soal bisa dikerjakan sampai selesai, skornya benar, dan hasilnya menunjukkan apa yang perlu dipelajari berikutnya.

## Bukan tujuan

- Meniru merek BKN atau mengambil soal BKN.
- Pembayaran, peringkat antarpengguna, aplikasi mobile, dan simulasi PPPK pada versi pertama.

Gagal jika: kunci jawaban salah, jawaban hilang di tengah ujian, atau pembangunan aplikasi menghabiskan waktu belajar.

## Pendekatan

| pilihan | kelebihan | kekurangan |
| --- | --- | --- |
| Frontend saja, data di browser | cepat dipakai | riwayat tidak pindah perangkat |
| **Full-stack dalam satu aplikasi Next.js (dipakai)** | akun, database, admin; satu kode dan satu deploy | lebih lama dari frontend saja |
| Frontend dan API terpisah | batas backend lebih terlihat | dua deploy, lebih banyak pekerjaan tanpa manfaat bagi pengguna |

Full-stack dipilih pemilik proyek. Bentuk satu aplikasi Next.js adalah keputusan saya.

## Yang dilihat pengguna

### Layar ujian
```
+----------------------------------------------------------+
| GoNIP   Simulasi SKD        Tersimpan       01:23:45     |
+--------------------------------------+-------------------+
| TIU · Soal 42 dari 110               | TWK               |
|                                      | [1][2][3]...[30]  |
| Teks soal                            | TIU               |
| ( ) A. ...                           | [31]...[42]..[65] |
| (o) B. ...                           | TKP               |
| ( ) C. ...                           | [66]...[110]      |
| ( ) D. ...                           |                   |
| ( ) E. ...                           | Terjawab 41       |
|                                      | Ragu 3 · Kosong 69|
| [Sebelumnya] [Ragu-ragu] [Berikutnya]| [Selesai ujian]   |
+--------------------------------------+-------------------+
```
Di ponsel, daftar nomor dibuka lewat tombol. Status nomor dibedakan dengan warna dan tanda, bukan warna saja.

### Layar hasil
```
TIDAK LULUS · 325 dari 550        Formasi umum
TWK   70 / 150   ambang  65   lulus
TIU   75 / 175   ambang  80   kurang 5
TKP  180 / 225   ambang 166   lulus
Pelajari berikutnya: Silogisme (25%), Deret angka (50%)
[Lihat pembahasan]  [Ulangi soal yang salah]
```

### Halaman lain
- Beranda: lanjutkan ujian, mulai simulasi, topik terlemah.
- Latihan: pilih topik dan jumlah soal; pembahasan muncul setelah menjawab, tanpa batas waktu.
- Riwayat: semua percobaan dan grafik skor.
- Profil: nama, jenis formasi, hapus akun.
- Bantuan: aturan, cara skor dihitung, keterangan "bukan aplikasi resmi BKN".
- Admin: tambah, ubah, impor, tinjau, dan terbitkan soal.
- Tombol "Coba tanpa daftar" membuat akun tamu, supaya penilai portofolio bisa langsung mencoba. Akun tamu dihapus setelah 7 hari.

## Aturan

1. TWK dan TIU: benar 5, salah atau kosong 0. TKP: tiap opsi bernilai 1-5, kosong 0.
2. Kelulusan mengikuti formasi yang dipilih saat ujian dimulai:
   - umum: TWK 65, TIU 80, TKP 166, semuanya harus terpenuhi
   - cumlaude dan diaspora: total 311 dan TIU 85
   - disabilitas dan Papua: total 286 dan TIU 60
3. Durasi 100 menit, atau 130 menit untuk disabilitas netra.
4. Waktu ditentukan server. Menutup atau me-refresh halaman tidak menghentikan waktu dan tidak menghapus jawaban.
5. Saat waktu habis, ujian dinilai dari jawaban yang sudah sampai di server.
6. Hanya satu simulasi penuh yang aktif per pengguna. Simulasi boleh diulang tanpa batas.
7. Kunci dan pembahasan tidak dikirim ke browser selama simulasi berjalan.
8. Mengubah soal tidak mengubah hasil ujian lama.
9. "Soal yang salah" berarti nilainya di bawah 5, termasuk TKP dan yang kosong.
10. Topik terlemah dihitung dari persentase poin gabungan semua percobaan, minimal 5 soal pada topik itu. Halaman hasil menampilkan semua topik dari satu simulasi.
11. Pada latihan, jawaban terkunci setelah pembahasan tampil.

## Soal

- Semua soal ditulis baru sesuai kisi-kisi 2026. Paket pertama 110 soal, target berikutnya 330.
- Soal hitungan dan deret dibuat dengan kode, sehingga kuncinya dihitung dan bisa diuji.
- Soal figural digambar sebagai SVG.
- Soal TWK mencantumkan rujukan, misalnya pasal UUD 1945.
- Bobot TKP adalah penilaian penyusun, bukan kunci resmi. Ini ditulis di aplikasi.
- Soal buatan AI berstatus draf sampai pemilik proyek meninjau dan menerbitkannya.
- Simulasi hanya bisa dimulai jika soal terbit mencukupi 30/35/45.
- Selama baru ada 110 soal, simulasi ulang memakai soal yang sama dengan urutan diacak dalam tiap bagian. Variasi baru terasa setelah soal bertambah.

## Urutan pembangunan

1. **Inti:** daftar/masuk, 110 soal, simulasi penuh, hasil, pembahasan. Sudah bisa dipakai belajar.
2. **Belajar:** riwayat, latihan per topik, ulangi soal salah, topik terlemah.
3. **Kelola:** halaman admin, impor soal, akun tamu, hapus akun.
4. **Portofolio:** deploy, README, screenshot, tambah soal hingga 330.

Soal pada tahap 1 ditinjau lewat berkas, karena halaman admin baru ada di tahap 3.

## Pengujian

- Unit: skor, kelulusan tiap formasi, pemilihan soal, generator soal.
- Integrasi dengan Postgres: simpan setelah waktu habis, akses milik pengguna lain, dua kali selesai.
- E2E: mulai, jawab, refresh, selesai, lihat hasil.

## Keputusan saya yang bisa kamu ubah

- Nama GoNIP, stack di `replica/architecture.md`, akun tamu, dan PPPK ditunda.
- Tampilan memakai identitas baru. Susunan ujian dibuat akrab bagi peserta CAT, tetapi layar ujian asli belum pernah saya lihat.
