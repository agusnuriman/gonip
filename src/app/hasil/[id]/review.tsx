"use client";

import { useState } from "react";
import type { ResultItemView } from "@/lib/exam/attempts";

const PER_HALAMAN = 10;

const FILTER = {
  Semua: () => true,
  "Perlu dipelajari": (i) => i.selectedKey !== null && i.points < 5,
  Kosong: (i) => i.selectedKey === null,
  TWK: (i) => i.section === "TWK",
  TIU: (i) => i.section === "TIU",
  TKP: (i) => i.section === "TKP",
} satisfies Record<string, (item: ResultItemView) => boolean>;
type Filter = keyof typeof FILTER;

function svgSource(svg: string) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function status(item: ResultItemView) {
  if (item.selectedKey === null) return { teks: "Kosong", warna: "border-paper-edge bg-paper text-ink-soft" };
  if (item.points === 5) return { teks: item.section === "TKP" ? "Skor 5" : "Benar", warna: "border-success bg-success-soft text-success" };
  if (item.section === "TKP") return { teks: `Skor ${item.points}`, warna: "border-warning bg-warning-soft text-warning" };
  return { teks: "Salah", warna: "border-danger bg-danger-soft text-danger" };
}

function Kartu({ item }: { item: ResultItemView }) {
  const { teks, warna } = status(item);
  const dipilih = item.options.find((o) => o.key === item.selectedKey);
  const kunci = item.options.find((o) => o.key === item.correctKey);
  return (
    <li className="rounded-lg border-2 border-paper-edge bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-bold text-secondary">
          Soal {item.position} · {item.section} {item.topic}
        </h3>
        <span className={`shrink-0 rounded border-2 px-2 py-0.5 text-xs font-bold ${warna}`}>{teks}</span>
      </div>
      {item.figureSvg ? (
        <img
          alt={`Gambar soal nomor ${item.position}`}
          className="mt-3 max-h-48 max-w-full rounded-md border-2 border-paper-edge"
          src={svgSource(item.figureSvg)}
        />
      ) : null}
      <p className="mt-2 whitespace-pre-line font-medium text-ink">{item.stem}</p>
      <p className="mt-2 text-sm text-ink-soft">
        Jawaban Anda:{" "}
        <span className="font-semibold text-ink">{dipilih ? `${dipilih.key}. ${dipilih.text}` : "tidak dijawab"}</span>
      </p>
      {kunci ? (
        <p className="mt-1 text-sm font-semibold text-success">
          Kunci (superadmin): {kunci.key}. {kunci.text}
        </p>
      ) : null}
      <p className="mt-3 text-sm leading-relaxed text-ink">
        <strong className="text-secondary">Pembahasan:</strong> {item.explanation}
      </p>
      {item.reference ? <p className="mt-1 text-xs text-ink-soft">Rujukan: {item.reference}</p> : null}

      <details className="mt-2">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-2">
          Lihat pilihan jawaban
        </summary>
        <ul className="mt-1 space-y-1.5 text-sm text-ink">
          {item.options.map((option) => (
            <li className="flex gap-2" key={option.key}>
              <span className="font-mono font-semibold text-secondary">{option.key}.</span>
              {option.figureSvg ? (
                <img alt={`Gambar pilihan ${option.key}`} className="h-16 w-auto" src={svgSource(option.figureSvg)} />
              ) : (
                <span>
                  {option.text}
                  {item.section === "TKP" && option.points !== undefined ? ` (${option.points} poin)` : ""}
                </span>
              )}
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

export function Review({ items }: { items: ResultItemView[] }) {
  const [filter, setFilter] = useState<Filter>("Semua");
  const [batas, setBatas] = useState(PER_HALAMAN);
  const cocok = items.filter(FILTER[filter]);
  const tampil = cocok.slice(0, batas);
  const sisa = cocok.length - tampil.length;

  return (
    <div className="mt-3">
      <div aria-label="Saring pembahasan" className="flex flex-wrap gap-2" role="group">
        {(Object.keys(FILTER) as Filter[]).map((value) => (
          <button
            aria-pressed={filter === value}
            className={`btn ${filter === value ? "btn-primary" : "btn-secondary"}`}
            key={value}
            onClick={() => {
              setFilter(value);
              setBatas(PER_HALAMAN);
            }}
            type="button"
          >
            {value} {items.filter(FILTER[value]).length}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="mt-3 text-sm text-ink-soft">
        {cocok.length === 0 ? "Tidak ada soal di kelompok ini." : `Menampilkan ${tampil.length} dari ${cocok.length} soal.`}
        {tampil.some((i) => i.section === "TKP") ? " Skor TKP adalah perkiraan penyusun, bukan kunci resmi." : ""}
      </p>

      <ol className="mt-3 space-y-3">
        {tampil.map((item) => (
          <Kartu item={item} key={item.position} />
        ))}
      </ol>

      {sisa > 0 ? (
        <div className="mt-5 text-center">
          <button className="btn btn-secondary" onClick={() => setBatas((b) => b + PER_HALAMAN)} type="button">
            Tampilkan {Math.min(PER_HALAMAN, sisa)} soal lagi
          </button>
        </div>
      ) : null}
    </div>
  );
}
