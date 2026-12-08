import { Link } from "react-router";
import { CHALLENGE_AREA_IDS } from "../../utils/challenge";
import { Icon } from "../common/Icon";

/** Album-page card copy per area — one event per area today. */
const ENTRY_CARD_COPY: Record<string, { title: string; subtitle: string }> = {
  "taipei-city": {
    title: "當地挑戰・臺北環騎",
    subtitle: "沿著河濱集滿 8 個章，留下這個月的騎行紀錄",
  },
};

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
  const copy = ENTRY_CARD_COPY[areaId];

  if (!CHALLENGE_AREA_IDS.has(areaId) || !copy) {
    return null;
  }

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
        <span className="block font-semibold text-ink-strong">
          {copy.title}
        </span>
        <span className="block text-sm text-ink-muted">{copy.subtitle}</span>
      </span>
      <Icon name="bi-arrow-right" className="shrink-0 text-ink-muted" />
    </Link>
  );
}
