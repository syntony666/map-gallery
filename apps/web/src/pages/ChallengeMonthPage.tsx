import type {
  ChallengeMonthStatus,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { challengeAlbumName } from "@map-gallery/shared";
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
import { galleryStore } from "../stores/gallery.store";
import {
  monthKeyFor,
  monthKeyLabel,
  RUN_STATUS_LABEL,
} from "../utils/challenge";

const EMPTY_HINT: Record<string, string> = {
  not_joined: "這個月沒有挑戰紀錄",
  unavailable: "這個月份尚未開放",
};

const EMPTY_HINT_OPEN = "尚無挑戰紀錄";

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
    const collections =
      event.albumEnabled && event.areaId
        ? await galleryStore.getCollectionsByAreaId(event.areaId).catch(() => [])
        : [];

    return { event, month, collections };
  }, [eventId, monthKey]);

  useDocumentTitle(
    data?.event.cadence === "open"
      ? "挑戰相簿"
      : monthKey
        ? `${monthKeyLabel(monthKey)}挑戰相簿`
        : "挑戰相簿",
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

  const { event, month, collections } = data;
  const open = event.cadence === "open";
  const selectedRun =
    month.runs.find((run) => run.id === selectedRunId) ??
    month.runs[month.runs.length - 1];
  const lastRun = month.runs[month.runs.length - 1];
  const album = selectedRun
    ? collections.find(
        (collection) =>
          collection.name ===
          challengeAlbumName(event.title, selectedRun.challengeDate),
      )
    : undefined;

  const actionable =
    month.monthKey === monthKeyFor(event.timeZone) &&
    ACTIONABLE.includes(month.monthStatus);
  const canPick =
    actionable && (selectedRun === undefined || selectedRun === lastRun);

  return (
    <main className="grid content-start gap-4 pb-8">
      <TitleBar
        areaName={
          open ? "挑戰相簿" : `${monthKeyLabel(month.monthKey)}挑戰相簿`
        }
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
            description={
              open
                ? EMPTY_HINT_OPEN
                : (EMPTY_HINT[month.monthStatus] ?? "這個月沒有挑戰紀錄")
            }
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
              {open ? "開始日" : "挑戰日"} {selectedRun.challengeDate}
              {selectedRun.completedAt &&
                `・完成於 ${selectedRun.completedAt.slice(0, 10)}`}
            </p>
            {album && event.areaId && (
              <Button
                to={`/area/${event.areaId}`}
                linkState={{ collectionId: album.id }}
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
          stampedDate={selectedRun?.challengeDate}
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
