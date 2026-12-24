import { redirect } from "next/navigation";
import { db } from "@/db";
import { getHomeState, getPacks } from "@/lib/exam/attempts";
import { requireUser } from "@/lib/session";
import { MulaiSimulasi } from "./mulai";

export const dynamic = "force-dynamic";

export default async function SimulasiPage() {
  const user = await requireUser();
  const { activeId } = await getHomeState(db, user.id, new Date());
  if (activeId) redirect(`/simulasi/${activeId}`);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">Simulasi SKD</p>
      <h1 className="mt-1 text-3xl font-bold text-secondary">Mulai simulasi</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Pilih formasi lebih dulu, lalu paket soalnya. Ambang batas kelulusan mengikuti formasi yang Anda pilih.
      </p>
      <MulaiSimulasi packs={await getPacks(db, user.id)} />
    </main>
  );
}
