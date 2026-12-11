/** Stamp art lives in public/stamps/<eventId>/ as NN-gray.webp / NN-color.webp. */
export function stampPath(eventId: string, seq: number, lit: boolean): string {
  const id = String(seq).padStart(2, "0");
  return `/stamps/${eventId}/${id}-${lit ? "color" : "gray"}.webp`;
}
