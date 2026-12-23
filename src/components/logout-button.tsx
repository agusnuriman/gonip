"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="min-h-11 rounded-md border-2 border-secondary bg-surface px-4 py-2 text-sm font-semibold text-secondary shadow-riso-press transition-transform hover:bg-secondary-soft active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
      onClick={async () => {
        await authClient.signOut();
        router.push("/masuk");
        router.refresh();
      }}
      type="button"
    >
      Keluar
    </button>
  );
}
