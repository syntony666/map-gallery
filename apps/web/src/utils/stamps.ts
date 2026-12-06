/** Stamp art lives in public/stamps/<eventId>/ as NN-gray.png / NN-color.png. */
export function stampPath(eventId: string, seq: number, lit: boolean): string {
  const id = String(seq).padStart(2, "0");
  return `/stamps/${eventId}/${id}-${lit ? "color" : "gray"}.png`;
}
