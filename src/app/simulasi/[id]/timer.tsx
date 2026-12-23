"use client";

import { useEffect, useRef, useState } from "react";
import { formatClock, remainingMs } from "@/lib/exam/timer";

type Props = {
  endsAt: string;
  serverNow: string;
  onExpire: () => void;
};

const PENGUMUMAN = [10, 5, 1];

/** Hitung mundur berbasis waktu server. Jam perangkat tidak dipakai. */
export function Timer({ endsAt, serverNow, onExpire }: Props) {
  const baseline = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const [umumkan, setUmumkan] = useState<string | null>(null);
  const sudahDiumumkan = useRef(new Set<number>());

  useEffect(() => {
    baseline.current = performance.now();
    const tick = () => setElapsed(performance.now() - baseline.current);
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt, serverNow]);

  const sisa = remainingMs(endsAt, serverNow, elapsed);

  useEffect(() => {
    if (sisa <= 0) {
      onExpire();
      return;
    }
    const menit = Math.ceil(sisa / 60_000);
    if (PENGUMUMAN.includes(menit) && !sudahDiumumkan.current.has(menit)) {
      sudahDiumumkan.current.add(menit);
      setUmumkan(`Sisa waktu ${menit} menit.`);
    }
  }, [sisa, onExpire]);

  return (
    <div className="flex items-center gap-3">
      <p
        aria-label={`Sisa waktu ${formatClock(sisa)}`}
        className={`rounded-md border-2 px-3 py-1 font-mono text-lg font-semibold tabular-nums ${
          sisa <= 300_000 ? "border-danger bg-danger-soft text-danger" : "border-secondary bg-surface text-secondary"
        }`}
        role="timer"
      >
        {formatClock(sisa)}
      </p>
      <p aria-live="polite" className="sr-only">
        {umumkan}
      </p>
    </div>
  );
}
