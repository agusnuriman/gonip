import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? { id: session.user.id, name: session.user.name } : null;
}

export async function requireUser() {
  return (await getUser()) ?? redirect("/masuk");
}
