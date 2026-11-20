import type { ChallengeEventSummaryDataResponse } from "@map-gallery/shared";
import { Link, useParams } from "react-router";
import { MonthStatusBadge } from "../components/challenge/MonthStatusBadge";
import { EmptyState } from "../components/common/EmptyState";
import { Icon } from "../components/common/Icon";
import { TitleBar } from "../components/common/TitleBar";
import { useAsyncData } from "../hooks/useAsyncData";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { challengeStore } from "../stores/challenge.store";

export function ChallengesOverviewPage() {
  const { areaId } = useParams();
  const { status, data, error } = useAsyncData(async () => {
    const response = areaId
      ? await challengeStore.getAreaChallenges(areaId)
      : await challengeStore.getAllChallenges();

    return response.events;
  }, [areaId]);

  useDocumentTitle("當地挑戰");

  return (
    <main className="grid content-start gap-4">
      <TitleBar
        areaName="當地挑戰"
        description="實際到訪、拍照集章，留下每個月的地方探索紀錄"
      />

      {status === "loading" && (
        <EmptyState title="" description="載入中..." />
      )}

      {status === "error" && (
        <EmptyState title="無法載入挑戰" description={error ?? ""} />
      )}

      {data && data.length === 0 && (
        <EmptyState
          title=""
          description="此縣市尚未推出當地挑戰"
        />
      )}

      {data?.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </main>
  );
}

function EventCard({
  event,
}: {
  event: ChallengeEventSummaryDataResponse & { areaName?: string };
}) {
  return (
    <Link
      to={`/area/${event.areaId}/challenges/${event.id}`}
      className="glass group overflow-hidden rounded-md shadow-sm transition
        hover:shadow-md"
    >
      {event.coverImage ? (
        <img
          src={event.coverImage}
          alt={event.title}
          className="aspect-[16/7] w-full object-cover"
        />
      ) : (
        <div className="flex aspect-[16/7] w-full items-center justify-center bg-amber-100/70 text-4xl text-amber-600/70">
          <Icon name="bi-bicycle" />
        </div>
      )}

      <div className="grid gap-2 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink-strong">
            {event.areaName && (
              <span className="mr-2 rounded-full bg-slate-100 px-2 py-0.5 align-middle text-xs font-normal text-ink-muted">
                {event.areaName}
              </span>
            )}
            {event.title}
          </h2>
          <MonthStatusBadge status={event.monthStatus} />
        </div>

        {event.description && (
          <p className="text-sm leading-relaxed text-ink-secondary">
            {event.description}
          </p>
        )}

        <p className="flex items-center gap-3 text-xs text-ink-muted">
          <span>
            <Icon name="bi-stamp" className="mr-1" />
            {event.checkpointCount} 個打卡點
          </span>
          {event.refDistanceKm && (
            <span>
              <Icon name="bi-bicycle" className="mr-1" />
              參考里程約 {event.refDistanceKm} 公里
            </span>
          )}
          <Icon
            name="bi-arrow-right"
            className="ml-auto text-ink-muted transition group-hover:translate-x-0.5"
          />
        </p>
      </div>
    </Link>
  );
}
