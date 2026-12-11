import type {
  ChallengeEventDataResponse,
  CheckpointDataResponse,
  CheckInGpsFix,
} from "@map-gallery/shared";
import {
  challengeAlbumName,
  formatCheckpointSeq,
  FRESH_FIX_WINDOW_MS,
  haversineMeters,
} from "@map-gallery/shared";
import { useEffect, useRef, useState } from "react";
import { useDialogs } from "../../hooks/useDialogs";
import { challengeStore } from "../../stores/challenge.store";
import { galleryStore, GalleryStoreError } from "../../stores/gallery.store";
import { ensureAdminToken } from "../../utils/auth";
import {
  eventMonthPath,
  monthKeyFor,
  newClientToken,
} from "../../utils/challenge";
import { GeolocationError, getCurrentFix } from "../../utils/geo";
import { compressImage } from "../../utils/image";
import { Button } from "../common/Button";
import { FloatingCard } from "../common/FloatingCard";
import { Icon } from "../common/Icon";
import { Stamp } from "./Stamp";

// Headroom inside the server's fresh-fix window for the pick-photo/admin
// round trip before the fix is refreshed.
const FIX_REFRESH_MARGIN_MS = 15_000;

function checkInErrorMessage(reason: unknown, open: boolean): string {
  if (reason instanceof GalleryStoreError) {
    switch (reason.code) {
      case "STALE_FIX":
        return "定位已過期，請重新取得定位後再打卡（若重複出現，請檢查裝置的日期時間設定）";
      case "ACCURACY_TOO_LOW":
        return "定位誤差太大，請到空曠處重新定位後再試";
      case "OUT_OF_RANGE":
        return "距離打卡點太遠，請靠近一點再試";
      case "ALREADY_CHECKED_IN":
        return "這一站已經蓋過章了";
      case "MONTH_COMPLETED":
        return open
          ? "這趟挑戰已經完成了"
          : "本月挑戰已完成，下個月再來";
      case "CHECKPOINT_UNVERIFIED":
        return "此站點位置資料待確認，暫時無法打卡";
      case "UNAUTHORIZED":
        return "管理碼已失效，請重新輸入";
      case "UPLOAD_TOO_LARGE":
        return "照片超過大小上限";
      default:
        return reason.message;
    }
  }

  return "打卡失敗，請再試一次";
}

function locateErrorMessage(reason: unknown): string {
  if (reason instanceof GeolocationError) {
    if (reason.code === GeolocationPositionError.PERMISSION_DENIED) {
      return "無法取得定位：請允許瀏覽器的定位權限";
    }

    return "無法取得定位，請再試一次";
  }

  return reason instanceof Error ? reason.message : "無法取得定位，請再試一次";
}

type CheckpointSheetProps = {
  event: ChallengeEventDataResponse;
  checkpoint: CheckpointDataResponse;
  /** Set when already stamped in the viewed run — the photo, or null when removed. */
  stampedPhoto?: { id: string; image: string; areaId: string } | null;
  /** Challenge date (YYYY-MM-DD) of the viewed run — names its photo album. */
  stampedDate?: string;
  /** When set, the form is replaced by this notice (e.g. month completed). */
  blockedReason?: string | null;
  /** True while the delayed-unmount exit animation is playing. */
  exiting?: boolean;
  onClose: () => void;
  /** Fires after a check-in is accepted — parents refresh their data. */
  onDone: () => void;
};

