"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { AuthShell } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { Logo } from "@/components/logo";

export function DaftarForm({ googleEnabled }: { googleEnabled: boolean }) {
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
    <AuthShell>
      <div className="w-full max-w-md justify-self-center rounded-lg border-2 border-secondary bg-surface p-6 shadow-riso sm:p-8">
        <Logo />
        <h1 className="mt-1 text-2xl font-bold text-secondary">Daftar akun</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Sudah punya akun?{" "}
          <Link className="font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-2" href="/masuk">
            Masuk di sini
          </Link>
          .
        </p>
        {googleEnabled ? (
          <div className="mt-6">
            <GoogleButton label="Daftar dengan Google" />
            <p className="my-4 text-center text-sm text-ink-soft">atau dengan email</p>
          </div>
        ) : null}
        <form className={googleEnabled ? "space-y-4" : "mt-6 space-y-4"} onSubmit={onSubmit} noValidate>
          <div>
            <label className="block text-sm font-semibold text-ink" htmlFor="name">
              Nama
            </label>
            <input
              autoComplete="name"
              className="mt-1 min-h-11 w-full rounded-md border-2 border-paper-edge bg-surface px-3 py-2 text-ink focus:border-secondary focus:outline-none"
              id="name"
              name="name"
              onChange={(e) => setName(e.target.value)}
              required
              type="text"
              value={name}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink" htmlFor="email">
              Email
            </label>
            <input
              autoComplete="email"
              className="mt-1 min-h-11 w-full rounded-md border-2 border-paper-edge bg-surface px-3 py-2 text-ink focus:border-secondary focus:outline-none"
              id="email"
              name="email"
              onChange={(e) => setEmail(e.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink" htmlFor="password">
              Password (minimal 8 karakter)
            </label>
            <input
              autoComplete="new-password"
              className="mt-1 min-h-11 w-full rounded-md border-2 border-paper-edge bg-surface px-3 py-2 text-ink focus:border-secondary focus:outline-none"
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
            <p className="rounded-md border-2 border-danger bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <button
            className="min-h-11 w-full rounded-md bg-primary px-4 py-2 font-semibold text-white shadow-riso-pink transition-transform hover:brightness-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
            disabled={pending}
            type="submit"
          >
            {pending ? "Memproses..." : "Daftar"}
          </button>
        </form>
        <p className="mt-4 text-xs text-ink-soft">
          Data yang disimpan: nama, email, dan hasil simulasi Anda. Dipakai hanya agar Anda dapat melihat riwayat latihan, tidak dijual dan tidak dibagikan ke pihak lain. Ini proyek latihan pribadi, bukan layanan resmi.
        </p>
      </div>
    </AuthShell>
  );
}
