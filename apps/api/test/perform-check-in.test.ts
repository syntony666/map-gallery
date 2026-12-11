import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { performCheckIn } from "../src/data/challenges";
import { db } from "../src/db";
import {
  challengeRuns,
  checkIns,
  collections,
  photoCollections,
  photos,
} from "../src/db/schema";
import {
  insertArea,
  insertCheckpoint,
  insertEvent,
  wipeAll,
} from "./fixtures";

const NOW1 = new Date("2026-03-31T10:00:00.000Z"); // local 2026-03-31 18:00

function seedMonthlyEvent() {
  insertArea("test-area-a");
  const event = insertEvent({
    id: "test-monthly",
    areaId: "test-area-a",
    albumEnabled: true,
    title: "測試月挑戰",
  });
  const cp1 = insertCheckpoint({
    id: "test-cp1",
    eventId: event.id,
    seq: 1,
    name: "第一站",
    latitude: 25.0,
    longitude: 121.0,
  });
  const cp2 = insertCheckpoint({
    id: "test-cp2",
    eventId: event.id,
    seq: 2,
    name: "第二站",
    latitude: 25.001,
    longitude: 121.0,
  });

  return { event, cp1, cp2 };
}

function checkInAt(
  event: ReturnType<typeof insertEvent>,
  checkpoint: ReturnType<typeof insertCheckpoint>,
  now: Date,
  clientToken: string,
) {
  return performCheckIn({
    event,
    checkpoint,
    image: `/uploads/${clientToken}.jpg`,
    distanceMeters: 10,
    accuracyMeters: 5,
    clientToken,
    now,
  });
}

beforeEach(wipeAll);

