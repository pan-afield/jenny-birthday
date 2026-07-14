/**
 * Resets Jenny's one-time reward claim for manual local testing.
 * Run with `npm run db:reset-claim`; remote database hosts are rejected.
 */
import { pathToFileURL } from "node:url";

import pg from "pg";

const LOCAL_DATABASE_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
]);

export function assertLocalDatabaseUrl(value) {
  let databaseUrl;

  try {
    databaseUrl = new URL(value);
  } catch {
    throw new Error("A valid local database URL is required.");
  }

  if (!LOCAL_DATABASE_HOSTS.has(databaseUrl.hostname)) {
    throw new Error("Claim reset is only allowed for a local database.");
  }

  return value;
}

export function describeResetResult(rowCount) {
  return rowCount === 0
    ? "No Jenny claim record was found; nothing was changed."
    : "Jenny's claim has been reset.";
}

export async function resetJennyClaim(databaseUrl) {
  const connectionString = assertLocalDatabaseUrl(databaseUrl);
  const client = new pg.Client({ connectionString });

  try {
    await client.connect();
    const result = await client.query(
      `UPDATE "UserState"
       SET "isClaimed" = false,
           "claimedGift" = NULL,
           "claimedAt" = NULL,
           "podNumber" = NULL
       WHERE "username" = $1`,
      ["Jenny"],
    );

    return result.rowCount ?? 0;
  } finally {
    await client.end();
  }
}

async function main() {
  try {
    const rowCount = await resetJennyClaim(process.env.DATABASE_URL);
    console.log(describeResetResult(rowCount));
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Claim reset failed.",
    );
    process.exitCode = 1;
  }
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  await main();
}
