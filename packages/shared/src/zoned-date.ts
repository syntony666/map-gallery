const datePartFormatters = new Map<string, Intl.DateTimeFormat>();

function datePartFormatter(timeZone: string) {
  let formatter = datePartFormatters.get(timeZone);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    datePartFormatters.set(timeZone, formatter);
  }

  return formatter;
}

export function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
) {
  return parts.find((part) => part.type === type)?.value ?? "";
}

/** Local calendar date (YYYY-MM-DD) of an instant in the given IANA zone. */
export function localDateString(now: Date, timeZone: string): string {
  const parts = datePartFormatter(timeZone).formatToParts(now);

  return `${partValue(parts, "year")}-${partValue(parts, "month")}-${partValue(
    parts,
    "day",
  )}`;
}

export function monthKeyOf(localDate: string): string {
  return localDate.slice(0, 7);
}
