import type {
  ChallengeAreaOverviewDataResponse,
  ChallengeEventDataResponse,
  ChallengeMonthDataResponse,
  ChallengeOverviewDataResponse,
  CreateCheckInDataResponse,
  CreateCheckInRequest,
} from "@map-gallery/shared";

import { requestData } from "./gallery.store";

async function getAreaChallenges(areaId: string) {
  return requestData<ChallengeAreaOverviewDataResponse>(
    `/api/v1/areas/${areaId}/challenges`,
  );
}

async function getAllChallenges() {
  return requestData<ChallengeOverviewDataResponse>(`/api/v1/challenges`);
}

async function getChallengeEvent(eventId: string) {
  return requestData<ChallengeEventDataResponse>(
    `/api/v1/challenges/${eventId}`,
  );
}

async function getChallengeMonth(eventId: string, monthKey: string) {
  return requestData<ChallengeMonthDataResponse>(
    `/api/v1/challenges/${eventId}/months/${monthKey}`,
  );
}

async function createCheckIn(
  eventId: string,
  payload: CreateCheckInRequest,
) {
  return requestData<CreateCheckInDataResponse>(
    `/api/v1/challenges/${eventId}/check-ins`,
    { method: "POST", body: payload },
  );
}

async function resetChallenge(eventId: string) {
  return requestData<{ deletedRuns: number }>(
    `/api/v1/challenges/${eventId}/reset`,
    { method: "POST" },
  );
}

export const challengeStore = {
  getAreaChallenges,
  getAllChallenges,
  getChallengeEvent,
  getChallengeMonth,
  createCheckIn,
  resetChallenge,
};
