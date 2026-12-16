import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { SEED_PHOTOS_DIR, UPLOADS_DIR } from "../paths";
import { db, sqlite } from ".";
import {
  areaContents,
  challengeRuns,
  checkIns,
  collections,
  photoCollections,
  photos,
} from "./schema";
import {
  areaContentSeedData,
  checkInSeedData,
  collectionSeedData,
  photoCollectionSeedData,
  photoSeedData,
  runSeedData,
} from "./seed-data/demo-data";

function copySeedPhotos() {
  mkdirSync(UPLOADS_DIR, { recursive: true });
  const files = readdirSync(SEED_PHOTOS_DIR).filter((f) => !f.startsWith("."));
  for (const file of files) {
    copyFileSync(join(SEED_PHOTOS_DIR, file), join(UPLOADS_DIR, file));
  }
  return files.length;
}

function seedDevelopmentData() {
  db.transaction((tx) => {
    for (const photo of photoSeedData) {
      tx.insert(photos)
        .values(photo)
        .onConflictDoUpdate({
          target: photos.id,
          set: {
            areaId: sql`excluded.area_id`,
            title: sql`excluded.title`,
            summary: sql`excluded.summary`,
            description: sql`excluded.description`,
            image: sql`excluded.image`,
            takenAt: sql`excluded.taken_at`,
            createdAt: sql`excluded.created_at`,
            updatedAt: sql`excluded.updated_at`,
          },
        })
        .run();
    }

    for (const collection of collectionSeedData) {
      tx.insert(collections)
        .values(collection)
        .onConflictDoUpdate({
          target: collections.id,
          set: {
            areaId: sql`excluded.area_id`,
            name: sql`excluded.name`,
            coverPhotoId: sql`excluded.cover_photo_id`,
            createdAt: sql`excluded.created_at`,
            updatedAt: sql`excluded.updated_at`,
          },
        })
        .run();
    }

    /* area_contents.cover_photo_id FKs into photos, so this must run
       after the photo inserts above. */
    for (const areaContent of areaContentSeedData) {
      tx.insert(areaContents)
        .values(areaContent)
        .onConflictDoUpdate({
          target: areaContents.areaId,
          set: {
            coverPhotoId: sql`excluded.cover_photo_id`,
            description: sql`excluded.description`,
            createdAt: sql`excluded.created_at`,
            updatedAt: sql`excluded.updated_at`,
          },
        })
        .run();
    }

    for (const relation of photoCollectionSeedData) {
      tx.insert(photoCollections)
        .values(relation)
        .onConflictDoNothing()
        .run();
    }

    for (const run of runSeedData) {
      tx.insert(challengeRuns).values(run).onConflictDoNothing().run();
    }

    for (const checkIn of checkInSeedData) {
      tx.insert(checkIns).values(checkIn).onConflictDoNothing().run();
    }
  });
}

try {
  const copied = copySeedPhotos();
  seedDevelopmentData();

  console.log(`Copied ${copied} seed photos into uploads.`);
  console.log(`Seeded ${areaContentSeedData.length} area contents.`);
  console.log(`Seeded ${photoSeedData.length} photos.`);
  console.log(`Seeded ${collectionSeedData.length} collections.`);
  console.log(`Seeded ${photoCollectionSeedData.length} photo collections.`);
  console.log(`Seeded ${runSeedData.length} challenge runs.`);
  console.log(`Seeded ${checkInSeedData.length} check-ins.`);
} finally {
  sqlite.close();
}
