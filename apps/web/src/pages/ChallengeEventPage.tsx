import type {
  ChallengeMonthStatus,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { formatCheckpointSeq } from "@map-gallery/shared";
import { useState } from "react";
import { useParams } from "react-router";
import { CheckpointSheet } from "../components/challenge/CheckpointSheet";
import { MonthStatusBadge } from "../components/challenge/MonthStatusBadge";
import { ShowcaseSection } from "../components/challenge/ShowcaseSection";
import { Stamp } from "../components/challenge/Stamp";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/EmptyState";
import { Icon } from "../components/common/Icon";
import { TitleBar } from "../components/common/TitleBar";
import { useAsyncData } from "../hooks/useAsyncData";
import { useDelayedUnmount } from "../hooks/useDelayedUnmount";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { challengeStore } from "../stores/challenge.store";
import { eventMonthPath, monthKeyFor } from "../utils/challenge";

const CTA_LABEL: Partial<Record<ChallengeMonthStatus, string>> = {
  not_started: "前往本月挑戰",
  in_progress: "繼續挑戰",
  retry_ready: "再次挑戰",
  completed: "查看本月紀錄",
};

const OPEN_CTA_LABEL: Partial<Record<ChallengeMonthStatus, string>> = {
  not_started: "前往本次挑戰",
  completed: "查看挑戰紀錄",
};

export function ChallengeEventPage() {
  const { eventId } = useParams();
  const [sheetCheckpoint, setSheetCheckpoint] =
    useState<CheckpointDataResponse | null>(null);
  const mountedCheckpoint = useDelayedUnmount(sheetCheckpoint);
  const { status, data, error, refresh } = useAsyncData(
    () => challengeStore.getChallengeEvent(eventId ?? ""),
    [eventId],
  );

  useDocumentTitle(data?.title ?? "當地挑戰");

  if (status === "error") {
    return (
      <main className="grid content-start gap-4">
        <TitleBar areaName="當地挑戰" />
        <EmptyState title="無法載入挑戰" description={error ?? ""} />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="grid content-start gap-4">
        <TitleBar areaName="當地挑戰" />
        <EmptyState title="" description="載入中..." />
      </main>
    );
  }

  const event = data;
  const open = event.cadence === "open";
  const monthPath = eventMonthPath(
    event.areaId,
    event.id,
    monthKeyFor(event.timeZone),
  );
  const ctaLabel = open
    ? (OPEN_CTA_LABEL[event.currentMonthStatus] ??
      CTA_LABEL[event.currentMonthStatus])
    : CTA_LABEL[event.currentMonthStatus];
  const checkedById = new Map(
    event.checkedCheckpoints.map((row) => [row.checkpointId, row.photo]),
  );

  return (
    <main className="grid content-start gap-4 pb-8">
      <TitleBar areaName={event.title} description={event.description ?? ""} />

      <section className="glass grid gap-3 rounded-md p-4 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-ink-strong">
          <Icon name="bi-flag" />
          我的{open ? "" : "每月"}挑戰
        </h2>
        <MonthStatusBadge
          status={event.currentMonthStatus}
          cadence={event.cadence}
        />
        {event.currentRun && (
          <p className="text-sm text-ink-secondary">
            已收集 {event.currentRun.stampCount}／{event.checkpoints.length}{" "}
            章
            {!open && event.currentRun.status === "active"
              ? "・今天結束前完成"
              : ""}
          </p>
        )}
        {ctaLabel && (
          <Button
            to={monthPath}
            label={ctaLabel}
            iconEnd="bi-arrow-right"
            className="w-fit"
          />
        )}
      </section>

      {(event.routeImage || event.routeTitle) && (
        <section className="glass grid gap-2 rounded-md p-4 shadow-sm">
          <h2 className="font-semibold text-ink-strong">
            {event.routeTitle ?? "路線圖"}
          </h2>
          {event.routeImage ? (
            <img
              src={event.routeImage}
              alt={`${event.title}${event.routeTitle ?? "路線圖"}`}
              className="w-full rounded-md"
            />
          ) : (
            <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-line text-sm text-ink-muted">
              {event.routeTitle}待上傳
            </div>
          )}
        </section>
      )}

      <section className="glass grid gap-2 rounded-md p-4 text-sm shadow-sm">
        <h2 className="font-semibold text-ink-strong">玩法</h2>
        <ul className="grid gap-1 text-ink-secondary">
          {event.rulesText ? (
            event.rulesText
              .split("\n")
              .map((rule) => <li key={rule}>・{rule}</li>)
          ) : (
            <>
              <li>・隨時可以開始挑戰，不限起點與順序。</li>
              <li>
                ・到每個打卡點拍照打卡，{open ? "" : "當天內"}集滿{" "}
                {event.checkpoints.length} 站即完成。
              </li>
              {open ? (
                <li>・環島的旅行可以慢慢體驗，享受旅程中的樂趣吧！</li>
              ) : (
                <>
                  <li>・當日未集滿可改日重新挑戰，但章需從頭收集。</li>
                  <li>・每個月完成一次就好，下個月自動有新的機會。</li>
                </>
              )}
            </>
          )}
        </ul>
        {event.refDistanceKm && (
          <p className="text-xs text-ink-muted">
            <Icon name="bi-bicycle" className="mr-1" />
            參考里程約 {event.refDistanceKm} 公里・打卡證明到訪與拍照，不代表完成里程
          </p>
        )}
      </section>

      <section className="grid gap-2">
        <h2 className="px-1 font-semibold text-ink-strong">
          {event.checkpoints.length} 個打卡點
        </h2>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {event.checkpoints.map((checkpoint) => {
            const checked = checkedById.has(checkpoint.id);

            return (
              <li key={checkpoint.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => setSheetCheckpoint(checkpoint)}
                  className="glass flex h-full w-full flex-col items-start gap-1.5
                    rounded-md p-3 text-left shadow-sm transition hover:shadow-md"
                >
                  <span className="flex w-full items-center justify-between">
                    <span className="text-xs font-semibold text-ink-muted">
                      {formatCheckpointSeq(checkpoint.seq)}
                    </span>
                    {!checked && checkpoint.latitude === null && (
                      <Icon
                        name="bi-exclamation-triangle"
                        className="text-ink-muted"
                      />
                    )}
                  </span>
                  <span className="line-clamp-2 min-h-10 text-sm font-semibold text-ink-strong">
                    {checkpoint.name}
                  </span>
                  <Stamp
                    eventId={event.id}
                    seq={checkpoint.seq}
                    lit={checked}
                    className="mx-auto mt-auto aspect-square w-28 object-contain"
                  />
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {open && <ShowcaseSection event={event} />}

      {event.disclaimer && (
        <p className="px-1 text-xs leading-relaxed text-ink-muted">
          <Icon name="bi-exclamation-triangle" className="mr-1" />
          {event.disclaimer}
        </p>
      )}

      <Button
        ghost
        label="重置挑戰"
        icon="bi-arrow-repeat"
        className="w-fit justify-self-end"
        onClick={() => {
          challengeStore.resetChallenge(event.id).then(refresh);
        }}
      />

      {mountedCheckpoint && (
        <CheckpointSheet
          event={event}
          checkpoint={mountedCheckpoint}
          stampedPhoto={checkedById.get(mountedCheckpoint.id)}
          stampedDate={event.currentRun?.challengeDate}
          blockedReason={
            event.currentMonthStatus === "completed"
              ? open
                ? "這趟挑戰已經完成了"
                : "本月挑戰已完成，下個月再來"
              : null
          }
          exiting={!sheetCheckpoint}
          onClose={() => setSheetCheckpoint(null)}
          onDone={refresh}
        />
      )}
    </main>
  );
}