describe("performCheckIn", () => {
  it("creates an active run, a photo in the event area, and a打卡 album", () => {
    const { event, cp1 } = seedMonthlyEvent();

    const result = checkInAt(event, cp1, NOW1, "tok-1");

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.completed).toBe(false);
    expect(result.photoAreaId).toBe("test-area-a");
    expect(result.run.attemptNo).toBe(1);
    expect(result.run.status).toBe("active");
    expect(result.run.monthKey).toBe("2026-03");
    expect(result.run.challengeDate).toBe("2026-03-31");
    expect(result.run.deadlineAt).toBe("2026-03-31T16:00:00.000Z");

    const photo = db
      .select()
      .from(photos)
      .where(eq(photos.id, result.checkIn.photoId ?? ""))
      .get();
    expect(photo?.areaId).toBe("test-area-a");
    expect(photo?.title).toBe("第一站");
    expect(photo?.image).toBe("/uploads/tok-1.jpg");

    const album = db
      .select()
      .from(collections)
      .where(eq(collections.areaId, "test-area-a"))
      .get();
    expect(album?.name).toBe("03.31測試月挑戰打卡");
    expect(album?.coverPhotoId).toBe(result.checkIn.photoId);

    const link = db
      .select()
      .from(photoCollections)
      .where(eq(photoCollections.photoId, result.checkIn.photoId ?? ""))
      .get();
    expect(link?.collectionId).toBe(album?.id);
  });

  it("rejects stamping the same checkpoint twice in a run", () => {
    const { event, cp1 } = seedMonthlyEvent();

    checkInAt(event, cp1, NOW1, "tok-1");
    const again = checkInAt(event, cp1, new Date("2026-03-31T11:00:00.000Z"), "tok-2");

    expect(again).toEqual({ ok: false, code: "ALREADY_CHECKED_IN" });
  });

  it("completes the run on the last checkpoint and closes the month", () => {
    const { event, cp1, cp2 } = seedMonthlyEvent();

    checkInAt(event, cp1, NOW1, "tok-1");
    const last = checkInAt(event, cp2, new Date("2026-03-31T11:00:00.000Z"), "tok-2");

    expect(last.ok).toBe(true);
    if (!last.ok) return;
    expect(last.completed).toBe(true);
    expect(last.run.status).toBe("completed");

    // Still 2026-03-31 in Taipei — the month stays closed.
    const later = checkInAt(event, cp1, new Date("2026-03-31T15:30:00.000Z"), "tok-3");
    expect(later).toEqual({ ok: false, code: "MONTH_COMPLETED" });
  });

  it("expires an active run past its deadline and starts attempt 2", () => {
    const { event, cp1 } = seedMonthlyEvent();

    const first = checkInAt(event, cp1, new Date("2026-03-15T10:00:00.000Z"), "tok-1");
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    // Local 2026-03-16 01:00 — past run 1's 16:00Z deadline, same month.
    const retry = checkInAt(event, cp1, new Date("2026-03-15T17:00:00.000Z"), "tok-2");

    expect(retry.ok).toBe(true);
    if (!retry.ok) return;
    expect(retry.run.id).not.toBe(first.run.id);
    expect(retry.run.attemptNo).toBe(2);
    expect(retry.run.challengeDate).toBe("2026-03-16");
    expect(retry.run.deadlineAt).toBe("2026-03-16T16:00:00.000Z");

    const stale = db
      .select()
      .from(challengeRuns)
      .where(eq(challengeRuns.id, first.run.id))
      .get();
    expect(stale?.status).toBe("expired");
  });

  it("creates no album when the event has albumEnabled off", () => {
    insertArea("test-area-a");
    const event = insertEvent({
      id: "test-no-album",
      areaId: "test-area-a",
      albumEnabled: false,
    });
    const cp1 = insertCheckpoint({ id: "test-cp1", eventId: event.id, seq: 1 });

    const result = checkInAt(event, cp1, NOW1, "tok-1");

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(db.select().from(collections).all()).toHaveLength(0);
    expect(
      db
        .select()
        .from(photoCollections)
        .where(eq(photoCollections.photoId, result.checkIn.photoId ?? ""))
        .all(),
    ).toHaveLength(0);
  });

  it("keeps an open-cadence run open across months and counts attempts globally", () => {
    insertArea("test-area-a");
    insertArea("test-area-b");
    const event = insertEvent({
      id: "test-open",
      areaId: null,
      cadence: "open",
    });
    const cp1 = insertCheckpoint({
      id: "test-cp1",
      eventId: event.id,
      seq: 1,
      areaId: "test-area-a",
    });
    const cp2 = insertCheckpoint({
      id: "test-cp2",
      eventId: event.id,
      seq: 2,
      areaId: "test-area-b",
    });

    // A dead January attempt exists — attempts number across the whole log.
    db.insert(challengeRuns)
      .values({
        id: "old-run",
        eventId: event.id,
        monthKey: "2026-01",
        challengeDate: "2026-01-10",
        attemptNo: 1,
        startedAt: "2026-01-10T00:00:00.000Z",
        deadlineAt: "9999-12-31T23:59:59.999Z",
        status: "expired",
        rulesVersion: 1,
        createdAt: "2026-01-10T00:00:00.000Z",
        updatedAt: "2026-01-10T00:00:00.000Z",
      })
      .run();

    const first = checkInAt(event, cp1, NOW1, "tok-1");

    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.run.attemptNo).toBe(2);
    expect(first.run.status).toBe("active");
    expect(first.run.deadlineAt).toBe("9999-12-31T23:59:59.999Z");
    expect(first.photoAreaId).toBe("test-area-a");

    const last = checkInAt(event, cp2, new Date("2026-03-31T11:00:00.000Z"), "tok-2");
    expect(last.ok).toBe(true);
    if (!last.ok) return;
    expect(last.completed).toBe(true);
    expect(last.run.id).toBe(first.run.id);
    expect(last.photoAreaId).toBe("test-area-b");

    // Months later the tour still reads as completed, not a fresh month.
    const later = checkInAt(event, cp1, new Date("2026-05-01T02:00:00.000Z"), "tok-3");
    expect(later).toEqual({ ok: false, code: "MONTH_COMPLETED" });
  });

  it("fails with NO_AREA when neither checkpoint nor event has an area", () => {
    const event = insertEvent({ id: "test-no-area", areaId: null });
    const cp1 = insertCheckpoint({ id: "test-cp1", eventId: event.id, seq: 1 });

    const result = checkInAt(event, cp1, NOW1, "tok-1");

    expect(result).toEqual({ ok: false, code: "NO_AREA" });
    expect(db.select().from(challengeRuns).all()).toHaveLength(0);
    expect(db.select().from(checkIns).all()).toHaveLength(0);
  });
});
