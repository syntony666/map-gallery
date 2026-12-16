import {
  challengeAlbumName,
  isChallengeAlbumName,
} from "@map-gallery/shared";
import { describe, expect, it } from "vitest";

describe("challengeAlbumName", () => {
  it("joins the MM.DD date and title with 打卡", () => {
    expect(challengeAlbumName("臺北環騎挑戰", "2026-12-07")).toBe(
      "12.07臺北環騎挑戰打卡",
    );
    expect(challengeAlbumName("臺北環騎挑戰", "2026-03-31")).toBe(
      "03.31臺北環騎挑戰打卡",
    );
  });
});

describe("isChallengeAlbumName", () => {
  const title = "臺北環騎挑戰";

  it("accepts a name produced by challengeAlbumName for the event", () => {
    expect(isChallengeAlbumName("12.07臺北環騎挑戰打卡", title)).toBe(true);
    expect(isChallengeAlbumName("01.01臺北環騎挑戰打卡", title)).toBe(true);
  });

  it("rejects a name built for another event", () => {
    expect(isChallengeAlbumName("12.07燈塔環島打卡", title)).toBe(false);
  });

  it("rejects malformed MM.DD prefixes", () => {
    expect(isChallengeAlbumName("1.07臺北環騎挑戰打卡", title)).toBe(false);
    expect(isChallengeAlbumName("ab.07臺北環騎挑戰打卡", title)).toBe(false);
    expect(isChallengeAlbumName("12-07臺北環騎挑戰打卡", title)).toBe(false);
    expect(isChallengeAlbumName("12.071臺北環騎挑戰打卡", title)).toBe(false);
  });

  it("rejects missing or extra trailing text", () => {
    expect(isChallengeAlbumName("12.07臺北環騎挑戰", title)).toBe(false);
    expect(isChallengeAlbumName("12.07臺北環騎挑戰打卡相簿", title)).toBe(false);
    expect(isChallengeAlbumName(" 12.07臺北環騎挑戰打卡", title)).toBe(false);
  });
});
