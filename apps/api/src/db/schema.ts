import type { ChallengeCadence } from "@map-gallery/shared";
import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const areas = sqliteTable("areas", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});

export const areaContents = sqliteTable("area_contents", {
  areaId: text("area_id")
    .primaryKey()
    .references(() => areas.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
  coverPhotoId: text("cover_photo_id").references(() => photos.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  description: text("description"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const photos = sqliteTable(
  "photos",
  {
    id: text("id").primaryKey(),
    areaId: text("area_id")
      .notNull()
      .references(() => areas.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    title: text("title").notNull(),
    summary: text("summary"),
    description: text("description"),
    image: text("image").notNull(),
    takenAt: text("taken_at").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("photos_area_id_idx").on(table.areaId),
    index("photos_area_taken_at_idx").on(table.areaId, table.takenAt),
  ],
);

export const collections = sqliteTable(
  "collections",
  {
    id: text("id").primaryKey(),
    areaId: text("area_id")
      .notNull()
      .references(() => areas.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    name: text("name").notNull(),
    coverPhotoId: text("cover_photo_id").references(() => photos.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("collections_area_id_idx").on(table.areaId),
    uniqueIndex("collections_area_name_unique").on(table.areaId, table.name),
  ],
);

export const photoCollections = sqliteTable(
  "photo_collections",
  {
    photoId: text("photo_id")
      .notNull()
      .references(() => photos.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    collectionId: text("collection_id")
      .notNull()
      .references(() => collections.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    primaryKey({
      name: "photo_collections_primary_key",
      columns: [table.photoId, table.collectionId],
    }),
    index("photo_collections_collection_id_idx").on(table.collectionId),
  ],
);

export const challengeEvents = sqliteTable("challenge_events", {
  id: text("id").primaryKey(),
  // Null for island-wide events that aren't owned by one county.
  areaId: text("area_id").references(() => areas.id, {
    onDelete: "cascade",
    onUpdate: "cascade",
  }),
  // When false, check-in photos join the county map but no album is made.
  albumEnabled: integer("album_enabled", { mode: "boolean" })
    .notNull()
    .default(true),
  // "monthly" challenges reset each month; "open" tours have no period framing.
  cadence: text("cadence").$type<ChallengeCadence>().notNull().default("monthly"),
  // Lower floats to the top of the challenge lists; 100 leaves room to insert.
  sortOrder: integer("sort_order").notNull().default(100),
  title: text("title").notNull(),
  description: text("description"),
  coverImage: text("cover_image"),
  routeImage: text("route_image"),
  // Further images shown under routeImage in the same section, in order.
  extraRouteImages: text("extra_route_images", { mode: "json" }).$type<
    readonly string[]
  >(),
  // Section label for the image block; defaults to 路線圖 on the page.
  routeTitle: text("route_title"),
  refDistanceKm: real("ref_distance_km"),
  rulesVersion: integer("rules_version").notNull().default(1),
  timeZone: text("time_zone").notNull().default("Asia/Taipei"),
  disclaimer: text("disclaimer"),
  // Newline-separated custom rules; falls back to cadence-generated copy.
  rulesText: text("rules_text"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const checkpoints = sqliteTable(
  "checkpoints",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => challengeEvents.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    // Overrides the event's county for photo routing (island-wide events).
    areaId: text("area_id").references(() => areas.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    seq: integer("seq").notNull(),
    name: text("name").notNull(),
    intro: text("intro"),
    photoHint: text("photo_hint"),
    displayX: real("display_x"),
    displayY: real("display_y"),
    latitude: real("latitude"),
    longitude: real("longitude"),
    coordsSource: text("coords_source"),
    coordsVerified: integer("coords_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    radiusMeters: real("radius_meters").notNull().default(150),
    maxAccuracyMeters: real("max_accuracy_meters").notNull().default(80),
  },
  (table) => [index("checkpoints_event_id_idx").on(table.eventId)],
);

export const challengeRuns = sqliteTable(
  "challenge_runs",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => challengeEvents.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    monthKey: text("month_key").notNull(),
    challengeDate: text("challenge_date").notNull(),
    attemptNo: integer("attempt_no").notNull(),
    startedAt: text("started_at").notNull(),
    deadlineAt: text("deadline_at").notNull(),
    status: text("status", {
      enum: ["active", "completed", "expired"],
    }).notNull(),
    completedAt: text("completed_at"),
    rulesVersion: integer("rules_version").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("challenge_runs_event_month_idx").on(table.eventId, table.monthKey),
    uniqueIndex("challenge_runs_active_unique")
      .on(table.eventId)
      .where(sql`${table.status} = 'active'`),
    uniqueIndex("challenge_runs_completed_month_unique")
      .on(table.eventId, table.monthKey)
      .where(sql`${table.status} = 'completed'`),
  ],
);

export const checkIns = sqliteTable(
  "check_ins",
  {
    id: text("id").primaryKey(),
    runId: text("run_id")
      .notNull()
      .references(() => challengeRuns.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    checkpointId: text("checkpoint_id")
      .notNull()
      .references(() => checkpoints.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    photoId: text("photo_id").references(() => photos.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    acceptedAt: text("accepted_at").notNull(),
    distanceMeters: real("distance_meters"),
    accuracyMeters: real("accuracy_meters"),
    clientToken: text("client_token").notNull(),
  },
  (table) => [
    index("check_ins_run_id_idx").on(table.runId),
    uniqueIndex("check_ins_run_checkpoint_unique").on(
      table.runId,
      table.checkpointId,
    ),
    uniqueIndex("check_ins_client_token_unique").on(table.clientToken),
  ],
);
