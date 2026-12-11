import { SITE_NAME } from "@map-gallery/shared";
import { useEffect, useState } from "react";
import { ChallengeFlagButton } from "../components/challenge/ChallengeEntries";
import { Icon } from "../components/common/Icon";
import { ReadonlyToggle } from "../components/common/ReadonlyToggle";
import { ThemeToggle } from "../components/common/ThemeToggle";
import {
  AllRegionsButton,
  AllRegionsOverlay,
} from "../components/map/AllRegionsMenu";
import { DistrictBottomBar } from "../components/map/DistrictBottomBar";
import { DistrictPanel } from "../components/map/DistrictPanel";
import { TaiwanMap } from "../components/map/TaiwanMap";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useMapPageController } from "../hooks/useMapPageController";

export function HomePage() {
  const { areas, areasError, selectedArea, selectArea, photos } =
    useMapPageController();
  const [regionsOpen, setRegionsOpen] = useState(false);

  useDocumentTitle(null);

  // iOS Safari tints the status bar and overscroll areas with the root
  // background — paint it sea colored while this page is mounted.
  useEffect(() => {
    const prev = document.body.style.backgroundColor;
    const sea = getComputedStyle(document.documentElement)
      .getPropertyValue("--map-sea")
      .trim();
    document.body.style.backgroundColor = sea || "#9ecdda";
    return () => {
      document.body.style.backgroundColor = prev;
    };
  }, []);

  return (
    <main className="map-page">
      <h1 className="sr-only">{SITE_NAME}</h1>
      <div className="relative h-full">
        <TaiwanMap
          areas={areas}
          selectedAreaId={selectedArea?.id ?? null}
          onSelectArea={selectArea}
        />
        <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
          <ChallengeFlagButton />
          <ThemeToggle
            raised
            size="md"
            className="size-9 justify-center rounded-full!"
          />
          <a
            href="/intro"
            title="寶島地標回憶錄"
            aria-label="開啟展場說明頁"
            className="inline-flex size-9 items-center justify-center rounded-full
              bg-surface text-ink shadow transition-colors hover:bg-page"
          >
            <Icon name="bi-book" />
          </a>
        </div>
        <DistrictPanel
          area={selectedArea}
          areas={areas}
          photos={photos}
          onSelect={selectArea}
          action={<ReadonlyToggle label raised translucent size="md" />}
        />
        <DistrictBottomBar
          area={selectedArea}
          onClose={() => selectArea(null)}
          collapsed={regionsOpen}
          actions={<AllRegionsButton onClick={() => setRegionsOpen(true)} />}
          hintActions={<ReadonlyToggle translucent label />}
          overlay={
            <AllRegionsOverlay
              areas={areas}
              selectedAreaId={selectedArea?.id ?? null}
              onSelect={selectArea}
              open={regionsOpen}
              onClose={() => setRegionsOpen(false)}
            />
          }
        />
        {areasError && (
          <div
            role="alert"
            className="pointer-events-none absolute left-4 top-16 z-10 glass rounded px-3 py-2 text-sm text-danger shadow-lg"
          >
            {areasError}
          </div>
        )}
      </div>
    </main>
  );
}
