"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

/** Tombol hapus riwayat dengan konfirmasi. Simulasi yang masih berjalan tidak ikut terhapus. */
export function ResetHistoryButton({ count }: { count: number }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function reset() {
    setPending(true);
    setFailed(false);
    const response = await fetch("/api/attempts", { method: "DELETE" }).catch(() => null);
    setPending(false);
    if (!response?.ok) {
      setFailed(true);
      return;
    }
    dialog.current?.close();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <button className="btn btn-danger" onClick={() => dialog.current?.showModal()} type="button">
        Hapus riwayat
      </button>
      <dialog
        aria-labelledby="judul-reset"
        className="w-[calc(100%-2rem)] max-w-md rounded-lg border-2 border-danger bg-surface p-6 text-ink shadow-riso backdrop:bg-ink/40"
        ref={dialog}
      >
        <h2 className="text-lg font-bold text-secondary" id="judul-reset">
          Hapus {count} simulasi yang sudah selesai?
        </h2>
        <p className="mt-2 text-sm text-ink">
          Skor dan pembahasannya hilang dan tidak bisa dikembalikan. Isi semua paket diacak ulang, dan paket lain
          terkunci lagi sampai Paket 1 selesai. Akun Anda dan simulasi yang masih berjalan tidak ikut terhapus.
        </p>
        {failed ? (
          <p className="mt-3 rounded-md border-2 border-danger bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
            Riwayat gagal dihapus. Periksa koneksi, lalu coba lagi.
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button autoFocus className="btn btn-secondary" onClick={() => dialog.current?.close()} type="button">
            Batal
          </button>
          <button className="btn btn-danger" disabled={pending} onClick={reset} type="button">
            {pending ? "Menghapus..." : "Ya, hapus"}
          </button>
        </div>
      </dialog>
    </>
  );
}
