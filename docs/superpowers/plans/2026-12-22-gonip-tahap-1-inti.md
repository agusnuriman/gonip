# GoNIP Tahap 1 (Inti) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pengguna bisa mendaftar, mengerjakan simulasi SKD 110 soal, lalu melihat skor per bagian dan pembahasan.

**Architecture:** Satu aplikasi Next.js. Aturan ujian berupa fungsi murni di `src/lib/exam`, akses data di `attempts.ts`, dan route handler hanya memeriksa sesi serta input. Server menentukan waktu dan nilai; browser menampilkan serta mengantre jawaban.

**Tech Stack:** Next.js 16.5, React 19, Tailwind 4, PostgreSQL 16, `pg`, Drizzle 0.45, Better Auth 1.7, Zod 4, Vitest 5, Playwright 1.66, pnpm 12.

**Spec:** `docs/superpowers/specs/2026-12-22-gonip-design.md`, dengan `replica/architecture.md` dan `replica/schema.sql`.

## Global Constraints

- TWK 30, TIU 35, TKP 45 soal. Durasi 100 menit; `disabilitas_netra` 130 menit.
- TWK/TIU: benar 5, salah/kosong 0. TKP: opsi 1-5, kosong 0.
- Umum: TWK 65, TIU 80, TKP 166, semua terpenuhi. Cumlaude/diaspora: total 311 dan TIU 85. Disabilitas/disabilitas_netra/papua: total 286 dan TIU 60.
- `points`, `explanation`, dan `reference` tidak boleh ada di respons simulasi yang masih aktif.
- Percobaan milik pengguna lain dijawab 404, sama seperti percobaan yang tidak ada.
- Semua waktu `timestamptz` UTC. Fungsi yang bergantung pada waktu menerima `now: Date`.
- Teks UI berbahasa Indonesia. Footer setiap halaman: "GoNIP adalah aplikasi latihan mandiri, bukan aplikasi resmi BKN."
- Tanpa logo BKN dan tanpa soal BKN.
- `.env` tidak masuk Git. Pemilik proyek mengisi password database sendiri.
- UI memenuhi WCAG 2.2 AA: bisa dipakai dengan keyboard, fokus terlihat, status tidak hanya dibedakan warna.

Ditunda ke tahap berikutnya: riwayat, latihan, statistik, admin, profil, akun tamu, halaman Bantuan. Karena itu kolom `role` dan `formation` pada `user` belum dibuat; formasi dipilih saat memulai simulasi.

## Review Focus

1. Koneksi putus lalu halaman di-refresh: jawaban yang belum terkirim tetap ada dan dikirim ulang. (Task 6)
2. Waktu habis saat tab tertutup: hasil tetap tersedia dan `submitted_at` sama dengan `ends_at`. (Task 4)
3. Dua tab menjawab soal yang sama: jawaban baru tidak tertimpa diam-diam. (Task 4)
4. Jam perangkat salah: hitung mundur tetap mengikuti server. (Task 6)
5. Tombol mulai atau selesai ditekan dua kali: tetap satu simulasi dan satu hasil. (Task 4)

## File Structure

| berkas | isi |
| --- | --- |
| `src/db/schema.ts`, `src/db/auth-schema.ts`, `src/db/index.ts` | tabel, tabel Better Auth, koneksi |
| `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/session.ts` | autentikasi |
| `src/lib/exam/rules.ts` | kuota, durasi, skor, kelulusan |
| `src/lib/exam/question.ts` | skema Zod dan tipe soal |
| `src/lib/exam/attempts.ts` | mulai, baca, simpan, selesai, hasil |
| `src/lib/exam/save-queue.ts` | antrean simpan di browser |
| `src/app/api/...` | route handler |
| `src/app/(halaman)` | `/`, `/masuk`, `/daftar`, `/simulasi`, `/simulasi/[id]`, `/hasil/[id]` |
| `content/questions/*.json` | satu berkas per topik, 21 berkas |
| `scripts/seed.ts`, `scripts/generate-tiu.ts`, `scripts/generate-figural.ts` | isi database, pembuat soal hitungan dan figural |
| `tests/unit`, `tests/integration`, `tests/e2e` | pengujian |

