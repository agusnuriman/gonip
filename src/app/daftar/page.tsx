"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { SiteFooter } from "@/components/site-footer";

export default function DaftarPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    setPending(true);
    setError(null);
    const { error: signUpError } = await authClient.signUp.email({ name, email, password });
    setPending(false);
    if (signUpError) {
      setError(
        signUpError.status === 422
          ? "Email sudah terdaftar. Coba masuk."
          : "Pendaftaran gagal. Periksa kembali data Anda.",
      );
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-semibold text-zinc-900">Daftar akun GoNIP</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Sudah punya akun?{" "}
            <Link className="font-medium text-blue-700 underline" href="/masuk">
              Masuk di sini
            </Link>
            .
          </p>
          <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
            <div>
              <label className="block text-sm font-medium text-zinc-800" htmlFor="name">
                Nama
              </label>
              <input
                autoComplete="name"
                className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 focus:border-blue-600 focus:outline-2 focus:outline-offset-2"
                id="name"
                name="name"
                onChange={(e) => setName(e.target.value)}
                required
                type="text"
                value={name}
              />
            </div>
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
                Password (minimal 8 karakter)
              </label>
              <input
                autoComplete="new-password"
                className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 focus:border-blue-600 focus:outline-2 focus:outline-offset-2"
                id="password"
                minLength={8}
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
              {pending ? "Memproses..." : "Daftar"}
            </button>
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
