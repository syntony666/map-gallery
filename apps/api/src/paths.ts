import path from "node:path";

export const API_ROOT = path.resolve(import.meta.dirname, "..");
export const DATA_DIR = process.env.DATA_DIR ?? path.join(API_ROOT, "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
export const DEMO_PHOTOS_DIR = path.join(API_ROOT, "demo-photos");
export const WEB_DIST_DIR = path.resolve(API_ROOT, "../web/dist");
export const DATABASE_PATH =
  process.env.DATABASE_PATH ?? path.join(DATA_DIR, "map-gallery.db");
