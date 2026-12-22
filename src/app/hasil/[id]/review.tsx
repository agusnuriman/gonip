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
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
              filter === value
                ? "border-blue-700 bg-blue-700 text-white"
                : "border-zinc-300 text-zinc-800 hover:bg-zinc-100"
            }`}
            key={value}
            onClick={() => setFilter(value)}
            type="button"
          >
            {LABEL[value]}
          </button>
        ))}
      </div>

      <p className="mt-2 text-sm text-zinc-600">
        Menampilkan {tampil.length} dari {items.length} soal.
      </p>

      <ol className="mt-4 space-y-4">
        {tampil.map((item) => (
          <li className="rounded-lg border border-zinc-200 p-4" key={item.position}>
            <p className="text-xs uppercase tracking-wide text-zinc-600">
              Nomor {item.position} · {item.section} {item.topic} · {item.points} poin
            </p>
            {item.figureSvg ? (
              <img
                alt={`Gambar soal nomor ${item.position}`}
                className="my-2 max-w-full rounded-md border border-zinc-200"
                src={svgSource(item.figureSvg)}
              />
            ) : null}
            <p className="mt-2 whitespace-pre-line text-zinc-900">{item.stem}</p>
            <ul className="mt-3 space-y-1 text-sm">
              {item.options.map((option) => {
                const benar = option.key === item.correctKey;
                const dipilih = option.key === item.selectedKey;
                return (
                  <li
                    className={`rounded-md border px-3 py-2 ${
                      benar
                        ? "border-emerald-600 bg-emerald-50 text-emerald-950"
                        : dipilih
                          ? "border-red-500 bg-red-50 text-red-950"
                          : "border-zinc-200 text-zinc-800"
                    }`}
                    key={option.key}
                  >
                    <span className="font-medium">{option.key}.</span>{" "}
                    {option.figureSvg ? (
                      <img
                        alt={`Gambar pilihan ${option.key}`}
                        className="my-1 max-w-full rounded border border-zinc-200"
                        src={svgSource(option.figureSvg)}
                      />
                    ) : null}
                    {option.text}
                    {item.section === "TKP" ? <span className="ml-2 tabular-nums">({option.points} poin)</span> : null}
                    {benar ? <span className="ml-2 font-medium">· kunci</span> : null}
                    {dipilih ? <span className="ml-2 font-medium">· jawaban Anda</span> : null}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-sm text-zinc-800">
              <strong>Pembahasan:</strong> {item.explanation}
            </p>
            {item.reference ? (
              <p className="mt-1 text-sm text-zinc-700">
                <strong>Rujukan:</strong> {item.reference}
              </p>
            ) : null}
            {item.section === "TKP" ? (
              <p className="mt-2 text-xs text-zinc-600">
                Bobot TKP adalah perkiraan penyusun, bukan kunci resmi.
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
