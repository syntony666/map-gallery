import { existsSync } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, like, notInArray } from "drizzle-orm";
import {
  formatCheckpointSeq,
  isChallengeAlbumName,
  UPLOADS_PREFIX,
} from "@map-gallery/shared";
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
import { DEMO_PHOTOS_DIR, UPLOADS_DIR } from "../paths";
import { removeUploadedImage, uploadFilePath } from "../uploads-store";

const DEMO_TOKEN_PREFIX = "demo-";

// Filename stems tried in order per checkpoint; {checkpointId} and {seq}
// (2-digit) are substituted.
const DEMO_PHOTO_STEMS: Record<string, string[]> = {
  "taipei-riverside-bike-tour": ["{checkpointId}", "{seq}"],
  "taiwan-lighthouse-tour": ["{checkpointId}", "lh-cp{seq}"],
};
const DEFAULT_STEMS = ["{checkpointId}", "{seq}"];
const DEMO_PHOTO_EXTENSIONS = [".webp", ".jpg", ".jpeg", ".png"];

/** First existing demo photo for a checkpoint, or null when none is staged. */
export function findDemoPhoto(
  photosDir: string,
  eventId: string,
  checkpoint: { id: string; seq: number },
): string | null {
  const stems = DEMO_PHOTO_STEMS[eventId] ?? DEFAULT_STEMS;
  const seq = formatCheckpointSeq(checkpoint.seq);

  for (const stem of stems) {
    const base = stem
      .replaceAll("{checkpointId}", checkpoint.id)
      .replaceAll("{seq}", seq);

    for (const extension of DEMO_PHOTO_EXTENSIONS) {
      const candidate = path.join(photosDir, `${base}${extension}`);

      if (existsSync(candidate)) {
        return candidate;
      }
    }
  }

  return null;
}

export type DemoSeedReport = {
  eventId: string;
  stamped: number;
  total: number;
  removed: number;
  skipped: { checkpointId: string; reason: string }[];
  /** Name of the checkpoint deliberately left unstamped. */
  leftOpen?: string;
};

/** Wipes this event's `demo-` check-ins, their photos/files, and leftovers. */
export async function wipeDemo(eventId: string): Promise<number> {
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

  // Scoped to this event's runs — a bare token-prefix delete would wipe
  // demo check-ins belonging to other events processed in the same run.
  await db
    .delete(checkIns)
    .where(
      and(
        like(checkIns.clientToken, `${DEMO_TOKEN_PREFIX}%`),
        inArray(
          checkIns.runId,
          db
            .select({ id: challengeRuns.id })
            .from(challengeRuns)
            .where(eq(challengeRuns.eventId, eventId)),
        ),
      ),
    );

  for (const photoId of photoIds) {
    const row = db
      .select({ image: photos.image })
      .from(photos)
      .where(eq(photos.id, photoId))
      .get();

    await db.delete(photos).where(eq(photos.id, photoId));

    if (row) {
      await removeUploadedImage(row.image);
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

  // Only this event's own check-in albums go away, and only once empty —
  // another event's empty album is left alone.
  const event = getChallengeEvent(eventId);
  const holding = db
    .select({ id: photoCollections.collectionId })
    .from(photoCollections);
  const emptyCollections = db
    .select({ id: collections.id, name: collections.name })
    .from(collections)
    .where(notInArray(collections.id, holding))
    .all();
  const albumIds = emptyCollections
    .filter((row) => event && isChallengeAlbumName(row.name, event.title))
    .map((row) => row.id);

  if (albumIds.length > 0) {
    await db.delete(collections).where(inArray(collections.id, albumIds));
  }

  return staleCheckIns.length;
}

export async function seedDemo(options: {
  eventIds: string[];
  complete: boolean;
  now?: Date;
  photosDir?: string;
}): Promise<DemoSeedReport[]> {
  const photosDir = options.photosDir ?? DEMO_PHOTOS_DIR;
  const now = options.now ?? new Date();
  const reports: DemoSeedReport[] = [];

  await mkdir(UPLOADS_DIR, { recursive: true });

  for (const eventId of options.eventIds) {
    const event = getChallengeEvent(eventId);

    if (!event) {
      console.warn(`Skipped ${eventId}: not seeded.`);
      continue;
    }

    const removed = await wipeDemo(event.id);
    const eventCheckpoints = getEventCheckpoints(event.id);
    // Unless --complete is passed, the highest-sequence checkpoint stays
    // open for a live check-in.
    const targets = options.complete
      ? eventCheckpoints
      : eventCheckpoints.slice(0, -1);
    const report: DemoSeedReport = {
      eventId: event.id,
      stamped: 0,
      total: eventCheckpoints.length,
      removed,
      skipped: [],
      ...(options.complete
        ? {}
        : { leftOpen: eventCheckpoints.at(-1)?.name }),
    };

    for (const [index, checkpoint] of targets.entries()) {
      const source = findDemoPhoto(photosDir, event.id, checkpoint);

      if (!source) {
        report.skipped.push({
          checkpointId: checkpoint.id,
          reason: "NO_DEMO_PHOTO",
        });
        continue;
      }

      const image = `${UPLOADS_PREFIX}demo-${checkpoint.id}${path.extname(source)}`;

      await copyFile(source, uploadFilePath(image));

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
        report.stamped += 1;
      } else {
        await removeUploadedImage(image);
        report.skipped.push({
          checkpointId: checkpoint.id,
          reason: result.code,
        });
      }
    }

    reports.push(report);
  }

  return reports;
}
