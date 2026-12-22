/**
 * Sisa waktu ujian dalam milidetik. Selalu dihitung dari waktu server,
 * jadi jam perangkat yang salah tidak memperpanjang atau memperpendek ujian.
 */
export function remainingMs(
  endsAt: string,
  serverNow: string,
  elapsedMs: number,
) {
  const budget = new Date(endsAt).getTime() - new Date(serverNow).getTime();
  return Math.max(0, budget - elapsedMs);
}

export function formatClock(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}