---

### Task 1: Fondasi proyek, database, dan akun

**Files:** Create: kerangka Next.js, `src/db/*`, `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/session.ts`, `src/app/api/auth/[...all]/route.ts`, `src/app/masuk/page.tsx`, `src/app/daftar/page.tsx`, `drizzle.config.ts`, `.env.example`, `vitest.config.ts`. Test: `tests/integration/schema.test.ts`.

**Interfaces:**
- Produces: `db` dan tipe `Db` dari `@/db`; tabel `questions`, `attempts`, `attemptItems` dari `@/db/schema`; `getUser(): Promise<{ id: string; name: string } | null>` dan `requireUser()` (redirect ke `/masuk`) dari `@/lib/session`.

- [x] **Step 1:** `git init -b main`, lalu commit dokumen yang ada. `replica/screens/` tetap diabaikan Git.
- [x] **Step 2:** Buat kerangka di folder sementara dengan nama `gonip`, lalu salin ke akar proyek tanpa menimpa `docs`, `replica`, dan `.gitignore` (gabungkan isinya). `create-next-app` menolak folder yang sudah berisi dan nama berhuruf besar.
  Run: `pnpm create next-app@16.5.3 gonip --ts --tailwind --eslint --app --src-dir --use-pnpm --import-alias "@/*"`
- [x] **Step 3:** Pasang `drizzle-orm pg better-auth @better-auth/drizzle-adapter zod`; dev: `drizzle-kit @types/pg vitest @playwright/test tsx`.
- [x] **Step 4:** Tulis `.env.example` berisi `DATABASE_URL`, `TEST_DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=http://localhost:3000`. **Berhenti:** pemilik proyek membuat database `gonip` dan `gonip_test`, lalu mengisi `.env`.
- [x] **Step 5:** Konfigurasi Better Auth: adapter Drizzle `provider: "pg"`, `emailAndPassword.enabled`, plugin `nextCookies()` terakhir. Buat `auth-schema.ts` dengan `pnpm dlx auth@latest generate`.
- [x] **Step 6:** Atur `fileParallelism: false` di `vitest.config.ts` karena tes integrasi berbagi `gonip_test`. Tulis tes skema yang gagal: memasukkan dua simulasi aktif untuk satu pengguna ditolak oleh `one_active_simulation`; `mode = 'simulation'` tanpa `ends_at` ditolak; menghapus pengguna menghapus percobaan dan itemnya.
- [x] **Step 7:** Tulis `schema.ts` sesuai `replica/schema.sql`, termasuk semua check dan indeks. Buat dan jalankan migrasi pada kedua database.
  Run: `pnpm drizzle-kit generate && pnpm drizzle-kit migrate && pnpm vitest run tests/integration/schema.test.ts`. Expected: PASS.
- [x] **Step 8:** Buat form daftar (nama, email, password minimal 8) dan masuk. Pesan gagal masuk: "Email atau password salah."
- [x] **Step 9:** Daftar, keluar, dan masuk lagi di browser. Run: `pnpm tsc --noEmit && pnpm lint && pnpm build`. Expected: tanpa error. — `tsc`, `lint`, `build` lolos 22-23 Des 2026; klik di browser diverifikasi 23 Des 2026: daftar akun baru → "Halo, Round Trip", keluar → `/masuk`, masuk lagi dengan kredensial sama → kembali ke beranda; `POST /api/auth/sign-up/email`, `sign-out`, `sign-in/email` semua 200 tanpa error konsol.
- [x] **Step 10:** Commit `feat: siapkan proyek, database, dan akun`. → `c279a1e`.

### Task 2: Aturan ujian

**Files:** Create: `src/lib/exam/rules.ts`, `src/lib/exam/question.ts`. Test: `tests/unit/rules.test.ts`, `tests/unit/question.test.ts`.

