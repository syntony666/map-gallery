import { sqlite } from "./index";
import { seedDemo } from "./demo-seed";

/**
 * Demo seed for a live check-in demo: stamps checkpoints through the real
 * performCheckIn path so runs, check-ins, photos and albums stay consistent.
 * Re-runnable — `demo-` client tokens are wiped before each run; live
 * check-ins on the same run are kept.
 *
 *   npm run db:demo -w @map-gallery/api -- --events=a,b --complete
 *
 * --events  Comma-separated event ids (default: taipei-riverside-bike-tour).
 * --complete  Stamp every checkpoint; by default the highest-sequence one
 *             is left open for the demo.
 *
 * This replaces the old one-off ops-demo-complete script:
 *   npm run db:demo -w @map-gallery/api -- --events=taipei-riverside-bike-tour,taiwan-lighthouse-tour --complete
 */

const DEFAULT_EVENT_ID = "taipei-riverside-bike-tour";

function parseArgs(argv: string[]): { eventIds: string[]; complete: boolean } {
  let eventIds: string[] = [];
  let complete = false;

  for (const arg of argv) {
    if (arg.startsWith("--events=")) {
      eventIds = arg
        .slice("--events=".length)
        .split(",")
        .filter((id) => id !== "");
    } else if (arg === "--complete") {
      complete = true;
    }
  }

  return { eventIds: eventIds.length > 0 ? eventIds : [DEFAULT_EVENT_ID], complete };
}

try {
  const { eventIds, complete } = parseArgs(process.argv.slice(2));
  const reports = await seedDemo({ eventIds, complete });

  for (const report of reports) {
    for (const skip of report.skipped) {
      console.warn(
        `Skipped ${skip.checkpointId}: ${skip.reason} ` +
          "(a live check-in may already cover it).",
      );
    }

    const suffix = complete
      ? ""
      : `, ${report.leftOpen ?? "last checkpoint"} left open.`;
    console.log(
      `Demo ready: ${report.stamped}/${report.total} checkpoints stamped ` +
        `(removed ${report.removed} previous demo check-ins)${suffix}`,
    );
  }
} finally {
  sqlite.close();
}
