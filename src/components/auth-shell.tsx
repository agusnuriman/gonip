import { RisoArt } from "./riso-art";

const POIN = [
  "110 soal dengan format dan skor sesuai KepmenPANRB 674/2026",
  "Waktu dihitung di server, jawaban tersimpan otomatis",
  "Pembahasan untuk setiap soal setelah ujian selesai",
] as const;

/** Tata letak halaman masuk dan daftar: panel ornamen di kiri (layar lebar), formulir di kanan. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-4 py-10 md:grid-cols-[1fr_28rem] md:py-14">
      <aside className="animate-rise hidden md:block">
        <RisoArt className="mx-auto aspect-square w-full max-w-xs" />
        <h2 className="mt-8 text-3xl font-bold leading-tight text-secondary">Latihan SKD yang terasa seperti ujian sungguhan.</h2>
        <ul className="mt-5 space-y-3">
          {POIN.map((p) => (
            <li className="flex gap-3 text-ink" key={p}>
              <span aria-hidden="true" className="mt-1.5 size-3 shrink-0 rounded-full border-2 border-secondary bg-primary" />
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </aside>
      <div className="animate-rise justify-self-center md:justify-self-stretch" style={{ "--delay": "100ms" } as React.CSSProperties}>
        {children}
      </div>
    </main>
  );
}