export function CheckpointSheet({
  event,
  checkpoint,
  stampedPhoto,
  stampedDate,
  blockedReason,
  exiting = false,
  onClose,
  onDone,
}: CheckpointSheetProps) {
  const dialogs = useDialogs();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [clientToken] = useState(newClientToken);
  const [fix, setFix] = useState<CheckInGpsFix | null>(null);
  const fixReceivedAtRef = useRef(0);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const photoRef = useRef<{ url: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState<{
    completed: boolean;
    image: string | null;
    areaId: string | null;
    challengeDate: string;
  } | null>(null);
  const [albumId, setAlbumId] = useState<string | null>(null);
  const open = event.cadence === "open";

  // The stamped view jumps straight to the run's photo album when it exists.
  const viewingDone = done !== null || stampedPhoto !== undefined;
  const albumAreaId = done?.areaId ?? stampedPhoto?.areaId ?? event.areaId;
  const albumDate = done?.challengeDate ?? stampedDate;
  useEffect(() => {
    if (!viewingDone || !event.albumEnabled || !albumAreaId || !albumDate)
      return;
    let cancelled = false;
    galleryStore
      .getCollectionsByAreaId(albumAreaId)
      .then((collections) => {
        if (cancelled) return;
        const name = challengeAlbumName(event.title, albumDate);
        setAlbumId(collections.find((item) => item.name === name)?.id ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [viewingDone, event.albumEnabled, event.title, albumAreaId, albumDate]);

  // Object URLs are released eagerly on the next pick and on unmount.
  useEffect(
    () => () => {
      if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    },
    [],
  );

  function pickFile(next: File | null) {
    const stale = photoRef.current;
    if (stale) URL.revokeObjectURL(stale.url);
    const value = next ? { file: next, url: URL.createObjectURL(next) } : null;
    photoRef.current = value;
    setPhoto(value);
  }

  const { latitude, longitude } = checkpoint;
  const hasCoords = latitude !== null && longitude !== null;
  const blocked = blockedReason ?? null;

  const distanceMeters =
    fix && hasCoords
      ? haversineMeters(fix.lat, fix.lng, latitude, longitude)
      : null;
  const inRange =
    distanceMeters !== null && distanceMeters <= checkpoint.radiusMeters;
  const accurateEnough =
    fix !== null && fix.accuracyMeters <= checkpoint.maxAccuracyMeters;

  async function handleLocate() {
    setLocating(true);
    setLocateError(null);

    try {
      const next = await getCurrentFix();
      fixReceivedAtRef.current = Date.now();
      setFix(next);
    } catch (reason) {
      setFix(null);
      setLocateError(locateErrorMessage(reason));
    } finally {
      setLocating(false);
    }
  }

  async function handleSubmit() {
    if (!photo || !fix || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      // The server rejects stale fixes; picking the photo and the admin
      // prompt can burn through the fresh-fix window, so refresh quietly
      // once the fix ages past the window minus a safety margin.
      let submitFix = fix;
      if (
        Date.now() - fixReceivedAtRef.current >
        FRESH_FIX_WINDOW_MS - FIX_REFRESH_MARGIN_MS
      ) {
        try {
          submitFix = await getCurrentFix();
          fixReceivedAtRef.current = Date.now();
          setFix(submitFix);
        } catch {
          setSubmitError("定位已過期，請重新取得定位後再打卡");
          return;
        }
      }

      if (!(await ensureAdminToken(dialogs))) return;

      const blob = await compressImage(photo.file);
      const { image } = await galleryStore.uploadImage(blob);

      try {
        const result = await challengeStore.createCheckIn(event.id, {
          checkpointId: checkpoint.id,
          image,
          gps: submitFix,
          clientToken,
        });

        setDone({
          completed: result.completed,
          image: result.checkIn.photo?.image ?? null,
          areaId: result.checkIn.photo?.areaId ?? null,
          challengeDate: result.run.challengeDate,
        });
        onDone();
      } catch (reason) {
        await galleryStore.deleteUpload(image).catch(() => {});
        throw reason;
      }
    } catch (reason) {
      setSubmitError(checkInErrorMessage(reason, open));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        exiting ? "overlay-exit" : "overlay-enter"
      }`}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <button
        type="button"
        aria-label="關閉打卡"
        className="absolute inset-0 cursor-default bg-ink/20"
        onClick={onClose}
      />

      <FloatingCard
        className="relative flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden"
        aria-label={checkpoint.name}
      >
        <div className="flex items-start gap-3 p-4 pb-0">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full
              bg-fill text-sm font-semibold text-ink-muted"
          >
            {formatCheckpointSeq(checkpoint.seq)}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-ink-strong">{checkpoint.name}</h2>
            {checkpoint.intro && (
              <p className="mt-0.5 text-sm text-ink-secondary">
                {checkpoint.intro}
              </p>
            )}
            {checkpoint.photoHint && (
              <p className="mt-0.5 text-xs text-ink-muted">
                <Icon name="bi-camera" className="mr-1" />
                {checkpoint.photoHint}
              </p>
            )}
          </div>
          <Button
            icon="bi-x-lg"
            label="關閉"
            iconOnly
            ghost
            onClick={onClose}
            className="shrink-0"
          />
        </div>

        <div className="grid gap-3 overflow-y-auto p-4">
          {done || stampedPhoto !== undefined ? (
            <DoneView
              fresh={done !== null}
              completed={done?.completed ?? false}
              image={done?.image ?? stampedPhoto?.image ?? null}
              albumId={albumId}
              albumAreaId={albumAreaId}
              checkpoint={checkpoint}
              areaId={event.areaId}
              eventId={event.id}
              monthKey={monthKeyFor(event.timeZone)}
              open={open}
              onClose={onClose}
            />
          ) : blocked ? (
            <p className="rounded-md bg-fill p-3 text-sm text-ink-secondary">
              <Icon name="bi-lock" className="mr-1.5" />
              {blocked}
            </p>
          ) : !hasCoords ? (
            <p className="rounded-md bg-fill p-3 text-sm text-ink-secondary">
              <Icon name="bi-exclamation-triangle" className="mr-1.5" />
              此站點位置資料待確認，暫時無法打卡
            </p>
          ) : (
            <>
              <section className="grid gap-2">
                <span className="text-sm font-semibold text-ink-strong">
                  <Icon name="bi-camera" className="mr-1.5" />
                  打卡照片
                </span>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) =>
                    pickFile(event.target.files?.[0] ?? null)
                  }
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={submitting}
                  className="group relative aspect-[4/3] w-full overflow-hidden
                    rounded-md bg-fill/70 transition hover:bg-fill"
                >
                  {photo ? (
                    <img
                      src={photo.url}
                      alt="打卡照片預覽"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="absolute inset-3 flex items-center justify-center rounded-md border-2 border-dashed border-ink-muted/30 text-3xl text-ink-muted/50">
                      <Icon name="bi-plus-lg" />
                    </span>
                  )}
                  {photo && (
                    <span className="absolute right-2 top-2 rounded-full bg-ink/60 px-2.5 py-1 text-xs text-ink-invert opacity-0 transition group-hover:opacity-100">
                      <Icon name="bi-arrow-repeat" className="mr-1" />
                      換一張
                    </span>
                  )}
                </button>
              </section>

              <section className="grid gap-2 rounded-md bg-fill/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink-strong">
                    <Icon name="bi-navigation" className="mr-1.5" />
                    定位
                  </span>
                  <Button
                    size="sm"
                    icon="bi-geo-alt"
                    label={fix ? "重新定位" : "取得定位"}
                    onClick={() => void handleLocate()}
                    disabled={locating || submitting}
                  />
                </div>

                {locating && (
                  <p className="text-xs text-ink-muted">定位中…</p>
                )}

                {fix && distanceMeters !== null && (
                  <ul className="grid gap-0.5 text-xs">
                    <li
                      className={
                        inRange ? "text-ok" : "text-danger"
                      }
                    >
                      <Icon
                        name={inRange ? "bi-check" : "bi-x-lg"}
                        className="mr-1"
                      />
                      距離約 {Math.round(distanceMeters)} m（需在{" "}
                      {checkpoint.radiusMeters} m 內）
                    </li>
                    <li
                      className={
                        accurateEnough ? "text-ok" : "text-danger"
                      }
                    >
                      <Icon
                        name={accurateEnough ? "bi-check" : "bi-x-lg"}
                        className="mr-1"
                      />
                      誤差 ±{Math.round(fix.accuracyMeters)} m（上限{" "}
                      {checkpoint.maxAccuracyMeters} m）
                    </li>
                  </ul>
                )}

                {locateError && (
                  <p className="text-xs text-danger">{locateError}</p>
                )}
              </section>

              {submitError && (
                <p className="text-sm text-danger">{submitError}</p>
              )}

              <Button
                variant="primary"
                size="md"
                icon="bi-stamp"
                label={submitting ? "打卡中…" : "確認打卡"}
                disabled={!photo || !fix || submitting}
                onClick={() => void handleSubmit()}
                className="w-full justify-center"
              />

              <p className="text-center text-xs text-ink-muted">
                請先停車再操作手機・定位與照片都成立才會蓋章
              </p>
            </>
          )}
        </div>
      </FloatingCard>
    </div>
  );
}

function DoneView({
  fresh,
  completed,
  image,
  albumId,
  albumAreaId,
  checkpoint,
  areaId,
  eventId,
  monthKey,
  open,
  onClose,
}: {
  fresh: boolean;
  completed: boolean;
  image: string | null;
  albumId: string | null;
  albumAreaId: string | null;
  checkpoint: CheckpointDataResponse;
  areaId: string | null;
  eventId: string;
  monthKey: string;
  open: boolean;
  onClose: () => void;
}) {
  const headline = !fresh
    ? "已完成打卡"
    : completed
      ? "挑戰完成！"
      : "打卡成功！";

  return (
    <div className="grid justify-items-center gap-3 py-4 text-center">
      {image ? (
        <img
          src={image}
          alt={checkpoint.name}
          className={
            fresh
              ? "aspect-square w-28 rounded-md object-cover"
              : "aspect-[4/3] w-full rounded-md object-cover"
          }
        />
      ) : (
        <Stamp
          eventId={eventId}
          seq={checkpoint.seq}
          lit
          className="h-28 w-28 object-contain"
        />
      )}
      <div>
        <p className="text-lg font-semibold text-ink-strong">{headline}</p>
        <p className="mt-1 text-sm text-ink-secondary">
          {fresh && completed
            ? open
              ? "所有的章都集滿了，這趟旅程已記錄下來"
              : "本月的章全部集滿，這趟環騎已記錄下來"
            : open
              ? "這一站的章已收進挑戰相簿"
              : "這一站的章已收進本月挑戰相簿"}
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="primary"
          label={
            albumId && albumAreaId
              ? "查看相簿"
              : open
                ? "查看挑戰紀錄"
                : "查看本月紀錄"
          }
          iconEnd="bi-arrow-right"
          to={
            albumId && albumAreaId
              ? `/area/${albumAreaId}`
              : eventMonthPath(areaId, eventId, monthKey)
          }
          linkState={albumId ? { collectionId: albumId } : undefined}
          onClick={onClose}
        />
      </div>
    </div>
  );
}
