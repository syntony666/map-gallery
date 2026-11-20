import type {
  ChallengeMonthStatus,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { useState } from "react";
import { useParams } from "react-router";
import { CheckpointSheet } from "../components/challenge/CheckpointSheet";
import { MonthStatusBadge } from "../components/challenge/MonthStatusBadge";
import { Button } from "../components/common/Button";
import { EmptyState } from "../components/common/EmptyState";
import { Icon } from "../components/common/Icon";
import { TitleBar } from "../components/common/TitleBar";
import { useAsyncData } from "../hooks/useAsyncData";
import { useDelayedUnmount } from "../hooks/useDelayedUnmount";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { challengeStore } from "../stores/challenge.store";
import { taipeiMonthKey } from "../utils/challenge";

const CTA_LABEL: Partial<Record<ChallengeMonthStatus, string>> = {
  not_started: "前往本月挑戰",
  in_progress: "繼續挑戰",
  retry_ready: "再次挑戰",
  completed: "查看本月紀錄",
};

export function ChallengeEventPage() {
  const { areaId, eventId } = useParams();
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
  const monthPath = `/area/${areaId}/challenges/${event.id}/months/${taipeiMonthKey()}`;
  const ctaLabel = CTA_LABEL[event.currentMonthStatus];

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

      {event.routeImage && (
        <img
          src={event.routeImage}
          alt={`${event.title}路線圖`}
          className="w-full rounded-md"
        />
      )}

      <section className="glass grid gap-2 rounded-md p-4 text-sm shadow-sm">
        <h2 className="font-semibold text-ink-strong">玩法</h2>
        <ul className="grid gap-1 text-ink-secondary">
          <li>・隨時可以開始挑戰，不限起點與順序。</li>
          <li>
            ・到每個打卡點拍照打卡，同一個臺北日期內集滿{" "}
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
        <ol className="grid gap-2">
          {event.checkpoints.map((checkpoint) => (
            <li key={checkpoint.id}>
              <button
                type="button"
                onClick={() => setSheetCheckpoint(checkpoint)}
                className="glass flex w-full gap-3 rounded-md p-3 text-left shadow-sm
                  transition hover:shadow-md"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full
                    bg-slate-100 text-sm font-semibold text-ink-muted"
                >
                  {String(checkpoint.seq).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-strong">
                    {checkpoint.name}
                    {checkpoint.latitude === null && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-ink-muted">
                        <Icon name="bi-exclamation-triangle" />
                        位置資料待確認
                      </span>
                    )}
                  </p>
                  {checkpoint.intro && (
                    <p className="mt-0.5 text-sm text-ink-secondary">
                      {checkpoint.intro}
                    </p>
                  )}
                  {checkpoint.photoHint && (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      <Icon name="bi-camera" className="mr-1" />
                      {checkpoint.photoHint}
                    </p>
                  )}
                </div>
                <Icon
                  name="bi-stamp"
                  className="mt-1 shrink-0 text-ink-muted"
                />
              </button>
            </li>
          ))}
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
