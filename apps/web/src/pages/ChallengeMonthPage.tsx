import type {
  ChallengeMonthStatus,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { useState } from "react";
import { useParams } from "react-router";
import { CheckpointSheet } from "../components/challenge/CheckpointSheet";
import { MonthStatusBadge } from "../components/challenge/MonthStatusBadge";
import { StampGrid } from "../components/challenge/StampGrid";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/EmptyState";
import { TitleBar } from "../components/common/TitleBar";
import { useAsyncData } from "../hooks/useAsyncData";
import { useDelayedUnmount } from "../hooks/useDelayedUnmount";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { challengeStore } from "../stores/challenge.store";
import {
  monthKeyFor,
  RUN_STATUS_LABEL,
} from "../utils/challenge";
import { CADENCE_COPY } from "../utils/challenge-cadence";

const ACTIONABLE: ChallengeMonthStatus[] = [
  "not_started",
  "in_progress",
  "retry_ready",
];

export function ChallengeMonthPage() {
  const { eventId, monthKey } = useParams();
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [sheetCheckpoint, setSheetCheckpoint] =
    useState<CheckpointDataResponse | null>(null);
  const mountedCheckpoint = useDelayedUnmount(sheetCheckpoint);

  const { status, data, error, refresh } = useAsyncData(async () => {
    const [event, month] = await Promise.all([
      challengeStore.getChallengeEvent(eventId ?? ""),
      challengeStore.getChallengeMonth(eventId ?? "", monthKey ?? ""),
    ]);

    return { event, month };
  }, [eventId, monthKey]);

  useDocumentTitle(
    CADENCE_COPY[data?.event.cadence ?? "monthly"].albumTitle(monthKey),
  );

  if (status === "error") {
    return (
      <main className="grid content-start gap-4">
        <TitleBar areaName="挑戰相簿" />
        <EmptyState title="無法載入挑戰相簿" description={error ?? ""} />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="grid content-start gap-4">
        <TitleBar areaName="挑戰相簿" />
        <EmptyState title="" description="載入中..." />
      </main>
    );
  }

  const { event, month } = data;
  const copy = CADENCE_COPY[event.cadence];
  const selectedRun =
    month.runs.find((run) => run.id === selectedRunId) ??
    month.runs[month.runs.length - 1];
  const lastRun = month.runs[month.runs.length - 1];
  const albumPhoto = selectedRun?.checkIns.find(
    (row) => row.photo?.albumId,
  )?.photo;

  const actionable =
    month.monthKey === monthKeyFor(event.timeZone) &&
    ACTIONABLE.includes(month.monthStatus);
  const canPick =
    actionable && (selectedRun === undefined || selectedRun === lastRun);

  return (
    <main className="grid content-start gap-4 pb-8">
      <TitleBar
        areaName={copy.albumTitle(month.monthKey)}
        description={event.title}
      />

      <MonthStatusBadge status={month.monthStatus} cadence={event.cadence} />

      {month.runs.length === 0 &&
        (actionable ? (
          <StampGrid
            checkpoints={event.checkpoints}
            checkIns={[]}
            onPick={setSheetCheckpoint}
          />
        ) : (
          <EmptyState
            title=""
            description={copy.emptyMonthHint(month.monthStatus)}
          />
        ))}

      {month.runs.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {month.runs.map((run) => (
            <button
              key={run.id}
              type="button"
              onClick={() => setSelectedRunId(run.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                run.id === selectedRun?.id
                  ? "bg-secondary text-secondary-fg"
                  : "bg-fill text-ink-muted hover:bg-secondary-bg"
              }`}
            >
              第 {run.attemptNo} 次挑戰
            </button>
          ))}
        </div>
      )}

      {selectedRun && (
        <section className="grid gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-ink-muted">
              第 {selectedRun.attemptNo} 次挑戰・
              {RUN_STATUS_LABEL[selectedRun.status]}・ 已收集{" "}
              {selectedRun.stampCount}／{event.checkpoints.length} 章・{" "}
              {copy.challengeDateLabel} {selectedRun.challengeDate}
              {selectedRun.completedAt &&
                `・完成於 ${selectedRun.completedAt.slice(0, 10)}`}
            </p>
            {albumPhoto?.albumId && (
              <Button
                to={`/area/${albumPhoto.areaId}`}
                linkState={{ collectionId: albumPhoto.albumId }}
                icon="bi-images"
                label="查看相簿"
              />
            )}
          </div>

          <StampGrid
            checkpoints={event.checkpoints}
            checkIns={selectedRun.checkIns}
            onPick={canPick ? setSheetCheckpoint : undefined}
            onView={setSheetCheckpoint}
          />
        </section>
      )}

      {mountedCheckpoint && (
        <CheckpointSheet
          event={event}
          checkpoint={mountedCheckpoint}
          stampedPhoto={
            selectedRun?.checkIns.find(
              (row) => row.checkpointId === mountedCheckpoint.id,
            )?.photo
          }
          exiting={!sheetCheckpoint}
          onClose={() => setSheetCheckpoint(null)}
          onDone={() => {
            setSelectedRunId(null);
            refresh();
          }}
        />
      )}
    </main>
  );
}
