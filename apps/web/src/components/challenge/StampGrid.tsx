import type {
  CheckInDataResponse,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { Icon } from "../common/Icon";
import { Stamp } from "./Stamp";

type StampGridProps = {
  checkpoints: CheckpointDataResponse[];
  checkIns: CheckInDataResponse[];
  /** When set, unclaimed cells open the check-in flow for that checkpoint. */
  onPick?: (checkpoint: CheckpointDataResponse) => void;
  /** When set, filled cells open the stamped view for that checkpoint. */
  onView?: (
    checkpoint: CheckpointDataResponse,
    checkIn: CheckInDataResponse,
  ) => void;
};

/** Stamp slots for one run — filled cells show the lit stamp. */
export function StampGrid({
  checkpoints,
  checkIns,
  onPick,
  onView,
}: StampGridProps) {
  const byCheckpoint = new Map(
    checkIns.map((checkIn) => [checkIn.checkpointId, checkIn]),
  );

  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {checkpoints.map((checkpoint) => {
        const checkIn = byCheckpoint.get(checkpoint.id);

        return (
          <li
            key={checkpoint.id}
            className="glass flex flex-col overflow-hidden rounded-md shadow-sm"
          >
            {checkIn ? (
              onView ? (
                <button
                  type="button"
                  onClick={() => onView(checkpoint, checkIn)}
                  className="flex aspect-square flex-col items-center justify-center
                    gap-1 text-ink-muted transition hover:text-accent"
                  title={checkpoint.name}
                >
                  <Stamp
                    eventId={checkpoint.eventId}
                    seq={checkpoint.seq}
                    lit
                    className="h-3/4 object-contain"
                  />
                  <span className="text-xs text-ok">
                    {checkIn.photo ? "已完成打卡" : "照片已移除"}
                  </span>
                </button>
              ) : (
                <div
                  className="flex aspect-square flex-col items-center justify-center
                    gap-1 text-ink-muted"
                >
                  <Stamp
                    eventId={checkpoint.eventId}
                    seq={checkpoint.seq}
                    lit
                    className="h-3/4 object-contain"
                  />
                  <span
                    className={`text-xs ${checkIn.photo ? "text-ok" : ""}`}
                  >
                    {checkIn.photo ? "已完成打卡" : "照片已移除"}
                  </span>
                </div>
              )
            ) : onPick ? (
              <button
                type="button"
                onClick={() => onPick(checkpoint)}
                className="flex aspect-square flex-col items-center justify-center
                  gap-1 text-ink-muted transition hover:text-accent"
              >
                <Stamp
                  eventId={checkpoint.eventId}
                  seq={checkpoint.seq}
                  lit={false}
                  className="h-3/4 object-contain"
                />
                <span className="text-xs">點我打卡</span>
              </button>
            ) : (
              <div
                className="flex aspect-square flex-col items-center justify-center
                  gap-1 text-ink-muted"
              >
                <Stamp
                  eventId={checkpoint.eventId}
                  seq={checkpoint.seq}
                  lit={false}
                  className="h-3/4 object-contain"
                />
                <span className="text-xs">未打卡</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 px-2 py-1.5 text-xs">
              <span className="font-semibold text-ink-muted">
                {String(checkpoint.seq).padStart(2, "0")}
              </span>
              <span className="truncate text-ink-strong">
                {checkpoint.name}
              </span>
              {checkIn && (
                <Icon
                  name="bi-check-circle"
                  className="ml-auto shrink-0 text-ok"
                />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
