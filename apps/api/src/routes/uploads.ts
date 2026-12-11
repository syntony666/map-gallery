import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import type { UploadImageDataResponse } from "@map-gallery/shared";
import { UPLOADS_PREFIX } from "@map-gallery/shared";
import { Hono } from "hono";
import { UPLOADS_DIR } from "../paths";
import { uploadFilePath } from "../uploads-store";
import { fail } from "./errors";

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

export const uploadsRoute = new Hono();

uploadsRoute.post("/", async (context) => {
  const contentLength = Number(context.req.header("content-length") ?? 0);

  if (contentLength > MAX_UPLOAD_BYTES) {
    return fail(
      context,
      400,
      "UPLOAD_TOO_LARGE",
      "Upload must be 25 MB or smaller.",
    );
  }

  const body = await context.req.parseBody();
  const file = body["file"];

  if (!(file instanceof File)) {
    return fail(
      context,
      400,
      "INVALID_BODY",
      "The file field must be an image file.",
    );
  }

  const extension = EXTENSION_BY_MIME[file.type];

  if (!extension) {
    return fail(
      context,
      400,
      "INVALID_BODY",
      "Only JPEG, PNG, WebP, GIF, or AVIF images are accepted.",
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return fail(
      context,
      400,
      "UPLOAD_TOO_LARGE",
      "Upload must be 25 MB or smaller.",
    );
  }

  const name = `${randomUUID()}${extension}`;

  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(uploadFilePath(name), Buffer.from(await file.arrayBuffer()));

  return context.json(
    { image: `${UPLOADS_PREFIX}${name}` } satisfies UploadImageDataResponse,
    201,
  );
});

uploadsRoute.delete("/:name", async (context) => {
  const name = context.req.param("name");

  if (!/^[\w-]+\.\w{2,5}$/.test(name)) {
    return fail(context, 400, "INVALID_BODY", "Invalid upload name.");
  }

  try {
    await unlink(uploadFilePath(name));
  } catch {
    // Missing files delete fine.
  }

  return context.body(null, 204);
});
