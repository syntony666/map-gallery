import { unlink } from "node:fs/promises";
import path from "node:path";
import { isUploadedImage } from "@map-gallery/shared";
import { UPLOADS_DIR } from "./paths";

export function uploadFilePath(name: string): string {
  return path.join(UPLOADS_DIR, path.basename(name));
}

/** Removes the file behind an /uploads/ path; other URLs are left alone. */
export async function removeUploadedImage(image: string): Promise<void> {
  if (!isUploadedImage(image)) {
    return;
  }

  try {
    await unlink(uploadFilePath(image));
  } catch {
    // Already gone — file cleanup stays best-effort.
  }
}
