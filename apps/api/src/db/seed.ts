import { AREA_REGISTRY } from "@map-gallery/shared";
import { and, inArray, notInArray, sql } from "drizzle-orm";
import { db, sqlite } from "./index";
import { areas, challengeEvents, checkpoints } from "./schema";
import {
  challengeEventSeedData,
  checkpointSeedData,
} from "./seed-data/challenges";

async function seedAreas() {
  for (const area of AREA_REGISTRY) {
    await db
      .insert(areas)
      .values({ id: area.id, name: area.name })
      .onConflictDoUpdate({
        target: areas.id,
        set: {
          name: sql`excluded.name`,
        },
      });
  }

  console.log(`Seeded ${AREA_REGISTRY.length} areas.`);
}

async function seedChallenges() {
  const now = new Date().toISOString();

  for (const event of challengeEventSeedData) {
    await db
      .insert(challengeEvents)
      .values({ ...event, createdAt: now, updatedAt: now })
      .onConflictDoUpdate({
        target: challengeEvents.id,
        set: {
          areaId: sql`excluded.area_id`,
          albumEnabled: sql`excluded.album_enabled`,
          cadence: sql`excluded.cadence`,
          sortOrder: sql`excluded.sort_order`,
          title: sql`excluded.title`,
          description: sql`excluded.description`,
          coverImage: sql`excluded.cover_image`,
          routeImage: sql`excluded.route_image`,
          routeTitle: sql`excluded.route_title`,
          refDistanceKm: sql`excluded.ref_distance_km`,
          rulesVersion: sql`excluded.rules_version`,
          timeZone: sql`excluded.time_zone`,
          disclaimer: sql`excluded.disclaimer`,
          rulesText: sql`excluded.rules_text`,
          updatedAt: now,
        },
      });
  }

  for (const checkpoint of checkpointSeedData) {
    await db
      .insert(checkpoints)
      .values(checkpoint)
      .onConflictDoUpdate({
        target: checkpoints.id,
        set: {
          eventId: sql`excluded.event_id`,
          areaId: sql`excluded.area_id`,
          seq: sql`excluded.seq`,
          name: sql`excluded.name`,
          intro: sql`excluded.intro`,
          photoHint: sql`excluded.photo_hint`,
          displayX: sql`excluded.display_x`,
          displayY: sql`excluded.display_y`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          coordsSource: sql`excluded.coords_source`,
          coordsVerified: sql`excluded.coords_verified`,
          radiusMeters: sql`excluded.radius_meters`,
          maxAccuracyMeters: sql`excluded.max_accuracy_meters`,
        },
      });
  }

  // Seed is authoritative for seeded events: checkpoints absent from the seed
  // list are pruned (their check-ins cascade away with the checkpoint FK).
  const pruned = await db
    .delete(checkpoints)
    .where(
      and(
        inArray(
          checkpoints.eventId,
          challengeEventSeedData.map((event) => event.id),
        ),
        notInArray(
          checkpoints.id,
          checkpointSeedData.map((checkpoint) => checkpoint.id),
        ),
      ),
    );

  console.log(
    `Seeded ${challengeEventSeedData.length} challenge event(s), ` +
      `${checkpointSeedData.length} checkpoints` +
      (pruned.changes ? ` (pruned ${pruned.changes} stale).` : "."),
  );
}

try {
  await seedAreas();
  await seedChallenges();
} finally {
  sqlite.close();
}
