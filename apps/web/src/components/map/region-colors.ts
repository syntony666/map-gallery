import { AREA_REGISTRY, type AreaTint } from "@map-gallery/shared";

const COLOR: Record<AreaTint, string> = {
  yellow: "#FFD485",
  pink: "#F8B6DA",
  purple: "#9799FE",
};

// Base tint per map region. Colored regions show a light wash at rest and a
// deeper shade on hover/active; regions not listed stay transparent-to-white.
export const REGION_COLORS: Record<string, string> = Object.fromEntries(
  AREA_REGISTRY.map((area) => [area.id, COLOR[area.tint]]),
);
