import type {
  ChallengeEventDataResponse,
  CheckpointDataResponse,
} from "@map-gallery/shared";
import { useState } from "react";
import {
  CHALLENGE_SHOWCASE,
  OWN_COMMENTS,
  type ShowcaseComment,
  type ShowcasePerson,
  type ShowcasePhoto,
} from "../../data/challengeShowcase";
import { useDelayedUnmount } from "../../hooks/useDelayedUnmount";
import { Icon } from "../common/Icon";

function PersonAvatar({
  name,
  color,
  className = "h-7 w-7 text-xs",
}: {
  name: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-night-fg ${className}`}
      style={{ backgroundColor: color }}
    >
      {name.slice(0, 1)}
    </span>
  );
}

/** Story-style share board: your check-ins first, then demo finishers. */
export function ShowcaseSection({
  event,
}: {
  event: ChallengeEventDataResponse;
}) {
  const [viewer, setViewer] = useState<{ person: number } | null>(null);
  const mountedViewer = useDelayedUnmount(viewer);

  const seqByCheckpointId = new Map(
    event.checkpoints.map((row) => [row.id, row.seq]),
  );
  const ownComments = OWN_COMMENTS[event.id] ?? {};
  const ownPhotos: ShowcasePhoto[] = event.checkedCheckpoints
    .filter((row) => row.photo)
    .map((row) => {
      const seq = seqByCheckpointId.get(row.checkpointId) ?? 0;
      return {
        seq,
        image: row.photo!.image,
        date: new Date(row.acceptedAt).toLocaleDateString("sv-SE"),
        comments: ownComments[seq] ?? [],
      };
    })
    .sort((a, b) => a.seq - b.seq);
  const ownPerson: ShowcasePerson | null = ownPhotos.length
    ? { id: "me", name: "你", color: "#5b8def", photos: ownPhotos }
    : null;
  const people = [
    ...(ownPerson ? [ownPerson] : []),
    ...(CHALLENGE_SHOWCASE[event.id] ?? []),
  ];

  if (!people.length) return null;

  return (
    <section className="grid gap-3">
      <h2 className="flex items-center gap-2 font-semibold text-ink-strong">
        <Icon name="bi-camera" />
        挑戰分享區
      </h2>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
        {people.map((person, index) => (
          <button
            key={person.id}
            type="button"
            onClick={() => setViewer({ person: index })}
            className="group relative aspect-[3/4] w-36 shrink-0 overflow-hidden
              rounded-md text-left shadow-sm transition hover:shadow-md"
          >
            <img
              src={person.photos[0]?.image}
              alt={`${person.name} 的挑戰照片`}
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
            <span
              className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t
                from-night/80 to-transparent p-2 pt-6 text-night-fg"
            >
              <PersonAvatar name={person.name} color={person.color} />
              <span className="min-w-0 truncate text-xs font-semibold">
                {person.name}
              </span>
            </span>
          </button>
        ))}
      </div>

      {mountedViewer && (
        <StoryViewer
          people={people}
          initialPerson={mountedViewer.person}
          checkpoints={event.checkpoints}
          exiting={!viewer}
          onClose={() => setViewer(null)}
        />
      )}
    </section>
  );
}

function StoryViewer({
  people,
  initialPerson,
  checkpoints,
  exiting,
  onClose,
}: {
  people: ShowcasePerson[];
  initialPerson: number;
  checkpoints: CheckpointDataResponse[];
  exiting: boolean;
  onClose: () => void;
}) {
  const [personIdx, setPersonIdx] = useState(initialPerson);
  const [photoIdx, setPhotoIdx] = useState(0);

  const person = people[personIdx];
  const photo = person.photos[photoIdx];
  const checkpoint = checkpoints.find((row) => row.seq === photo.seq);

  function goNext() {
    if (photoIdx + 1 < person.photos.length) {
      setPhotoIdx(photoIdx + 1);
    } else if (personIdx + 1 < people.length) {
      setPersonIdx(personIdx + 1);
      setPhotoIdx(0);
    } else {
      onClose();
    }
  }

  function goPrev() {
    if (photoIdx > 0) {
      setPhotoIdx(photoIdx - 1);
    } else if (personIdx > 0) {
      const previous = people[personIdx - 1];
      setPersonIdx(personIdx - 1);
      setPhotoIdx(previous.photos.length - 1);
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 ${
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
        aria-label="關閉照片瀏覽"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-night/80"
      />

      <div
        className="relative flex h-[92dvh] w-[96dvw] max-w-6xl flex-col
          overflow-hidden rounded-lg bg-surface text-ink shadow-lg"
      >
        <div className="flex gap-1 px-3 pt-3">
          {person.photos.map((item, index) => (
            <span
              key={item.image}
              className={`h-0.5 flex-1 rounded-full transition ${
                index <= photoIdx ? "bg-ink" : "bg-ink/30"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2 px-3 py-2">
          <PersonAvatar name={person.name} color={person.color} />
          <span className="min-w-0 truncate text-sm font-semibold">
            {person.name}
          </span>
          <span className="text-xs text-ink-muted">{photo.date}</span>
          <button
            type="button"
            aria-label="關閉"
            onClick={onClose}
            className="ml-auto rounded-full p-1.5 transition hover:bg-ink/10"
          >
            <Icon name="bi-x-lg" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <div className="relative min-h-0 flex-1 bg-night">
            <img
              key={photo.image}
              src={photo.image}
              alt={checkpoint?.name ?? "挑戰照片"}
              className="h-full w-full object-contain"
            />
            <button
              type="button"
              aria-label="上一張"
              onClick={goPrev}
              className="absolute inset-y-0 left-0 w-1/4 cursor-default"
            />
            <button
              type="button"
              aria-label="下一張"
              onClick={goNext}
              className="absolute inset-y-0 right-0 w-3/4 cursor-default"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-night/75 p-3">
              <p className="text-sm font-semibold text-night-fg">
                {checkpoint && `第 ${checkpoint.seq} 站・${checkpoint.name}`}
              </p>
              <p className="text-xs text-night-fg/80">
                {[checkpoint?.areaName, photo.date]
                  .filter(Boolean)
                  .join("・")}
              </p>
            </div>
          </div>

          <StoryComments
            key={`${person.id}-${photo.seq}`}
            photo={photo}
            people={people}
            className="h-[38%] shrink-0 border-t border-line sm:h-auto sm:w-80 sm:border-l sm:border-t-0 lg:w-96"
          />
        </div>
      </div>
    </div>
  );
}

function StoryComments({
  photo,
  people,
  className = "",
}: {
  photo: ShowcasePhoto;
  people: ShowcasePerson[];
  className?: string;
}) {
  const [comments, setComments] = useState(photo.comments);
  const [draft, setDraft] = useState("");
  const colorOf = new Map(people.map((p) => [p.name, p.color]));

  function like(index: number) {
    setComments((current) =>
      current.map((comment, i) =>
        i === index
          ? { ...comment, likes: comment.likes + 1 }
          : comment,
      ),
    );
  }

  function submit() {
    const text = draft.trim();
    if (!text) return;
    setComments((current) => [
      ...current,
      { user: "你", text, timeAgo: "剛剛", likes: 0 },
    ]);
    setDraft("");
  }

  return (
    <div className={`flex min-h-0 flex-col bg-surface text-ink ${className}`}>
      <ul className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-3">
        {comments.map((comment, index) => (
          <CommentRow
            key={`${comment.user}-${index}`}
            comment={comment}
            avatarColor={colorOf.get(comment.user) ?? "#8a8a8a"}
            onLike={() => like(index)}
          />
        ))}
        {comments.length === 0 && (
          <p className="py-2 text-center text-xs text-ink-faint">
            成為第一個留言的人
          </p>
        )}
      </ul>

      <div className="flex items-center gap-2 border-t border-line px-3 py-2">
        <PersonAvatar name="你" color="#666" className="h-7 w-7 text-xs" />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
          }}
          placeholder="留言…"
          className="min-w-0 flex-1 rounded-full bg-ink/10 px-3 py-1.5 text-sm
            outline-none placeholder:text-ink-faint"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim()}
          className="shrink-0 text-sm font-semibold text-accent transition
            disabled:text-ink-faint"
        >
          發佈
        </button>
      </div>
    </div>
  );
}

function CommentRow({
  comment,
  avatarColor,
  onLike,
}: {
  comment: ShowcaseComment;
  avatarColor: string;
  onLike: () => void;
}) {
  const [liked, setLiked] = useState(false);

  return (
    <li className="flex items-start gap-2.5">
      <PersonAvatar
        name={comment.user}
        color={avatarColor}
        className="h-7 w-7 text-xs"
      />
      <div className="min-w-0 flex-1 text-sm">
        <p>
          <span className="font-semibold">{comment.user}</span>{" "}
          <span className="text-ink-secondary">{comment.text}</span>
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          {comment.timeAgo}
          {(comment.likes > 0 || liked) &&
            `・${comment.likes + (liked ? 1 : 0)} 個讚`}
        </p>
      </div>
      <button
        type="button"
        aria-label="按讚"
        onClick={() => {
          if (!liked) {
            setLiked(true);
            onLike();
          }
        }}
        className={`mt-0.5 shrink-0 transition ${
          liked ? "text-danger" : "text-ink-faint hover:text-ink"
        }`}
      >
        <Icon name={liked ? "bi-heart-fill" : "bi-heart"} />
      </button>
    </li>
  );
}
