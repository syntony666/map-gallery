import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { challengeAlbumName } from "@map-gallery/shared";
import { performCheckIn } from "../src/data/challenges";
import { db } from "../src/db";
import { findDemoPhoto, seedDemo, wipeDemo } from "../src/db/demo-seed";
import {
  challengeRuns,
  checkIns,
  collections,
  photoCollections,
  photos,
} from "../src/db/schema";
import { UPLOADS_DIR } from "../src/paths";
import {
  insertArea,
  insertCheckpoint,
  insertEvent,
  wipeAll,
} from "./fixtures";

const NOW = new Date("2026-03-15T10:00:00.000Z");

type EventRow = ReturnType<typeof insertEvent>;
type CheckpointRow = ReturnType<typeof insertCheckpoint>;

function stamp(
  event: EventRow,
  checkpoint: CheckpointRow,
  clientToken: string,
  image: string,
) {
  const result = performCheckIn({
    event,
    checkpoint,
    image,
    distanceMeters: 10,
    accuracyMeters: 5,
    clientToken,
    now: NOW,
  });

  if (!result.ok) {
    throw new Error(`stamp failed: ${result.code}`);
  }

  return result;
}

beforeEach(wipeAll);

describe("wipeDemo", () => {
  it("removes only its own event's demo check-ins and files", async () => {
    insertArea("test-area-a");
    insertArea("test-area-b");

    const eventA = insertEvent({ id: "test-event-a", areaId: "test-area-a" });
    const aCp1 = insertCheckpoint({ id: "a-cp1", eventId: eventA.id, seq: 1 });
    const aCp2 = insertCheckpoint({ id: "a-cp2", eventId: eventA.id, seq: 2 });
    const eventB = insertEvent({ id: "test-event-b", areaId: "test-area-b" });
    const bCp1 = insertCheckpoint({ id: "b-cp1", eventId: eventB.id, seq: 1 });

    const demoA = stamp(eventA, aCp1, "demo-a-cp1", "/uploads/demo-a-cp1.jpg");
    const liveA = stamp(eventA, aCp2, "live-a", "/uploads/live-a.jpg");
    const demoB = stamp(eventB, bCp1, "demo-b-cp1", "/uploads/demo-b-cp1.jpg");

    await mkdir(UPLOADS_DIR, { recursive: true });
    for (const name of ["demo-a-cp1.jpg", "demo-b-cp1.jpg", "live-a.jpg"]) {
      await writeFile(path.join(UPLOADS_DIR, name), "x");
    }

    const removed = await wipeDemo(eventA.id);

    expect(removed).toBe(1);

    // Event B is untouched — its check-in, photo, album link and file stay.
    expect(
      db.select().from(checkIns).where(eq(checkIns.id, demoB.checkIn.id)).all(),
    ).toHaveLength(1);
    expect(
      db.select().from(photos).where(eq(photos.id, demoB.checkIn.photoId ?? "")).all(),
    ).toHaveLength(1);
    expect(
      db
        .select()
        .from(photoCollections)
        .where(eq(photoCollections.photoId, demoB.checkIn.photoId ?? ""))
        .all(),
    ).toHaveLength(1);
    expect(existsSync(path.join(UPLOADS_DIR, "demo-b-cp1.jpg"))).toBe(true);

    // Event A's demo stamp is gone — row, photo and upload file.
    expect(
      db.select().from(checkIns).where(eq(checkIns.id, demoA.checkIn.id)).all(),
    ).toHaveLength(0);
    expect(
      db.select().from(photos).where(eq(photos.id, demoA.checkIn.photoId ?? "")).all(),
    ).toHaveLength(0);
    expect(existsSync(path.join(UPLOADS_DIR, "demo-a-cp1.jpg"))).toBe(false);

    // Live check-ins on the wiped event survive, keeping the run alive.
    expect(
      db.select().from(checkIns).where(eq(checkIns.id, liveA.checkIn.id)).all(),
    ).toHaveLength(1);
    expect(
      db.select().from(photos).where(eq(photos.id, liveA.checkIn.photoId ?? "")).all(),
    ).toHaveLength(1);
    expect(existsSync(path.join(UPLOADS_DIR, "live-a.jpg"))).toBe(true);
  });

  it("drops only this event's empty check-in albums", async () => {
    insertArea("test-area-a");
    insertArea("test-area-b");
    const eventA = insertEvent({
      id: "test-event-a",
      areaId: "test-area-a",
      title: "活動甲",
    });
    const eventB = insertEvent({
      id: "test-event-b",
      areaId: "test-area-b",
      title: "活動乙",
    });

    const iso = "2026-03-15T10:00:00.000Z";
    const insertCollection = (id: string, areaId: string, name: string) =>
      db
        .insert(collections)
        .values({ id, areaId, name, createdAt: iso, updatedAt: iso })
        .run();

    // A's own empty打卡 album, B's打卡 album, and a plain collection.
    insertCollection("album-a", "test-area-a", challengeAlbumName(eventA.title, "2026-03-15"));
    insertCollection("album-b", "test-area-b", challengeAlbumName(eventB.title, "2026-03-15"));
    insertCollection("plain-b", "test-area-b", "隨手冊");

    await wipeDemo(eventA.id);

    const remaining = db
      .select({ id: collections.id })
      .from(collections)
      .all()
      .map((row) => row.id)
      .sort();
    expect(remaining).toEqual(["album-b", "plain-b"]);
  });
});

