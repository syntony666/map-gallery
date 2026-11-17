import type {
  ChallengeMonthStatus,
  ChallengeRunStatus,
} from "@map-gallery/shared";

const datePartFormatters = new Map<string, Intl.DateTimeFormat>();
const offsetFormatters = new Map<string, Intl.DateTimeFormat>();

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

function offsetFormatter(timeZone: string) {
  let formatter = offsetFormatters.get(timeZone);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    offsetFormatters.set(timeZone, formatter);
  }

  return formatter;
}

function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
) {
  return parts.find((part) => part.type === type)?.value ?? "";
}

/** Offset (ms) between the zone's wall clock and UTC at an instant. */
function timeZoneOffsetMs(timeZone: string, instant: Date): number {
  const parts = offsetFormatter(timeZone).formatToParts(instant);
  const asUtc = Date.UTC(
    Number(partValue(parts, "year")),
    Number(partValue(parts, "month")) - 1,
    Number(partValue(parts, "day")),
    Number(partValue(parts, "hour")),
    Number(partValue(parts, "minute")),
    Number(partValue(parts, "second")),
  );

  return asUtc - Math.trunc(instant.getTime() / 1000) * 1000;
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

/** UTC instant of the next 00:00 after `localDate` in `timeZone` (exclusive run deadline). */
export function nextMidnightUtc(localDate: string, timeZone: string): Date {
  const [year, month, day] = localDate.split("-").map(Number);
  const utcMidnight = Date.UTC(year, month - 1, day + 1);

  let offset = timeZoneOffsetMs(timeZone, new Date(utcMidnight));
  const guess = utcMidnight - offset;

  offset = timeZoneOffsetMs(timeZone, new Date(guess));
  return new Date(utcMidnight - offset);
}

/** Stored status plus the deadline-derived "expired" view. */
export function deriveRunStatus(
  run: { status: string; deadlineAt: string },
  now: Date,
): ChallengeRunStatus {
  if (run.status === "completed" || run.status === "expired") {
    return run.status;
  }

  return new Date(run.deadlineAt).getTime() <= now.getTime()
    ? "expired"
    : "active";
}

export function monthStatusForRuns(
  derivedStatuses: ChallengeRunStatus[],
  monthKey: string,
  currentMonthKey: string,
): ChallengeMonthStatus {
  if (monthKey > currentMonthKey) {
    return "unavailable";
  }

  if (derivedStatuses.includes("completed")) {
    return "completed";
  }

  if (monthKey < currentMonthKey) {
    return derivedStatuses.length > 0 ? "expired" : "not_joined";
  }

  if (derivedStatuses.includes("active")) {
    return "in_progress";
  }

  return derivedStatuses.length > 0 ? "retry_ready" : "not_started";
}
