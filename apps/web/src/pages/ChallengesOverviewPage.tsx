import type { ChallengeEventSummaryDataResponse } from "@map-gallery/shared";
import { Link, useParams } from "react-router";
import { MonthStatusBadge } from "../components/challenge/MonthStatusBadge";
import { EmptyState } from "../components/common/EmptyState";
import { Icon } from "../components/common/Icon";
import { TitleBar } from "../components/common/TitleBar";
import { useAsyncData } from "../hooks/useAsyncData";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { challengeStore } from "../stores/challenge.store";
import { eventPath } from "../utils/challenge";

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
  event: ChallengeEventSummaryDataResponse & { areaName?: string | null };
}) {
  return (
    <Link
      to={eventPath(event.areaId, event.id)}
      className="glass group grid gap-1 rounded-md px-4 py-3 shadow-sm transition
        hover:shadow-md"
    >
      <div className="flex items-center gap-2">
        <Icon name="bi-flag-fill" className="shrink-0 text-accent" />
        {event.areaName && (
          <span className="shrink-0 text-xs text-ink-muted">
            {event.areaName}
          </span>
        )}
        <h2 className="min-w-0 flex-1 truncate font-semibold text-ink-strong">
          {event.title}
        </h2>
        <MonthStatusBadge status={event.monthStatus} cadence={event.cadence} />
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
          className="ml-auto transition group-hover:translate-x-0.5"
        />
      </p>
    </Link>
  );
}
