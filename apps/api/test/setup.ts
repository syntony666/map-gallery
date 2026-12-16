import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// DATABASE_PATH/DATA_DIR must be set before any module that reads them
// (src/paths.ts binds them at import time), so src/db is pulled in
// dynamically afterwards. A throwaway DATA_DIR keeps tests from ever
// writing into apps/api/data.
process.env.DATABASE_PATH = ":memory:";
process.env.DATA_DIR = mkdtempSync(
  path.join(os.tmpdir(), "map-gallery-test-"),
);
delete process.env.ADMIN_TOKEN;

const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
const { db } = await import("../src/db");

// Vitest isolates each test file's module graph, so every file gets a fresh
// in-memory database and this setup migrates each one.
migrate(db, {
  migrationsFolder: path.join(import.meta.dirname, "../drizzle"),
});
