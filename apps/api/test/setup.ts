import path from "node:path";

// DATABASE_PATH must be set before any module that reads it (src/paths.ts
// binds it at import time), so src/db is pulled in dynamically afterwards.
process.env.DATABASE_PATH = ":memory:";
delete process.env.ADMIN_TOKEN;

const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
const { db } = await import("../src/db");

// Vitest isolates each test file's module graph, so every file gets a fresh
// in-memory database and this setup migrates each one.
migrate(db, {
  migrationsFolder: path.join(import.meta.dirname, "../drizzle"),
});
