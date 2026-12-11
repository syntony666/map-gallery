import type {
  ChallengeAreaOverviewDataResponse,
  ChallengeEventDataResponse,
  ChallengeMonthDataResponse,
  ChallengeMonthStatus,
  ChallengeOverviewDataResponse,
  CheckInDataResponse,
  ChallengeRunDataResponse,
  CheckpointDataResponse,
  CreateCheckInDataResponse,
} from "@map-gallery/shared";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import {
  FRESH_FIX_WINDOW_MS,
  haversineMeters,
  isUploadedImage,
  localDateString,
  monthKeyOf,
} from "@map-gallery/shared";
import {
  deriveRunStatus,
  monthStatusForRuns,
} from "../challenge-time";
import {
  deleteRunsForEvent,
  getChallengeEvent,
  getCheckInByClientToken,
  getCheckInsWithPhotos,
  getCheckpoint,
  getEventCheckpoints,
  getStampCount,
  listAllChallengeEvents,
  listChallengeEventsByArea,
  performCheckIn,
  type ChallengeEventRow,
  type CheckInRow,
} from "../data/challenges";
import {
  getActiveRun,
  getAllRuns,
  getCompletedMonthRun,
  getCompletedRun,
  getRunById,
  getRunsForMonth,
  type ChallengeRunRow,
} from "../data/challenge-runs";
import { areaExists } from "../data/areas";
import { fail, readJsonObject } from "./errors";
import { isNonEmptyString, isValidDateString } from "./validators";

const MAX_FUTURE_SKEW_MS = 15_000;
const MAX_CLIENT_TOKEN_LENGTH = 200;
const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

type EventVariables = { Variables: { event: ChallengeEventRow } };

export const challengesRoute = new Hono<EventVariables>();

const loadEvent: MiddlewareHandler<EventVariables> = async (context, next) => {
  const event = getChallengeEvent(context.req.param("eventId") ?? "");

  if (!event) {
    return fail(
      context,
      404,
      "CHALLENGE_NOT_FOUND",
      "Challenge event not found.",
    );
  }

  context.set("event", event);
  return next();
};

challengesRoute.use("/:eventId", loadEvent);
challengesRoute.use("/:eventId/*", loadEvent);

type CheckInWithPhoto = {
  checkIn: CheckInRow;
  photo: { id: string; image: string; areaId: string } | null;
};

function toCheckpointResponse(
  checkpoint: ReturnType<typeof getEventCheckpoints>[number],
): CheckpointDataResponse {
  return {
    id: checkpoint.id,
    eventId: checkpoint.eventId,
    seq: checkpoint.seq,
    name: checkpoint.name,
    areaName: checkpoint.areaName,
    intro: checkpoint.intro,
    photoHint: checkpoint.photoHint,
    displayX: checkpoint.displayX,
    displayY: checkpoint.displayY,
    latitude: checkpoint.latitude,
    longitude: checkpoint.longitude,
    coordsSource: checkpoint.coordsSource,
    coordsVerified: checkpoint.coordsVerified,
    radiusMeters: checkpoint.radiusMeters,
    maxAccuracyMeters: checkpoint.maxAccuracyMeters,
  };
}

function toRunResponse(
  run: ChallengeRunRow,
  stampCount: number,
  now: Date,
): ChallengeRunDataResponse {
  return {
    id: run.id,
    eventId: run.eventId,
    monthKey: run.monthKey,
    challengeDate: run.challengeDate,
    attemptNo: run.attemptNo,
    startedAt: run.startedAt,
    deadlineAt: run.deadlineAt,
    status: deriveRunStatus(run, now),
    completedAt: run.completedAt,
    stampCount,
  };
}

type EventSummaryRow = ReturnType<typeof listChallengeEventsByArea>[number];

