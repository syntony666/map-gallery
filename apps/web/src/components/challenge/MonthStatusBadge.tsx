import type { ChallengeMonthStatus } from "@map-gallery/shared";
import { MONTH_STATUS_UI } from "../../utils/challenge";
import { Icon } from "../common/Icon";

const TONE: Record<ChallengeMonthStatus, string> = {
  not_started: "bg-slate-100 text-slate-700",
  in_progress: "bg-amber-100 text-amber-900",
  retry_ready: "bg-sky-100 text-sky-800",
  completed: "bg-emerald-100 text-emerald-800",
  expired: "bg-slate-100 text-slate-500",
  not_joined: "bg-slate-100 text-slate-500",
  unavailable: "bg-slate-100 text-slate-400",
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
