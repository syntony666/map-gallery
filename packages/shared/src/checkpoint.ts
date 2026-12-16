export function formatCheckpointSeq(seq: number): string {
  return String(seq).padStart(2, "0");
}
