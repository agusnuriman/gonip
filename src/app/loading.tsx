import { RisoArt } from "@/components/riso-art";

/** Layar tunggu: tampil seketika saat halaman dinamis masih disiapkan server, termasuk saat aplikasi Android baru dibuka. */
export default function Loading() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16" role="status">
      <RisoArt className="aspect-square w-48 sm:w-56" />
      <p className="flex items-center gap-1 font-mono text-sm uppercase tracking-widest text-secondary">
        Memuat
        <span aria-hidden="true" className="flex gap-1">
          <span className="loading-dot size-1.5 rounded-full bg-primary" />
          <span className="loading-dot size-1.5 rounded-full bg-primary [animation-delay:150ms]" />
          <span className="loading-dot size-1.5 rounded-full bg-primary [animation-delay:300ms]" />
        </span>
      </p>
    </main>
  );
}
