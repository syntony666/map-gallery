import type {
  ChallengeCadence,
  ChallengeMonthStatus,
} from "@map-gallery/shared";
import type { IconName } from "../components/common/Icon";
import { MONTH_STATUS_UI, monthKeyLabel } from "./challenge";

type StatusUi = { icon: IconName; label: string };

export type CadenceCopy = {
  /** Status chip per month status. */
  statusUi: Record<ChallengeMonthStatus, StatusUi>;
  /** Event-page CTA label per month status, when the action applies. */
  ctaLabel: Partial<Record<ChallengeMonthStatus, string>>;
  /** "我的…" section heading on the event page. */
  myChallengeHeading: string;
  /** Suffix on the collected-stamps line while a run is active. */
  activeRunSuffix: string;
  /** Empty-state hint on a month page with no runs. */
  emptyMonthHint(status: ChallengeMonthStatus): string;
  /** Month page/document title ("相簿" naming). */
  albumTitle(monthKey: string | undefined): string;
  /** Label before a run's challengeDate. */
  challengeDateLabel: string;
  /** MONTH_COMPLETED check-in error and blocked-sheet notice. */
  monthCompletedText: string;
  /** DoneView line when the check-in completed the challenge. */
  doneCompletedText: string;
  /** DoneView line for a plain stamp. */
  doneStampedText: string;
  /** DoneView button label when no album is linked. */
  viewRecordLabel: string;
  /** Whether the event page shows the showcase section. */
  showShowcase: boolean;
  /** Fallback rules when the event has no custom rulesText. */
  defaultRules(checkpointCount: number): string[];
};

const EMPTY_HINT_MONTHLY: Partial<Record<ChallengeMonthStatus, string>> = {
  not_joined: "這個月沒有挑戰紀錄",
  unavailable: "這個月份尚未開放",
};

export const CADENCE_COPY: Record<ChallengeCadence, CadenceCopy> = {
  monthly: {
    statusUi: MONTH_STATUS_UI,
    ctaLabel: {
      not_started: "前往本月挑戰",
      in_progress: "繼續挑戰",
      retry_ready: "再次挑戰",
      completed: "查看本月紀錄",
    },
    myChallengeHeading: "我的每月挑戰",
    activeRunSuffix: "・今天結束前完成",
    emptyMonthHint: (status) =>
      EMPTY_HINT_MONTHLY[status] ?? "這個月沒有挑戰紀錄",
    albumTitle: (monthKey) =>
      monthKey ? `${monthKeyLabel(monthKey)}挑戰相簿` : "挑戰相簿",
    challengeDateLabel: "挑戰日",
    monthCompletedText: "本月挑戰已完成，下個月再來",
    doneCompletedText: "本月的章全部集滿，這趟環騎已記錄下來",
    doneStampedText: "這一站的章已收進本月挑戰相簿",
    viewRecordLabel: "查看本月紀錄",
    showShowcase: false,
    defaultRules: (checkpointCount) => [
      "隨時可以開始挑戰，不限起點與順序。",
      `到每個打卡點拍照打卡，當天內集滿 ${checkpointCount} 站即完成。`,
      "當日未集滿可改日重新挑戰，但章需從頭收集。",
      "每個月完成一次就好，下個月自動有新的機會。",
    ],
  },
  open: {
    // Monthly entries stay the base; only the month-framed chips differ.
    statusUi: {
      ...MONTH_STATUS_UI,
      not_started: { icon: "bi-flag", label: "尚未開始挑戰" },
      completed: { icon: "bi-check-circle", label: "已完成" },
    },
    ctaLabel: {
      not_started: "前往本次挑戰",
      in_progress: "繼續挑戰",
      retry_ready: "再次挑戰",
      completed: "查看挑戰紀錄",
    },
    myChallengeHeading: "我的挑戰",
    activeRunSuffix: "",
    emptyMonthHint: () => "尚無挑戰紀錄",
    albumTitle: () => "挑戰相簿",
    challengeDateLabel: "開始日",
    monthCompletedText: "這趟挑戰已經完成了",
    doneCompletedText: "所有的章都集滿了，這趟旅程已記錄下來",
    doneStampedText: "這一站的章已收進挑戰相簿",
    viewRecordLabel: "查看挑戰紀錄",
    showShowcase: true,
    defaultRules: (checkpointCount) => [
      "隨時可以開始挑戰，不限起點與順序。",
      `到每個打卡點拍照打卡，集滿 ${checkpointCount} 站即完成。`,
      "環島的旅行可以慢慢體驗，享受旅程中的樂趣吧！",
    ],
  },
};

/** Status chip copy; open-cadence events drop the monthly framing. */
export function monthStatusUi(
  status: ChallengeMonthStatus,
  cadence: ChallengeCadence = "monthly",
): StatusUi {
  return CADENCE_COPY[cadence].statusUi[status];
}
