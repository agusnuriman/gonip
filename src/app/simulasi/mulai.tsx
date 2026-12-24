"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { PackView } from "@/lib/exam/attempts";
import { FORMATIONS, FORMATION_NAMES, THRESHOLDS, durationMinutes, type Formation } from "@/lib/exam/rules";

const RINGKASAN = [
  { section: "TWK", label: "Tes Wawasan Kebangsaan", count: 30 },
  { section: "TIU", label: "Tes Intelegensia Umum", count: 35 },
  { section: "TKP", label: "Tes Karakteristik Pribadi", count: 45 },
];

export function MulaiSimulasi({ packs }: { packs: PackView[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [formation, setFormation] = useState<Formation>("umum");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const thresholds = THRESHOLDS[formation];

  async function start(paket: number) {
    setPending(true);
    setError(null);
    const response = await fetch("/api/attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formation, paket }),
    }).catch(() => null);

    if (!response) {
      setPending(false);
      dialog.current?.close();
      setError("Tidak bisa menghubungi server. Periksa koneksi Anda.");
      return;
    }
    if (response.status === 503) {
      setPending(false);
      dialog.current?.close();
      setError("Soal terbit belum cukup untuk memulai simulasi.");
      return;
    }
    if (response.status === 403) {
      setPending(false);
      dialog.current?.close();
      setError("Paket itu masih terkunci. Selesaikan paket sebelumnya lebih dulu.");
      router.refresh();
      return;
    }
    if (!response.ok) {
      setPending(false);
      dialog.current?.close();
      setError("Simulasi gagal dimulai. Coba lagi.");
      return;
    }
    const { id } = (await response.json()) as { id: string };
    router.push(`/simulasi/${id}`);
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

      {error ? (
        <p className="rounded-md border-2 border-danger bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <button
        className="btn btn-primary btn-nudge"
        disabled={pending}
        onClick={() => dialog.current?.showModal()}
        type="button"
      >
        Mulai simulasi
      </button>

      <dialog
        aria-labelledby="judul-paket"
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg border-2 border-secondary bg-surface p-5 text-ink shadow-riso backdrop:bg-ink/40 sm:p-6"
        ref={dialog}
      >
        <h2 className="text-xl font-bold text-secondary" id="judul-paket">
          Pilih paket soal
        </h2>
        <p className="mt-1 text-sm text-ink">
          Ujian langsung dimulai begitu paket dipilih. Waktunya {durationMinutes(formation)} menit dan tidak bisa
          dijeda.
        </p>
        {packs.length === 0 ? (
          <p className="mt-4 text-sm font-medium text-danger">Belum ada paket soal yang bisa dikerjakan.</p>
        ) : null}
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {packs.map(({ paket, open, lastScore }) => (
            <li key={paket}>
              <button
                className={`flex min-h-24 w-full flex-col items-start justify-between gap-2 rounded-md border-2 p-3 text-left ${
                  !open
                    ? "cursor-not-allowed border-dashed border-paper-edge bg-paper text-ink-soft"
                    : lastScore === null
                      ? "card-lift border-primary bg-primary-soft shadow-riso-pink"
                      : "card-lift border-secondary bg-surface shadow-riso-sm hover:bg-secondary-soft"
                }`}
                disabled={!open || pending}
                onClick={() => void start(paket)}
                type="button"
              >
                <span className={`text-lg font-bold ${open ? "text-secondary" : ""}`}>Paket {paket}</span>
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  {open ? null : (
                    <svg aria-hidden="true" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <rect height="10" rx="2" width="16" x="4" y="11" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                  )}
                  {!open ? `Selesaikan Paket ${paket - 1}` : lastScore === null ? "Mulai" : `Selesai, skor ${lastScore}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-ink-soft">
          Mengulang paket yang sudah selesai memakai soal yang sama. Hapus riwayat untuk mengacak ulang isi semua paket.
        </p>
        <div className="mt-4 flex justify-end">
          <button className="btn btn-secondary" disabled={pending} onClick={() => dialog.current?.close()} type="button">
            {pending ? "Memulai..." : "Batal"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
