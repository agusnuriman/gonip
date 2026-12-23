import type { ItemState } from "./attempts";

export type SendResult =
  | { status: "saved" | "conflict"; item: ItemState }
  | { status: "finished" }
  | { status: "network_error" };

export type SaveQueueOptions = {
  attemptId: string;
  storage: Storage;
  send: (item: ItemState) => Promise<SendResult>;
  onChange: (state: "saved" | "saving" | "offline") => void;
  onConflict: (item: ItemState) => void;
  onFinished: () => void;
};

const MAX_DELAY_MS = 15_000;

function load(storage: Storage, key: string): [number, ItemState][] {
  try {
    const raw = storage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.map((item) => [(item as ItemState).position, item as ItemState])
      : [];
  } catch {
    return [];
  }
}

/**
 * Antrean simpan jawaban di browser. Satu permintaan berjalan pada satu waktu,
 * nilai terakhir per soal yang dikirim, dan jawaban yang gagal kirim tetap tersimpan di perangkat.
 */
export function createSaveQueue(options: SaveQueueOptions) {
  const key = `gonip:attempt:${options.attemptId}`;
  const queue = new Map<number, ItemState>(load(options.storage, key));
  let running: Promise<void> | null = null;
  let retries = 0;
  let finished = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  function persist() {
    if (queue.size === 0) options.storage.removeItem(key);
    else options.storage.setItem(key, JSON.stringify([...queue.values()]));
  }

  function scheduleRetry() {
    if (timer || finished) return;
    const delay = Math.min(1000 * 2 ** retries, MAX_DELAY_MS);
    retries += 1;
    timer = setTimeout(() => {
      timer = null;
      void drain();
    }, delay);
  }

  function drain(): Promise<void> {
    if (running) return running;
    running = (async () => {
      while (queue.size > 0 && !finished) {
        const item = queue.values().next().value as ItemState;
        const result = await options.send(item);
        if (result.status === "network_error") {
          scheduleRetry();
          break;
        }
        // Hanya hapus bila nilai di antrean masih item yang barusan dikirim.
        // Bila jawaban diubah selagi permintaan berjalan, nilai baru bertahan
        // dan terkirim pada iterasi berikutnya.
        if (queue.get(item.position) === item) queue.delete(item.position);
        retries = 0;
        if (result.status === "finished") {
          finished = true;
          queue.clear();
          persist();
          options.onFinished();
          break;
        }
        if (result.status === "conflict") options.onConflict(result.item);
        persist();
      }
      if (!finished) options.onChange(queue.size === 0 ? "saved" : "offline");
    })().finally(() => {
      running = null;
    });
    return running;
  }

  if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      retries = 0;
      void drain();
    });
  }

  return {
    enqueue(item: ItemState) {
      if (finished) return;
      queue.set(item.position, item);
      persist();
      options.onChange("saving");
      // Ditunda satu microtask agar beberapa perubahan cepat menyatu jadi satu pengiriman.
      queueMicrotask(() => void drain());
    },
    async flush() {
      if (running) await running;
      if (queue.size > 0 && !finished) await drain();
      return queue.size === 0;
    },
    pending() {
      return [...queue.values()];
    },
  };
}
