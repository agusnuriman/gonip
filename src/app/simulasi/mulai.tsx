"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FORMATIONS, FORMATION_NAMES, THRESHOLDS, durationMinutes, type Formation } from "@/lib/exam/rules";

const RINGKASAN = [
  { section: "TWK", label: "Tes Wawasan Kebangsaan", count: 30 },
  { section: "TIU", label: "Tes Intelegensia Umum", count: 35 },
  { section: "TKP", label: "Tes Karakteristik Pribadi", count: 45 },
];

export function MulaiSimulasi() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [formation, setFormation] = useState<Formation>("umum");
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
    router.push(`/simulasi/${id}`);
  }

  return (
    <div className="mt-6 space-y-6">
      <section aria-labelledby="ringkasan" className="rounded-lg border border-zinc-200 p-5">
        <h2 className="text-base font-semibold text-zinc-900" id="ringkasan">
          Isi ujian
        </h2>
        <ul className="mt-2 space-y-1 text-sm text-zinc-700">
          {RINGKASAN.map((item) => (
            <li key={item.section}>
              {item.label} ({item.section}): {item.count} soal
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-zinc-600">
          Waktu pengerjaan: {durationMinutes(formation)} menit, dihitung oleh server.
        </p>
      </section>

      <fieldset className="rounded-lg border border-zinc-200 p-5">
        <legend className="px-1 text-base font-semibold text-zinc-900">Formasi</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {FORMATIONS.map((value) => (
            <label
              className="flex items-start gap-2 rounded-md border border-zinc-200 p-3 text-sm hover:bg-zinc-50"
              key={value}
            >
              <input
                checked={formation === value}
                className="mt-0.5"
                name="formation"
                onChange={() => setFormation(value)}
                type="radio"
                value={value}
              />
              <span>
                <span className="font-medium text-zinc-900">{FORMATION_NAMES[value]}</span>
                <span className="mt-0.5 block text-zinc-600">
                  {Object.entries(THRESHOLDS[value])
                    .map(([label, minimum]) => `${label} ${minimum}`)
                    .join(", ")}
                  {value === "disabilitas_netra" ? ", waktu 130 menit" : ""}
                </span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-sm text-zinc-700">
          Ambang batas yang berlaku untuk pilihan Anda:{" "}
          {Object.entries(thresholds)
            .map(([label, minimum]) => `${label} minimal ${minimum}`)
            .join(" dan ")}
          .
        </p>
      </fieldset>

      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}

      <button
        className="rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-60"
        disabled={pending}
        onClick={() => dialog.current?.showModal()}
        type="button"
      >
        Mulai simulasi
      </button>

      <dialog
        aria-labelledby="judul-konfirmasi"
        className="w-full max-w-md rounded-lg border border-zinc-300 p-6 backdrop:bg-zinc-900/40"
        ref={dialog}
      >
        <h2 className="text-lg font-semibold text-zinc-900" id="judul-konfirmasi">
          Mulai simulasi sekarang?
        </h2>
        <p className="mt-2 text-sm text-zinc-700">
          Waktu {durationMinutes(formation)} menit mulai berjalan begitu simulasi dibuka dan tidak bisa dijeda.
          Pastikan koneksi Anda stabil.
        </p>
        <div className="mt-4 flex justify-end gap-3">
          <button
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
            onClick={() => dialog.current?.close()}
            type="button"
          >
            Batal
          </button>
          <button
            className="rounded-md bg-blue-700 px-3 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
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
