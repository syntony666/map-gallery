import type {
  CheckInDataResponse,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { Link } from "react-router";
import { Icon } from "../common/Icon";
import { ShimmerImg } from "../common/ShimmerImg";

type StampGridProps = {
  areaId: string;
  checkpoints: CheckpointDataResponse[];
  checkIns: CheckInDataResponse[];
  /** When set, unclaimed cells open the check-in flow for that checkpoint. */
  onPick?: (checkpoint: CheckpointDataResponse) => void;
};

/** Stamp slots for one run — filled cells show the check-in photo. */
export function StampGrid({
  areaId,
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
                  to={`/area/${areaId}/photo/${checkIn.photo.id}`}
                  className="img-loading block aspect-square"
                  title={checkpoint.name}
                >
                  <ShimmerImg
                    src={checkIn.photo.image}
                    alt={checkpoint.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </Link>
              ) : (
                <div
                  className="flex aspect-square flex-col items-center justify-center
                    gap-1 text-ink-muted"
                >
                  <Icon name="bi-stamp" className="text-2xl" />
                  <span className="text-xs">照片已移除</span>
                </div>
              )
            ) : onPick ? (
              <button
                type="button"
                onClick={() => onPick(checkpoint)}
                className="flex aspect-square flex-col items-center justify-center
                  gap-1 border-2 border-dashed border-slate-300 text-ink-muted
                  transition hover:border-amber-400 hover:text-amber-600"
              >
                <Icon name="bi-stamp" className="text-2xl" />
                <span className="text-xs">點我打卡</span>
              </button>
            ) : (
              <div
                className="flex aspect-square flex-col items-center justify-center
                  gap-1 border-2 border-dashed border-slate-300 text-ink-muted"
              >
                <Icon name="bi-stamp" className="text-2xl" />
                <span className="text-xs">未打卡</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 px-2 py-1.5 text-xs">
              <span className="font-semibold text-ink-muted">
                {String(checkpoint.seq).padStart(2, "0")}
              </span>
              <span className="truncate text-ink-strong">
                {checkpoint.name}
                {checkIn && (
                  <Icon
                    name="bi-check-circle"
                    className="ml-1 text-emerald-600"
                  />
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
