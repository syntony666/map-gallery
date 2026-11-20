import { Link } from "react-router";
import {
  CHALLENGE_AREA_ID,
  CHALLENGE_AREA_IDS,
} from "../../utils/challenge";
import { Button } from "../common/Button";
import { Icon } from "../common/Icon";

/** Album-page card copy per area — one event per area today. */
const ENTRY_CARD_COPY: Record<string, { title: string; subtitle: string }> = {
  "taipei-city": {
    title: "當地挑戰・臺北環騎",
    subtitle: "沿著河濱集滿 11 個章，留下這個月的騎行紀錄",
  },
  "new-taipei-city": {
    title: "當地挑戰・新店瑠公散步",
    subtitle: "走到瑠公公園拍張照，留下這個月的散步紀錄",
  },
};

/** Home-map capsule entry — top-right, left of the district panel on lg. */
export function ChallengeFlagButton() {
  return (
    <Link
      to={`/area/${CHALLENGE_AREA_ID}/challenges`}
      className="absolute right-4 top-4 z-10 flex items-center gap-1.5 rounded-full
        bg-amber-200/95 px-4 py-2 text-sm font-semibold text-amber-950 shadow-lg
        transition hover:bg-amber-300 lg:right-[22.5rem]"
    >
      <Icon name="bi-flag-fill" />
      當地挑戰
    </Link>
  );
}

/** Link-style button used inside district info cards. */
export function ChallengeLinkButton({ areaId }: { areaId: string }) {
  if (!CHALLENGE_AREA_IDS.has(areaId)) {
    return null;
  }

  return (
    <Button
      to={`/area/${areaId}/challenges`}
      label="當地挑戰"
      icon="bi-flag"
      className="w-fit"
    />
  );
}

/** Compact button for the bottom-bar cards where space is tight. */
export function ChallengeCompactButton({ areaId }: { areaId: string }) {
  if (!CHALLENGE_AREA_IDS.has(areaId)) {
    return null;
  }

  return (
    <Button
      translucent
      to={`/area/${areaId}/challenges`}
      label="挑戰"
      icon="bi-flag"
      className="shrink-0"
    />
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
        bg-amber-200 text-lg text-amber-900">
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
