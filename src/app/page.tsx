import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { db } from "@/db";
import { getHomeState } from "@/lib/exam/attempts";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  const state = await getHomeState(db, user.id, new Date());

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-600">GoNIP — latihan SKD CPNS</p>
          <h1 className="text-2xl font-semibold text-zinc-900">Halo, {user.name}</h1>
        </div>
        <LogoutButton />
      </header>

      <section aria-labelledby="aksi" className="mt-8 rounded-lg border border-zinc-200 p-6">
        <h2 className="text-lg font-semibold text-zinc-900" id="aksi">
          Simulasi
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          110 soal: 30 TWK, 35 TIU, 45 TKP. Waktu 100 menit, atau 130 menit untuk formasi disabilitas netra.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {state.activeId ? (
            <Link
              className="rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800"
              href={`/simulasi/${state.activeId}`}
            >
              Lanjutkan simulasi
            </Link>
          ) : (
            <Link
              className="rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800"
              href="/simulasi"
            >
              Mulai simulasi
            </Link>
          )}
          {state.lastFinishedId ? (
            <Link
              className="rounded-md border border-zinc-300 px-4 py-2 font-medium text-zinc-800 hover:bg-zinc-100"
              href={`/hasil/${state.lastFinishedId}`}
            >
              Lihat hasil terakhir
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  );
}
