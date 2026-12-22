import { MulaiSimulasi } from "./mulai";

export const dynamic = "force-dynamic";

export default function SimulasiPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <h1 className="text-2xl font-semibold text-zinc-900">Mulai simulasi</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Pilih formasi lebih dulu. Ambang batas kelulusan mengikuti formasi yang Anda pilih.
      </p>
      <MulaiSimulasi />
    </main>
  );
}
