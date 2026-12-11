export type AreaTint = "yellow" | "pink" | "purple";

/**
 * Map regions in picker order: west coast north→south, then east coast
 * north→south. Outlying islands have no map region and are not listed.
 */
export const AREA_REGISTRY = [
  { id: "keelung-city", name: "基隆市", tint: "pink" },
  { id: "taipei-city", name: "臺北市", tint: "yellow" },
  { id: "new-taipei-city", name: "新北市", tint: "purple" },
  { id: "taoyuan-city", name: "桃園市", tint: "pink" },
  { id: "hsinchu-region", name: "新竹縣市", tint: "yellow" },
  { id: "miaoli-county", name: "苗栗縣", tint: "purple" },
  { id: "taichung-city", name: "臺中市", tint: "yellow" },
  { id: "changhua-county", name: "彰化縣", tint: "pink" },
  { id: "nantou-county", name: "南投縣", tint: "pink" },
  { id: "yunlin-county", name: "雲林縣", tint: "yellow" },
  { id: "chiayi-region", name: "嘉義縣市", tint: "purple" },
  { id: "tainan-city", name: "臺南市", tint: "yellow" },
  { id: "kaohsiung-city", name: "高雄市", tint: "purple" },
  { id: "pingtung-county", name: "屏東縣", tint: "pink" },
  { id: "yilan-county", name: "宜蘭縣", tint: "pink" },
  { id: "hualien-county", name: "花蓮縣", tint: "purple" },
  { id: "taitung-county", name: "臺東縣", tint: "yellow" },
] as const satisfies readonly { id: string; name: string; tint: AreaTint }[];

export type AreaId = (typeof AREA_REGISTRY)[number]["id"];

export function areaSortKey(id: string): number {
  const index = AREA_REGISTRY.findIndex((area) => area.id === id);
  return index === -1 ? AREA_REGISTRY.length : index;
}
