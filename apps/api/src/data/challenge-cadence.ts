import type { ChallengeCadence } from "@map-gallery/shared";
import { nextMidnightUtc } from "../challenge-time";
import {
  countEventRuns,
  countMonthRuns,
  getAllRuns,
  getCompletedMonthRun,
  getCompletedRun,
  getRunsForMonth,
  type ChallengeRunRow,
} from "./challenge-runs";

export type CadencePolicy = {
  /** Runs forming the current challenge period. */
  runsInScope(eventId: string, monthKey: string): ChallengeRunRow[];
  completedRun(eventId: string, monthKey: string): ChallengeRunRow | undefined;
  /** Runs already started in scope; the next attempt is this + 1. */
  attemptCount(eventId: string, monthKey: string): number;
  deadline(localDate: string, timeZone: string): Date;
  /** Month key a month page reports — open logs ignore the requested month. */
  reportedMonthKey(requested: string, current: string): string;
};

const POLICIES: Record<ChallengeCadence, CadencePolicy> = {
  monthly: {
    runsInScope: (eventId, monthKey) => getRunsForMonth(eventId, monthKey),
    // Monthly events reopen each month — only this month's completed run
    // blocks a new attempt.
    completedRun: (eventId, monthKey) =>
      getCompletedMonthRun(eventId, monthKey),
    attemptCount: (eventId, monthKey) => countMonthRuns(eventId, monthKey),
    deadline: (localDate, timeZone) => nextMidnightUtc(localDate, timeZone),
    reportedMonthKey: (requested) => requested,
  },
  open: {
    // Open events keep one running log across months — the whole log is the
    // current challenge's scope.
    runsInScope: (eventId) => getAllRuns(eventId),
    // An open event closes for good once the tour is completed.
    completedRun: (eventId) => getCompletedRun(eventId),
    // Attempts count across every month of the journey.
    attemptCount: (eventId) => countEventRuns(eventId),
    // Open runs are a slow journey with no same-day expiry — a far-future
    // deadline keeps deriveRunStatus "active" until the tour is completed.
    deadline: () => new Date("9999-12-31T23:59:59.999Z"),
    reportedMonthKey: (_requested, current) => current,
  },
};

export function cadencePolicy(cadence: ChallengeCadence): CadencePolicy {
  return POLICIES[cadence];
}
