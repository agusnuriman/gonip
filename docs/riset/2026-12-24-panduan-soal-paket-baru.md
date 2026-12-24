# Panduan soal paket-2 dan seterusnya

Ditulis 24 Desember 2026. Melengkapi [perbandingan kisi-kisi](2026-12-23-kisi-kisi-skd-2026.md).

## Sumber

| Sumber | Dipakai untuk | Cara diperiksa |
| --- | --- | --- |
| KepmenPANRB 674/2026 | subtopik dan tujuannya | naskah, lihat dokumen kisi-kisi |
| UUD NRI Tahun 1945 (hasil amendemen) | Empat Konsensus, Nasionalisme, Bela Negara | teks di [Wikisource](https://id.wikisource.org/wiki/Undang-Undang_Dasar_Negara_Republik_Indonesia_Tahun_1945); nomor ayat tidak tampil di sana, jadi diurutkan dari susunan ayatnya |
| UU 20/2023 tentang ASN | Integritas | [PDF peraturan.go.id](https://peraturan.go.id/files/uu-no-20-tahun-2023.pdf), Pasal 3, 4, dan 24 dibaca |
| UU 23/2019 tentang PSDN | Bela Negara | [PDF BPK](https://peraturan.bpk.go.id/Home/Download/114482/UU%20Nomor%2023%20Tahun%202019.pdf), Pasal 7 dibaca |
| UU 20/2001 (perubahan UU 31/1999) | gratifikasi | [PDF peraturan.go.id](https://peraturan.go.id/files/uu20-2001.pdf), Pasal 12B dan penjelasannya dibaca; batas 30 hari kerja di Pasal 12C dicek lewat [Hukumonline](https://www.hukumonline.com/klinik/a/gratifikasi-wajib-dilaporkan--ini-batas-waktunya-lt5d753c2c19a69/) |
| UU 28/1999 | korupsi, kolusi, nepotisme | [PDF peraturan.go.id](https://peraturan.go.id/files/uu28-1999.pdf), Pasal 1, 3, dan 5 dibaca |

Kaidah ejaan dicocokkan dengan [EYD Edisi V](https://ejaan.kemendikdasmen.go.id/eyd/) milik Badan Bahasa, dan arti kata dengan KBBI VI Daring. Peristiwa sejarah dicocokkan dengan sumber sekunder, belum dengan naskah aslinya:

- Hari Kebangkitan Nasional dan Keppres 316/1959: [CNN Indonesia](https://www.cnnindonesia.com/edukasi/20260508092801-561-1356428/hari-kebangkitan-nasional-20-mei-2026-libur-atau-tidak).
- Deklarasi Djuanda, termasuk lintas damai: [Kompas](https://www.kompas.com/tren/read/2021/12/13/091500365/hari-ini-dalam-sejarah--deklarasi-djuanda-13-desember-1957-apa-saja-isinya-?page=all).
- Perubahan sila pertama, 18 Agustus 1945: [KPU Kabupaten Tolikara](https://kab-tolikara.kpu.go.id/blog/read/7972_hasil-sidang-ppki-18-19-22-agustus-1945-lengkap-dan-rinci).
- Berakhirnya RIS, 17 Agustus 1950: [jurnal Historia UPI](https://ejournal.upi.edu/index.php/historia/article/viewFile/15775/9463).
- Konferensi Asia Afrika 1955 dan Dasasila Bandung (paket-6): [Kompas](https://bandung.kompas.com/read/2023/05/02/220805178/dasasila-bandung-isi-sejarah-dan-tokoh-penting-kaa-1955?page=all). Tanggal penutupannya berbeda antar sumber, jadi soalnya hanya menyebut April 1955.
- Rengasdengklok (paket-7): [Museum Pendidikan Nasional UPI](https://museumpendidikannasional.upi.edu/16-agustus-1945-rengasdengklok-soekarno-hatta-dan-perumusan-naskah-proklamasi/).
- Konferensi Meja Bundar (paket-7): [Kompas](https://www.kompas.com/tren/read/2023/09/01/074500765/latar-belakang-dan-hasil-konferensi-meja-bundar-belanda-mengakui-kedaulatan).
- Pertempuran Surabaya (paket-7): [CNN Indonesia](https://www.cnnindonesia.com/nasional/20260813202618-20-1392036/kemerdekaan-ri-dari-medan-perang-ke-meja-perundingan).
- Rumusan Sumpah Pemuda: [detikEdu](https://www.detik.com/edu/detikpedia/d-7004554/keputusan-kongres-pemuda-ii-awal-mula-sumpah-pemuda/amp).

Situs latihan soal hanya dilihat untuk mengenali bentuk soal yang lazim, misalnya silogisme berkuantor, penempatan jadwal, dan dilema kerja TKP. Tidak ada soal yang disalin.

## Aturan penulisan

1. Setiap soal TWK selain Bahasa Indonesia wajib punya `reference`.
2. Pembahasan menyebut isi jawaban, bukan hurufnya, karena posisi opsi diacak saat berkas dibuat.
3. Jawaban terbaik tidak boleh mudah ditebak dari panjangnya. Di TWK dan TKP, kunci boleh menjadi opsi terpanjang di paling banyak 40% soal per paket.
4. Setiap soal silogisme, analitis, dan numerik punya rumus di `tests/fixtures/logika-soal.json`. Tes mencoba semua kemungkinan dan menolak soal yang jawabannya tidak tunggal.
5. Soal figural dibuat oleh `scripts/generate-figural.ts` dari tabel aturan, lalu diperiksa tes yang menurunkan jawabannya sendiri dari gambar.
6. Bobot TKP adalah perkiraan penyusun. Tidak ada kunci resmi untuk dibandingkan.

## Menerbitkan paket

Paket-2 sampai paket-10 berstatus `published` sejak 24 Desember 2026. Paket berikutnya dimulai sebagai `draft`. Setelah ditinjau, ubah `status` di berkas paket itu menjadi `published`, termasuk `status` paket yang sama di `scripts/generate-figural.ts`, lalu jalankan `pnpm prod:seed`.
