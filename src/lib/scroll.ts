/**
 * Durasi animasi gulir (detik) menurut jarak (px). Akar kuadrat membuat jarak
 * jauh tidak terasa lambat, dan batas atas-bawah menjaga gerak tetap terkendali.
 */
export function scrollDuration(distance: number): number {
  return Math.min(1.2, Math.max(0.45, 0.25 + 0.013 * Math.sqrt(Math.abs(distance))));
}
