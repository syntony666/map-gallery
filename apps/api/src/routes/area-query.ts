import type { Context } from "hono";
import { areaExists } from "../data/areas";
import { fail } from "./errors";

type AreaQueryResult =
  | { ok: true; areaId: string }
  | { ok: false; response: Response };

/** Requires the areaId query parameter and a matching area row. */
export function requireAreaQuery(context: Context): AreaQueryResult {
  const areaId = context.req.query("areaId");

  if (!areaId) {
    return {
      ok: false,
      response: fail(
        context,
        400,
        "AREA_ID_REQUIRED",
        "The areaId query parameter is required.",
      ),
    };
  }

  if (!areaExists(areaId)) {
    return {
      ok: false,
      response: fail(context, 404, "AREA_NOT_FOUND", "Area not found."),
    };
  }

  return { ok: true, areaId };
}
