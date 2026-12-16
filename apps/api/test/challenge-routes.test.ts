import { eq } from "drizzle-orm";
import type {
  ChallengeEventDataResponse,
  ChallengeMonthDataResponse,
  CreateCheckInDataResponse,
} from "@map-gallery/shared";
import {
  challengeAlbumName,
  localDateString,
  monthKeyOf,
} from "@map-gallery/shared";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { db } from "../src/db";
import { challengeEvents, collections } from "../src/db/schema";
import { insertArea, insertCheckpoint, insertEvent, wipeAll } from "./fixtures";

const CHECKPOINT_LAT = 25.0;
const CHECKPOINT_LNG = 121.0;

beforeEach(wipeAll);

function seedChallenge() {
  insertArea("test-area-a");
  const event = insertEvent({
    id: "test-monthly",
    areaId: "test-area-a",
    title: "測試月挑戰",
  });
  insertCheckpoint({
    id: "test-cp1",
    eventId: event.id,
    seq: 1,
    latitude: CHECKPOINT_LAT,
    longitude: CHECKPOINT_LNG,
    radiusMeters: 150,
    maxAccuracyMeters: 80,
  });
  insertCheckpoint({
    id: "test-cp2",
    eventId: event.id,
    seq: 2,
    latitude: CHECKPOINT_LAT + 0.001,
    longitude: CHECKPOINT_LNG,
  });
}

function postCheckIn(body: unknown) {
  return app.request("/api/v1/challenges/test-monthly/check-ins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    checkpointId: "test-cp1",
    image: "/uploads/route-test.jpg",
    clientToken: "route-tok-1",
    gps: {
      lat: CHECKPOINT_LAT,
      lng: CHECKPOINT_LNG,
      accuracyMeters: 10,
      observedAt: new Date(Date.now() - 5_000).toISOString(),
    },
    ...overrides,
  };
}

async function errorCode(response: Response) {
  const body = (await response.json()) as { error: { code: string } };
  return body.error.code;
}

