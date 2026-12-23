"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { AuthShell } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { Logo } from "@/components/logo";

export function MasukForm({ googleEnabled }: { googleEnabled: boolean }) {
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
    <AuthShell>
      <div className="w-full max-w-md justify-self-center rounded-lg border-2 border-secondary bg-surface p-6 shadow-riso sm:p-8">
        <Logo />
        <h1 className="mt-1 text-2xl font-bold text-secondary">Masuk</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Belum punya akun?{" "}
          <Link className="font-semibold text-secondary underline decoration-primary decoration-2 underline-offset-2" href="/daftar">
            Daftar di sini
          </Link>
          .
        </p>
        {googleEnabled ? (
          <div className="mt-6">
            <GoogleButton label="Masuk dengan Google" />
            <p className="my-4 text-center text-sm text-ink-soft">atau dengan email</p>
          </div>
        ) : null}
        <form className={googleEnabled ? "space-y-4" : "mt-6 space-y-4"} onSubmit={onSubmit} noValidate>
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
              Password
            </label>
            <input
              autoComplete="current-password"
              className="mt-1 min-h-11 w-full rounded-md border-2 border-paper-edge bg-surface px-3 py-2 text-ink focus:border-secondary focus:outline-none"
              id="password"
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
            {pending ? "Memproses..." : "Masuk"}
          </button>
        </form>
      </div>
    </AuthShell>
  );
}
