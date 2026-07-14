# Local Claim Reset Command Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a safe `npm run db:reset-claim` command that resets only Jenny's local claim state.

**Architecture:** A small importable module validates the database URL and maps update counts to user-facing results. Its CLI entry point validates before creating a `pg` client, runs one parameterized update, and always closes the client. The package command explicitly loads `.env.development` and uses the existing Node wrapper.

**Tech Stack:** Node.js ESM, `pg`, Vitest, npm scripts

---

### Task 1: Safety and result helpers

**Files:**
- Create: `scripts/reset-claim.mjs`
- Create: `scripts/reset-claim.test.ts`

- [ ] **Step 1: Write failing helper tests**

Test `assertLocalDatabaseUrl` with `localhost`, `127.0.0.1`, and `::1`; assert that missing, malformed, and Supabase URLs throw. Test `describeResetResult(1)` and `describeResetResult(0)` for deterministic messages.

- [ ] **Step 2: Verify the tests fail**

Run: `npm test -- scripts/reset-claim.test.ts`

Expected: FAIL because `scripts/reset-claim.mjs` does not exist.

- [ ] **Step 3: Implement minimal helpers**

Export `assertLocalDatabaseUrl(value)` using `new URL(value)` and an allowlist set. Export `describeResetResult(rowCount)` returning a reset or no-op message. Do not connect to a database at module import time.

- [ ] **Step 4: Verify helper tests pass**

Run: `npm test -- scripts/reset-claim.test.ts`

Expected: all focused tests PASS.

### Task 2: CLI and package command

**Files:**
- Modify: `scripts/reset-claim.mjs`
- Modify: `package.json`

- [ ] **Step 1: Add the CLI entry point**

After validation, create `new Client({ connectionString })`, run this parameterized update, print only the result message, and close the client in `finally`:

```sql
UPDATE "UserState"
SET "isClaimed" = false,
    "claimedGift" = NULL,
    "claimedAt" = NULL,
    "podNumber" = NULL
WHERE "username" = $1
```

Use `Jenny` as the single parameter. On failure, print a concise error without the URL and set a non-zero exit code.

- [ ] **Step 2: Register the command**

Add:

```json
"db:reset-claim": "set -a; . ./.env.development; set +a; scripts/with-node.sh node scripts/reset-claim.mjs"
```

- [ ] **Step 3: Verify the remote safety boundary**

Run the module's exported validator test with a remote URL and confirm it fails before any client is created. Do not run the package command against `.env`.

### Task 3: Final verification

**Files:**
- Verify: `scripts/reset-claim.mjs`
- Verify: `scripts/reset-claim.test.ts`
- Verify: `package.json`

- [ ] **Step 1: Run focused and full tests**

Run: `npm test -- scripts/reset-claim.test.ts && npm test`

Expected: all tests PASS.

- [ ] **Step 2: Type-check changed TypeScript files**

Run the project TypeScript compiler against `scripts/reset-claim.test.ts` using the existing compiler options. The JavaScript module remains checked by execution and Vitest.

- [ ] **Step 3: Check formatting and package syntax**

Run: `npm run lint -- scripts/reset-claim.test.ts && npm pkg get scripts.db:reset-claim && git diff --check`

Expected: zero lint or whitespace errors and the exact local command is present.
