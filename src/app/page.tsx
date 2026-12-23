import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { Logo } from "@/components/logo";
import { ResetHistoryButton } from "@/components/reset-history-button";
import { RisoArt } from "@/components/riso-art";
import { db } from "@/db";
import { getHomeState } from "@/lib/exam/attempts";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const SUBTES = [
  { kode: "TWK", nama: "Tes Wawasan Kebangsaan", soal: 30, skor: 150, batas: "65", warna: "border-secondary", tinta: "bg-secondary", teks: "5 poin per jawaban benar" },
  { kode: "TIU", nama: "Tes Intelegensia Umum", soal: 35, skor: 175, batas: "80", warna: "border-primary", tinta: "bg-primary", teks: "5 poin per jawaban benar" },
  { kode: "TKP", nama: "Tes Karakteristik Pribadi", soal: 45, skor: 225, batas: "166", warna: "border-secondary", tinta: "bg-secondary", teks: "1 sampai 5 poin per soal" },
] as const;

const LANGKAH = [
  ["Mulai", "Pilih kategori pelamar. Waktu berjalan di server, jadi menutup tab tidak menghentikannya."],
  ["Kerjakan", "Pindah antarbagian lewat tab TWK, TIU, TKP. Tandai soal yang masih ragu."],
  ["Pelajari", "Lihat skor per bagian, apakah memenuhi ambang batas, dan pembahasan tiap soal."],
] as const;

const tombolPink = "btn btn-lg btn-primary btn-nudge inline-flex items-center";
const tombolBiru = "btn btn-lg btn-secondary inline-flex items-center";

export default async function HomePage() {
  const user = await requireUser();
  const state = await getHomeState(db, user.id, new Date());

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
      <header className="animate-rise flex flex-wrap items-center justify-between gap-3">
        <Logo tagline="latihan SKD CPNS" />
        <LogoutButton />
      </header>

      <section aria-labelledby="aksi" className="mt-8 grid items-center gap-6 md:grid-cols-[1.25fr_1fr]">
        <div className="animate-rise rounded-lg border-2 border-secondary bg-surface p-6 shadow-riso sm:p-8" style={{ "--delay": "80ms" } as React.CSSProperties}>
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Halo, {user.name}</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight text-secondary sm:text-4xl" id="aksi">
            {state.activeId ? "Simulasimu masih berjalan." : "Siap berlatih SKD hari ini?"}
          </h1>
          <p className="mt-3 text-ink-soft">
            110 soal dalam 100 menit, atau 130 menit untuk formasi disabilitas netra. Skor dihitung per bagian dan dibandingkan dengan ambang batas resmi.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {state.activeId ? (
              <Link className={tombolPink} href={`/simulasi/${state.activeId}`}>
                Lanjutkan simulasi
              </Link>
            ) : (
              <Link className={tombolPink} href="/simulasi">
                Mulai simulasi
              </Link>
            )}
            {state.lastFinishedId ? (
              <Link className={tombolBiru} href={`/hasil/${state.lastFinishedId}`}>
                Lihat hasil terakhir
              </Link>
            ) : null}
          </div>
          {state.finishedCount > 0 ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-paper-edge pt-4">
              <p className="text-sm text-ink-soft">{state.finishedCount} simulasi selesai tersimpan.</p>
              <ResetHistoryButton count={state.finishedCount} />
            </div>
          ) : null}
        </div>
        <RisoArt className="hidden aspect-square w-full max-w-sm justify-self-center md:block" />
      </section>

      <section aria-labelledby="bagian" className="mt-12">
        <h2 className="text-2xl font-bold text-secondary" id="bagian">
          Tiga bagian ujian
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {SUBTES.map((b, i) => (
            <li
              className="animate-rise card-lift overflow-hidden rounded-lg border-2 border-secondary bg-surface shadow-riso-sm hover:shadow-riso"
              key={b.kode}
              style={{ "--delay": `${160 + i * 90}ms` } as React.CSSProperties}
            >
              <div className={`${b.tinta} flex items-baseline justify-between px-4 py-2 text-white`}>
                <span className="font-mono text-2xl font-bold">{b.kode}</span>
                <span className="font-mono text-sm">{b.soal} soal</span>
              </div>
              <div className="p-4">
                <p className="font-semibold text-secondary">{b.nama}</p>
                <dl className="mt-3 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-ink-soft">Skor maksimal</dt>
                    <dd className="font-mono font-semibold tabular-nums text-ink">{b.skor}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-ink-soft">Batas lulus umum</dt>
                    <dd className="font-mono font-semibold tabular-nums text-ink">{b.batas}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs text-ink-soft">{b.teks}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cara" className="mt-12">
        <h2 className="text-2xl font-bold text-secondary" id="cara">
          Cara kerjanya
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {LANGKAH.map(([judul, isi], i) => (
            <li className="animate-rise flex gap-3" key={judul} style={{ "--delay": `${420 + i * 90}ms` } as React.CSSProperties}>
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-secondary bg-primary-soft font-mono text-lg font-bold text-secondary shadow-riso-press">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold text-secondary">{judul}</p>
                <p className="mt-1 text-sm text-ink-soft">{isi}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
