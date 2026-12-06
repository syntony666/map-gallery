import type {
  CheckInDataResponse,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { Link } from "react-router";
import { Icon } from "../common/Icon";
import { Stamp } from "./Stamp";

type StampGridProps = {
  checkpoints: CheckpointDataResponse[];
  checkIns: CheckInDataResponse[];
  /** When set, unclaimed cells open the check-in flow for that checkpoint. */
  onPick?: (checkpoint: CheckpointDataResponse) => void;
};

/** Stamp slots for one run — filled cells show the check-in photo. */
export function StampGrid({
  checkpoints,
  checkIns,
  onPick,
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
              checkIn.photo ? (
                <Link
                  to={`/area/${checkIn.photo.areaId}/photo/${checkIn.photo.id}`}
                  className="relative block aspect-square"
                  title={checkpoint.name}
                >
                  <img
                    src={checkIn.photo.image}
                    alt={checkpoint.name}
                    className="h-full w-full rounded-t-md object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-ink/50 py-0.5 text-center text-[10px] text-ink-invert">
                    已完成打卡
                  </span>
                </Link>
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
                  <span className="text-xs">照片已移除</span>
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