describe("findDemoPhoto", () => {
  function staged(...names: string[]) {
    const dir = mkdtempSync(path.join(os.tmpdir(), "demo-photos-"));

    for (const name of names) {
      writeFileSync(path.join(dir, name), "x");
    }

    return dir;
  }

  const checkpoint = { id: "tpe-bike-cp08", seq: 8 };

  it("prefers the {checkpointId} stem over {seq}", () => {
    const dir = staged("tpe-bike-cp08.jpg", "08.webp");

    expect(
      findDemoPhoto(dir, "taipei-riverside-bike-tour", checkpoint),
    ).toBe(path.join(dir, "tpe-bike-cp08.jpg"));
  });

  it("falls back to the 2-digit {seq} stem", () => {
    const dir = staged("08.webp");

    expect(
      findDemoPhoto(dir, "taipei-riverside-bike-tour", checkpoint),
    ).toBe(path.join(dir, "08.webp"));
  });

  it("uses the event's custom stem list", () => {
    const dir = staged("lh-cp02.jpg");

    expect(
      findDemoPhoto(dir, "taiwan-lighthouse-tour", {
        id: "tw-lh-cp02",
        seq: 2,
      }),
    ).toBe(path.join(dir, "lh-cp02.jpg"));
  });

  it("returns null when no stem/extension combination exists", () => {
    const dir = staged("unrelated.png");

    expect(findDemoPhoto(dir, "other-event", checkpoint)).toBeNull();
  });
});

describe("seedDemo", () => {
  async function stagedDir(...names: string[]) {
    const dir = mkdtempSync(path.join(os.tmpdir(), "demo-photos-"));

    for (const name of names) {
      await writeFile(path.join(dir, name), "x");
    }

    return dir;
  }

  function seedEvent() {
    insertArea("test-area-a");
    const event = insertEvent({ id: "test-demo", areaId: "test-area-a" });
    insertCheckpoint({ id: "cp-1", eventId: event.id, seq: 1, name: "第一站" });
    insertCheckpoint({
      id: "cp-2",
      eventId: event.id,
      seq: 2,
      name: "最後一站",
    });
    return event;
  }

  it("completes the run when --complete stamps every checkpoint", async () => {
    const event = seedEvent();
    const dir = await stagedDir("cp-1.webp", "cp-2.webp");

    const [report] = await seedDemo({
      eventIds: [event.id],
      complete: true,
      now: NOW,
      photosDir: dir,
    });

    expect(report.stamped).toBe(2);
    expect(report.total).toBe(2);
    expect(report.skipped).toEqual([]);
    expect(report.leftOpen).toBeUndefined();

    const run = db.select().from(challengeRuns).get();
    expect(run?.status).toBe("completed");
  });

  it("leaves the last checkpoint open without --complete", async () => {
    const event = seedEvent();
    const dir = await stagedDir("cp-1.webp", "cp-2.webp");

    const [report] = await seedDemo({
      eventIds: [event.id],
      complete: false,
      now: NOW,
      photosDir: dir,
    });

    expect(report.stamped).toBe(1);
    expect(report.total).toBe(2);
    expect(report.leftOpen).toBe("最後一站");

    const run = db.select().from(challengeRuns).get();
    expect(run?.status).toBe("active");
    expect(db.select().from(checkIns).all()).toHaveLength(1);
  });

  it("records NO_DEMO_PHOTO skips instead of crashing", async () => {
    const event = seedEvent();
    const dir = await stagedDir("cp-1.webp");

    const [report] = await seedDemo({
      eventIds: [event.id],
      complete: true,
      now: NOW,
      photosDir: dir,
    });

    expect(report.stamped).toBe(1);
    expect(report.skipped).toEqual([
      { checkpointId: "cp-2", reason: "NO_DEMO_PHOTO" },
    ]);
  });
});
