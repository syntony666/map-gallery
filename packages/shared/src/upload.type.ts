export const UPLOADS_PREFIX = "/uploads/";

export function isUploadedImage(image: string): boolean {
  return image.startsWith(UPLOADS_PREFIX);
}

export type UploadImageDataResponse = {
  image: string;
};
