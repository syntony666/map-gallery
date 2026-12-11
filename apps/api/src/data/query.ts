import { sql, type SQL } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { db } from "../db";

/** COUNT(*) over a table with an optional where clause. */
export function countRows(table: SQLiteTable, where?: SQL): number {
  const query = db.select({ count: sql<number>`count(*)` }).from(table);

  return (where ? query.where(where) : query).get()?.count ?? 0;
}
