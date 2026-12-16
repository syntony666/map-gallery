import type { CheckInPhoto } from "./check-in";

export type ChallengeRunStatus = "active" | "completed" | "expired";

/** "monthly" challenges reset each month; "open" tours have no period framing. */
export type ChallengeCadence = "monthly" | "open";

export type ChallengeMonthStatus =
  | "not_started"
  | "in_progress"
  | "retry_ready"
  | "completed"
  | "expired"
  | "not_joined"
  | "unavailable";

export type CheckpointDataResponse = {
  id: string;
  eventId: string;
  seq: number;
  name: string;
  /** County the checkpoint belongs to — null when it inherits the event's. */
  areaName: string | null;
  intro: string | null;
  photoHint: string | null;
  displayX: number | null;
  displayY: number | null;
  latitude: number | null;
  longitude: number | null;
  coordsSource: string | null;
  coordsVerified: boolean;
  radiusMeters: number;
  maxAccuracyMeters: number;
};

export type ChallengeRunDataResponse = {
  id: string;
  eventId: string;
  monthKey: string;
  challengeDate: string;
  attemptNo: number;
  startedAt: string;
  deadlineAt: string;
  status: ChallengeRunStatus;
  completedAt: string | null;
  stampCount: number;
};

export type CheckInDataResponse = {
  id: string;
  runId: string;
  checkpointId: string;
  photo: CheckInPhoto | null;
  acceptedAt: string;
  distanceMeters: number | null;
  accuracyMeters: number | null;
};

export type ChallengeEventSummaryDataResponse = {
  id: string;
  /** Null for island-wide events not owned by one county. */
  areaId: string | null;
  cadence: ChallengeCadence;
  title: string;
  description: string | null;
  coverImage: string | null;
  refDistanceKm: number | null;
  checkpointCount: number;
  monthStatus: ChallengeMonthStatus;
};

export type ChallengeEventDataResponse = {
  id: string;
  /** Null for island-wide events not owned by one county. */
  areaId: string | null;
  /** True when check-ins auto-create a per-day photo album in the county. */
  albumEnabled: boolean;
  cadence: ChallengeCadence;
  title: string;
  description: string | null;
  coverImage: string | null;
  routeImage: string | null;
  /** Further images shown under routeImage, in order. */
  extraRouteImages: string[];
  routeTitle: string | null;
  refDistanceKm: number | null;
  rulesVersion: number;
  timeZone: string;
  disclaimer: string | null;
  rulesText: string | null;
  checkpoints: CheckpointDataResponse[];
  currentRun: ChallengeRunDataResponse | null;
  /** Stamped checkpoints on the active run, with their check-in photos. */
  checkedCheckpoints: {
    checkpointId: string;
    acceptedAt: string;
    photo: CheckInPhoto | null;
  }[];
  currentMonthStatus: ChallengeMonthStatus;
};

export type ChallengeAreaOverviewDataResponse = {
  areaId: string;
  events: ChallengeEventSummaryDataResponse[];
};

export type ChallengeOverviewDataResponse = {
  events: (ChallengeEventSummaryDataResponse & { areaName: string | null })[];
};

export type ChallengeRunWithCheckInsDataResponse =
  ChallengeRunDataResponse & {
    checkIns: CheckInDataResponse[];
  };

export type ChallengeMonthDataResponse = {
  eventId: string;
  monthKey: string;
  monthStatus: ChallengeMonthStatus;
  runs: ChallengeRunWithCheckInsDataResponse[];
};

export type CheckInGpsFix = {
  lat: number;
  lng: number;
  accuracyMeters: number;
  observedAt: string;
};

export type CreateCheckInRequest = {
  checkpointId: string;
  image: string;
  gps: CheckInGpsFix;
  clientToken: string;
};

export type CreateCheckInDataResponse = {
  checkIn: CheckInDataResponse;
  run: ChallengeRunDataResponse;
  completed: boolean;
};
