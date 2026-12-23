import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { getAttempt } from "@/lib/exam/attempts";
import { requireUser } from "@/lib/session";
import { Exam } from "./exam";

export const dynamic = "force-dynamic";

export default async function SimulasiDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const result = await getAttempt(db, user.id, id, new Date());

  if (!result) notFound();
  if (result.status === "finished") redirect(`/hasil/${id}`);

  return <Exam attempt={result.attempt} />;
}
