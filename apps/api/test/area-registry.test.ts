import { readFileSync } from "node:fs";
import path from "node:path";
import { AREA_REGISTRY, areaSortKey } from "@map-gallery/shared";
import { describe, expect, it } from "vitest";
import { API_ROOT } from "../src/paths";

// Expected id→name pairs captured from the retired db/seed-data/areas.ts.
const EXPECTED_AREAS: Record<string, string> = {
  "keelung-city": "基隆市",
  "taipei-city": "臺北市",
  "new-taipei-city": "新北市",
  "taoyuan-city": "桃園市",
  "hsinchu-region": "新竹縣市",
  "miaoli-county": "苗栗縣",
  "taichung-city": "臺中市",
  "changhua-county": "彰化縣",
  "nantou-county": "南投縣",
  "yunlin-county": "雲林縣",
  "chiayi-region": "嘉義縣市",
  "tainan-city": "臺南市",
  "kaohsiung-city": "高雄市",
  "pingtung-county": "屏東縣",
  "yilan-county": "宜蘭縣",
  "hualien-county": "花蓮縣",
  "taitung-county": "臺東縣",
};

describe("AREA_REGISTRY", () => {
  it("has an id→name pair for every former seed row", () => {
    expect(
      Object.fromEntries(AREA_REGISTRY.map((area) => [area.id, area.name])),
    ).toEqual(EXPECTED_AREAS);
  });

  it("matches the region ids drawn in taiwan-regions.svg", () => {
    const svgPath = path.resolve(
      API_ROOT,
      "../web/public/maps/taiwan-regions.svg",
    );
    const svg = readFileSync(svgPath, "utf8");
    const svgIds = [...svg.matchAll(/<g id="([^"]+)"/g)].map(
      (match) => match[1],
    );

    expect(new Set(svgIds)).toEqual(
      new Set(AREA_REGISTRY.map((area) => area.id)),
    );
  });
});

describe("areaSortKey", () => {
  it("orders by registry position, unknown ids last", () => {
    expect(areaSortKey("keelung-city")).toBe(0);
    expect(areaSortKey("taitung-county")).toBe(AREA_REGISTRY.length - 1);
    expect(areaSortKey("penghu")).toBe(AREA_REGISTRY.length);
  });
});
