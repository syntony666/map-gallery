import type { ChallengeMonthStatus } from "@map-gallery/shared";
import { MONTH_STATUS_UI } from "../../utils/challenge";
import { Icon } from "../common/Icon";

const TONE: Record<ChallengeMonthStatus, string> = {
  not_started: "bg-fill text-ink-secondary",
  in_progress: "bg-secondary text-secondary-fg",
  retry_ready: "bg-primary-bg text-accent",
  completed: "bg-ok/15 text-ok",
  expired: "bg-fill text-ink-muted",
  not_joined: "bg-fill text-ink-muted",
  unavailable: "bg-fill text-ink-faint",
};

/** Icon + label chip; status is never carried by color alone. */
export function MonthStatusBadge({
  status,
  className = "",
}: {
  status: ChallengeMonthStatus;
  className?: string;
}) {
  const ui = MONTH_STATUS_UI[status];

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1
        text-xs font-semibold ${TONE[status]} ${className}`}
    >
      <Icon name={ui.icon} />
      {ui.label}
    </span>
  );
}