describe("challenge routes", () => {
  it("GET /challenges/:eventId 404s for an unknown event", async () => {
    const response = await app.request("/api/v1/challenges/unknown");
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe("CHALLENGE_NOT_FOUND");
  });

  it("GET /challenges/:eventId returns extra route images in order", async () => {
    seedChallenge();
    const empty = await app.request("/api/v1/challenges/test-monthly");
    expect(((await empty.json()) as ChallengeEventDataResponse).extraRouteImages).toEqual([]);

    db.update(challengeEvents)
      .set({ extraRouteImages: ["/maps/a.webp", "/maps/b.webp"] })
      .where(eq(challengeEvents.id, "test-monthly"))
      .run();
    const filled = await app.request("/api/v1/challenges/test-monthly");
    expect(((await filled.json()) as ChallengeEventDataResponse).extraRouteImages).toEqual([
      "/maps/a.webp",
      "/maps/b.webp",
    ]);
  });

  it("GET /challenges/:eventId/months/:monthKey 400s on a bad month key", async () => {
    seedChallenge();
    const response = await app.request(
      "/api/v1/challenges/test-monthly/months/2026-13",
    );
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe("INVALID_QUERY");
  });

  it("POST check-ins 400s on invalid JSON", async () => {
    seedChallenge();
    const response = await postCheckIn("{not json");
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe("INVALID_JSON");
  });

  it("POST check-ins 400s when checkpointId is missing", async () => {
    seedChallenge();
    const response = await postCheckIn({});
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe("INVALID_BODY");
  });

  it("POST check-ins 400s when image is not an /uploads/ path", async () => {
    seedChallenge();
    const response = await postCheckIn(
      validBody({ image: "https://example.com/x.jpg" }),
    );
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe("INVALID_BODY");
  });

  it("POST check-ins 422s on a GPS fix older than the fresh window", async () => {
    seedChallenge();
    const response = await postCheckIn(
      validBody({
        gps: {
          lat: CHECKPOINT_LAT,
          lng: CHECKPOINT_LNG,
          accuracyMeters: 10,
          observedAt: new Date(Date.now() - 120_000).toISOString(),
        },
      }),
    );
    expect(response.status).toBe(422);
    expect(await errorCode(response)).toBe("STALE_FIX");
  });

  it("POST check-ins 422s when accuracy exceeds the checkpoint limit", async () => {
    seedChallenge();
    const response = await postCheckIn(
      validBody({
        gps: {
          lat: CHECKPOINT_LAT,
          lng: CHECKPOINT_LNG,
          accuracyMeters: 200,
          observedAt: new Date().toISOString(),
        },
      }),
    );
    expect(response.status).toBe(422);
    expect(await errorCode(response)).toBe("ACCURACY_TOO_LOW");
  });

  it("POST check-ins 422s when the fix is outside the checkpoint radius", async () => {
    seedChallenge();
    const response = await postCheckIn(
      validBody({
        gps: {
          lat: CHECKPOINT_LAT + 0.1,
          lng: CHECKPOINT_LNG,
          accuracyMeters: 10,
          observedAt: new Date().toISOString(),
        },
      }),
    );
    expect(response.status).toBe(422);
    expect(await errorCode(response)).toBe("OUT_OF_RANGE");
  });

  it("POST check-ins 201s on a valid fix and replays the same clientToken", async () => {
    seedChallenge();

    const created = await postCheckIn(validBody());
    expect(created.status).toBe(201);
    const body = (await created.json()) as {
      checkIn: { id: string; checkpointId: string };
      run: { status: string; attemptNo: number };
      completed: boolean;
    };
    expect(body.checkIn.checkpointId).toBe("test-cp1");
    expect(body.run.status).toBe("active");
    expect(body.run.attemptNo).toBe(1);
    expect(body.completed).toBe(false);

    const replay = await postCheckIn(validBody());
    expect(replay.status).toBe(200);
    const replayed = (await replay.json()) as {
      checkIn: { id: string };
    };
    expect(replayed.checkIn.id).toBe(body.checkIn.id);
  });

  it("check-in responses carry the run's challenge album id", async () => {
    seedChallenge();

    const created = await postCheckIn(validBody());
    expect(created.status).toBe(201);
    const body = (await created.json()) as CreateCheckInDataResponse;
    const albumId = body.checkIn.photo?.albumId;
    expect(albumId).toBeTruthy();

    const today = localDateString(new Date(), "Asia/Taipei");
    const album = db
      .select({ id: collections.id, name: collections.name })
      .from(collections)
      .where(eq(collections.name, challengeAlbumName("測試月挑戰", today)))
      .get();
    expect(albumId).toBe(album?.id);

    const detail = await app.request("/api/v1/challenges/test-monthly");
    const detailBody = (await detail.json()) as ChallengeEventDataResponse;
    expect(detailBody.checkedCheckpoints[0]?.photo?.albumId).toBe(albumId);

    const month = await app.request(
      `/api/v1/challenges/test-monthly/months/${monthKeyOf(today)}`,
    );
    const monthBody = (await month.json()) as ChallengeMonthDataResponse;
    expect(monthBody.runs[0]?.checkIns[0]?.photo?.albumId).toBe(albumId);

    const replay = await postCheckIn(validBody());
    const replayBody = (await replay.json()) as CreateCheckInDataResponse;
    expect(replayBody.checkIn.photo?.albumId).toBe(albumId);
  });

  it("check-in photo albumId is null when albums are off or renamed", async () => {
    seedChallenge();

    const noAlbum = insertEvent({
      id: "test-noalbum",
      areaId: "test-area-a",
      albumEnabled: false,
    });
    insertCheckpoint({
      id: "test-cp-x",
      eventId: noAlbum.id,
      seq: 1,
      latitude: CHECKPOINT_LAT,
      longitude: CHECKPOINT_LNG,
      radiusMeters: 150,
      maxAccuracyMeters: 80,
    });

    const response = await app.request(
      "/api/v1/challenges/test-noalbum/check-ins",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          validBody({ checkpointId: "test-cp-x", clientToken: "tok-x" }),
        ),
      },
    );
    expect(response.status).toBe(201);
    const body = (await response.json()) as CreateCheckInDataResponse;
    expect(body.checkIn.photo?.albumId).toBeNull();

    await postCheckIn(validBody());

    const before = await app.request("/api/v1/challenges/test-monthly");
    const beforeBody = (await before.json()) as ChallengeEventDataResponse;
    const albumId = beforeBody.checkedCheckpoints[0]?.photo?.albumId;
    expect(albumId).toBeTruthy();

    db.update(collections)
      .set({ name: "相簿換了名字" })
      .where(eq(collections.id, albumId ?? ""))
      .run();

    const after = await app.request("/api/v1/challenges/test-monthly");
    const afterBody = (await after.json()) as ChallengeEventDataResponse;
    expect(afterBody.checkedCheckpoints[0]?.photo?.albumId).toBeNull();
  });

  it("GET /areas/:areaId/challenges returns monthStatus per event", async () => {
    seedChallenge();
    const response = await app.request("/api/v1/areas/test-area-a/challenges");
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      areaId: string;
      events: { id: string; monthStatus: string }[];
    };
    expect(body.areaId).toBe("test-area-a");
    const event = body.events.find((entry) => entry.id === "test-monthly");
    expect(event?.monthStatus).toBe("not_started");
  });

  it("GET /challenges returns monthStatus per event", async () => {
    seedChallenge();
    const response = await app.request("/api/v1/challenges");
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      events: { id: string; monthStatus: string }[];
    };
    const event = body.events.find((entry) => entry.id === "test-monthly");
    expect(event?.monthStatus).toBe("not_started");
  });
});

