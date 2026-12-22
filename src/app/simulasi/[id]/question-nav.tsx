"use client";

type Props = {
  total: number;
  current: number;
  answered: boolean[];
  flagged: boolean[];
  onJump: (position: number) => void;
};

/** Daftar nomor soal. Warna bukan satu-satunya penanda: ada teks dan bentuk. */
export function QuestionNav({ total, current, answered, flagged, onJump }: Props) {
  return (
    <nav aria-label="Daftar nomor soal">
      <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
        {Array.from({ length: total }, (_, index) => {
          const position = index + 1;
          const isCurrent = position === current;
          const isFlagged = flagged[index];
          const isAnswered = answered[index];
          return (
            <li key={position}>
              <button
                aria-current={isCurrent ? "true" : undefined}
                aria-label={`Soal ${position}${isAnswered ? ", terjawab" : ", kosong"}${isFlagged ? ", ragu-ragu" : ""}`}
                className={`h-9 w-full rounded-md border text-sm font-medium ${
                  isCurrent
                    ? "border-blue-700 bg-blue-700 text-white"
                    : isFlagged
                      ? "border-amber-500 bg-amber-50 text-amber-900"
                      : isAnswered
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
                onClick={() => onJump(position)}
                type="button"
              >
                {position}
                {isFlagged ? <span aria-hidden="true">?</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="mt-3 flex flex-wrap gap-3 text-xs text-zinc-700">
        <li>
          <span aria-hidden="true" className="mr-1 inline-block h-3 w-3 rounded-sm border border-emerald-600 bg-emerald-50" />
          terjawab
        </li>
        <li>
          <span aria-hidden="true" className="mr-1 inline-block h-3 w-3 rounded-sm border border-amber-500 bg-amber-50" />
          ragu-ragu
        </li>
        <li>
          <span aria-hidden="true" className="mr-1 inline-block h-3 w-3 rounded-sm border border-zinc-300 bg-white" />
          kosong
        </li>
      </ul>
    </nav>
  );
}
