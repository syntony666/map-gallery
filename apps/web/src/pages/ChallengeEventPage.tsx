import type {
  ChallengeMonthStatus,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { CheckpointSheet } from "../components/challenge/CheckpointSheet";
import { MonthStatusBadge } from "../components/challenge/MonthStatusBadge";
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
  const monthPath = eventMonthPath(
    event.areaId,
    event.id,
    monthKeyFor(event.timeZone),
  );
  const ctaLabel = CTA_LABEL[event.currentMonthStatus];
  const checkedById = new Map(
    event.checkedCheckpoints.map((row) => [row.checkpointId, row.photo]),
  );

  return (
    <main className="grid content-start gap-4 pb-8">
      <TitleBar areaName={event.title} description={event.description ?? ""} />

      <section className="glass grid gap-3 rounded-md p-4 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-ink-strong">
          <Icon name="bi-flag" />
          我的每月挑戰
        </h2>
        <MonthStatusBadge status={event.currentMonthStatus} />
        {event.currentRun && (
          <p className="text-sm text-ink-secondary">
            已收集 {event.currentRun.stampCount}／{event.checkpoints.length}{" "}
            章・今天結束前完成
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

      <section className="glass grid gap-2 rounded-md p-4 shadow-sm">
        <h2 className="font-semibold text-ink-strong">路線圖</h2>
        {event.routeImage ? (
          <img
            src={event.routeImage}
            alt={`${event.title}路線圖`}
            className="w-full rounded-md"
          />
        ) : (
          <div className="flex h-40 items-center justify-center rounded-md border border-dashed border-line text-sm text-ink-muted">
            路線圖待上傳
          </div>
        )}
      </section>

      <section className="glass grid gap-2 rounded-md p-4 text-sm shadow-sm">
        <h2 className="font-semibold text-ink-strong">玩法</h2>
        <ul className="grid gap-1 text-ink-secondary">
          <li>・隨時可以開始挑戰，不限起點與順序。</li>
          <li>
            ・到每個打卡點拍照打卡，當天內集滿{" "}
            {event.checkpoints.length} 站即完成。
          </li>
          <li>・當天沒集滿沒關係，隨時可以再挑戰一次，但章要從頭集。</li>
          <li>・每個月完成一次就好，下個月自動有新的機會。</li>
        </ul>
        {event.refDistanceKm && (
          <p className="text-xs text-ink-muted">
            <Icon name="bi-bicycle" className="mr-1" />
            參考里程約 {event.refDistanceKm} 公里・打卡證明到訪與拍照，不代表完騎里程
          </p>
        )}
      </section>

      <section className="grid gap-2">
        <h2 className="px-1 font-semibold text-ink-strong">
          {event.checkpoints.length} 個打卡點
        </h2>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {event.checkpoints.map((checkpoint) => {
            const checkInPhoto = checkedById.get(checkpoint.id);
            const tileClass = `glass flex h-full w-full flex-col items-start gap-1.5
              rounded-md p-3 text-left shadow-sm transition hover:shadow-md`;
            const tileBody = (
              <>
                <span className="flex w-full items-center justify-between">
                  <span className="text-xs font-semibold text-ink-muted">
                    {String(checkpoint.seq).padStart(2, "0")}
                  </span>
                  {checkedById.has(checkpoint.id) ? (
                    <Icon name="bi-check-circle" className="text-ok" />
                  ) : (
                    checkpoint.latitude === null && (
                      <Icon
                        name="bi-exclamation-triangle"
                        className="text-ink-muted"
                      />
                    )
                  )}
                </span>
                <span className="line-clamp-2 min-h-10 text-sm font-semibold text-ink-strong">
                  {checkpoint.name}
                </span>
                {checkInPhoto ? (
                  <span className="relative mx-auto mt-auto w-28">
                    <img
                      src={checkInPhoto.image}
                      alt={checkpoint.name}
                      className="aspect-square w-full rounded-md object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 rounded-b-md bg-ink/50 py-0.5 text-center text-[10px] text-ink-invert">
                      已完成打卡
                    </span>
                  </span>
                ) : (
                  <Stamp
                    eventId={event.id}
                    seq={checkpoint.seq}
                    lit={checkedById.has(checkpoint.id)}
                    className="mx-auto mt-auto aspect-square w-28 object-contain"
                  />
                )}
              </>
            );

            return (
              <li key={checkpoint.id} className="min-w-0">
                {checkInPhoto ? (
                  <Link
                    to={`/area/${checkInPhoto.areaId}/photo/${checkInPhoto.id}`}
                    className={`block ${tileClass}`}
                  >
                    {tileBody}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSheetCheckpoint(checkpoint)}
                    className={tileClass}
                  >
                    {tileBody}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {event.disclaimer && (
        <p className="px-1 text-xs leading-relaxed text-ink-muted">
          <Icon name="bi-exclamation-triangle" className="mr-1" />
          {event.disclaimer}
        </p>
      )}

      {mountedCheckpoint && (
        <CheckpointSheet
          event={event}
          checkpoint={mountedCheckpoint}
          blockedReason={
            event.currentMonthStatus === "completed"
              ? "本月挑戰已完成，下個月再來"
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
