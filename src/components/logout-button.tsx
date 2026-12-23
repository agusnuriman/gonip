"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="btn btn-secondary"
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
