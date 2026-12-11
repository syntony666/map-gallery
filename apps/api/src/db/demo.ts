import { copyFile, mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { and, eq, like } from "drizzle-orm";
import { db, sqlite } from "./index";
import {
  challengeRuns,
  checkIns,
  collections,
  photoCollections,
  photos,
} from "./schema";
import {
  getChallengeEvent,
  getEventCheckpoints,
  performCheckIn,
} from "../data/challenges";

/**
 * Demo seed for the Taipei ride: stamps every checkpoint but the last one
 * so a live check-in can finish the challenge in front of an audience.
 * Re-runnable — rows created here carry `demo-` client tokens and are
 * wiped before each run; live check-ins on the same run are kept.
 */

const DEMO_EVENT_ID = "taipei-riverside-bike-tour";
const DEMO_TOKEN_PREFIX = "demo-";

const demoPhotosDir = path.resolve(import.meta.dirname, "../../demo-photos");
const uploadsDir = path.resolve(import.meta.dirname, "../../data/uploads");

async function wipePreviousDemo(eventId: string) {
  const staleCheckIns = db
    .select({ id: checkIns.id, photoId: checkIns.photoId })
    .from(checkIns)
    .innerJoin(challengeRuns, eq(challengeRuns.id, checkIns.runId))
    .where(
      and(
        eq(challengeRuns.eventId, eventId),
        like(checkIns.clientToken, `${DEMO_TOKEN_PREFIX}%`),
      ),
    )
    .all();

  const photoIds = staleCheckIns
    .map((row) => row.photoId)
    .filter((id): id is string => id !== null);

  for (const photoId of photoIds) {
    await db
      .delete(photoCollections)
      .where(eq(photoCollections.photoId, photoId));
  }

  await db
    .delete(checkIns)
    .where(like(checkIns.clientToken, `${DEMO_TOKEN_PREFIX}%`));

  for (const photoId of photoIds) {
    const row = db
      .select({ image: photos.image })
      .from(photos)
      .where(eq(photos.id, photoId))
      .get();

    await db.delete(photos).where(eq(photos.id, photoId));

    if (row?.image.startsWith("/uploads/")) {
      await unlink(path.join(uploadsDir, path.basename(row.image))).catch(
        () => {},
      );
    }
  }

  // Runs that only ever held demo check-ins go away with them; albums the
  // demo opened are dropped only once they hold no photo at all.
  await sqlite
    .prepare(
      `DELETE FROM challenge_runs
       WHERE event_id = ? AND id NOT IN (SELECT DISTINCT run_id FROM check_ins)`,
    )
    .run(eventId);

  await sqlite
    .prepare(
      `DELETE FROM collections
       WHERE name LIKE '%打卡' AND id NOT IN
         (SELECT DISTINCT collection_id FROM photo_collections)`,
    )
    .run();

  return staleCheckIns.length;
}

try {
  const event = getChallengeEvent(DEMO_EVENT_ID);

  if (!event) {
    throw new Error(`Demo event ${DEMO_EVENT_ID} is not seeded.`);
  }

  const removed = await wipePreviousDemo(event.id);
  const eventCheckpoints = getEventCheckpoints(event.id);
  // The highest-sequence checkpoint stays open for the live demo.
  const demoCheckpoints = eventCheckpoints.slice(0, -1);
  const now = new Date();
  let stamped = 0;

  await mkdir(uploadsDir, { recursive: true });

  for (const [index, checkpoint] of demoCheckpoints.entries()) {
    const source = path.join(
      demoPhotosDir,
      `${String(checkpoint.seq).padStart(2, "0")}.webp`,
    );
    const image = `/uploads/demo-${checkpoint.id}${path.extname(source)}`;

    await copyFile(source, path.join(uploadsDir, path.basename(image)));

    const result = performCheckIn({
      event,
      checkpoint,
      image,
      distanceMeters: 12 + index * 5,
      accuracyMeters: 6 + index,
      clientToken: `${DEMO_TOKEN_PREFIX}${checkpoint.id}`,
      now,
    });

    if (result.ok) {
      stamped += 1;
    } else {
      await unlink(path.join(uploadsDir, path.basename(image))).catch(() => {});
      console.warn(
        `Skipped ${checkpoint.id}: ${result.code} (a live check-in may already cover it).`,
      );
    }
  }

  console.log(
    `Demo ready: ${stamped}/${eventCheckpoints.length} checkpoints stamped ` +
      `(removed ${removed} previous demo check-ins), ` +
      `${eventCheckpoints.at(-1)?.name ?? "last checkpoint"} left open.`,
  );
} finally {
  sqlite.close();
}
