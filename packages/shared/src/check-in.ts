/** Max age of a GPS fix the check-in endpoint accepts. */
export const FRESH_FIX_WINDOW_MS = 60_000;

export type CheckInPhoto = {
  id: string;
  image: string;
  areaId: string;
  /** Challenge album holding the photo, or null (album disabled, renamed or removed). */
  albumId: string | null;
};
