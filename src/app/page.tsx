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
          <p className="font-mono text-xs uppercase tracking-widest text-primary">GoNIP — latihan SKD CPNS</p>
          <h1 className="mt-1 text-3xl font-bold text-secondary">Halo, {user.name}</h1>
        </div>
        <LogoutButton />
      </header>

      <section
        aria-labelledby="aksi"
        className="mt-8 rounded-lg border-2 border-secondary bg-surface p-6 shadow-riso"
      >
        <h2 className="text-xl font-bold text-secondary" id="aksi">
          Simulasi
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          110 soal: 30 TWK, 35 TIU, 45 TKP. Waktu 100 menit, atau 130 menit untuk formasi disabilitas netra.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {state.activeId ? (
            <Link
              className="min-h-11 rounded-md bg-primary px-5 py-2.5 font-semibold text-white shadow-riso-pink transition-transform hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              href={`/simulasi/${state.activeId}`}
            >
              Lanjutkan simulasi
            </Link>
          ) : (
            <Link
              className="min-h-11 rounded-md bg-primary px-5 py-2.5 font-semibold text-white shadow-riso-pink transition-transform hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              href="/simulasi"
            >
              Mulai simulasi
            </Link>
          )}
          {state.lastFinishedId ? (
            <Link
              className="min-h-11 rounded-md border-2 border-secondary bg-surface px-5 py-2.5 font-semibold text-secondary shadow-riso-press transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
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
