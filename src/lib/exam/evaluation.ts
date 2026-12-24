import type { Section } from "./rules";

type Input = {
  requirements: { label: string; score: number; minimum: number; met: boolean }[];
  sections: { section: Section; score: number; maximum: number }[];
  /** Urut dari capaian terendah. */
  topics: { section: Section; topic: string; percentage: number }[];
  items: { section: Section; points: number; selectedKey: string | null }[];
};

/** Yang perlu dipelajari untuk tiap subtopik, diringkas dari kisi-kisi KepmenPANRB 674/2026. */
export const MATERI: Record<string, string> = {
  Nasionalisme: "cinta tanah air, persatuan, dan sejarah pergerakan bangsa",
  Integritas: "kejujuran, konflik kepentingan, gratifikasi, dan kode etik ASN",
  "Bela Negara": "lima nilai dasar bela negara dan ancaman nonmiliter",
  "Empat Konsensus Kebangsaan": "Pancasila, pasal-pasal UUD 1945, NKRI, dan Bhinneka Tunggal Ika",
  "Bahasa Indonesia": "ejaan, kalimat efektif, gagasan utama, dan simpulan bacaan",
  Silogisme: "penarikan simpulan dari premis, termasuk kata semua dan sebagian",
  "Penalaran Induktif": "pola data, generalisasi, dan simpulan yang tidak berlebihan",
  "Penalaran Analitis": "menyusun urutan atau tim dari beberapa syarat",
  Berhitung: "pecahan, persen, dan urutan operasi hitung",
  "Deret Angka": "pola selisih, perkalian, dan deret berselang",
  "Perbandingan Kuantitatif": "membandingkan dua atau tiga nilai setelah satuannya disamakan",
  "Soal Cerita": "kecepatan, perbandingan, rata-rata, dan diskon",
  "Figural Serial": "perubahan bentuk, arah, dan isian pada urutan gambar",
  "Figural Analogi": "perubahan yang sama pada dua pasang gambar",
  "Figural Matriks": "pola gambar menurut baris dan kolom",
  "Pelayanan Publik": "sikap ramah, adil, dan tuntas melayani warga",
  "Jejaring Kerja": "membangun kerja sama dan menyelesaikan perbedaan",
  "Sosial Budaya": "menghargai perbedaan dan menyesuaikan diri",
  "Adaptasi terhadap Perkembangan TIK": "memakai teknologi dengan bijak dan menjaga data",
  Profesionalisme: "tanggung jawab, mutu kerja, dan keterbukaan",
  "Anti Radikalisme": "menolak kekerasan sambil mengutamakan dialog",
};

const CUKUP = 80;

/** Ringkasan hasil dalam tiga kotak: kekurangan, perbaikan, dan materi. */
export function buildEvaluation({ requirements, sections, topics, items }: Input) {
  const kosong = items.filter((i) => i.selectedKey === null).length;
  const salah = items.filter((i) => i.section !== "TKP" && i.selectedKey !== null && i.points === 0).length;
  const capaian = sections
    .map((s) => ({ section: s.section, persen: Math.round((s.score / s.maximum) * 100) }))
    .sort((a, b) => a.persen - b.persen);
  const terendah = capaian[0]!;
  const tkp = capaian.find((c) => c.section === "TKP");

  const kekurangan = requirements
    .filter((r) => !r.met)
    .map((r) => `Nilai ${r.label} ${r.score}, kurang ${r.minimum - r.score} poin dari batas ${r.minimum}.`);
  if (kosong > 0) kekurangan.push(`${kosong} dari ${items.length} soal tidak dijawab.`);
  if (kekurangan.length === 0) kekurangan.push("Semua syarat terpenuhi dan semua soal terjawab.");

  const perbaikan: string[] = [];
  if (terendah.persen < CUKUP)
    perbaikan.push(`Dahulukan ${terendah.section}. Capaiannya paling rendah, baru ${terendah.persen}% dari nilai maksimal.`);
  if (kosong > 0) perbaikan.push("Isi semua soal. Jawaban salah tidak mengurangi nilai.");
  if (salah > 0) perbaikan.push(`Baca pembahasan ${salah} soal TWK dan TIU yang salah.`);
  if (tkp && tkp.persen < CUKUP)
    perbaikan.push("Di TKP, cari pilihan yang menuntaskan masalah tanpa melanggar aturan atau merugikan orang lain.");
  if (perbaikan.length === 0) perbaikan.push("Pertahankan. Lanjutkan ke paket berikutnya.");

  const materi = topics
    .filter((t) => t.percentage < CUKUP)
    .slice(0, 5)
    .map((t) => ({ ...t, isi: MATERI[t.topic] ?? "" }));

  return { kekurangan, perbaikan, materi };
}

export function formatDuration(ms: number): string {
  const detik = Math.round(ms / 1000);
  if (detik < 60) return `${detik} detik`;
  const menit = Math.floor(detik / 60);
  const jam = Math.floor(menit / 60);
  return [jam ? `${jam} jam` : "", menit % 60 ? `${menit % 60} menit` : ""].filter(Boolean).join(" ");
}