**Interfaces:**
- Produces:
```ts
type Section = "TWK" | "TIU" | "TKP";
type Formation = "umum" | "cumlaude" | "diaspora" | "disabilitas" | "disabilitas_netra" | "papua";
type Scores = Record<Section, number>;
const BLUEPRINT: { section: Section; topic: string; count: number }[];
function durationMinutes(f: Formation): 100 | 130;
function scoreItems(items: { section: Section; points: number }[]): Scores;
function evaluate(f: Formation, s: Scores): { total: number; passed: boolean; requirements: { label: string; score: number; minimum: number; met: boolean }[] };
function pickQuestions<T extends { section: Section; topic: string }>(pool: T[], random?: () => number): T[];
// question.ts
const questionSchema; const questionFileSchema; type Question; type Option; // Option.key: "A".."E"
```
- `BLUEPRINT` berurutan TWK, TIU, TKP:
  - TWK, masing-masing 6: Nasionalisme, Integritas, Bela Negara, Konsensus Kebangsaan, Bahasa Indonesia
  - TIU: Silogisme 4, Penalaran Induktif 3, Penalaran Analitis 4, Berhitung 4, Deret Angka 4, Perbandingan Kuantitatif 3, Soal Cerita 4, Figural Serial 3, Figural Analogi 3, Figural Matriks 3
  - TKP: Pelayanan Publik 8, Jejaring Kerja 8, Sosial Budaya 8, Teknologi Informasi 7, Profesionalisme 7, Anti Radikalisme 7

- [x] **Step 1:** Tulis tes yang gagal:
```ts
expect(sum(BLUEPRINT, "TWK")).toBe(30); expect(sum(BLUEPRINT, "TIU")).toBe(35); expect(sum(BLUEPRINT, "TKP")).toBe(45);
expect(evaluate("umum", { TWK: 65, TIU: 80, TKP: 166 }).passed).toBe(true);
expect(evaluate("umum", { TWK: 150, TIU: 75, TKP: 225 }).passed).toBe(false); // total tinggi, TIU kurang
expect(evaluate("cumlaude", { TWK: 60, TIU: 85, TKP: 166 }).passed).toBe(true);  // 311
expect(evaluate("diaspora", { TWK: 65, TIU: 80, TKP: 166 }).passed).toBe(false); // 311, TIU kurang
expect(evaluate("papua", { TWK: 60, TIU: 60, TKP: 166 }).passed).toBe(true);     // 286
expect(evaluate("disabilitas", { TWK: 60, TIU: 60, TKP: 165 }).passed).toBe(false);
expect(durationMinutes("disabilitas_netra")).toBe(130); expect(durationMinutes("umum")).toBe(100);
```
  `pickQuestions`: hasil 110 tanpa duplikat, urutan bagian TWK-TIU-TKP, kuota tiap topik tepat; melempar `NotEnoughQuestionsError` jika satu topik kurang.
  `questionSchema`: menolak TWK dengan dua opsi bernilai 5, TKP yang nilainya bukan 1-5 masing-masing sekali, key yang bukan A-E berurutan, dan topik di luar `BLUEPRINT`.
- [x] **Step 2:** Run: `pnpm vitest run tests/unit`. Expected: FAIL, modul belum ada.
- [x] **Step 3:** Implementasikan. Soal diacak dalam tiap bagian, bukan dikelompokkan per topik.
- [x] **Step 4:** Jalankan lagi. Expected: PASS. Commit `feat: tambah aturan skor dan pemilihan soal`. → `3e13139`, 29 tes lolos.

### Task 3: Impor soal

**Files:** Create: `scripts/seed.ts`, `tests/fixtures/questions.ts`. Test: `tests/integration/seed.test.ts`.

**Interfaces:**
- Consumes: `questionFileSchema`, `BLUEPRINT`.
- Produces: `seedQuestions(db: Db, files: QuestionFile[]): Promise<{ upserted: number; archived: number }>`; `fixtureFiles(): QuestionFile[]` (110 soal terbit untuk tes); perintah `pnpm seed`.
- Bentuk berkas: `{ "section", "topic", "status": "draft" | "published", "questions": [{ slug, stem, figureSvg?, options, explanation, reference? }] }`. Status berlaku untuk satu berkas, jadi peninjauan selesai dengan mengubah satu kata.

