import type {
  ChallengeCadence,
  ChallengeMonthStatus,
  ChallengeRunStatus,
} from "@map-gallery/shared";
import type { IconName } from "../components/common/Icon";

/** Areas with at least one challenge event; entry points show only there. */
export const CHALLENGE_AREA_IDS: ReadonlySet<string> = new Set([
  "taipei-city",
  "new-taipei-city",
]);

/** Island-wide events (areaId null) route under /challenges directly. */
export function eventPath(areaId: string | null, eventId: string): string {
  return areaId
    ? `/area/${areaId}/challenges/${eventId}`
    : `/challenges/${eventId}`;
}

export function eventMonthPath(
  areaId: string | null,
  eventId: string,
  monthKey: string,
): string {
  return `${eventPath(areaId, eventId)}/months/${monthKey}`;
}

/** Month key (YYYY-MM) of `now` in the event's own time zone. */
export function monthKeyFor(timeZone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}`;
}

export function monthKeyLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-");

  return `${year} 年 ${Number(month)} 月`;
}

/** Same-day check-ins share one album named e.g. "12.07臺北環騎挑戰打卡". */
export function challengeAlbumName(
  eventTitle: string,
  challengeDate: string,
): string {
  return `${challengeDate.slice(5).replace("-", ".")}${eventTitle}打卡`;
}

/**
 * crypto.randomUUID needs a secure context; plain HTTP on a LAN address
 * only guarantees crypto.getRandomValues.
 */
export function newClientToken(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export const MONTH_STATUS_UI: Record<
  ChallengeMonthStatus,
  { icon: IconName; label: string }
> = {
  not_started: { icon: "bi-flag", label: "本月尚未開始挑戰" },
  in_progress: { icon: "bi-bicycle", label: "進行中" },
  retry_ready: { icon: "bi-arrow-repeat", label: "上次未完成・可隨時再試" },
  completed: { icon: "bi-check-circle", label: "本月已完成" },
  expired: { icon: "bi-clock", label: "當月未完成" },
  not_joined: { icon: "bi-calendar3", label: "未參與" },
  unavailable: { icon: "bi-lock", label: "尚未開放" },
};

const OPEN_STATUS_UI: Partial<
  Record<ChallengeMonthStatus, { icon: IconName; label: string }>
> = {
  not_started: { icon: "bi-flag", label: "尚未開始挑戰" },
  completed: { icon: "bi-check-circle", label: "已完成" },
};

/** Status chip copy; open-cadence events drop the monthly framing. */
export function monthStatusUi(
  status: ChallengeMonthStatus,
  cadence?: ChallengeCadence,
): { icon: IconName; label: string } {
  return (
    (cadence === "open" ? OPEN_STATUS_UI[status] : undefined) ??
    MONTH_STATUS_UI[status]
  );
}

export const RUN_STATUS_LABEL: Record<ChallengeRunStatus, string> = {
  active: "進行中",
  completed: "已完成",
  expired: "未完成",
};
