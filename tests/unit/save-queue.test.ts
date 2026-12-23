import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSaveQueue, type SendResult } from "@/lib/exam/save-queue";
import type { ItemState } from "@/lib/exam/attempts";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
  } satisfies Storage;
}

const item = (
  position: number,
  selectedKey: "A" | "B" | null,
  revision = 0,
): ItemState => ({
  position,
  selectedKey,
  flagged: false,
  revision,
});

describe("createSaveQueue", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  it("tiga perubahan cepat hanya mengirim nilai terakhir, satu permintaan pada satu waktu", async () => {
    const storage = memoryStorage();
    const sent: ItemState[] = [];
    let inFlight = 0;
    let maxInFlight = 0;

    const queue = createSaveQueue({
      attemptId: "a1",
      storage,
      send: async (i) => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((r) => setTimeout(r, 5));
        sent.push(i);
        inFlight--;
        return { status: "saved", item: i } satisfies SendResult;
      },
      onChange: () => {},
      onConflict: () => {},
      onFinished: () => {},
    });

    queue.enqueue(item(1, "A"));
    queue.enqueue(item(1, "B"));
    queue.enqueue(item(1, null));
    expect(await queue.flush()).toBe(true);

    expect(maxInFlight).toBe(1);
    expect(sent.length).toBe(1);
    expect(sent[0]!.selectedKey).toBe(null);
    expect(queue.pending()).toEqual([]);
  });

  it("jawaban tetap ada di storage setelah network_error dan dikirim oleh antrean baru", async () => {
    const storage = memoryStorage();
    let offline = true;

    const first = createSaveQueue({
      attemptId: "a2",
      storage,
      send: async () =>
        offline
          ? ({ status: "network_error" } satisfies SendResult)
          : ({ status: "saved", item: item(7, "A") } satisfies SendResult),
      onChange: () => {},
      onConflict: () => {},
      onFinished: () => {},
    });

    first.enqueue(item(7, "A"));
    expect(await first.flush()).toBe(false);
    expect(first.pending().map((i) => i.position)).toEqual([7]);

    offline = false;
    const second = createSaveQueue({
      attemptId: "a2",
      storage,
      send: async (i) => ({ status: "saved", item: i }) satisfies SendResult,
      onChange: () => {},
      onConflict: () => {},
      onFinished: () => {},
    });

    expect(second.pending().map((i) => i.position)).toEqual([7]);
    expect(await second.flush()).toBe(true);
    expect(second.pending()).toEqual([]);
  });

  it("conflict membuang jawaban tertunda dan memanggil onConflict", async () => {
    const storage = memoryStorage();
    const conflicts: ItemState[] = [];
    const serverState = item(3, "B", 5);

    const queue = createSaveQueue({
      attemptId: "a3",
      storage,
      send: async () =>
        ({ status: "conflict", item: serverState }) satisfies SendResult,
      onChange: () => {},
      onConflict: (i) => conflicts.push(i),
      onFinished: () => {},
    });

    queue.enqueue(item(3, "A", 2));
    expect(await queue.flush()).toBe(true);
    expect(conflicts).toEqual([serverState]);
    expect(queue.pending()).toEqual([]);
  });

  it("status finished memanggil onFinished dan mengosongkan storage", async () => {
    const storage = memoryStorage();
    let finishedCalls = 0;

    const queue = createSaveQueue({
      attemptId: "a4",
      storage,
      send: async () => ({ status: "finished" }) satisfies SendResult,
      onChange: () => {},
      onConflict: () => {},
      onFinished: () => finishedCalls++,
    });

    queue.enqueue(item(1, "A"));
    expect(await queue.flush()).toBe(true);
    expect(finishedCalls).toBe(1);
    expect(queue.pending()).toEqual([]);
    expect(storage.getItem("gonip:attempt:a4")).toBeNull();
  });

  it("nilai yang diubah selagi permintaan berjalan tetap dikirim, tidak hilang", async () => {
    const storage = memoryStorage();
    const sent: ItemState[] = [];
    let resolveFirst: (() => void) | null = null;
    let firstCall = true;

    const queue = createSaveQueue({
      attemptId: "a6",
      storage,
      send: (i) => {
        if (firstCall) {
          firstCall = false;
          // Ubah jawaban soal yang sama selagi permintaan pertama masih berjalan.
          queue.enqueue(item(1, "B"));
          return new Promise<SendResult>((resolve) => {
            resolveFirst = () => {
              sent.push(i);
              resolve({ status: "saved", item: i });
            };
          });
        }
        sent.push(i);
        return Promise.resolve({
          status: "saved",
          item: i,
        } satisfies SendResult);
      },
      onChange: () => {},
      onConflict: () => {},
      onFinished: () => {},
    });

    queue.enqueue(item(1, "A"));
    const flushing = queue.flush();
    // send pertama berjalan sinkron sampai await, jadi resolveFirst sudah terisi.
    resolveFirst!();
    expect(await flushing).toBe(true);

    // Nilai "B" yang di-enqueue saat in-flight wajib terkirim, bukan terhapus diam-diam.
    expect(sent.map((s) => s.selectedKey)).toEqual(["A", "B"]);
    expect(queue.pending()).toEqual([]);
    expect(storage.getItem("gonip:attempt:a6")).toBeNull();
  });

  it("mengulang dengan jeda 1, 2, 4 detik lalu maksimal 15 detik", async () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    const delays: number[] = [];
    let last = 0;

    const queue = createSaveQueue({
      attemptId: "a5",
      storage,
      send: async () => {
        const now = Date.now();
        if (last !== 0) delays.push(now - last);
        last = now;
        return { status: "network_error" } satisfies SendResult;
      },
      onChange: () => {},
      onConflict: () => {},
      onFinished: () => {},
    });

    queue.enqueue(item(1, "A"));
    const flushing = queue.flush();
    for (let i = 0; i < 6; i++) {
      await vi.advanceTimersByTimeAsync(16_000);
    }
    await flushing;

    expect(delays.slice(0, 3)).toEqual([1000, 2000, 4000]);
    expect(delays[4]).toBe(15_000);
    expect(delays[5]).toBe(15_000);
  });
});
