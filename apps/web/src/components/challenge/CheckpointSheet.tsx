import type {
  ChallengeEventDataResponse,
  CheckpointDataResponse,
  CheckInPhoto,
} from "@map-gallery/shared";
import { formatCheckpointSeq, haversineMeters } from "@map-gallery/shared";
import { useGeolocationFix } from "../../hooks/useGeolocationFix";
import { useCheckInSubmit } from "../../hooks/useCheckInSubmit";
import { usePhotoPick } from "../../hooks/usePhotoPick";
import {
  eventMonthPath,
  monthKeyFor,
} from "../../utils/challenge";
import {
  CADENCE_COPY,
  type CadenceCopy,
} from "../../utils/challenge-cadence";
import { Button } from "../common/Button";
import { FloatingCard } from "../common/FloatingCard";
import { Icon } from "../common/Icon";
import { Modal } from "../common/Modal";
import { Stamp } from "./Stamp";

type CheckpointSheetProps = {
  event: ChallengeEventDataResponse;
  checkpoint: CheckpointDataResponse;
  /** Set when already stamped in the viewed run — the photo, or null when removed. */
  stampedPhoto?: CheckInPhoto | null;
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
  blockedReason,
  exiting = false,
  onClose,
  onDone,
}: CheckpointSheetProps) {
  const copy = CADENCE_COPY[event.cadence];
  const { fileInputRef, photo, pickFile } = usePhotoPick();
  const { fix, locating, locateError, locate, freshFix } = useGeolocationFix();
  const { submitting, submitError, done, submit } = useCheckInSubmit({
    eventId: event.id,
    checkpointId: checkpoint.id,
    copy,
    photo,
    hasFix: fix !== null,
    freshFix,
    onDone,
  });

  // The stamped view jumps straight to the run's photo album when it exists.
  const albumId = done?.albumId ?? stampedPhoto?.albumId ?? null;
  const albumAreaId = done?.areaId ?? stampedPhoto?.areaId ?? event.areaId;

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

  return (
    <Modal
      exiting={exiting}
      onClose={onClose}
      closeLabel="關閉打卡"
      className="p-4"
    >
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
              copy={copy}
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
                    onClick={() => void locate()}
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
                onClick={() => void submit()}
                className="w-full justify-center"
              />

              <p className="text-center text-xs text-ink-muted">
                請先停車再操作手機・定位與照片都成立才會蓋章
              </p>
            </>
          )}
        </div>
      </FloatingCard>
    </Modal>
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
  copy,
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
  copy: CadenceCopy;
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
            ? copy.doneCompletedText
            : copy.doneStampedText}
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="primary"
          label={
            albumId && albumAreaId ? "查看相簿" : copy.viewRecordLabel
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
