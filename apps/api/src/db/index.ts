import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { DATABASE_PATH } from "../paths";
import * as schema from "./schema";

const sqlite = new Database(DATABASE_PATH);

sqlite.pragma("foreign_keys = ON");
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite, { schema });

export { sqlite };
