import { AREA_REGISTRY } from "@map-gallery/shared";
import { and, getTableColumns, inArray, notInArray, sql, type SQL } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { db, sqlite } from "./index";
import { areas, challengeEvents, checkpoints } from "./schema";
import {
  challengeEventSeedData,
  checkpointSeedData,
} from "./seed-data/challenges";

/** ON CONFLICT set clause: every column except the omitted keys → excluded.*. */
function excludedSet(table: SQLiteTable, omit: string[]): Record<string, SQL> {
  return Object.fromEntries(
    Object.entries(getTableColumns(table))
      .filter(([key]) => !omit.includes(key))
      .map(([key, column]) => [
        key,
        sql`excluded.${sql.identifier(column.name)}`,
      ]),
  );
}

async function seedAreas() {
  for (const area of AREA_REGISTRY) {
    await db
      .insert(areas)
      .values({ id: area.id, name: area.name })
      .onConflictDoUpdate({
        target: areas.id,
        set: excludedSet(areas, ["id"]),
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
        // createdAt keeps its first-seeded value; excluded.updated_at is the
        // same `now` carried by the attempted insert.
        set: excludedSet(challengeEvents, ["id", "createdAt"]),
      });
  }

  for (const checkpoint of checkpointSeedData) {
    await db
      .insert(checkpoints)
      .values(checkpoint)
      .onConflictDoUpdate({
        target: checkpoints.id,
        set: excludedSet(checkpoints, ["id"]),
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