function toEventSummary(event: EventSummaryRow, now: Date) {
  const { status } = monthStatus(event, now);

  return {
    id: event.id,
    areaId: event.areaId,
    cadence: event.cadence,
    title: event.title,
    description: event.description,
    coverImage: event.coverImage,
    refDistanceKm: event.refDistanceKm,
    checkpointCount: event.checkpointCount,
    monthStatus: status,
  };
}

function toCheckInResponse(row: CheckInWithPhoto): CheckInDataResponse {
  return {
    id: row.checkIn.id,
    runId: row.checkIn.runId,
    checkpointId: row.checkIn.checkpointId,
    photo: row.photo,
    acceptedAt: row.checkIn.acceptedAt,
    distanceMeters: row.checkIn.distanceMeters,
    accuracyMeters: row.checkIn.accuracyMeters,
  };
}

function monthStatus(
  event: { id: string; timeZone: string; cadence: string },
  now: Date,
): { monthKey: string; status: ChallengeMonthStatus } {
  const monthKey = monthKeyOf(localDateString(now, event.timeZone));
  // Open events treat the whole run log as the current challenge — a run
  // started last month still counts as the ongoing journey.
  const runs =
    event.cadence === "open"
      ? getAllRuns(event.id)
      : getRunsForMonth(event.id, monthKey);

  return {
    monthKey,
    status: monthStatusForRuns(
      runs.map((run) => deriveRunStatus(run, now)),
      monthKey,
      monthKey,
    ),
  };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

type ParsedCheckIn =
  | {
      ok: true;
      checkpointId: string;
      image: string;
      clientToken: string;
      gps: {
        lat: number;
        lng: number;
        accuracyMeters: number;
        observedAt: string;
      };
    }
  | { ok: false; response: Response };

function parseCheckInBody(
  context: Context,
  payload: Record<string, unknown>,
): ParsedCheckIn {
  const invalid = (message: string) =>
    ({ ok: false as const, response: fail(context, 400, "INVALID_BODY", message) });

  const { checkpointId, image, gps, clientToken } = payload;

  if (!isNonEmptyString(checkpointId)) {
    return invalid("checkpointId must be a non-empty string.");
  }

  if (!isNonEmptyString(image) || !isUploadedImage(image)) {
    return invalid("image must be an uploaded image path.");
  }

  if (
    !isNonEmptyString(clientToken) ||
    clientToken.length > MAX_CLIENT_TOKEN_LENGTH
  ) {
    return invalid(
      `clientToken must be a non-empty string of at most ${MAX_CLIENT_TOKEN_LENGTH} characters.`,
    );
  }

  if (!gps || typeof gps !== "object" || Array.isArray(gps)) {
    return invalid(
      "gps must be an object with lat, lng, accuracyMeters, and observedAt.",
    );
  }

  const { lat, lng, accuracyMeters, observedAt } = gps as Record<
    string,
    unknown
  >;

  if (
    !isFiniteNumber(lat) ||
    lat < -90 ||
    lat > 90 ||
    !isFiniteNumber(lng) ||
    lng < -180 ||
    lng > 180 ||
    !isFiniteNumber(accuracyMeters) ||
    accuracyMeters < 0
  ) {
    return invalid(
      "gps must contain finite lat, lng, and a non-negative accuracyMeters.",
    );
  }

  if (!isNonEmptyString(observedAt) || !isValidDateString(observedAt)) {
    return invalid("gps.observedAt must be a valid date string.");
  }

  return {
    ok: true,
    checkpointId,
    image,
    clientToken,
    gps: { lat, lng, accuracyMeters, observedAt },
  };
}

/** GET /areas/:areaId/challenges — mounted under /areas. */
export function listAreaChallenges(context: Context) {
  const areaId = context.req.param("areaId") ?? "";

  if (!areaId || !areaExists(areaId)) {
    return fail(context, 404, "AREA_NOT_FOUND", "Area not found.");
  }

  const now = new Date();
  const events = listChallengeEventsByArea(areaId).map((event) =>
    toEventSummary(event, now),
  );

  return context.json({
    areaId,
    events,
  } satisfies ChallengeAreaOverviewDataResponse);
}

/** GET /challenges — every event across areas, for the global overview. */
challengesRoute.get("/", (context) => {
  const now = new Date();
  const events = listAllChallengeEvents().map((event) => ({
    ...toEventSummary(event, now),
    areaName: event.areaName,
  }));

  return context.json({ events } satisfies ChallengeOverviewDataResponse);
});

challengesRoute.get("/:eventId", (context) => {
  const event = context.get("event");
  const now = new Date();
  const { status, monthKey } = monthStatus(event, now);
  const activeRun = getActiveRun(event.id);
  let currentRun =
    activeRun && deriveRunStatus(activeRun, now) === "active"
      ? activeRun
      : null;
  // A finished run still carries this period's stamps — surface it so the
  // checkpoint tiles keep showing them lit after completion.
  if (!currentRun && status === "completed") {
    currentRun =
      (event.cadence === "open"
        ? getCompletedRun(event.id)
        : getCompletedMonthRun(event.id, monthKey)) ?? null;
  }

  return context.json({
    id: event.id,
    areaId: event.areaId,
    albumEnabled: event.albumEnabled,
    cadence: event.cadence,
    title: event.title,
    description: event.description,
    coverImage: event.coverImage,
    routeImage: event.routeImage,
    routeTitle: event.routeTitle,
    refDistanceKm: event.refDistanceKm,
    rulesVersion: event.rulesVersion,
    timeZone: event.timeZone,
    disclaimer: event.disclaimer,
    rulesText: event.rulesText,
    checkpoints: getEventCheckpoints(event.id).map(toCheckpointResponse),
    currentRun: currentRun
      ? toRunResponse(currentRun, getStampCount(currentRun.id), now)
      : null,
    checkedCheckpoints: currentRun
      ? getCheckInsWithPhotos([currentRun.id]).map((row) => ({
          checkpointId: row.checkIn.checkpointId,
          acceptedAt: row.checkIn.acceptedAt,
          photo: row.photo,
        }))
      : [],
    currentMonthStatus: status,
  } satisfies ChallengeEventDataResponse);
});

challengesRoute.get("/:eventId/months/:monthKey", (context) => {
  const event = context.get("event");
  const monthKey = context.req.param("monthKey");

  if (!MONTH_KEY_PATTERN.test(monthKey)) {
    return fail(
      context,
      400,
      "INVALID_QUERY",
      "monthKey must use the YYYY-MM format.",
    );
  }

  const now = new Date();
  const currentMonthKey = monthKeyOf(
    localDateString(now, event.timeZone),
  );
  // Open events have no month partition — the "month" page is the whole log.
  const open = event.cadence === "open";
  const runs = open
    ? getAllRuns(event.id)
    : getRunsForMonth(event.id, monthKey);
  const checkInsByRun = new Map<string, CheckInWithPhoto[]>();

  for (const row of getCheckInsWithPhotos(runs.map((run) => run.id))) {
    const list = checkInsByRun.get(row.checkIn.runId) ?? [];
    list.push(row);
    checkInsByRun.set(row.checkIn.runId, list);
  }

  const runResponses = runs.map((run) => ({
    ...toRunResponse(run, checkInsByRun.get(run.id)?.length ?? 0, now),
    checkIns: (checkInsByRun.get(run.id) ?? []).map(toCheckInResponse),
  }));

  return context.json({
    eventId: event.id,
    monthKey: open ? currentMonthKey : monthKey,
    monthStatus: monthStatusForRuns(
      runs.map((run) => deriveRunStatus(run, now)),
      open ? currentMonthKey : monthKey,
      currentMonthKey,
    ),
    runs: runResponses,
  } satisfies ChallengeMonthDataResponse);
});

/** POST /:eventId/reset — wipe this event's runs for a fresh demo round. */
challengesRoute.post("/:eventId/reset", (context) => {
  const event = context.get("event");

  return context.json({ deletedRuns: deleteRunsForEvent(event.id) });
});

challengesRoute.post("/:eventId/check-ins", async (context) => {
  const event = context.get("event");
  const parsedBody = await readJsonObject(context);

  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const parsed = parseCheckInBody(context, parsedBody.payload);

  if (!parsed.ok) {
    return parsed.response;
  }

  const {
    checkpointId,
    image,
    clientToken,
    gps: { lat, lng, accuracyMeters, observedAt },
  } = parsed;

  const checkpoint = getCheckpoint(checkpointId);

  if (!checkpoint || checkpoint.eventId !== event.id) {
    return fail(
      context,
      404,
      "CHALLENGE_NOT_FOUND",
      "Checkpoint not found for this challenge.",
    );
  }

  if (checkpoint.latitude === null || checkpoint.longitude === null) {
    return fail(
      context,
      422,
      "CHECKPOINT_UNVERIFIED",
      "Checkpoint coordinates are not confirmed yet.",
    );
  }

  const now = new Date();
  const existing = getCheckInByClientToken(clientToken);

  if (existing) {
    const run = getRunById(existing.checkIn.runId);

    if (!run) {
      return fail(
        context,
        500,
        "INTERNAL_ERROR",
        "Check-in record is incomplete.",
      );
    }

    return context.json(
      {
        checkIn: toCheckInResponse(existing),
        run: toRunResponse(
          run,
          getStampCount(run.id),
          now,
        ),
        completed: run.status === "completed",
      } satisfies CreateCheckInDataResponse,
      200,
    );
  }

  const fixAgeMs = now.getTime() - new Date(observedAt).getTime();

  if (
    fixAgeMs > FRESH_FIX_WINDOW_MS ||
    fixAgeMs < -MAX_FUTURE_SKEW_MS
  ) {
    return fail(
      context,
      422,
      "STALE_FIX",
      "GPS fix is too old; get a fresh fix and try again.",
    );
  }

  if (accuracyMeters > checkpoint.maxAccuracyMeters) {
    return fail(
      context,
      422,
      "ACCURACY_TOO_LOW",
      `GPS accuracy ${Math.round(accuracyMeters)} m exceeds the ${checkpoint.maxAccuracyMeters} m limit for this checkpoint.`,
    );
  }

  const distanceMeters = haversineMeters(
    lat,
    lng,
    checkpoint.latitude,
    checkpoint.longitude,
  );

  if (distanceMeters > checkpoint.radiusMeters) {
    return fail(
      context,
      422,
      "OUT_OF_RANGE",
      `You are about ${Math.round(distanceMeters)} m from the checkpoint (limit ${checkpoint.radiusMeters} m).`,
    );
  }

  const result = performCheckIn({
    event,
    checkpoint,
    image,
    distanceMeters,
    accuracyMeters,
    clientToken,
    now,
  });

  if (!result.ok) {
    if (result.code === "NO_AREA") {
      return fail(
        context,
        500,
        "INTERNAL_ERROR",
        "Checkpoint has no county to hold the check-in photo.",
      );
    }

    if (result.code === "MONTH_COMPLETED") {
      return fail(
        context,
        409,
        "MONTH_COMPLETED",
        "This month's challenge is already completed.",
      );
    }

    return fail(
      context,
      409,
      "ALREADY_CHECKED_IN",
      "This checkpoint is already stamped in the current run.",
    );
  }

  const run = result.run;

  return context.json(
    {
      checkIn: toCheckInResponse({
        checkIn: result.checkIn,
        photo: result.checkIn.photoId
          ? { id: result.checkIn.photoId, image, areaId: result.photoAreaId }
          : null,
      }),
      run: toRunResponse(run, getStampCount(run.id), now),
      completed: result.completed,
    } satisfies CreateCheckInDataResponse,
    201,
  );
});
