import Link from "next/link";
import { notFound } from "next/navigation";
import { ResetHistoryButton } from "@/components/reset-history-button";
import { db } from "@/db";
import { getHomeState, getResult } from "@/lib/exam/attempts";
import { buildEvaluation, formatDuration } from "@/lib/exam/evaluation";
import { FORMATION_NAMES, SECTION_NAMES } from "@/lib/exam/rules";
import { isSuperadmin, requireUser } from "@/lib/session";
import { Review } from "./review";

export const dynamic = "force-dynamic";

function Kotak({ id, judul, warna, children }: { id: string; judul: string; warna: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className={`rounded-lg border-2 border-secondary p-5 shadow-riso-sm ${warna}`}>
      <h2 className="text-lg font-bold text-secondary" id={id}>
        {judul}
      </h2>
      {children}
    </section>
  );
}

export default async function HasilPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const result = await getResult(db, user.id, id, new Date(), {
    revealKey: isSuperadmin(user.email),
  });
  if (!result) notFound();
  const { finishedCount } = await getHomeState(db, user.id, new Date());
  const { kekurangan, perbaikan, materi } = buildEvaluation(result);
  const durasi = formatDuration(Date.parse(result.submittedAt) - Date.parse(result.startedAt));

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          className="inline-flex min-h-11 items-center font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-2"
          href="/"
        >
          ← Kembali ke beranda
        </Link>
        <Link className="btn btn-primary inline-flex items-center" href="/simulasi">
          Pilih paket lagi
        </Link>
      </div>

      <header className="animate-rise rounded-lg border-2 border-secondary bg-surface p-5 shadow-riso sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <div>
            <h1 className="text-2xl font-bold text-secondary sm:text-3xl">Hasil simulasi</h1>
            <p className="mt-1 text-sm text-ink-soft">
              {result.paket ? `Paket ${result.paket} · ` : ""}Formasi: {FORMATION_NAMES[result.formation]}
            </p>
            <p className="mt-0.5 text-sm text-ink-soft">
              {result.status === "expired" ? "Waktu habis, ujian ditutup otomatis" : `Dikerjakan ${durasi}`}
            </p>
          </div>
          <div className="sm:text-right">
            <p className={`font-mono text-5xl font-bold tabular-nums ${result.passed ? "text-success" : "text-danger"}`}>
              <span className="sr-only">Total skor </span>
              {result.total}
              <span className="text-xl font-normal text-ink-soft"> / 550</span>
            </p>
            <p
              className={`mt-2 inline-block rounded-md border-2 px-3 py-1 text-sm font-semibold ${
                result.passed ? "border-success bg-success-soft text-success" : "border-danger bg-danger-soft text-danger"
              }`}
            >
              {result.passed ? "Memenuhi ambang batas" : "Belum memenuhi ambang batas"}
            </p>
          </div>
        </div>

        <ul className="mt-5 grid grid-cols-3 gap-2 border-t-2 border-paper-edge pt-5 sm:gap-4">
          {result.sections.map(({ section, score, maximum }) => {
            const syarat = result.requirements.find((r) => r.label === section);
            return (
              <li key={section}>
                <abbr className="font-mono text-sm font-bold text-secondary no-underline" title={SECTION_NAMES[section]}>
                  {section}
                </abbr>
                <p className="font-mono text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                  {score}
                  <span className="text-sm font-normal text-ink-soft"> / {maximum}</span>
                </p>
                {syarat ? (
                  <p className={`text-xs font-semibold ${syarat.met ? "text-success" : "text-danger"}`}>
                    {syarat.met ? `Lewat batas ${syarat.minimum}` : `Batas ${syarat.minimum}`}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Kotak id="kekurangan" judul="Apa yang kurang" warna="bg-surface">
          <ul className="mt-2 space-y-2 text-sm text-ink">
            {kekurangan.map((teks) => (
              <li key={teks}>{teks}</li>
            ))}
          </ul>
        </Kotak>
        <Kotak id="perbaikan" judul="Yang perlu diperbaiki" warna="bg-primary-soft">
          <ul className="mt-2 space-y-2 text-sm text-ink">
            {perbaikan.map((teks) => (
              <li key={teks}>{teks}</li>
            ))}
          </ul>
        </Kotak>
        <Kotak id="materi" judul="Materi untuk dipelajari" warna="bg-secondary-soft">
          {materi.length === 0 ? (
            <p className="mt-2 text-sm text-ink">Semua topik sudah mencapai 80% atau lebih.</p>
          ) : (
            <ol className="mt-2 space-y-2 text-sm text-ink">
              {materi.map((m) => (
                <li key={`${m.section}-${m.topic}`}>
                  <span className="font-semibold">
                    {m.section} {m.topic} ({m.percentage}%)
                  </span>
                  <span className="block text-ink-soft">{m.isi}</span>
                </li>
              ))}
            </ol>
          )}
        </Kotak>
      </div>

      <details className="group mt-4 rounded-lg border-2 border-secondary bg-surface shadow-riso-sm">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between px-5 font-semibold text-secondary">
          Nilai per topik
          <span aria-hidden="true" className="transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <ol className="grid gap-x-8 gap-y-3 px-5 pb-5 sm:grid-cols-2">
          {result.topics.map((topic) => (
            <li key={`${topic.section}-${topic.topic}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm text-ink">
                <span>
                  {topic.section} {topic.topic}
                </span>
                <span className="font-mono tabular-nums">{topic.percentage}%</span>
              </div>
              <div aria-hidden="true" className="mt-1 h-2 rounded-sm bg-paper-edge">
                <div
                  className={`h-full rounded-sm ${topic.percentage >= 80 ? "bg-success" : topic.percentage >= 50 ? "bg-secondary" : "bg-primary"}`}
                  style={{ width: `${topic.percentage}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      </details>

      <section aria-labelledby="pembahasan" className="mt-10">
        <h2 className="text-xl font-bold text-secondary" id="pembahasan">
          Pembahasan
        </h2>
        <Review items={result.items} />
      </section>

      <div className="mt-10 flex justify-end border-t-2 border-paper-edge pt-4">
        <ResetHistoryButton count={finishedCount} />
      </div>
    </main>
  );
}
