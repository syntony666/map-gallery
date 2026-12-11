import { and, asc, eq } from "drizzle-orm";
import { db } from "../db";
import { challengeRuns } from "../db/schema";
import { countRows } from "./query";

export type ChallengeRunRow = typeof challengeRuns.$inferSelect;

export function getRunsForMonth(eventId: string, monthKey: string) {
  return db
    .select()
    .from(challengeRuns)
    .where(
      and(
        eq(challengeRuns.eventId, eventId),
        eq(challengeRuns.monthKey, monthKey),
      ),
    )
    .orderBy(asc(challengeRuns.startedAt))
    .all();
}

/** Open-cadence events keep one running log across months. */
export function getAllRuns(eventId: string) {
  return db
    .select()
    .from(challengeRuns)
    .where(eq(challengeRuns.eventId, eventId))
    .orderBy(asc(challengeRuns.startedAt))
    .all();
}

export function getActiveRun(eventId: string) {
  return db
    .select()
    .from(challengeRuns)
    .where(
      and(
        eq(challengeRuns.eventId, eventId),
        eq(challengeRuns.status, "active"),
      ),
    )
    .get();
}

export function getCompletedMonthRun(eventId: string, monthKey: string) {
  return db
    .select()
    .from(challengeRuns)
    .where(
      and(
        eq(challengeRuns.eventId, eventId),
        eq(challengeRuns.monthKey, monthKey),
        eq(challengeRuns.status, "completed"),
      ),
    )
    .get();
}

export function getCompletedRun(eventId: string) {
  return db
    .select()
    .from(challengeRuns)
    .where(
      and(
        eq(challengeRuns.eventId, eventId),
        eq(challengeRuns.status, "completed"),
      ),
    )
    .get();
}

export function getRunById(runId: string) {
  return db
    .select()
    .from(challengeRuns)
    .where(eq(challengeRuns.id, runId))
    .get();
}

export function countMonthRuns(eventId: string, monthKey: string): number {
  return countRows(
    challengeRuns,
    and(
      eq(challengeRuns.eventId, eventId),
      eq(challengeRuns.monthKey, monthKey),
    ),
  );
}

export function countEventRuns(eventId: string): number {
  return countRows(challengeRuns, eq(challengeRuns.eventId, eventId));
}