- [x] **Step 1:** Tulis tes yang gagal: menjalankan dua kali tetap 110 baris; slug yang hilang dari berkas menjadi `archived`; satu soal tidak valid membatalkan seluruh impor; slug ganda ditolak.
- [x] **Step 2:** Implementasikan dalam satu transaksi. Pesan galat menyebut nama berkas dan slug.
- [x] **Step 3:** Run: `pnpm vitest run tests/integration/seed.test.ts`. Expected: PASS. Commit `feat: tambah impor soal`. → 5 tes lolos 22 Des 2026.

### Task 4: Mesin percobaan

**Files:** Create: `src/lib/exam/attempts.ts`. Test: `tests/integration/attempts.test.ts`.

**Interfaces:**
- Consumes: Task 1-3.
- Produces:
```ts
type SaveInput = { selectedKey: OptionKey | null; flagged: boolean; revision: number };
type ItemState = SaveInput & { position: number };
type AttemptView = { id: string; endsAt: string; serverNow: string; items: (ItemState & { section: Section; topic: string; stem: string; figureSvg?: string; options: { key: OptionKey; text: string; figureSvg?: string }[] })[] };
startSimulation(db, userId, formation, now): Promise<{ id: string; resumed: boolean }>
getAttempt(db, userId, id, now): Promise<{ status: "active"; attempt: AttemptView } | { status: "finished" } | null>
saveItem(db, userId, id, position, input: SaveInput, now): Promise<{ status: "saved" | "conflict"; item: ItemState } | { status: "finished" } | null>
submitAttempt(db, userId, id, now): Promise<"finished" | null>
getResult(db, userId, id, now): Promise<ResultView | null>
getHomeState(db, userId, now): Promise<{ activeId: string | null; lastFinishedId: string | null }>
```
  `ResultView` berisi formasi, `evaluate(...)`, skor dan maksimum tiap bagian, persentase tiap topik, serta semua soal dengan jawaban, poin, opsi berpoin, pembahasan, dan rujukan.

- [x] **Step 1:** Tulis tes yang gagal:
  - `startSimulation` membuat 110 item dan `endsAt` tepat 100 menit kemudian; 130 menit untuk netra.
  - Dua `startSimulation` bersamaan (`Promise.all`) mengembalikan id yang sama.
  - `JSON.stringify(getAttempt(...))` tidak memuat `points`, `explanation`, atau `reference`.
  - Semua fungsi mengembalikan `null` untuk pengguna lain.
  - `saveItem` dengan `revision` lama dan jawaban berbeda menghasilkan `conflict` serta jawaban terbaru; dengan jawaban yang sama menghasilkan `saved` (respons sebelumnya hilang di jaringan).
  - `saveItem` pada `now >= endsAt` menghasilkan `finished` dan tidak mengubah jawaban.
  - `getResult` setelah waktu habis: status `expired`, `submitted_at` sama dengan `ends_at`.
  - Dua `submitAttempt` bersamaan menghasilkan satu nilai yang sama.
  - Semua jawaban terbaik menghasilkan 150/175/225; semua kosong menghasilkan 0/0/0.
  - Mengubah soal di `questions` tidak mengubah `getResult` lama.
- [x] **Step 2:** Run: `pnpm vitest run tests/integration/attempts.test.ts`. Expected: FAIL.
- [x] **Step 3:** Implementasikan. `saveItem`, `submitAttempt`, dan penyelesaian karena waktu habis mengunci baris `attempts` dengan `FOR UPDATE` dalam transaksi. Benturan indeks `one_active_simulation` ditangkap, lalu simulasi aktif dikembalikan. Bentuk `AttemptView` dengan memilih kolom satu per satu, bukan menghapus kolom rahasia.
- [x] **Step 4:** Jalankan lagi. Expected: PASS. Commit `feat: tambah mesin simulasi`. → 11 tes lolos 22 Des 2026.

