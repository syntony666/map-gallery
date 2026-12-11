import type {
  ChallengeAreaOverviewDataResponse,
  ChallengeEventDataResponse,
  ChallengeMonthDataResponse,
  ChallengeOverviewDataResponse,
  CreateCheckInDataResponse,
  CreateCheckInRequest,
} from "@map-gallery/shared";

import { API_BASE } from "./api-base";
import { requestData } from "./api-client";

async function getAreaChallenges(areaId: string) {
  return requestData<ChallengeAreaOverviewDataResponse>(
    `${API_BASE}/areas/${areaId}/challenges`,
  );
}

async function getAllChallenges() {
  return requestData<ChallengeOverviewDataResponse>(`${API_BASE}/challenges`);
}

async function getChallengeEvent(eventId: string) {
  return requestData<ChallengeEventDataResponse>(
    `${API_BASE}/challenges/${eventId}`,
  );
}

async function getChallengeMonth(eventId: string, monthKey: string) {
  return requestData<ChallengeMonthDataResponse>(
    `${API_BASE}/challenges/${eventId}/months/${monthKey}`,
  );
}

async function createCheckIn(
  eventId: string,
  payload: CreateCheckInRequest,
) {
  return requestData<CreateCheckInDataResponse>(
    `${API_BASE}/challenges/${eventId}/check-ins`,
    { method: "POST", body: payload },
  );
}

async function resetChallenge(eventId: string) {
  return requestData<{ deletedRuns: number }>(
    `${API_BASE}/challenges/${eventId}/reset`,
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
