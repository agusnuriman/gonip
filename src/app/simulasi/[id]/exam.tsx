"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AttemptItemView, AttemptView, ItemState } from "@/lib/exam/attempts";
import { createSaveQueue, type SendResult } from "@/lib/exam/save-queue";
import type { OptionKey } from "@/lib/exam/question";
import { SECTIONS, SECTION_NAMES } from "@/lib/exam/rules";
import { QuestionNav } from "./question-nav";
import { Timer } from "./timer";
import { Logo } from "@/components/logo";

type StatusSimpan = "saved" | "saving" | "offline";

const STATUS_TEXT: Record<StatusSimpan, string> = {
  saved: "Tersimpan",
  saving: "Menyimpan",
  offline: "Offline, jawaban disimpan di perangkat ini",
};

function svgSource(svg: string) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function Exam({ attempt }: { attempt: AttemptView }) {
  const router = useRouter();
  const [items, setItems] = useState<AttemptItemView[]>(attempt.items);
  const [waktu, setWaktu] = useState({ endsAt: attempt.endsAt, serverNow: attempt.serverNow });
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<StatusSimpan>("saved");
  const [pesan, setPesan] = useState<string | null>(null);
  const dialogSelesai = useRef<HTMLDialogElement>(null);
  const queueRef = useRef<ReturnType<typeof createSaveQueue> | null>(null);

  const kirim = useCallback(
    async (item: ItemState): Promise<SendResult> => {
      try {
        const response = await fetch(`/api/attempts/${attempt.id}/items/${item.position}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
        if (response.status === 410) return { status: "finished" };
        if (response.status === 409) return { status: "conflict", item: (await response.json()) as ItemState };
        if (!response.ok) return { status: "network_error" };
        return { status: "saved", item: (await response.json()) as ItemState };
      } catch {
        return { status: "network_error" };
      }
    },
    [attempt.id],
  );

  const keHasil = useCallback(() => router.replace(`/hasil/${attempt.id}`), [attempt.id, router]);

  useEffect(() => {
    const queue = createSaveQueue({
      attemptId: attempt.id,
      storage: window.localStorage,
      send: kirim,
      onChange: setStatus,
      onConflict: (server) => {
        setItems((prev) => prev.map((item) => (item.position === server.position ? { ...item, ...server } : item)));
        setPesan(`Jawaban soal ${server.position} diubah dari perangkat lain. Nilai terbaru yang dipakai.`);
      },
      onFinished: keHasil,
    });
    queueRef.current = queue;
    // Jawaban yang tertahan di perangkat saat offline dikirim ulang.
    void queue.flush();
    return () => {
      queueRef.current = null;
    };
  }, [attempt.id, kirim, keHasil]);

  // Waktu server disegarkan saat tab kembali terlihat.
  useEffect(() => {
    async function segarkan() {
      if (document.visibilityState !== "visible") return;
      const response = await fetch(`/api/attempts/${attempt.id}`, { cache: "no-store" }).catch(() => null);
      if (!response) return;
      if (response.status === 410) {
        keHasil();
        return;
      }
      if (!response.ok) return;
      const data = (await response.json()) as AttemptView;
      setWaktu({ endsAt: data.endsAt, serverNow: data.serverNow });
      setItems((prev) =>
        prev.map((item) => {
          const server = data.items.find((i) => i.position === item.position);
          return server ? { ...item, ...server } : item;
        }),
      );
    }
    document.addEventListener("visibilitychange", segarkan);
    return () => document.removeEventListener("visibilitychange", segarkan);
  }, [attempt.id, keHasil]);

  const soal = items[index]!;
  const terjawab = useMemo(() => items.map((item) => item.selectedKey !== null), [items]);
  const diragukan = useMemo(() => items.map((item) => item.flagged), [items]);
  const jumlahKosong = terjawab.filter((v) => !v).length;
  const jumlahRagu = diragukan.filter(Boolean).length;

  function ubahJawaban(selectedKey: OptionKey | null, flagged = soal.flagged) {
    const next: AttemptItemView = { ...soal, selectedKey, flagged };
    setItems((prev) => prev.map((item) => (item.position === soal.position ? next : item)));
    setPesan(null);
    queueRef.current?.enqueue({
      position: soal.position,
      selectedKey,
      flagged,
      revision: soal.revision,
    });
  }

  async function selesaikan() {
    const queue = queueRef.current;
    if (queue && !(await queue.flush())) {
      setPesan("Masih ada jawaban yang belum terkirim. Periksa koneksi, lalu coba lagi.");
      dialogSelesai.current?.close();
      return;
    }
    await fetch(`/api/attempts/${attempt.id}/submit`, { method: "POST" }).catch(() => null);
    keHasil();
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-secondary pb-4">
        <div>
          <Logo />
          <h1 className="text-xl font-bold text-secondary">Simulasi SKD</h1>
          <p className="text-sm text-ink-soft">
            Soal {soal.position} dari {items.length} — {soal.section} {soal.topic}
          </p>
        </div>
        <Timer endsAt={waktu.endsAt} onExpire={keHasil} serverNow={waktu.serverNow} />
      </header>

      <p aria-live="polite" className="mt-2 text-sm text-ink-soft">
        {STATUS_TEXT[status]}
      </p>
      {pesan ? (
        <p className="mt-2 rounded-md border-2 border-warning bg-warning-soft px-3 py-2 text-sm font-medium text-warning" role="status">
          {pesan}
        </p>
      ) : null}

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="judul-soal" className="overflow-hidden rounded-lg border-2 border-secondary bg-surface p-5 shadow-riso-sm">
          <div aria-hidden="true" className="-mx-5 -mt-5 mb-4 flex items-center justify-between bg-secondary px-5 py-2 font-mono text-sm text-white">
            <span className="font-bold tracking-wide">NO. {soal.position}</span>
            <span className="rounded-sm bg-primary px-2 py-0.5 text-xs font-bold">{soal.section}</span>
          </div>
          <h2 className="sr-only" id="judul-soal">
            Soal nomor {soal.position}
          </h2>
          {soal.figureSvg ? (
            <img
              alt={`Gambar untuk soal nomor ${soal.position}`}
              className="mb-4 max-w-full rounded-md border-2 border-paper-edge"
              src={svgSource(soal.figureSvg)}
            />
          ) : null}
          <p className="whitespace-pre-line text-base text-ink">{soal.stem}</p>

          <fieldset className="mt-4">
            <legend className="sr-only">Pilihan jawaban</legend>
            <div className="space-y-2">
              {soal.options.map((option) => (
                <label
                  className={`flex items-start gap-3 rounded-md border-2 p-3 transition-colors ${
                    soal.selectedKey === option.key
                      ? "border-primary bg-primary-soft shadow-riso-pink"
                      : "border-paper-edge bg-surface hover:border-secondary hover:bg-secondary-soft"
                  }`}
                  key={option.key}
                >
                  <input
                    checked={soal.selectedKey === option.key}
                    className="mt-1 accent-[#f237a1]"
                    name={`jawaban-${soal.position}`}
                    onChange={() => ubahJawaban(option.key)}
                    type="radio"
                    value={option.key}
                  />
                  <span className="flex-1">
                    <span className="font-mono font-semibold text-secondary">{option.key}. </span>
                    {option.figureSvg ? (
                      <img
                        alt={`Gambar pilihan ${option.key}`}
                        className="my-1 max-w-full rounded-md border-2 border-paper-edge"
                        src={svgSource(option.figureSvg)}
                      />
                    ) : null}
                    <span className="whitespace-pre-line text-ink">{option.text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              className="min-h-11 rounded-md border-2 border-secondary bg-surface px-4 py-2 text-sm font-semibold text-secondary shadow-riso-press transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
              type="button"
            >
              Sebelumnya
            </button>
            <button
              className={`min-h-11 rounded-md border-2 px-4 py-2 text-sm font-semibold shadow-riso-press transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                soal.flagged
                  ? "border-warning bg-warning-soft text-warning"
                  : "border-secondary bg-surface text-secondary hover:bg-secondary-soft"
              }`}
              onClick={() => ubahJawaban(soal.selectedKey, !soal.flagged)}
              type="button"
            >
              Ragu-ragu
            </button>
            <button
              className="min-h-11 rounded-md border-2 border-secondary bg-surface px-4 py-2 text-sm font-semibold text-secondary shadow-riso-press transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              disabled={index === items.length - 1}
              onClick={() => setIndex((i) => i + 1)}
              type="button"
            >
              Berikutnya
            </button>
            <button
              className="min-h-11 rounded-md border-2 border-secondary bg-surface px-4 py-2 text-sm font-semibold text-secondary shadow-riso-press transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50"
              disabled={soal.selectedKey === null}
              onClick={() => ubahJawaban(null)}
              type="button"
            >
              Kosongkan jawaban
            </button>
            <button
              className="ml-auto min-h-11 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-white shadow-riso-pink transition-transform hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              onClick={() => dialogSelesai.current?.showModal()}
              type="button"
            >
              Selesai ujian
            </button>
          </div>
        </section>

        <aside className="rounded-lg border-2 border-secondary bg-surface p-4 shadow-riso-sm">
          <nav aria-label="Bagian ujian">
            <ul className="grid grid-cols-3 gap-1.5">
              {SECTIONS.map((section) => {
                const positions = items.filter((item) => item.section === section).map((item) => item.position);
                if (positions.length === 0) return null;
                const first = positions[0]!;
                const active = soal.section === section;
                return (
                  <li key={section}>
                    <button
                      aria-label={`${section}, ${SECTION_NAMES[section]}, soal ${first} sampai ${positions.at(-1)}`}
                      aria-pressed={active}
                      className={`min-h-11 w-full rounded-md border-2 px-2 py-1 text-sm font-semibold transition-transform active:translate-x-0.5 active:translate-y-0.5 ${
                        active
                          ? "border-primary bg-primary text-white"
                          : "border-secondary bg-surface text-secondary hover:bg-secondary-soft"
                      }`}
                      onClick={() => setIndex(first - 1)}
                      type="button"
                    >
                      {section}
                      <span className="block font-mono text-xs font-normal">
                        {first}–{positions.at(-1)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <h2 className="mt-4 text-sm font-bold text-secondary">Navigasi soal</h2>
          <div className="mt-3">
            <QuestionNav
              answered={terjawab}
              current={soal.position}
              flagged={diragukan}
              onJump={(position) => setIndex(position - 1)}
              total={items.length}
            />
          </div>
        </aside>
      </div>

      <dialog
        aria-labelledby="judul-selesai"
        className="w-[calc(100%-2rem)] max-w-md rounded-lg border-2 border-secondary bg-surface p-6 shadow-riso backdrop:bg-ink/40"
        ref={dialogSelesai}
      >
        <h2 className="text-lg font-bold text-secondary" id="judul-selesai">
          Selesaikan ujian?
        </h2>
        <p className="mt-2 text-sm text-ink">
          Jawaban kosong: <strong>{jumlahKosong}</strong>. Ditandai ragu-ragu: <strong>{jumlahRagu}</strong>. Setelah
          dikirim, jawaban tidak bisa diubah lagi.
        </p>
        <div className="mt-4 flex justify-end gap-3">
          <button
            className="min-h-11 rounded-md border-2 border-secondary bg-surface px-4 py-2 text-sm font-semibold text-secondary shadow-riso-press transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            onClick={() => dialogSelesai.current?.close()}
            type="button"
          >
            Lanjutkan ujian
          </button>
          <button
            className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-riso-pink transition-transform hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            onClick={() => void selesaikan()}
            type="button"
          >
            Ya, selesaikan
          </button>
        </div>
      </dialog>
    </main>
  );
}
