import { Link } from "react-router";
import { useAsyncData } from "../../hooks/useAsyncData";
import { challengeStore } from "../../stores/challenge.store";
import { Icon } from "../common/Icon";

/** Home-map capsule entry — the caller positions it top-left. */
export function ChallengeFlagButton() {
  return (
    <Link
      to="/challenges"
      className="flex items-center gap-1.5 rounded-full bg-primary/95 px-4 py-2
        text-sm font-semibold text-primary-fg shadow-lg transition hover:bg-primary"
    >
      <Icon name="bi-flag-fill" />
      當地挑戰
    </Link>
  );
}

/** Area-page entry card between the intro and the collection bar. */
export function ChallengeEntryCard({ areaId }: { areaId: string }) {
  const { status, data } = useAsyncData(
    () => challengeStore.getAreaChallenges(areaId),
    [areaId],
  );

  const events = data?.events ?? [];
  const single = events.length === 1 ? events[0] : null;

  if (status !== "success" || events.length === 0) {
    return null;
  }

  const title = single ? `當地挑戰・${single.title}` : "當地挑戰";
  const subtitle = single
    ? (single.description ?? `集滿 ${single.checkpointCount} 個章`)
    : events.map((event) => event.title).join("、");

  return (
    <Link
      to={`/area/${areaId}/challenges`}
      className="glass flex items-center gap-3 rounded-md px-4 py-3 shadow-sm
        transition hover:shadow-md"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full
        bg-secondary text-lg text-secondary-fg">
        <Icon name="bi-flag-fill" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink-strong">{title}</span>
        <span
          className={`block text-sm text-ink-muted ${single ? "line-clamp-2" : "truncate"}`}
        >
          {subtitle}
        </span>
      </span>
      <Icon name="bi-arrow-right" className="shrink-0 text-ink-muted" />
    </Link>
  );
}
