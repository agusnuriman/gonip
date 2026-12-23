"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FORMATIONS, FORMATION_NAMES, THRESHOLDS, durationMinutes, type Formation, type Section } from "@/lib/exam/rules";

const RINGKASAN: { section: Section; label: string; count: number }[] = [
  { section: "TWK", label: "Tes Wawasan Kebangsaan", count: 30 },
  { section: "TIU", label: "Tes Intelegensia Umum", count: 35 },
  { section: "TKP", label: "Tes Karakteristik Pribadi", count: 45 },
];

export function MulaiSimulasi() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [formation, setFormation] = useState<Formation>("umum");
  const [startSection, setStartSection] = useState<Section>("TWK");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const thresholds = THRESHOLDS[formation];

  async function start() {
    setPending(true);
    setError(null);
    const response = await fetch("/api/attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formation }),
    }).catch(() => null);

    if (!response) {
      setPending(false);
      setError("Tidak bisa menghubungi server. Periksa koneksi Anda.");
      return;
    }
    if (response.status === 503) {
      setPending(false);
      dialog.current?.close();
      setError("Soal terbit belum cukup untuk memulai simulasi.");
      return;
    }
    if (!response.ok) {
      setPending(false);
      setError("Simulasi gagal dimulai. Coba lagi.");
      return;
    }
    const { id } = (await response.json()) as { id: string };
    router.push(`/simulasi/${id}?mulai=${startSection}`);
  }

  return (
    <div className="mt-6 space-y-6">
      <section aria-labelledby="ringkasan" className="rounded-lg border-2 border-secondary bg-surface p-5 shadow-riso-sm">
        <h2 className="text-lg font-bold text-secondary" id="ringkasan">
          Isi ujian
        </h2>
        <ul className="mt-2 space-y-1 text-sm text-ink">
          {RINGKASAN.map((item) => (
            <li key={item.section}>
              {item.label} ({item.section}): {item.count} soal
            </li>
          ))}
        </ul>
        <p className="mt-2 font-mono text-sm text-ink-soft">
          Waktu pengerjaan: {durationMinutes(formation)} menit, dihitung oleh server.
        </p>
      </section>

      <fieldset className="rounded-lg border-2 border-secondary bg-surface p-5 shadow-riso-sm">
        <legend className="px-1 text-lg font-bold text-secondary">Formasi</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {FORMATIONS.map((value) => (
            <label
              className={`flex items-start gap-2 rounded-md border-2 p-3 text-sm transition-colors ${
                formation === value
                  ? "border-primary bg-primary-soft"
                  : "border-paper-edge bg-surface hover:bg-secondary-soft"
              }`}
              key={value}
            >
              <input
                checked={formation === value}
                className="mt-0.5 accent-[#f237a1]"
                name="formation"
                onChange={() => setFormation(value)}
                type="radio"
                value={value}
              />
              <span>
                <span className="font-semibold text-ink">{FORMATION_NAMES[value]}</span>
                <span className="mt-0.5 block text-ink-soft">
                  {Object.entries(THRESHOLDS[value])
                    .map(([label, minimum]) => `${label} ${minimum}`)
                    .join(", ")}
                  {value === "disabilitas_netra" ? ", waktu 130 menit" : ""}
                </span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink">
          Ambang batas yang berlaku untuk pilihan Anda:{" "}
          {Object.entries(thresholds)
            .map(([label, minimum]) => `${label} minimal ${minimum}`)
            .join(" dan ")}
          .
        </p>
      </fieldset>

      <fieldset className="rounded-lg border-2 border-secondary bg-surface p-5 shadow-riso-sm">
        <legend className="px-1 text-lg font-bold text-secondary">Mulai dari bagian</legend>
        <p className="mt-1 text-sm text-ink-soft">
          Pilih bagian yang ingin dikerjakan lebih dulu. Semua 110 soal tetap ada, dan Anda bisa pindah bagian kapan saja.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {RINGKASAN.map((item) => (
            <label
              className={`flex items-start gap-2 rounded-md border-2 p-3 text-sm transition-colors ${
                startSection === item.section
                  ? "border-primary bg-primary-soft"
                  : "border-paper-edge bg-surface hover:bg-secondary-soft"
              }`}
              key={item.section}
            >
              <input
                checked={startSection === item.section}
                className="mt-0.5 accent-[#f237a1]"
                name="startSection"
                onChange={() => setStartSection(item.section)}
                type="radio"
                value={item.section}
              />
              <span>
                <span className="font-semibold text-ink">{item.section}</span>
                <span className="mt-0.5 block text-ink-soft">
                  {item.label}, {item.count} soal
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error ? (
        <p className="rounded-md border-2 border-danger bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <button
        className="min-h-11 rounded-md bg-primary px-5 py-2.5 font-semibold text-white shadow-riso-pink transition-transform hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
        disabled={pending}
        onClick={() => dialog.current?.showModal()}
        type="button"
      >
        Mulai simulasi
      </button>

      <dialog
        aria-labelledby="judul-konfirmasi"
        className="w-[calc(100%-2rem)] max-w-md rounded-lg border-2 border-secondary bg-surface p-6 shadow-riso backdrop:bg-ink/40"
        ref={dialog}
      >
        <h2 className="text-lg font-bold text-secondary" id="judul-konfirmasi">
          Mulai simulasi sekarang?
        </h2>
        <p className="mt-2 text-sm text-ink">
          Waktu {durationMinutes(formation)} menit mulai berjalan begitu simulasi dibuka dan tidak bisa dijeda.
          Pastikan koneksi Anda stabil.
        </p>
        <div className="mt-4 flex justify-end gap-3">
          <button
            className="min-h-11 rounded-md border-2 border-secondary bg-surface px-4 py-2 text-sm font-semibold text-secondary shadow-riso-press transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            onClick={() => dialog.current?.close()}
            type="button"
          >
            Batal
          </button>
          <button
            className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-riso-pink transition-transform hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
            disabled={pending}
            onClick={() => void start()}
            type="button"
          >
            {pending ? "Memulai..." : "Ya, mulai"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