describe("photo and collection routes", () => {
  it("GET /photos 400s without areaId, 404s on unknown area, 400s on bad sort", async () => {
    insertArea("test-area-a");

    const missing = await app.request("/api/v1/photos");
    expect(missing.status).toBe(400);
    expect(await errorCode(missing)).toBe("AREA_ID_REQUIRED");

    const unknown = await app.request("/api/v1/photos?areaId=nope");
    expect(unknown.status).toBe(404);
    expect(await errorCode(unknown)).toBe("AREA_NOT_FOUND");

    const badSort = await app.request(
      "/api/v1/photos?areaId=test-area-a&sort=bogus",
    );
    expect(badSort.status).toBe(400);
    expect(await errorCode(badSort)).toBe("INVALID_QUERY");
  });

  it("GET /collections 400s without areaId and 404s on unknown area", async () => {
    const missing = await app.request("/api/v1/collections");
    expect(missing.status).toBe(400);
    expect(await errorCode(missing)).toBe("AREA_ID_REQUIRED");

    const unknown = await app.request("/api/v1/collections?areaId=nope");
    expect(unknown.status).toBe(404);
    expect(await errorCode(unknown)).toBe("AREA_NOT_FOUND");
  });

  it("POST /photos/batch-delete 400s on invalid photoIds", async () => {
    const post = (body: unknown) =>
      app.request("/api/v1/photos/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

    for (const body of [
      {},
      { photoIds: [] },
      { photoIds: [""] },
      { photoIds: ["ok", 3] },
    ]) {
      const response = await post(body);
      expect(response.status).toBe(400);
      expect(await errorCode(response)).toBe("INVALID_BODY");
    }
  });

  it("POST /collection-photos 400s on invalid payload", async () => {
    const post = (body: unknown) =>
      app.request("/api/v1/collection-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

    for (const body of [
      {},
      { collectionId: "", photoIds: ["p1"] },
      { collectionId: "c1", photoIds: [] },
      { collectionId: "c1", photoIds: [""] },
    ]) {
      const response = await post(body);
      expect(response.status).toBe(400);
      expect(await errorCode(response)).toBe("INVALID_BODY");
    }
  });

  it("POST /collections 409s on a duplicate name in the same area", async () => {
    insertArea("test-area-a");

    const create = () =>
      app.request("/api/v1/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaId: "test-area-a", name: "專輯" }),
      });

    const first = await create();
    expect(first.status).toBe(201);

    const second = await create();
    expect(second.status).toBe(409);
    expect(await errorCode(second)).toBe("COLLECTION_NAME_CONFLICT");
  });
});

describe("health and uploads", () => {
  it("GET /health and /api/v1/health return the same payload", async () => {
    for (const path of ["/health", "/api/v1/health"]) {
      const response = await app.request(path);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        ok: true,
        service: "map-gallery-api",
        version: "v1",
      });
    }
  });

  it("POST /uploads 400s with UPLOAD_TOO_LARGE above the cap", async () => {
    const response = await app.request("/api/v1/uploads", {
      method: "POST",
      headers: { "content-length": String(26 * 1024 * 1024) },
    });
    expect(response.status).toBe(400);

    const body = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("UPLOAD_TOO_LARGE");
    expect(body.error.message).toBe("Upload must be 25 MB or smaller.");
  });
});
