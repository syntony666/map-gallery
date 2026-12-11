/** Same-day check-ins share one album named e.g. "12.07臺北環騎挑戰打卡". */
export function challengeAlbumName(
  eventTitle: string,
  challengeDate: string,
): string {
  return `${challengeDate.slice(5).replace("-", ".")}${eventTitle}打卡`;
}

/**
 * True iff `name` is `${MM}.${DD}${eventTitle}打卡` for some 2-digit MM.DD —
 * matches the shape produced by challengeAlbumName without depending on the
 * exact date.
 */
export function isChallengeAlbumName(
  name: string,
  eventTitle: string,
): boolean {
  const suffix = `${eventTitle}打卡`;

  return (
    name.length === 5 + suffix.length &&
    /^\d{2}\.\d{2}$/.test(name.slice(0, 5)) &&
    name.slice(5) === suffix
  );
}
