import { useState } from "react";
import { stampPath } from "../../utils/stamps";
import { Icon } from "../common/Icon";

type StampProps = {
  eventId: string;
  seq: number;
  lit: boolean;
  className?: string;
};

/** Checkpoint stamp art; falls back to a plain slot when no PNG exists. */
export function Stamp({ eventId, seq, lit, className = "" }: StampProps) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    // Stamped cells without art still read as done — solid ok border.
    return (
      <span
        className={`flex aspect-square items-center justify-center rounded-md
          border-2 ${
            lit
              ? "border-solid border-ok/40 bg-ok/10 text-ok"
              : "border-dashed border-line text-ink-muted"
          } ${className}`}
      >
        <Icon name="bi-stamp" className="text-3xl" />
      </span>
    );
  }

  return (
    <img
      src={stampPath(eventId, seq, lit)}
      alt=""
      onError={() => setMissing(true)}
      className={className}
    />
  );
}
