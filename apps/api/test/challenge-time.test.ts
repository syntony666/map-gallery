import type { ChallengeMonthStatus } from "@map-gallery/shared";
import { localDateString, monthKeyOf } from "@map-gallery/shared";
import { describe, expect, it } from "vitest";
import {
  deriveRunStatus,
  monthStatusForRuns,
  nextMidnightUtc,
} from "../src/challenge-time";

describe("localDateString", () => {
  it("maps an instant to the zone's calendar date", () => {
    expect(
      localDateString(new Date("2026-03-31T15:59:59Z"), "Asia/Taipei"),
    ).toBe("2026-03-31");
    expect(
      localDateString(new Date("2026-03-31T16:00:00Z"), "Asia/Taipei"),
    ).toBe("2026-04-01");
  });
});

describe("monthKeyOf", () => {
  it("takes the YYYY-MM prefix", () => {
    expect(monthKeyOf("2026-04-01")).toBe("2026-04");
  });
});

describe("nextMidnightUtc", () => {
  it("returns the next local midnight as a UTC instant", () => {
    expect(nextMidnightUtc("2026-03-31", "Asia/Taipei").toISOString()).toBe(
      "2026-03-31T16:00:00.000Z",
    );
  });

  it("follows the zone's UTC offset across a DST boundary", () => {
    expect(
      nextMidnightUtc("2026-03-07", "America/New_York").toISOString(),
    ).toBe("2026-03-08T05:00:00.000Z");
    expect(
      nextMidnightUtc("2026-03-08", "America/New_York").toISOString(),
    ).toBe("2026-03-09T04:00:00.000Z");
  });
});

describe("deriveRunStatus", () => {
  const now = new Date("2026-03-15T12:00:00Z");

  it("passes terminal statuses through regardless of deadline", () => {
    expect(
      deriveRunStatus(
        { status: "completed", deadlineAt: "2026-03-20T00:00:00Z" },
        now,
      ),
    ).toBe("completed");
    expect(
      deriveRunStatus(
        { status: "expired", deadlineAt: "2026-03-20T00:00:00Z" },
        now,
      ),
    ).toBe("expired");
  });

  it("reports an active run past its deadline as expired", () => {
    expect(
      deriveRunStatus(
        { status: "active", deadlineAt: "2026-03-15T12:00:00Z" },
        now,
      ),
    ).toBe("expired");
    expect(
      deriveRunStatus(
        { status: "active", deadlineAt: "2026-03-15T11:59:59Z" },
        now,
      ),
    ).toBe("expired");
  });

  it("keeps an active run inside its deadline active", () => {
    expect(
      deriveRunStatus(
        { status: "active", deadlineAt: "2026-03-15T12:00:01Z" },
        now,
      ),
    ).toBe("active");
  });
});

describe("monthStatusForRuns", () => {
  const cases: {
    name: string;
    statuses: ("active" | "completed" | "expired")[];
    monthKey: string;
    currentMonthKey: string;
    expected: ChallengeMonthStatus;
  }[] = [
    {
      name: "future month is unavailable",
      statuses: [],
      monthKey: "2026-04",
      currentMonthKey: "2026-03",
      expected: "unavailable",
    },
    {
      name: "a completed run makes the month completed",
      statuses: ["expired", "completed"],
      monthKey: "2026-03",
      currentMonthKey: "2026-03",
      expected: "completed",
    },
    {
      name: "past month with runs but no completion is expired",
      statuses: ["expired"],
      monthKey: "2026-02",
      currentMonthKey: "2026-03",
      expected: "expired",
    },
    {
      name: "past month with no runs is not_joined",
      statuses: [],
      monthKey: "2026-02",
      currentMonthKey: "2026-03",
      expected: "not_joined",
    },
    {
      name: "current month with an active run is in_progress",
      statuses: ["expired", "active"],
      monthKey: "2026-03",
      currentMonthKey: "2026-03",
      expected: "in_progress",
    },
    {
      name: "current month with only dead runs is retry_ready",
      statuses: ["expired"],
      monthKey: "2026-03",
      currentMonthKey: "2026-03",
      expected: "retry_ready",
    },
    {
      name: "current month with no runs is not_started",
      statuses: [],
      monthKey: "2026-03",
      currentMonthKey: "2026-03",
      expected: "not_started",
    },
  ];

  it.each(cases)("$name", ({ statuses, monthKey, currentMonthKey, expected }) => {
    expect(monthStatusForRuns(statuses, monthKey, currentMonthKey)).toBe(
      expected,
    );
  });
});
