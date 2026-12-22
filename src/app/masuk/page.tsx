"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { SiteFooter } from "@/components/site-footer";

export default function MasukPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: signInError } = await authClient.signIn.email({ email, password });
    setPending(false);
    if (signInError) {
      setError("Email atau password salah.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-semibold text-zinc-900">Masuk ke GoNIP</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Belum punya akun?{" "}
            <Link className="font-medium text-blue-700 underline" href="/daftar">
              Daftar di sini
            </Link>
            .
          </p>
          <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
            <div>
              <label className="block text-sm font-medium text-zinc-800" htmlFor="email">
                Email
              </label>
              <input
                autoComplete="email"
                className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 focus:border-blue-600 focus:outline-2 focus:outline-offset-2"
                id="email"
                name="email"
                onChange={(e) => setEmail(e.target.value)}
                required
                type="email"
                value={email}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-800" htmlFor="password">
                Password
              </label>
              <input
                autoComplete="current-password"
                className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 focus:border-blue-600 focus:outline-2 focus:outline-offset-2"
                id="password"
                name="password"
                onChange={(e) => setPassword(e.target.value)}
                required
                type="password"
                value={password}
              />
            </div>
            {error ? (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {error}
              </p>
            ) : null}
            <button
              className="w-full rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 focus:outline-2 focus:outline-offset-2 disabled:opacity-60"
              disabled={pending}
              type="submit"
            >
              {pending ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
