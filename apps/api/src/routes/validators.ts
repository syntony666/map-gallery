export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

export function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

export function isValidDateString(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

export type ParsedIdArray =
  | { ok: true; ids: string[] }
  | { ok: false; message: string };

/** Requires a non-empty array of non-empty strings; duplicates are dropped. */
export function parseIdArray(value: unknown, field: string): ParsedIdArray {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.some((id) => !isNonEmptyString(id))
  ) {
    return {
      ok: false,
      message: `${field} must be a non-empty array of strings.`,
    };
  }

  return { ok: true, ids: [...new Set(value)] };
}
