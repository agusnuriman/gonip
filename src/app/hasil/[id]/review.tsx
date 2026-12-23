"use client";

import { useState } from "react";
import type { ResultItemView } from "@/lib/exam/attempts";
import { SECTION_NAMES, type Section } from "@/lib/exam/rules";

const FILTERS = ["semua", "belum", "TWK", "TIU", "TKP"] as const;
type Filter = (typeof FILTERS)[number];

const LABEL: Record<Filter, string> = {
  semua: "Semua",
  belum: "Belum maksimal",
  TWK: SECTION_NAMES.TWK,
  TIU: SECTION_NAMES.TIU,
  TKP: SECTION_NAMES.TKP,
};

function svgSource(svg: string) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function Review({ items }: { items: ResultItemView[] }) {
  const [filter, setFilter] = useState<Filter>("semua");

  const tampil = items.filter((item) => {
    if (filter === "semua") return true;
    if (filter === "belum") return item.points < 5;
    return item.section === (filter as Section);
  });

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Saring pembahasan">
        {FILTERS.map((value) => (
          <button
            aria-pressed={filter === value}
            className={`min-h-11 rounded-md border-2 px-4 py-1.5 text-sm font-semibold transition-transform active:translate-x-0.5 active:translate-y-0.5 ${
              filter === value
                ? "border-primary bg-primary text-white shadow-riso-pink active:shadow-none"
                : "border-secondary bg-surface text-secondary shadow-riso-press hover:bg-secondary-soft active:shadow-none"
            }`}
            key={value}
            onClick={() => setFilter(value)}
            type="button"
          >
            {LABEL[value]}
          </button>
        ))}
      </div>

      <p className="mt-2 text-sm text-ink-soft">
        Menampilkan {tampil.length} dari {items.length} soal.
      </p>

      <ol className="mt-4 space-y-4">
        {tampil.map((item) => (
          <li className="rounded-lg border-2 border-secondary bg-surface p-4 shadow-riso-sm" key={item.position}>
            <p className="font-mono text-xs uppercase tracking-wide text-primary">
              Nomor {item.position} · {item.section} {item.topic} · {item.points} poin
            </p>
            {item.figureSvg ? (
              <img
                alt={`Gambar soal nomor ${item.position}`}
                className="my-2 max-w-full rounded-md border-2 border-paper-edge"
                src={svgSource(item.figureSvg)}
              />
            ) : null}
            <p className="mt-2 whitespace-pre-line text-ink">{item.stem}</p>
            <ul className="mt-3 space-y-1 text-sm">
              {item.options.map((option) => {
                const benar = item.correctKey !== undefined && option.key === item.correctKey;
                const dipilih = option.key === item.selectedKey;
                return (
                  <li
                    className={`rounded-md border-2 px-3 py-2 ${
                      benar
                        ? "border-success bg-success-soft text-ink"
                        : dipilih
                          ? "border-danger bg-danger-soft text-ink"
                          : "border-paper-edge bg-surface text-ink"
                    }`}
                    key={option.key}
                  >
                    <span className="font-mono font-semibold text-secondary">{option.key}.</span>{" "}
                    {option.figureSvg ? (
                      <img
                        alt={`Gambar pilihan ${option.key}`}
                        className="my-1 max-w-full rounded border-2 border-paper-edge"
                        src={svgSource(option.figureSvg)}
                      />
                    ) : null}
                    {option.text}
                    {item.section === "TKP" && option.points !== undefined ? (
                      <span className="ml-2 font-mono tabular-nums">({option.points} poin)</span>
                    ) : null}
                    {benar ? <span className="ml-2 font-semibold text-success">· kunci (superadmin)</span> : null}
                    {dipilih ? <span className="ml-2 font-semibold text-danger">· jawaban Anda</span> : null}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-sm text-ink">
              <strong className="text-secondary">Pembahasan:</strong> {item.explanation}
            </p>
            {item.reference ? (
              <p className="mt-1 text-sm text-ink-soft">
                <strong className="text-secondary">Rujukan:</strong> {item.reference}
              </p>
            ) : null}
            {item.section === "TKP" ? (
              <p className="mt-2 text-xs text-ink-soft">
                Bobot TKP adalah perkiraan penyusun, bukan kunci resmi.
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
