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
      <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 lg:grid-cols-7">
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
                className={`relative h-11 w-full rounded-md lg:h-10 border-2 font-mono text-sm font-semibold transition-transform active:translate-x-0.5 active:translate-y-0.5 ${
                  isCurrent
                    ? "border-secondary bg-secondary text-white ring-2 ring-primary ring-offset-2 ring-offset-paper"
                    : isFlagged
                      ? "border-warning bg-warning-soft text-warning"
                      : isAnswered
                        ? "border-success bg-success-soft text-success"
                        : "border-paper-edge bg-surface text-ink-soft hover:bg-secondary-soft"
                }`}
                onClick={() => onJump(position)}
                type="button"
              >
                {position}
                {isFlagged ? <span aria-hidden="true" className="absolute right-0.5 top-0 text-[10px] leading-3">?</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="mt-3 flex flex-wrap gap-3 text-xs text-ink-soft">
        <li>
          <span aria-hidden="true" className="mr-1 inline-block h-3 w-3 rounded-sm border-2 border-success bg-success-soft" />
          terjawab
        </li>
        <li>
          <span aria-hidden="true" className="mr-1 inline-block h-3 w-3 rounded-sm border-2 border-warning bg-warning-soft" />
          ragu-ragu
        </li>
        <li>
          <span aria-hidden="true" className="mr-1 inline-block h-3 w-3 rounded-sm border-2 border-paper-edge bg-surface" />
          kosong
        </li>
      </ul>
    </nav>
  );
}