### Task 5: API

**Files:** Create: `src/app/api/attempts/route.ts`, `src/app/api/attempts/[id]/route.ts`, `.../items/[position]/route.ts`, `.../submit/route.ts`. Test: `tests/integration/api.test.ts`.

**Interfaces:**
- Consumes: `getUser`, fungsi Task 4.
- Produces:

| route | sukses | gagal |
| --- | --- | --- |
| `POST /api/attempts` `{ formation }` | 201 `{ id }`, 200 jika dilanjutkan | 400, 401, 503 `{ error: "not_enough_questions" }` |
| `GET /api/attempts/:id` | 200 `AttemptView` | 401, 404, 410 jika selesai |
| `PUT /api/attempts/:id/items/:position` `SaveInput` | 200 `ItemState` | 400, 401, 404, 409 `ItemState`, 410 |
| `POST /api/attempts/:id/submit` | 204 | 401, 404 |

Hasil dibaca langsung oleh halaman server lewat `getResult`, jadi route `/result` tidak dibuat.

- [x] **Step 1:** Tulis tes yang gagal untuk setiap status pada tabel dengan `getUser` dipalsukan. Termasuk id bukan UUID (404), posisi 0 dan 111 (404), dan `selectedKey: "F"` (400).
- [x] **Step 2:** Implementasikan dengan Zod. Semua respons memakai `Cache-Control: no-store`.
- [x] **Step 3:** Run: `pnpm vitest run tests/integration/api.test.ts`. Expected: PASS. Commit `feat: tambah API simulasi`. → 6 tes lolos 22 Des 2026.

### Task 6: Layar ujian

**Files:** Create: `src/lib/exam/save-queue.ts`, `src/app/simulasi/page.tsx`, `src/app/simulasi/[id]/page.tsx`, `src/app/simulasi/[id]/exam.tsx`, `timer.tsx`, `question-nav.tsx`; Modify: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`. Test: `tests/unit/save-queue.test.ts`, `tests/unit/timer.test.ts`.

**Interfaces:**
- Consumes: API Task 5.
- Produces:
```ts
createSaveQueue(opts: { attemptId: string; storage: Storage; send: (item: ItemState) => Promise<SendResult>; onChange: (s: "saved" | "saving" | "offline") => void; onConflict: (item: ItemState) => void; onFinished: () => void }):
  { enqueue(item: ItemState): void; flush(): Promise<boolean>; pending(): ItemState[] }
