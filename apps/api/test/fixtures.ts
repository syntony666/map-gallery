import type { ChallengeCadence } from "@map-gallery/shared";
import { db } from "../src/db";
import {
  getChallengeEvent,
  getCheckpoint,
} from "../src/data/challenges";
import {
  areaContents,
  areas,
  challengeEvents,
  challengeRuns,
  checkIns,
  checkpoints,
  collections,
  photoCollections,
  photos,
} from "../src/db/schema";

const SEED_ISO = "2026-01-01T00:00:00.000Z";

/** Deletes every row; children go first so restrict FKs don't fire. */
export function wipeAll() {
  for (const table of [
    photoCollections,
    checkIns,
    collections,
    photos,
    challengeRuns,
    checkpoints,
    challengeEvents,
    areaContents,
    areas,
  ]) {
    db.delete(table).run();
  }
}

export function insertArea(id: string, name = `Area ${id}`) {
  db.insert(areas).values({ id, name }).run();
}

export function insertEvent(values: {
  id: string;
  areaId?: string | null;
  albumEnabled?: boolean;
  cadence?: ChallengeCadence;
  title?: string;
  timeZone?: string;
}) {
  db.insert(challengeEvents)
    .values({
      id: values.id,
      areaId: values.areaId ?? null,
      albumEnabled: values.albumEnabled ?? true,
      cadence: values.cadence ?? "monthly",
      title: values.title ?? values.id,
      timeZone: values.timeZone ?? "Asia/Taipei",
      createdAt: SEED_ISO,
      updatedAt: SEED_ISO,
    })
    .run();

  const event = getChallengeEvent(values.id);

  if (!event) {
    throw new Error(`failed to insert event ${values.id}`);
  }

  return event;
}

export function insertCheckpoint(values: {
  id: string;
  eventId: string;
  seq: number;
  name?: string;
  areaId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  radiusMeters?: number;
  maxAccuracyMeters?: number;
}) {
  db.insert(checkpoints)
    .values({
      id: values.id,
      eventId: values.eventId,
      seq: values.seq,
      name: values.name ?? values.id,
      areaId: values.areaId ?? null,
      latitude: values.latitude ?? null,
      longitude: values.longitude ?? null,
      ...(values.radiusMeters !== undefined
        ? { radiusMeters: values.radiusMeters }
        : {}),
      ...(values.maxAccuracyMeters !== undefined
        ? { maxAccuracyMeters: values.maxAccuracyMeters }
        : {}),
    })
    .run();

  const checkpoint = getCheckpoint(values.id);

  if (!checkpoint) {
    throw new Error(`failed to insert checkpoint ${values.id}`);
  }

  return checkpoint;
}
