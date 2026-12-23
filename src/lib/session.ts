import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session
    ? { id: session.user.id, name: session.user.name, email: session.user.email }
    : null;
}

export async function requireUser() {
  return (await getUser()) ?? redirect("/masuk");
}

/** Satu-satunya akun yang boleh melihat kunci jawaban; emailnya diatur lewat env, bukan di kode. */
export function isSuperadmin(email: string): boolean {
  const admin = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(admin) && email.trim().toLowerCase() === admin;
}