type SendResult = { status: "saved" | "conflict"; item: ItemState } | { status: "finished" } | { status: "network_error" };
remainingMs(endsAt: string, serverNow: string, elapsedMs: number): number;
```

- [x] **Step 1:** Muat skill `design-taste-frontend` dan `impeccable` untuk arah visual. Susunan mengikuti sketsa di spec.
- [x] **Step 2:** Tulis tes yang gagal:
  - Tiga perubahan cepat pada satu soal mengirim nilai terakhir, dengan satu permintaan berjalan pada satu waktu.
  - Setelah `network_error`, antrean baru dari `storage` yang sama masih memuat jawaban itu dan mengirimnya.
  - `conflict` membuang jawaban tertunda dan memanggil `onConflict`.
  - `flush()` mengembalikan `false` jika masih ada yang belum terkirim.
  - `remainingMs` tidak memakai jam perangkat dan tidak pernah negatif.
- [x] **Step 3:** Implementasikan antrean: kunci `gonip:attempt:<id>`, jeda ulang 1, 2, 4, lalu maksimal 15 detik, dan langsung mencoba saat event `online`. `elapsedMs` berasal dari `performance.now()`; waktu server disegarkan saat tab kembali terlihat.
- [x] **Step 4:** Buat `/simulasi`: ringkasan 30/35/45 soal, pilihan formasi, ambang yang berlaku, dan konfirmasi mulai memakai `<dialog>`. Jika soal kurang, tampilkan "Soal terbit belum cukup untuk memulai simulasi."
- [x] **Step 5:** Buat layar ujian: pilihan jawaban memakai `<input type="radio">`, tombol Sebelumnya, Ragu-ragu, Berikutnya, Kosongkan jawaban, dan daftar nomor. Status simpan: "Tersimpan", "Menyimpan", "Offline, jawaban disimpan di perangkat ini". SVG ditampilkan lewat `<img src="data:image/svg+xml,...">` dengan teks alternatif.
- [x] **Step 6:** Dialog selesai menampilkan jumlah kosong dan ragu-ragu. Selesai menjalankan `flush()` dulu; jika gagal, ujian tidak diakhiri dan muncul "Masih ada jawaban yang belum terkirim. Periksa koneksi, lalu coba lagi." Waktu habis langsung menuju `/hasil/:id`.
- [x] **Step 7:** Timer diumumkan ke pembaca layar hanya pada sisa 10 menit, 5 menit, dan 1 menit.
- [x] **Step 8:** Buat beranda: tombol "Lanjutkan simulasi" jika ada yang aktif, "Mulai simulasi", dan tautan hasil terakhir.
- [x] **Step 9:** Run: `pnpm vitest run tests/unit`. Expected: PASS. Periksa tampilan pada lebar 375 dan 1280 px. Commit `feat: tambah layar ujian`. — tes unit dan build lolos (59 tes); pemeriksaan visual 375/1280 px selesai 23 Des 2026 lewat browser (gaya riso: heading biru #2C40A7, tombol aksi pink #F237A1 + print-shadow offset 4px, latar kertas #FBF7F0, timer Overpass Mono, nav 6 kolom di 375 px tanpa terpotong, tap target ≥44 px); commit sudah dibuat.

### Task 7: Hasil dan pembahasan

**Files:** Create: `src/app/hasil/[id]/page.tsx`, `src/app/hasil/[id]/review.tsx`, `playwright.config.ts`. Test: `tests/e2e/simulasi.spec.ts`.

**Interfaces:** Consumes: `requireUser`, `getResult`.

- [x] **Step 1:** Tulis E2E yang gagal. — Skrip 4 tes sudah ditulis di `tests/e2e/simulasi.spec.ts` plus `playwright.config.ts` dan `global-setup.ts`; chromium sudah dipasang (`node node_modules\@playwright\test\cli.js install chromium`) dan skrip kini berjalan. `webServer` Playwright menjalankan aplikasi dengan `DATABASE_URL` diisi nilai `TEST_DATABASE_URL`, dan soal berasal dari fixture: daftar, mulai, jawab soal 1-3, tandai ragu soal 4, refresh (jawaban tetap ada), selesai, lalu skor yang tampil sama dengan perhitungan fixture. Tes kedua: matikan jaringan, jawab, refresh setelah jaringan kembali, jawaban tersimpan. Tes ketiga: ubah `ends_at` ke masa lalu, buka ujian, dan halaman berpindah ke hasil. Tes keempat: pengguna kedua membuka hasil pengguna pertama dan mendapat 404.
- [x] **Step 2:** Buat halaman hasil sesuai sketsa: status, total, formasi, tiap syarat dengan selisih kekurangan, dan persentase semua topik dari yang terendah beserta jumlah soalnya. Batas minimal 5 soal pada spec berlaku untuk statistik gabungan di tahap 2, karena satu simulasi hanya memuat 3-4 soal per topik TIU.
- [x] **Step 3:** Buat pembahasan dengan saringan Semua, Belum maksimal (nilai di bawah 5), dan tiap bagian. Untuk TKP tampilkan poin tiap opsi dan catatan "Bobot TKP adalah perkiraan penyusun, bukan kunci resmi."
- [x] **Step 4:** Run: `pnpm playwright test`. Expected: 4 tes PASS. Commit `feat: tambah hasil dan pembahasan`. — 4 tes PASS (46,5 dtk) 23 Des 2026; commit hasil/pembahasan sudah ada (`d41a87f`), perubahan E2E di-commit sebagai `test: jalankan E2E simulasi`.

### Task 8: Paket soal pertama

**Files:** Create: 21 berkas `content/questions/*.json`, `scripts/generate-tiu.ts`, `scripts/generate-figural.ts`. Test: `tests/unit/content.test.ts`.

**Interfaces:** Consumes: `questionFileSchema`, `BLUEPRINT`. Semua berkas berstatus `draft`.

- [x] **Step 1:** Tulis tes yang gagal: jumlah soal tiap berkas sama dengan `BLUEPRINT`; slug unik; tidak ada teks soal kembar; opsi dalam satu soal tidak kembar; setiap soal Konsensus Kebangsaan mempunyai `reference`; posisi kunci TWK dan TIU tersebar, tidak ada huruf yang melebihi 35%.
- [x] **Step 2:** Buat Berhitung, Deret Angka, dan Perbandingan Kuantitatif lewat `generate-tiu.ts` dengan seed tetap. Kunci dihitung kode. Tes menghitung ulang jawaban dengan cara terpisah dari generator.
- [x] **Step 3:** Buat 9 soal figural lewat `generate-figural.ts` berdasarkan aturan putar, jumlah, dan isi bentuk. Tes memastikan hanya satu opsi memenuhi aturan.
- [x] **Step 4:** Tulis Silogisme, Penalaran Induktif, Penalaran Analitis, dan Soal Cerita. Periksa Silogisme dan Penalaran Analitis dengan mencoba semua kemungkinan dalam tes.
- [x] **Step 5:** Tulis 30 soal TWK. Cocokkan fakta hukum dan sejarah dengan sumber resmi, lalu isi `reference`.
- [x] **Step 6:** Tulis 45 soal TKP. Pembahasan menjelaskan alasan urutan poin 5 sampai 1.
- [x] **Step 7:** Run: `pnpm vitest run tests/unit/content.test.ts && pnpm seed`. Expected: PASS, 110 soal masuk sebagai draf. Commit `feat: tambah paket soal pertama`.
- [ ] **Step 8:** **Berhenti:** pemilik proyek meninjau tiap berkas, mengubah `status` menjadi `published`, lalu menjalankan `pnpm seed`.

### Task 9: Pemeriksaan akhir

**Files:** Create: `README.md`.

- [x] **Step 1:** Tulis README: tujuan, cara menjalankan, cara meninjau soal, cara menguji, dan keterangan bukan aplikasi resmi.
- [x] **Step 2:** Run: `pnpm tsc --noEmit && pnpm lint && pnpm vitest run && pnpm build && pnpm playwright test`. Expected: semua PASS. — semua lolos 23 Des 2026: `next typegen` OK, `tsc --noEmit` 0 galat, `eslint` 0 galat (4 warning `no-img-element` sesuai Ruling), `vitest run` 83 tes (12 berkas), `next build` sukses, `playwright test` 4 tes PASS (40,8 dtk).
- [x] **Step 3:** Selesaikan satu simulasi hanya dengan keyboard. Periksa respons jaringan `GET /api/attempts/:id` tidak memuat kunci. — 23 Des 2026: 110 soal terbit di-seed ke dev untuk inspeksi (status draf yang di-commit tidak diubah). Registrasi + mulai simulasi jalan; `GET /api/attempts/:id` mengembalikan `{id, endsAt, serverNow, items[110]}`, tiap item hanya `{position, selectedKey, flagged, revision, section, topic, stem, options[{key,text}]}` — tanpa `points`, `explanation`, maupun `reference`. Keyboard-only: Tab (122 elemen fokus), panah/spasi memilih radio, Enter mengaktifkan tombol, outline `:focus-visible` pink 3px terlihat, Esc menutup `<dialog>` native.
- [x] **Step 4:** Commit `docs: tambah README`. — commit `8dec1ac`. Review menyeluruh branch menemukan 1 temuan High (race di `save-queue.ts`: jawaban yang diubah selagi permintaan berjalan terhapus diam-diam), diperbaiki TDD (tes gagal dulu) + commit terpisah; gate penuh diulang hijau (vitest 84, E2E 4 PASS).
