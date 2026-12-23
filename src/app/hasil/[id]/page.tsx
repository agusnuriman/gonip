import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { getResult } from "@/lib/exam/attempts";
import { FORMATION_NAMES, SECTION_NAMES } from "@/lib/exam/rules";
import { requireUser } from "@/lib/session";
import { Review } from "./review";

export const dynamic = "force-dynamic";

export default async function HasilPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const result = await getResult(db, user.id, id, new Date());
  if (!result) notFound();

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <p className="mb-4">
        <Link
          className="inline-flex min-h-11 items-center font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-2"
          href="/"
        >
          ← Kembali ke beranda
        </Link>
      </p>
      <header>
        <p className="font-mono text-xs uppercase tracking-widest text-primary">
          {result.status === "expired" ? "Waktu habis — ujian ditutup otomatis" : "Ujian selesai"}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-secondary">Hasil simulasi</h1>
        <p className="mt-1 text-sm text-ink">
          Formasi: {FORMATION_NAMES[result.formation]} · Total skor{" "}
          <strong className={result.passed ? "text-success" : "text-danger"}>{result.total}</strong> ·{" "}
          {result.passed ? "Memenuhi ambang batas" : "Belum memenuhi ambang batas"}
        </p>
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
          <div className="rounded-lg border-2 border-secondary bg-surface p-4 shadow-riso-sm" key={section.section}>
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
                <div className="h-full rounded-sm bg-primary" style={{ width: `${topic.percentage}%` }} />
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

      <p className="mt-8">
        <Link
          className="font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-2"
          href="/"
        >
          Kembali ke beranda
        </Link>
      </p>
    </main>
  );
}
