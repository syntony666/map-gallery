import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../db";
import {
  areas,
  challengeEvents,
  challengeRuns,
  checkIns,
  checkpoints,
  photos,
} from "../db/schema";

export type ChallengeEventRow = typeof challengeEvents.$inferSelect;
export type ChallengeRunRow = typeof challengeRuns.$inferSelect;
export type CheckpointRow = typeof checkpoints.$inferSelect;
export type CheckInRow = typeof checkIns.$inferSelect;

export function listChallengeEventsByArea(areaId: string) {
  const events = db
    .select()
    .from(challengeEvents)
    .where(eq(challengeEvents.areaId, areaId))
    .orderBy(asc(challengeEvents.title))
    .all();

  if (events.length === 0) {
    return [];
  }

  const counts = db
    .select({
      eventId: checkpoints.eventId,
      count: sql<number>`count(*)`,
    })
    .from(checkpoints)
    .groupBy(checkpoints.eventId)
    .all();

  const countByEvent = new Map(
    counts.map((row) => [row.eventId, row.count]),
  );

  return events.map((event) => ({
    ...event,
    checkpointCount: countByEvent.get(event.id) ?? 0,
  }));
}

export function listAllChallengeEvents() {
  const events = db
    .select({ event: challengeEvents, areaName: areas.name })
    .from(challengeEvents)
    .innerJoin(areas, eq(challengeEvents.areaId, areas.id))
    .orderBy(asc(challengeEvents.areaId), asc(challengeEvents.title))
    .all();

  const counts = db
    .select({
      eventId: checkpoints.eventId,
      count: sql<number>`count(*)`,
    })
    .from(checkpoints)
    .groupBy(checkpoints.eventId)
    .all();

  const countByEvent = new Map(
    counts.map((row) => [row.eventId, row.count]),
  );

  return events.map(({ event, areaName }) => ({
    ...event,
    areaName,
    checkpointCount: countByEvent.get(event.id) ?? 0,
  }));
}

export function getChallengeEvent(eventId: string) {
  return db
    .select()
    .from(challengeEvents)
    .where(eq(challengeEvents.id, eventId))
    .get();
}

export function getEventCheckpoints(eventId: string) {
  return db
    .select()
    .from(checkpoints)
    .where(eq(checkpoints.eventId, eventId))
    .orderBy(asc(checkpoints.seq))
    .all();
}

export function getCheckpoint(checkpointId: string) {
  return db
    .select()
    .from(checkpoints)
    .where(eq(checkpoints.id, checkpointId))
    .get();
}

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

export function getRunById(runId: string) {
  return db
    .select()
    .from(challengeRuns)
    .where(eq(challengeRuns.id, runId))
    .get();
}

export function getCheckInByClientToken(clientToken: string) {
  return db
    .select({
      checkIn: checkIns,
      photo: { id: photos.id, image: photos.image },
    })
    .from(checkIns)
    .leftJoin(photos, eq(photos.id, checkIns.photoId))
    .where(eq(checkIns.clientToken, clientToken))
    .get();
}

export function getCheckInsWithPhotos(runIds: string[]) {
  if (runIds.length === 0) {
    return [];
  }

  return db
    .select({
      checkIn: checkIns,
      photo: { id: photos.id, image: photos.image },
    })
    .from(checkIns)
    .leftJoin(photos, eq(photos.id, checkIns.photoId))
    .where(inArray(checkIns.runId, runIds))
    .orderBy(asc(checkIns.acceptedAt))
    .all();
}

export function getStampCount(runId: string): number {
  return (
    db
      .select({ count: sql<number>`count(*)` })
      .from(checkIns)
      .where(eq(checkIns.runId, runId))
      .get()?.count ?? 0
  );
}

function countMonthRuns(eventId: string, monthKey: string): number {
  return (
    db
      .select({ count: sql<number>`count(*)` })
      .from(challengeRuns)
      .where(
        and(
          eq(challengeRuns.eventId, eventId),
          eq(challengeRuns.monthKey, monthKey),
        ),
      )
      .get()?.count ?? 0
  );
}

export type CheckInResult =
  | {
      ok: true;
      checkIn: CheckInRow;
      run: ChallengeRunRow;
      completed: boolean;
    }
  | { ok: false; code: "ALREADY_CHECKED_IN" | "MONTH_COMPLETED" };

export function performCheckIn(params: {
  event: ChallengeEventRow;
  checkpoint: CheckpointRow;
  image: string;
  distanceMeters: number;
  accuracyMeters: number;
  clientToken: string;
  now: Date;
  localDate: string;
  monthKey: string;
  deadlineAt: Date;
  checkpointTotal: number;
}): CheckInResult {
  const {
    event,
    checkpoint,
    image,
    distanceMeters,
    accuracyMeters,
    clientToken,
    now,
    localDate,
    monthKey,
    deadlineAt,
    checkpointTotal,
  } = params;
  const nowIso = now.toISOString();

  return db.transaction(() => {
    if (getCompletedMonthRun(event.id, monthKey)) {
      return { ok: false, code: "MONTH_COMPLETED" };
    }

    let run = getActiveRun(event.id);

    // A stored-active run past its Taipei deadline is lazily marked expired
    // here so the partial unique index frees the event's active slot.
    if (run && new Date(run.deadlineAt).getTime() <= now.getTime()) {
      db.update(challengeRuns)
        .set({ status: "expired", updatedAt: nowIso })
        .where(eq(challengeRuns.id, run.id))
        .run();
      run = undefined;
    }

    if (!run) {
      const newRun: ChallengeRunRow = {
        id: randomUUID(),
        eventId: event.id,
        monthKey,
        challengeDate: localDate,
        attemptNo: countMonthRuns(event.id, monthKey) + 1,
        startedAt: nowIso,
        deadlineAt: deadlineAt.toISOString(),
        status: "active",
        completedAt: null,
        rulesVersion: event.rulesVersion,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.insert(challengeRuns).values(newRun).run();
      run = newRun;
    }

    const duplicate = db
      .select({ id: checkIns.id })
      .from(checkIns)
      .where(
        and(
          eq(checkIns.runId, run.id),
          eq(checkIns.checkpointId, checkpoint.id),
        ),
      )
      .get();

    if (duplicate) {
      return { ok: false, code: "ALREADY_CHECKED_IN" };
    }

    const photoId = randomUUID();

    db.insert(photos)
      .values({
        id: photoId,
        areaId: event.areaId,
        title: checkpoint.name,
        summary: null,
        description: null,
        image,
        takenAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      .run();

    const checkIn: CheckInRow = {
      id: randomUUID(),
      runId: run.id,
      checkpointId: checkpoint.id,
      photoId,
      acceptedAt: nowIso,
      distanceMeters,
      accuracyMeters,
      clientToken,
    };

    db.insert(checkIns).values(checkIn).run();

    const completed = getStampCount(run.id) >= checkpointTotal;

    if (completed) {
      db.update(challengeRuns)
        .set({
          status: "completed",
          completedAt: nowIso,
          updatedAt: nowIso,
        })
        .where(eq(challengeRuns.id, run.id))
        .run();
      run = {
        ...run,
        status: "completed",
        completedAt: nowIso,
        updatedAt: nowIso,
      };
    }

    return { ok: true, checkIn, run, completed };
  });
}
