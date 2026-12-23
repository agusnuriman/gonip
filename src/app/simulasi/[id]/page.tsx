import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { getAttempt } from "@/lib/exam/attempts";
import { SECTIONS } from "@/lib/exam/rules";
import { requireUser } from "@/lib/session";
import { Exam } from "./exam";

export const dynamic = "force-dynamic";

export default async function SimulasiDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mulai?: string | string[] }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { mulai } = await searchParams;
  const startSection = SECTIONS.find((section) => section === mulai);
  const result = await getAttempt(db, user.id, id, new Date());

  if (!result) notFound();
  if (result.status === "finished") redirect(`/hasil/${id}`);

  return <Exam attempt={result.attempt} startSection={startSection} />;
}
