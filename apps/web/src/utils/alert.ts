import type { ErrorCode } from "@map-gallery/shared";
import { ApiError } from "../stores/api-client";

/** Resolves the message for an error dialog: per-code message, then
    error.message, then a fallback. */
export function alertMessage(
  reason: unknown,
  fallback: string,
  codeMessages?: Partial<Record<ErrorCode, string>>,
): string {
  const codeMessage =
    reason instanceof ApiError && reason.code !== undefined
      ? codeMessages?.[reason.code]
      : undefined;
  if (codeMessage !== undefined) return codeMessage;
  return reason instanceof Error ? reason.message : fallback;
}
