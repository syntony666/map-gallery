import type { CheckInGpsFix, ErrorCode } from "@map-gallery/shared";
import { useState } from "react";
import { challengeStore } from "../stores/challenge.store";
import { ApiError } from "../stores/api-client";
import { galleryStore } from "../stores/gallery.store";
import { alertMessage } from "../utils/alert";
import { ensureAdminToken } from "../utils/auth";
import { newClientToken } from "../utils/challenge";
import { compressImage } from "../utils/image";
import type { CadenceCopy } from "../utils/challenge-cadence";
import { useDialogs } from "./useDialogs";
import type { PickedPhoto } from "./usePhotoPick";

const CHECK_IN_ERROR_MESSAGES: Partial<Record<ErrorCode, string>> = {
    STALE_FIX:
        "定位已過期，請重新取得定位後再打卡（若重複出現，請檢查裝置的日期時間設定）",
    ACCURACY_TOO_LOW: "定位誤差太大，請到空曠處重新定位後再試",
    OUT_OF_RANGE: "距離打卡點太遠，請靠近一點再試",
    ALREADY_CHECKED_IN: "這一站已經蓋過章了",
    CHECKPOINT_UNVERIFIED: "此站點位置資料待確認，暫時無法打卡",
    UNAUTHORIZED: "管理碼已失效，請重新輸入",
    UPLOAD_TOO_LARGE: "照片超過大小上限",
};

function checkInErrorMessage(reason: unknown, copy: CadenceCopy): string {
    if (!(reason instanceof ApiError)) {
        return "打卡失敗，請再試一次";
    }
    return alertMessage(reason, "打卡失敗，請再試一次", {
        ...CHECK_IN_ERROR_MESSAGES,
        MONTH_COMPLETED: copy.monthCompletedText,
    });
}

export type CheckInDone = {
    completed: boolean;
    image: string | null;
    areaId: string | null;
    albumId: string | null;
};

export function useCheckInSubmit({
    eventId,
    checkpointId,
    copy,
    photo,
    hasFix,
    freshFix,
    onDone,
}: {
    eventId: string;
    checkpointId: string;
    copy: CadenceCopy;
    photo: PickedPhoto | null;
    hasFix: boolean;
    freshFix: () => Promise<CheckInGpsFix>;
    onDone: () => void;
}) {
    const dialogs = useDialogs();
    const [clientToken] = useState(newClientToken);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [done, setDone] = useState<CheckInDone | null>(null);

    async function submit() {
        if (!photo || !hasFix || submitting) return;
        setSubmitting(true);
        setSubmitError(null);

        try {
            // The server rejects stale fixes; picking the photo and the admin
            // prompt can burn through the fresh-fix window, so refresh quietly
            // once the fix ages past the window minus a safety margin.
            let submitFix: CheckInGpsFix;
            try {
                submitFix = await freshFix();
            } catch {
                setSubmitError("定位已過期，請重新取得定位後再打卡");
                return;
            }

            if (!(await ensureAdminToken(dialogs))) return;

            const blob = await compressImage(photo.file);
            const { image } = await galleryStore.uploadImage(blob);

            try {
                const result = await challengeStore.createCheckIn(eventId, {
                    checkpointId,
                    image,
                    gps: submitFix,
                    clientToken,
                });

                setDone({
                    completed: result.completed,
                    image: result.checkIn.photo?.image ?? null,
                    areaId: result.checkIn.photo?.areaId ?? null,
                    albumId: result.checkIn.photo?.albumId ?? null,
                });
                onDone();
            } catch (reason) {
                await galleryStore.deleteUpload(image).catch(() => {});
                throw reason;
            }
        } catch (reason) {
            setSubmitError(checkInErrorMessage(reason, copy));
        } finally {
            setSubmitting(false);
        }
    }

    return { submitting, submitError, done, submit };
}
