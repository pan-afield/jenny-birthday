# Local Claim Reset Command Design

## Goal

Provide a repeatable local-development command for resetting Jenny's one-time birthday reward claim without deleting the database, tables, migrations, or user record.

## Command

`npm run db:reset-claim` loads `.env.development` and runs a dedicated Node.js script through the project's bundled Node wrapper.

## Safety Boundary

The script parses `DATABASE_URL` before connecting. It proceeds only when the database hostname is `localhost`, `127.0.0.1`, or `::1`. A missing, malformed, or remote URL causes a non-zero exit without opening a database connection.

The command has no force flag and no production override.

## Data Change

For the existing `UserState` row whose `username` is `Jenny`, the command sets:

- `isClaimed` to `false`
- `claimedGift` to `NULL`
- `claimedAt` to `NULL`
- `podNumber` to `NULL`

It does not delete or create rows. If no Jenny row exists, it exits successfully and reports that no record required resetting.

## Structure

The implementation separates URL validation and reset-result interpretation into importable functions so safety behavior can be tested without a real database. The executable entry point connects with `pg` only after validation succeeds, performs one parameterized update, reports the result, and closes the connection in all cases.

## Error Handling

- Missing or invalid `DATABASE_URL`: fail with a concise configuration error.
- Non-local database host: fail with a safety error before connecting.
- Connection or query failure: fail with a non-zero exit code and close the client.
- No matching Jenny record: succeed with an informational message.

No database credentials are printed.

## Verification

Automated tests cover:

- allowed loopback hostnames
- rejected remote hostnames
- missing or malformed URLs
- reset result when one row is updated
- no-op result when no row matches

Final verification runs the focused tests, full test suite, diff-file type checking, and a dry safety check against a remote URL. The destructive local command itself is not run during verification unless the existing claim state has been explicitly backed up and restored.
