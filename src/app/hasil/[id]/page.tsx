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
      <header>
        <p className="text-sm text-zinc-600">
          {result.status === "expired" ? "Waktu habis — ujian ditutup otomatis" : "Ujian selesai"}
        </p>
        <h1 className="text-2xl font-semibold text-zinc-900">Hasil simulasi</h1>
        <p className="mt-1 text-sm text-zinc-700">
          Formasi: {FORMATION_NAMES[result.formation]} · Total skor{" "}
          <strong className={result.passed ? "text-emerald-800" : "text-red-800"}>{result.total}</strong> ·{" "}
          {result.passed ? "Memenuhi ambang batas" : "Belum memenuhi ambang batas"}
        </p>
      </header>

      <section aria-labelledby="syarat" className="mt-6 rounded-lg border border-zinc-200 p-5">
        <h2 className="text-base font-semibold text-zinc-900" id="syarat">
          Ambang batas
        </h2>
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">Perbandingan skor Anda dengan ambang batas</caption>
          <thead>
            <tr className="border-b border-zinc-200 text-left text-zinc-700">
              <th className="py-2 pr-4 font-medium" scope="col">
                Syarat
              </th>
              <th className="py-2 pr-4 font-medium" scope="col">
                Skor Anda
              </th>
              <th className="py-2 pr-4 font-medium" scope="col">
                Minimal
              </th>
              <th className="py-2 font-medium" scope="col">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {result.requirements.map((requirement) => (
              <tr className="border-b border-zinc-100" key={requirement.label}>
                <td className="py-2 pr-4 text-zinc-900">{requirement.label}</td>
                <td className="py-2 pr-4 tabular-nums text-zinc-900">{requirement.score}</td>
                <td className="py-2 pr-4 tabular-nums text-zinc-700">{requirement.minimum}</td>
                <td className="py-2">
                  {requirement.met ? (
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-900">terpenuhi</span>
                  ) : (
                    <span className="rounded bg-red-50 px-2 py-0.5 text-red-900">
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
          <div className="rounded-lg border border-zinc-200 p-4" key={section.section}>
            <p className="text-sm text-zinc-600">{SECTION_NAMES[section.section]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900">
              {section.score}
              <span className="text-base font-normal text-zinc-600"> / {section.maximum}</span>
            </p>
          </div>
        ))}
      </section>

      <section aria-labelledby="topik" className="mt-6 rounded-lg border border-zinc-200 p-5">
        <h2 className="text-base font-semibold text-zinc-900" id="topik">
          Persentase per topik (terendah lebih dulu)
        </h2>
        <ol className="mt-3 space-y-2">
          {result.topics.map((topic) => (
            <li key={`${topic.section}-${topic.topic}`}>
              <div className="flex items-center justify-between text-sm text-zinc-800">
                <span>
                  {topic.section} — {topic.topic} ({topic.total} soal)
                </span>
                <span className="tabular-nums">{topic.percentage}%</span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-2 w-full rounded bg-zinc-200"
                role="presentation"
              >
                <div className="h-2 rounded bg-blue-700" style={{ width: `${topic.percentage}%` }} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="pembahasan" className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-900" id="pembahasan">
          Pembahasan
        </h2>
        <Review items={result.items} />
      </section>

      <p className="mt-8">
        <Link className="text-sm font-medium text-blue-700 underline" href="/">
          Kembali ke beranda
        </Link>
      </p>
    </main>
  );
}
