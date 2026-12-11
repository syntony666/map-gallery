import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { performCheckIn } from "../src/data/challenges";
import { db } from "../src/db";
import { wipeDemo } from "../src/db/demo-seed";
import { checkIns, photoCollections, photos } from "../src/db/schema";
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
});
