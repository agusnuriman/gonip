"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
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
