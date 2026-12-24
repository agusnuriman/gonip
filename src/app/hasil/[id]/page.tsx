import Link from "next/link";
import { notFound } from "next/navigation";
import { ResetHistoryButton } from "@/components/reset-history-button";
import { db } from "@/db";
import { getHomeState, getResult } from "@/lib/exam/attempts";
import { FORMATION_NAMES, SECTION_NAMES } from "@/lib/exam/rules";
import { isSuperadmin, requireUser } from "@/lib/session";
import { Review } from "./review";

export const dynamic = "force-dynamic";

export default async function HasilPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const result = await getResult(db, user.id, id, new Date(), {
    revealKey: isSuperadmin(user.email),
  });
  if (!result) notFound();
  const { finishedCount } = await getHomeState(db, user.id, new Date());

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          className="inline-flex min-h-11 items-center font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-2"
          href="/"
        >
          ← Kembali ke beranda
        </Link>
        <ResetHistoryButton count={finishedCount} />
      </div>
      <header className="animate-rise relative overflow-hidden rounded-lg border-2 border-secondary bg-surface p-6 shadow-riso sm:p-8">
        <div aria-hidden="true" className="halftone-pink absolute -right-6 -top-6 h-40 w-40 opacity-40" />
        <p className="relative font-mono text-xs uppercase tracking-widest text-primary">
          {result.status === "expired" ? "Waktu habis — ujian ditutup otomatis" : "Ujian selesai"}
        </p>
        <h1 className="relative mt-1 text-3xl font-bold text-secondary">Hasil simulasi</h1>
        <div className="relative mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
          <p className={`font-mono text-6xl font-bold tabular-nums sm:text-7xl ${result.passed ? "text-success" : "text-danger"}`}>
            <span className="sr-only">Total skor </span>
            {result.total}
            <span className="text-2xl font-normal text-ink-soft"> / 550</span>
          </p>
          <span
            className={`mb-2 rounded-md border-2 px-3 py-1 font-semibold ${
              result.passed ? "border-success bg-success-soft text-success" : "border-danger bg-danger-soft text-danger"
            }`}
          >
            {result.passed ? "Memenuhi ambang batas" : "Belum memenuhi ambang batas"}
          </span>
        </div>
        <p className="relative mt-3 text-sm text-ink-soft">{result.paket ? `Paket ${result.paket} · ` : ""}Formasi: {FORMATION_NAMES[result.formation]}</p>
      </header>

      <section aria-labelledby="syarat" className="mt-6 rounded-lg border-2 border-secondary bg-surface p-5 shadow-riso-sm">
        <h2 className="text-lg font-bold text-secondary" id="syarat">
          Ambang batas
        </h2>
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">Perbandingan skor Anda dengan ambang batas</caption>
          <thead>
            <tr className="border-b-2 border-secondary text-left text-secondary">
              <th className="py-2 pr-4 font-semibold" scope="col">
                Syarat
              </th>
              <th className="py-2 pr-4 font-semibold" scope="col">
                Skor Anda
              </th>
              <th className="py-2 pr-4 font-semibold" scope="col">
                Minimal
              </th>
              <th className="py-2 font-semibold" scope="col">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {result.requirements.map((requirement) => (
              <tr className="border-b border-paper-edge" key={requirement.label}>
                <td className="py-2 pr-4 text-ink">{requirement.label}</td>
                <td className="py-2 pr-4 font-mono tabular-nums text-ink">{requirement.score}</td>
                <td className="py-2 pr-4 font-mono tabular-nums text-ink-soft">{requirement.minimum}</td>
                <td className="py-2">
                  {requirement.met ? (
                    <span className="rounded border-2 border-success bg-success-soft px-2 py-0.5 font-medium text-success">
                      terpenuhi
                    </span>
                  ) : (
                    <span className="rounded border-2 border-danger bg-danger-soft px-2 py-0.5 font-medium text-danger">
                      kurang {requirement.minimum - requirement.score}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="bagian" className="mt-6 grid gap-3 sm:grid-cols-3">
        <h2 className="sr-only" id="bagian">
          Skor per bagian
        </h2>
        {result.sections.map((section) => (
          <div className="animate-rise rounded-lg border-2 border-secondary bg-surface p-4 shadow-riso-sm" key={section.section}>
            <p className="text-sm text-ink-soft">{SECTION_NAMES[section.section]}</p>
            <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-secondary">
              {section.score}
              <span className="text-base font-normal text-ink-soft"> / {section.maximum}</span>
            </p>
          </div>
        ))}
      </section>

      <section aria-labelledby="topik" className="mt-6 rounded-lg border-2 border-secondary bg-surface p-5 shadow-riso-sm">
        <h2 className="text-lg font-bold text-secondary" id="topik">
          Persentase per topik (terendah lebih dulu)
        </h2>
        <ol className="mt-3 space-y-2">
          {result.topics.map((topic) => (
            <li key={`${topic.section}-${topic.topic}`}>
              <div className="flex items-center justify-between text-sm text-ink">
                <span>
                  {topic.section} — {topic.topic} ({topic.total} soal)
                </span>
                <span className="font-mono tabular-nums">{topic.percentage}%</span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-3 w-full rounded border-2 border-paper-edge bg-paper"
                role="presentation"
              >
                <div
                  className={`h-full rounded-sm ${topic.percentage >= 80 ? "bg-success" : topic.percentage >= 50 ? "bg-secondary" : "bg-primary"}`}
                  style={{ width: `${topic.percentage}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="pembahasan" className="mt-8">
        <h2 className="text-xl font-bold text-secondary" id="pembahasan">
          Pembahasan
        </h2>
        <Review items={result.items} />
      </section>

    </main>
  );
}
